import { sys } from 'cc';
import { DEV } from 'cc/env';
import { Save } from './Save';
import type { SaveData } from './Save';

/** domain API khi chạy thật. Đổi thành domain của bạn, ví dụ https://api.tutien.vn */
const PROD_API = 'https://api.hquanpham.id.vn';
const AUTH_KEY = 'tutien_auth_v1';
const SYNC_KEY = 'tutien_sync_v1';
const RUN_ID_KEY = 'tutien_runid_v1';

export interface NetUser { id: number; name: string }
export interface BoardRow { rank: number; name: string; charId: string; time: number; level: number; realmName: string; kills: number }
export interface Board { board: string; week: number | null; rows: BoardRow[]; mine: { rank: number; time: number } | null }
export interface CloudSave { data: SaveData | null; version: number; updatedAt: string | null }
export interface Res<T> { ok: boolean; status: number; data: T | null; error: string }
/** bản save trên server khác bản trên máy: người chơi chọn giữ bên nào */
export interface Conflict { server: CloudSave }
/** load: dữ liệu trên máy vừa bị thay bằng bản từ máy chủ, giao diện nên dựng lại */
type NetEvent = 'auth' | 'save' | 'load' | 'conflict' | 'online' | 'record';

interface WsMsg { t?: string; online?: number; n?: number; name?: string; time?: number; rank?: number; board?: string }
interface SyncState { uid: number; version: number; dirty: boolean }

/**
 * preview Cocos trên máy cũng gọi thẳng server thật, nhớ thêm http://localhost:7456 vào CORS_ORIGINS.
 * Cổng 8080 trên máy đã bị Coolify chiếm nên không chạy server ở localhost.
 * Muốn trỏ sang server khác: localStorage.setItem('tutien_api', 'https://...') trong console trình duyệt.
 * Chỉ có tác dụng ở preview: bản build bỏ qua để không ai dụ người chơi gửi mật khẩu sang server lạ
 */
function apiBase(): string {
    return (DEV && sys.localStorage.getItem('tutien_api')) || PROD_API;
}

function readJson<T>(key: string): T | null {
    try { const s = sys.localStorage.getItem(key); return s ? JSON.parse(s) as T : null; } catch (e) { return null; }
}
function writeJson(key: string, v: unknown) {
    try { if (v === null) sys.localStorage.removeItem(key); else sys.localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* bỏ qua */ }
}

/**
 * Kết nối máy chủ: tài khoản, đồng bộ Save.data, nộp kết quả ván cho Thiên Bảng, WebSocket.
 * Game vẫn chơi được khi không đăng nhập hoặc mất mạng: localStorage luôn là bản chính trên máy.
 */
export class Net {
    static user: NetUser | null = null;
    static token = '';
    static online = 0;
    static conflict: Conflict | null = null;
    /** kỷ lục mới nhất người khác vừa lập, gửi qua WebSocket */
    static lastRecord: { name: string; time: number; rank: number; board: string } | null = null;
    static syncing = false;
    /** lỗi đăng nhập Google mang về qua địa chỉ trang, bảng tài khoản hiện ra rồi xoá */
    static googleError = '';
    /** đang đổi mã Google lấy token sau khi Google chuyển về trang */
    static googlePending = false;

    private static sync: SyncState = { uid: 0, version: 0, dirty: false };
    private static pushTimer: ReturnType<typeof setTimeout> | null = null;
    private static saveSeq = 0;
    private static ws: WebSocket | null = null;
    private static wsRetry = 1;
    private static runStart: Promise<string | null> | null = null;
    private static listeners: { ev: NetEvent; fn: () => void }[] = [];

    static init() {
        const a = readJson<{ token: string; user: NetUser }>(AUTH_KEY);
        if (a && a.token) { Net.token = a.token; Net.user = a.user; }
        Net.sync = readJson<SyncState>(SYNC_KEY) || { uid: 0, version: 0, dirty: false };
        Save.onSaved = () => Net.markDirty();
        if (!Net.takeGoogleReturn() && Net.user) Net.pull();
        Net.connectWs();
        if (typeof document !== 'undefined') {
            // đóng tab hoặc chuyển app: đẩy save ngay, không chờ hết hẹn giờ
            document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Net.push(); });
        }
    }

    static on(ev: NetEvent, fn: () => void): () => void {
        const l = { ev, fn };
        Net.listeners.push(l);
        return () => { const i = Net.listeners.indexOf(l); if (i >= 0) Net.listeners.splice(i, 1); };
    }
    private static emit(ev: NetEvent) {
        for (const l of Net.listeners.slice()) if (l.ev === ev) l.fn();
    }

    static async req<T>(method: string, path: string, body?: unknown): Promise<Res<T>> {
        const headers: { [k: string]: string } = {};
        if (body !== undefined) headers['content-type'] = 'application/json';
        if (Net.token) headers['authorization'] = 'Bearer ' + Net.token;
        try {
            const r = await fetch(apiBase() + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), keepalive: method !== 'GET' });
            const data = await r.json().catch(() => null);
            if (r.status === 401 && Net.token && path.indexOf('/auth/') !== 0) Net.logout();
            return { ok: r.ok, status: r.status, data: data as T, error: r.ok ? '' : (data && data.error) || 'http_' + r.status };
        } catch (e) {
            return { ok: false, status: 0, data: null, error: 'offline' };
        }
    }

    // ---------------- tài khoản ----------------
    static login(username: string, password: string, register: boolean): Promise<string> {
        return Net.useAuth(Net.req<{ token: string; user: NetUser }>('POST', register ? '/auth/register' : '/auth/login', { username, password }));
    }

    /** rời trang sang Google; đăng nhập xong Google đưa về lại đúng trang này */
    static loginGoogle() {
        if (typeof location === 'undefined') return;
        Net.push();
        const ret = location.origin + location.pathname;
        location.href = apiBase() + '/auth/google/start?ret=' + encodeURIComponent(ret);
    }

    /** trang vừa được Google chuyển về: đổi mã một lần lấy token. Trả true nếu có xử lý */
    private static takeGoogleReturn(): boolean {
        if (typeof location === 'undefined' || !location.hash) return false;
        const p = new URLSearchParams(location.hash.slice(1));
        const code = p.get('glogin'), err = p.get('glogin_error');
        if (!code && !err) return false;
        // xoá mã khỏi địa chỉ để tải lại trang hay chia sẻ link không dùng lại được
        history.replaceState(null, '', location.pathname + location.search);
        if (err) { Net.googleError = err; return false; }
        Net.googlePending = true;
        Net.useAuth(Net.req<{ token: string; user: NetUser }>('POST', '/auth/google/redeem', { code })).then((e) => {
            Net.googlePending = false;
            Net.googleError = e;
            // báo cả khi lỗi để màn đăng nhập đang chờ hiện lỗi
            if (e) Net.emit('auth');
        });
        return true;
    }

    private static async useAuth(p: Promise<Res<{ token: string; user: NetUser }>>): Promise<string> {
        const r = await p;
        if (!r.ok || !r.data) return r.error;
        Net.token = r.data.token;
        Net.user = r.data.user;
        writeJson(AUTH_KEY, r.data);
        Net.emit('auth');
        Net.reconnectWs();
        await Net.pull();
        return '';
    }

    static logout() {
        Net.token = '';
        Net.user = null;
        Net.conflict = null;
        Net.sync = { uid: 0, version: 0, dirty: false };
        writeJson(AUTH_KEY, null);
        writeJson(SYNC_KEY, null);
        Net.emit('auth');
        Net.reconnectWs();
    }

    // ---------------- đồng bộ save ----------------
    private static saveSync() { writeJson(SYNC_KEY, Net.sync); }

    private static applyServer(s: CloudSave) {
        Save.applyCloud(s.data as SaveData);
        Net.sync = { uid: Net.user ? Net.user.id : 0, version: s.version, dirty: false };
        Net.saveSync();
        Net.emit('load');
    }

    /** máy này chưa chơi gì: vàng 0, chưa ván nào */
    private static localIsFresh(): boolean {
        return Save.data.runs === 0 && Save.data.gold === 0;
    }

    /** đọc save trên server, quyết định lấy bản nào */
    static async pull(): Promise<void> {
        if (!Net.user) return;
        Net.syncing = true;
        const r = await Net.req<CloudSave>('GET', '/save');
        Net.syncing = false;
        if (!r.ok || !r.data) return;
        const s = r.data, mine = Net.sync.uid === Net.user.id;
        if (!s.data) {
            Net.sync = { uid: Net.user.id, version: 0, dirty: true };
            Net.saveSync();
            await Net.push();
        } else if (mine && s.version === Net.sync.version) {
            if (Net.sync.dirty) await Net.push();
        } else if ((mine && !Net.sync.dirty) || Net.localIsFresh()) {
            Net.applyServer(s);
        } else if (!(s.data as SaveData).runs && !(s.data as SaveData).gold) {
            // bản trên server trống, thường do đăng nhập lần đầu ở máy chưa chơi: không hỏi, đẩy bản trên máy lên
            Net.sync = { uid: Net.user.id, version: s.version, dirty: true };
            Net.saveSync();
            await Net.push();
        } else {
            Net.conflict = { server: s };
            Net.emit('conflict');
        }
    }

    /** người chơi chọn bản giữ lại khi save trên server khác save trên máy */
    static async resolve(keepServer: boolean): Promise<void> {
        const c = Net.conflict;
        if (!c || !Net.user) return;
        Net.conflict = null;
        if (keepServer) { Net.applyServer(c.server); return; }
        Net.sync = { uid: Net.user.id, version: c.server.version, dirty: true };
        Net.saveSync();
        await Net.push(true);
    }

    static markDirty() {
        if (!Net.user || Net.conflict) return;
        Net.saveSeq++;
        if (!Net.sync.dirty) { Net.sync.dirty = true; Net.saveSync(); }
        if (Net.pushTimer) clearTimeout(Net.pushTimer);
        Net.pushTimer = setTimeout(() => { Net.pushTimer = null; Net.push(); }, 3000);
    }

    static async push(force = false): Promise<void> {
        if (!Net.user || Net.conflict || !Net.sync.dirty || Net.syncing) return;
        if (Net.pushTimer) { clearTimeout(Net.pushTimer); Net.pushTimer = null; }
        const seq = Net.saveSeq;
        Net.syncing = true;
        const r = await Net.req<{ version: number } & CloudSave>('PUT', '/save', { data: Save.data, baseVersion: Net.sync.version, force });
        Net.syncing = false;
        if (r.ok && r.data) {
            Net.sync.version = r.data.version;
            // trong lúc gửi lại có lần lưu mới thì vẫn còn bẩn, lần hẹn giờ sau gửi tiếp
            Net.sync.dirty = seq !== Net.saveSeq;
            Net.saveSync();
            Net.emit('save');
        } else if (r.status === 409 && r.data) {
            Net.conflict = { server: r.data };
            Net.emit('conflict');
        }
    }

    // ---------------- Thiên Bảng ----------------
    /** gọi lúc bắt đầu ván. Ván chơi tiếp sau khi đóng trình duyệt dùng lại mã ván cũ */
    static startRun(charId: string, weekly: boolean, week: number, resumed: boolean) {
        Net.runStart = null;
        if (!Net.user) return;
        const old = sys.localStorage.getItem(RUN_ID_KEY);
        if (resumed && old) { Net.runStart = Promise.resolve(old); return; }
        Net.runStart = Net.req<{ runId: string }>('POST', '/runs', { charId, weekly, week }).then((r) => {
            const id = r.ok && r.data ? r.data.runId : null;
            if (id) sys.localStorage.setItem(RUN_ID_KEY, id); else sys.localStorage.removeItem(RUN_ID_KEY);
            return id;
        });
    }

    /** mốc giữa ván để máy chủ kiểm nhịp chơi; lỗi mạng thì bỏ qua, máy chủ cho lỡ vài mốc */
    static checkpoint(time: number, kills: number) {
        const p = Net.runStart;
        if (p) p.then((id) => { if (id) Net.req('POST', '/runs/' + id + '/cp', { time, kills }); });
    }

    static async finishRun(stats: { time: number; level: number; kills: number; realmName: string; ascended: boolean }): Promise<{ best: boolean; rank: number } | null> {
        const p = Net.runStart;
        Net.runStart = null;
        if (!p) return null;
        const id = await p;
        sys.localStorage.removeItem(RUN_ID_KEY);
        if (!id) return null;
        const r = await Net.req<{ best: boolean; rank: number }>('POST', '/runs/' + id + '/finish', stats);
        return r.ok ? r.data : null;
    }

    static board(weekly: boolean, week: number): Promise<Res<Board>> {
        return Net.req<Board>('GET', '/leaderboard?limit=50&board=' + (weekly ? 'weekly&week=' + week : 'all'));
    }

    // ---------------- WebSocket ----------------
    private static connectWs() {
        if (typeof WebSocket === 'undefined') return;
        const ws = new WebSocket(apiBase().replace(/^http/, 'ws') + '/ws');
        Net.ws = ws;
        ws.onopen = () => {
            Net.wsRetry = 1;
            ws.send(JSON.stringify({ t: 'auth', token: Net.token || null }));
        };
        ws.onmessage = (e: MessageEvent) => {
            let m: WsMsg;
            try { m = JSON.parse(e.data); } catch (err) { return; }
            if (m.t === 'hello' || m.t === 'online') { Net.online = (m.t === 'hello' ? m.online : m.n) || 0; Net.emit('online'); }
            else if (m.t === 'lb') { Net.lastRecord = { name: m.name || '', time: m.time || 0, rank: m.rank || 0, board: m.board || '' }; Net.emit('record'); }
        };
        ws.onclose = () => {
            if (Net.ws !== ws) return;
            Net.ws = null;
            // mất kết nối: thử lại, chờ lâu dần tới tối đa 60 giây
            setTimeout(() => { if (!Net.ws) Net.connectWs(); }, Net.wsRetry * 1000);
            Net.wsRetry = Math.min(60, Net.wsRetry * 2);
        };
    }

    private static reconnectWs() {
        const old = Net.ws;
        Net.ws = null;
        if (old) old.close();
        Net.connectWs();
    }
}
