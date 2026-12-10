import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { verifyToken, tokenValid } from './auth.ts';
import { originAllowed } from './http.ts';

/**
 * Khung WebSocket: client mở /ws rồi gửi {t:'auth', token} trong 5 giây (token null = khách).
 * Server -> client: hello, online (số người đang mở game), lb (vừa có kỷ lục mới), pong.
 * Thêm loại tin mới ở onMessage khi làm tính năng online.
 */
interface Conn { ws: WebSocket; userId: number | null; name: string | null; alive: boolean; authed: boolean; authing: boolean; msgs: number }

const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
const conns = new Set<Conn>();

export function broadcast(msg: object): void {
    const s = JSON.stringify(msg);
    for (const c of conns) if (c.authed && c.ws.readyState === WebSocket.OPEN) c.ws.send(s);
}

function onlineCount(): number {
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
    c.ws.send(JSON.stringify({ t: 'hello', online: onlineCount(), name: c.name }));
    announceOnline();
}

function onMessage(c: Conn, raw: string): void {
    let m: { t?: unknown; token?: unknown };
    try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'auth' && !c.authed && !c.authing) {
        c.authing = true;
        auth(c, m.token).catch(() => c.ws.close(1011, 'server_error'));
        return;
    }
    if (!c.authed) return;
    if (m.t === 'ping') c.ws.send('{"t":"pong"}');
}

export function handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer): void {
    const path = (req.url || '').split('?')[0];
    if (path !== '/ws' || !originAllowed(req.headers.origin)) { socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, (ws) => {
        const c: Conn = { ws, userId: null, name: null, alive: true, authed: false, authing: false, msgs: 0 };
        conns.add(c);
        const authTimer = setTimeout(() => { if (!c.authed) ws.close(4000, 'auth_timeout'); }, 5000);
        ws.on('pong', () => { c.alive = true; });
        ws.on('message', (data) => {
            if (++c.msgs > 30) { ws.close(4008, 'rate_limited'); return; }
            onMessage(c, data.toString());
        });
        ws.on('close', () => {
            clearTimeout(authTimer);
            conns.delete(c);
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
