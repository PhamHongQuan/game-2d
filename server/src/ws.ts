import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { verifyToken, tokenValid } from './auth.ts';
import { originAllowed } from './http.ts';
import { sql } from './db.ts';
import { handleRoom, leaveRoom } from './rooms.ts';

/**
 * Khung WebSocket: client mở /ws rồi gửi {t:'auth', token} trong 5 giây (token null = khách).
 * Client -> server: auth, ping, chat {text}, status {char, realm, playing}, who.
 * Server -> client: hello, online (số người đang mở game), lb (vừa có kỷ lục mới), pong,
 * chat {name, text, at}, chat_hist {items}, chat_err {code}, who {list, guests}.
 * Thêm loại tin mới ở onMessage khi làm tính năng online. Tin phòng Đấu Đội và trong trận: rooms.ts.
 */
interface Status { char: string; realm: number; playing: boolean }
interface Conn {
    ws: WebSocket; userId: number | null; name: string | null; alive: boolean; authed: boolean; authing: boolean; msgs: number;
    status: Status | null; lastChat: number;
}
interface ChatItem { name: string; text: string; at: number }

const CHAT_MAX = 120, CHAT_GAP_MS = 2000, CHAT_HIST = 30, WHO_MAX = 100;
const history: ChatItem[] = [];
// ponytail: lọc từ tục bằng danh sách cố định, thêm từ vào đây khi gặp; muốn chặt hơn thì cần người kiểm duyệt
const BAD_WORDS = ['địt', 'đéo', 'lồn', 'cặc', 'buồi', 'đụ', 'đĩ', 'đm', 'dm', 'đmm', 'dmm', 'đcm', 'dcm', 'vcl', 'vkl', 'clm', 'cc', 'fuck', 'shit', 'bitch'];
const BAD_RE = new RegExp('(?<![\\p{L}\\p{N}])(' + BAD_WORDS.join('|') + ')(?![\\p{L}\\p{N}])', 'giu');

/** chuẩn hoá tin chat: bỏ ký tự điều khiển và ký tự ẩn, gộp khoảng trắng, che từ tục. Rỗng hoặc quá dài trả null */
export function cleanChat(v: unknown): string | null {
    if (typeof v !== 'string') return null;
    const s = v.normalize('NFC').replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim();
    if (!s || s.length > CHAT_MAX) return null;
    return s.replace(BAD_RE, (w) => '*'.repeat(w.length));
}

/** nạp vài tin gần nhất lúc khởi động để người vào sau khi server khởi động lại vẫn thấy */
export async function loadChat(): Promise<void> {
    const rows = await sql<{ username: string; text: string; at: Date }[]>`
        select u.username, c.text, c.at from chat c join users u on u.id = c.user_id
        order by c.at desc limit ${CHAT_HIST}`;
    history.length = 0;
    for (const r of rows.reverse()) history.push({ name: r.username, text: r.text, at: r.at.getTime() });
}

function send(c: Conn, msg: object): void {
    if (c.ws.readyState === WebSocket.OPEN) c.ws.send(JSON.stringify(msg));
}

async function chat(c: Conn, raw: unknown): Promise<void> {
    if (c.userId === null || c.name === null) { send(c, { t: 'chat_err', code: 'login' }); return; }
    const now = Date.now();
    if (now - c.lastChat < CHAT_GAP_MS) { send(c, { t: 'chat_err', code: 'slow' }); return; }
    const text = cleanChat(raw);
    if (!text) return;
    c.lastChat = now;
    // ghi và kiểm cấm chat trong một câu: người bị cấm thì không có dòng nào được ghi
    const rows = await sql`
        insert into chat (user_id, text) select id, ${text} from users
        where id = ${c.userId} and (muted_until is null or muted_until < now()) returning id`;
    if (!rows.length) { send(c, { t: 'chat_err', code: 'muted' }); return; }
    const item: ChatItem = { name: c.name, text, at: now };
    history.push(item);
    if (history.length > CHAT_HIST) history.shift();
    broadcast({ t: 'chat', ...item });
}

function setStatus(c: Conn, m: { char?: unknown; realm?: unknown; playing?: unknown }): void {
    if (c.userId === null) return;
    const char = typeof m.char === 'string' ? m.char.slice(0, 40) : '';
    const realm = typeof m.realm === 'number' && Number.isInteger(m.realm) ? Math.max(0, Math.min(8, m.realm)) : 0;
    c.status = { char, realm, playing: m.playing === true };
}

/** người đang online, mỗi tài khoản một dòng dù mở nhiều tab: ưu tiên tab đang chơi */
function who(): { list: ({ name: string } & Status)[]; guests: number } {
    const byUser = new Map<number, { name: string } & Status>();
    let guests = 0;
    for (const c of conns) {
        if (!c.authed) continue;
        if (c.userId === null || c.name === null) { guests++; continue; }
        const st = c.status || { char: '', realm: 0, playing: false };
        const old = byUser.get(c.userId);
        if (!old || (!old.playing && st.playing)) byUser.set(c.userId, { name: c.name, ...st });
    }
    const list = [...byUser.values()].sort((a, b) => Number(b.playing) - Number(a.playing) || b.realm - a.realm || a.name.localeCompare(b.name));
    return { list: list.slice(0, WHO_MAX), guests };
}

const wss = new WebSocketServer({ noServer: true, maxPayload: 65536 });
const conns = new Set<Conn>();

export function broadcast(msg: object): void {
    const s = JSON.stringify(msg);
    for (const c of conns) if (c.authed && c.ws.readyState === WebSocket.OPEN) c.ws.send(s);
}

export function onlineCount(): number {
    let n = 0;
    for (const c of conns) if (c.authed) n++;
    return n;
}

let onlineTimer: NodeJS.Timeout | null = null;
/** gộp các lần thay đổi số người online để không spam khi nhiều người vào cùng lúc */
function announceOnline(): void {
    if (onlineTimer) return;
    onlineTimer = setTimeout(() => { onlineTimer = null; broadcast({ t: 'online', n: onlineCount() }); }, 2000);
}

async function auth(c: Conn, token: unknown): Promise<void> {
    if (typeof token === 'string') {
        const p = verifyToken(token);
        if (!p || !(await tokenValid(p))) { c.ws.close(4001, 'bad_token'); return; }
        c.userId = p.sub;
        c.name = p.name;
    }
    if (c.ws.readyState !== WebSocket.OPEN) return;
    c.authed = true;
    send(c, { t: 'hello', online: onlineCount(), name: c.name });
    send(c, { t: 'chat_hist', items: history });
    announceOnline();
}

function onMessage(c: Conn, raw: string): void {
    let m: { t?: unknown; token?: unknown; text?: unknown; char?: unknown; realm?: unknown; playing?: unknown };
    try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'auth' && !c.authed && !c.authing) {
        c.authing = true;
        auth(c, m.token).catch(() => c.ws.close(1011, 'server_error'));
        return;
    }
    if (!c.authed) return;
    if (handleRoom(c, m as Record<string, unknown>, conns)) return;
    if (m.t === 'ping') c.ws.send('{"t":"pong"}');
    else if (m.t === 'chat') chat(c, m.text).catch((e) => { console.error('chat', e); send(c, { t: 'chat_err', code: 'server' }); });
    else if (m.t === 'status') setStatus(c, m);
    else if (m.t === 'who') send(c, { t: 'who', ...who() });
}

export function handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer): void {
    const path = (req.url || '').split('?')[0];
    if (path !== '/ws' || !originAllowed(req.headers.origin)) { socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, (ws) => {
        const c: Conn = { ws, userId: null, name: null, alive: true, authed: false, authing: false, msgs: 0, status: null, lastChat: 0 };
        conns.add(c);
        const authTimer = setTimeout(() => { if (!c.authed) ws.close(4000, 'auth_timeout'); }, 5000);
        ws.on('pong', () => { c.alive = true; });
        ws.on('message', (data) => {
            const s = data.toString();
            // tin trong trận Đấu Đội gửi nhiều lần mỗi giây, rooms.ts tự chặn theo giây; tin khác vẫn chỉ 4 KB
            const g = s.startsWith('{"t":"g"');
            if ((!g && s.length > 4096) || (!g && ++c.msgs > 30)) { ws.close(4008, 'rate_limited'); return; }
            onMessage(c, s);
        });
        ws.on('close', () => {
            clearTimeout(authTimer);
            conns.delete(c);
            leaveRoom(c);
            if (c.authed) announceOnline();
        });
        ws.on('error', () => ws.terminate());
    });
}

// ping 30 giây một lần, kết nối nào không trả lời thì cắt; đồng thời đặt lại hạn mức tin nhắn
const heartbeat = setInterval(() => {
    for (const c of conns) {
        if (!c.alive) { c.ws.terminate(); continue; }
        c.alive = false;
        c.msgs = 0;
        c.ws.ping();
    }
}, 30_000);

export function closeWs(): void {
    clearInterval(heartbeat);
    for (const c of conns) c.ws.close(1001, 'server_shutdown');
    wss.close();
}
