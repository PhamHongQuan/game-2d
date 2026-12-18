import { Net } from './Net';

export interface RoomMember { id: number; name: string; char: string; ready: boolean }
/** một tin trong trận Đấu Đội; k là loại tin, xem game/GameCoop.ts */
export interface GMsg { k: string; [f: string]: unknown }
type RoomEvent = 'room' | 'err' | 'invite' | 'go' | 'chat' | 'left' | 'lost';

const ERRORS: { [code: string]: string } = {
    none: 'Không tìm thấy phòng',
    full: 'Phòng đã đủ 5 người',
    started: 'Phòng đã vào trận',
    offline: 'Đạo hữu này không còn online',
    notready: 'Còn người chưa sẵn sàng',
    login: 'Đăng nhập để đấu đội',
    dup: 'Tài khoản này đã ở trong phòng',
    gone: 'Trận đội đã kết thúc',
};

/**
 * Phòng Đấu Đội phía client: sảnh chờ, lời mời, chat đội và hộp thư tin trong trận.
 * Máy chủ chỉ chuyển tin, xem server/src/rooms.ts.
 */
export class Room {
    static code = '';
    static host = 0;
    static started = false;
    static members: RoomMember[] = [];
    static err = '';
    static invite: { from: string; code: string } | null = null;
    static chatLog: { name: string; text: string }[] = [];
    /** tin trong trận chờ Game đọc ở khung hình kế */
    static inbox: { f: number; d: GMsg }[] = [];
    /** rớt mạng giữa trận: mã phòng chờ vào lại khi nối lại */
    static rejoin = '';
    private static ls: { ev: RoomEvent; fn: () => void }[] = [];

    static init() {
        Net.roomHook = (m) => Room.handle(m);
    }

    static get me(): number { return Net.user ? Net.user.id : 0; }
    static get isHost(): boolean { return !!Room.code && Room.host === Room.me; }

    static on(ev: RoomEvent, fn: () => void): () => void {
        const l = { ev, fn };
        Room.ls.push(l);
        return () => { const i = Room.ls.indexOf(l); if (i >= 0) Room.ls.splice(i, 1); };
    }
    private static emit(ev: RoomEvent) {
        for (const l of Room.ls.slice()) if (l.ev === ev) l.fn();
    }

    private static handle(m: { [k: string]: unknown }) {
        const t = m.t;
        if (t === 'g') {
            const d = m.d as GMsg;
            if (d && typeof d.k === 'string' && typeof m.f === 'number') Room.inbox.push({ f: m.f, d });
            if (Room.inbox.length > 600) Room.inbox.splice(0, Room.inbox.length - 600);
        } else if (t === 'room') {
            Room.code = String(m.code || '');
            Room.host = Number(m.host) || 0;
            Room.started = m.started === true;
            Room.members = Array.isArray(m.members) ? m.members as RoomMember[] : [];
            Room.rejoin = '';
            Room.err = '';
            Room.emit('room');
        } else if (t === 'ws_ready') {
            if (Room.rejoin) Net.wsSend({ t: 'room_rejoin', code: Room.rejoin });
        } else if (t === 'room_err') {
            if (Room.rejoin) {
                // không vào lại được: chơi tiếp một mình
                Room.rejoin = '';
                Room.reset();
                Room.emit('left');
                return;
            }
            Room.err = ERRORS[String(m.code)] || 'Không vào được phòng';
            Room.emit('err');
        } else if (t === 'invite') {
            Room.invite = { from: String(m.from || ''), code: String(m.code || '') };
            Room.emit('invite');
        } else if (t === 'room_go') {
            Room.inbox.length = 0;
            Room.chatLog.length = 0;
            Room.emit('go');
        } else if (t === 'room_chat') {
            Room.chatLog.push({ name: String(m.name || ''), text: String(m.text || '') });
            if (Room.chatLog.length > 30) Room.chatLog.shift();
            Room.emit('chat');
        } else if (t === 'room_left') {
            if (!Room.code) return;
            // máy chủ bỏ ta vì rớt mạng giữa trận: giữ mã để vào lại, trận vẫn chạy
            if (m.lost === true && Room.started) {
                Room.rejoin = Room.code;
                Room.emit('lost');
                return;
            }
            Room.reset();
            Room.emit('left');
        }
    }

    private static reset() {
        Room.code = '';
        Room.host = 0;
        Room.started = false;
        Room.members = [];
        Room.inbox.length = 0;
    }

    private static send(msg: object): void {
        if (!Net.wsSend(msg)) { Room.err = 'Mất kết nối máy chủ'; Room.emit('err'); }
    }

    static create(char: string) { Room.send({ t: 'room_new', char }); }
    static join(code: string, char: string) { Room.send({ t: 'room_join', code, char }); }
    static leave() {
        Room.rejoin = '';
        if (!Room.code) return;
        Net.wsSend({ t: 'room_leave' });
        Room.reset();
    }
    static set(char: string, ready: boolean) { Room.send({ t: 'room_set', char, ready }); }
    static inviteName(name: string) { Room.send({ t: 'room_invite', name }); }
    static start() { Room.send({ t: 'room_start' }); }
    static say(text: string) { Net.wsSend({ t: 'room_chat', text }); }
    static over(time: number, level: number, kills: number) { Net.wsSend({ t: 'room_over', time, level, kills }); }
    /** tin trong trận; to = id một người, bỏ trống là gửi cả phòng */
    static g(d: GMsg, to = 0) { Net.wsSend(to ? { t: 'g', d, to } : { t: 'g', d }); }
}
