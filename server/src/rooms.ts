import { WebSocket } from 'ws';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { sql } from './db.ts';
import { send as sendHttp, authOf, HttpError } from './http.ts';
import { cleanChat } from './ws.ts';

/**
 * Phòng Đấu Đội của Thí Luyện Tuần, tối đa 5 người đã đăng nhập.
 * Máy chủ chỉ giữ danh sách phòng và chuyển tin trong trận: máy chủ phòng chạy quái, máy khác chạy nhân vật của mình.
 * Client -> server: room_new {char}, room_join {code, char}, room_rejoin {code}, room_leave, room_set {char, ready}, room_invite {name},
 *   room_start, room_chat {text}, room_over {time, level, kills}, g {d, to?}.
 * Server -> client: room {code, host, started, members}, room_err {code}, invite {from, code}, room_go {week},
 *   room_chat {name, text}, g {f, d}, room_left.
 * Chủ phòng thoát giữa trận: người vào sớm nhất còn lại làm chủ phòng, trận vẫn chạy.
 */
export interface RoomConn { ws: WebSocket; userId: number | null; name: string | null; authed: boolean }
interface Member { c: RoomConn; id: number; name: string; char: string; ready: boolean }
interface Room {
    code: string; members: Member[]; started: boolean; over: boolean; week: number; startAt: number;
    team: { id: number; name: string; char: string }[];
}

const MAX_MEMBERS = 5, CHAT_GAP_MS = 1000, G_PER_SEC = 40, MAX_RUN_SEC = 4 * 3600, MAX_KILLS_PER_SEC = 60;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const rooms = new Map<string, Room>();
const roomOf = new Map<RoomConn, Room>();
const rate = new Map<RoomConn, { at: number; n: number; chat: number }>();

function weekNow(): number {
    return Math.floor((Math.floor(Date.now() / 86400000) + 3) / 7);
}

function out(c: RoomConn, msg: object | string): void {
    if (c.ws.readyState === WebSocket.OPEN) c.ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg));
}

function toAll(r: Room, msg: object, except?: RoomConn): void {
    const s = JSON.stringify(msg);
    for (const m of r.members) if (m.c !== except) out(m.c, s);
}

function state(r: Room): object {
    return {
        t: 'room', code: r.code, host: r.members.length ? r.members[0].id : 0, started: r.started,
        members: r.members.map((m) => ({ id: m.id, name: m.name, char: m.char, ready: m.ready })),
    };
}

function newCode(): string {
    for (;;) {
        let s = '';
        for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
        if (!rooms.has(s)) return s;
    }
}

function charOf(v: unknown): string {
    return typeof v === 'string' && /^[a-z_]{1,40}$/.test(v) ? v : '';
}

export function leaveRoom(c: RoomConn): void {
    rate.delete(c);
    const r = roomOf.get(c);
    if (!r) return;
    roomOf.delete(c);
    r.members = r.members.filter((m) => m.c !== c);
    out(c, { t: 'room_left' });
    if (!r.members.length) { rooms.delete(r.code); return; }
    toAll(r, state(r));
}

function join(c: RoomConn, r: Room, char: string): void {
    if (c.userId === null || c.name === null) return;
    if (r.members.some((m) => m.id === c.userId)) { out(c, { t: 'room_err', code: 'dup' }); return; }
    leaveRoom(c);
    r.members.push({ c, id: c.userId, name: c.name, char, ready: false });
    roomOf.set(c, r);
    toAll(r, state(r));
}

/** máy chủ phòng báo hết ván: ghi Thiên Bảng đội một lần, thời gian không vượt giờ thật đã trôi */
async function finish(r: Room, m: { time?: unknown; level?: unknown; kills?: unknown }): Promise<void> {
    if (r.over || !r.started) return;
    r.over = true;
    const elapsed = (Date.now() - r.startAt) / 1000;
    const time = typeof m.time === 'number' && Number.isFinite(m.time) ? Math.max(0, Math.min(m.time, elapsed + 10, MAX_RUN_SEC)) : 0;
    const level = typeof m.level === 'number' && Number.isInteger(m.level) ? Math.max(1, Math.min(1000, m.level)) : 1;
    const kills = typeof m.kills === 'number' && Number.isInteger(m.kills) ? Math.max(0, m.kills) : 0;
    if (time < 10 || kills > 50 + time * MAX_KILLS_PER_SEC * r.team.length) return;
    await sql`
        insert into team_runs (week, user_ids, names, chars, time_sec, level, kills)
        values (${r.week}, ${r.team.map((t) => t.id)}, ${r.team.map((t) => t.name)}, ${r.team.map((t) => t.char)}, ${time}, ${level}, ${kills})`;
    boardCache.clear();
}

export function handleRoom(c: RoomConn, m: Record<string, unknown>, conns: Iterable<RoomConn>): boolean {
    const t = m.t;
    if (typeof t !== 'string' || (t !== 'g' && t.indexOf('room_') !== 0)) return false;
    if (c.userId === null || c.name === null) { out(c, { t: 'room_err', code: 'login' }); return true; }
    const r = roomOf.get(c);
    if (t === 'g') {
        if (!r || !r.started || typeof m.d !== 'object' || m.d === null) return true;
        // tin trong trận gửi dày: chặn riêng theo giây, quá thì bỏ chứ không cắt kết nối
        const now = Date.now();
        let q = rate.get(c);
        if (!q) { q = { at: now, n: 0, chat: 0 }; rate.set(c, q); }
        if (now - q.at >= 1000) { q.at = now; q.n = 0; }
        if (++q.n > G_PER_SEC) return true;
        const s = JSON.stringify({ t: 'g', f: c.userId, d: m.d });
        const to = typeof m.to === 'number' ? m.to : 0;
        for (const o of r.members) if (o.c !== c && (!to || o.id === to)) out(o.c, s);
        return true;
    }
    if (t === 'room_new') {
        const nr: Room = { code: newCode(), members: [], started: false, over: false, week: weekNow(), startAt: 0, team: [] };
        rooms.set(nr.code, nr);
        join(c, nr, charOf(m.char));
    } else if (t === 'room_join') {
        const code = typeof m.code === 'string' ? m.code.trim().toUpperCase() : '';
        const nr = rooms.get(code);
        if (!nr) out(c, { t: 'room_err', code: 'none' });
        else if (nr === r) return true;
        else if (nr.started) out(c, { t: 'room_err', code: 'started' });
        else if (nr.members.length >= MAX_MEMBERS) out(c, { t: 'room_err', code: 'full' });
        else join(c, nr, charOf(m.char));
    } else if (t === 'room_rejoin') {
        // rớt mạng giữa trận: người trong đội lúc bắt đầu được vào lại phòng đang chơi
        const code = typeof m.code === 'string' ? m.code : '';
        const nr = rooms.get(code);
        const was = nr && nr.started && !nr.over ? nr.team.find((o) => o.id === c.userId) : undefined;
        if (!nr || !was || nr.members.length >= MAX_MEMBERS) { out(c, { t: 'room_err', code: 'gone' }); return true; }
        if (nr.members.some((o) => o.id === c.userId)) return true;
        nr.members.push({ c, id: was.id, name: was.name, char: was.char, ready: true });
        roomOf.set(c, nr);
        toAll(nr, state(nr));
    } else if (t === 'room_leave') leaveRoom(c);
    else if (!r) out(c, { t: 'room_err', code: 'none' });
    else if (t === 'room_set') {
        const me = r.members.find((o) => o.c === c);
        if (!me || r.started) return true;
        const ch = charOf(m.char);
        if (ch) me.char = ch;
        if (typeof m.ready === 'boolean') me.ready = m.ready;
        toAll(r, state(r));
    } else if (t === 'room_invite') {
        const name = typeof m.name === 'string' ? m.name.toLowerCase() : '';
        let sent = false;
        for (const o of conns) {
            if (!o.authed || o === c || !o.name || o.name.toLowerCase() !== name || roomOf.get(o) === r) continue;
            out(o, { t: 'invite', from: c.name, code: r.code });
            sent = true;
        }
        if (!sent) out(c, { t: 'room_err', code: 'offline' });
    } else if (t === 'room_start') {
        if (r.members[0].c !== c || r.started) return true;
        if (r.members.some((o, i) => i > 0 && !o.ready)) { out(c, { t: 'room_err', code: 'notready' }); return true; }
        r.started = true;
        r.startAt = Date.now();
        r.week = weekNow();
        r.team = r.members.map((o) => ({ id: o.id, name: o.name, char: o.char }));
        toAll(r, state(r));
        toAll(r, { t: 'room_go', week: r.week });
    } else if (t === 'room_chat') {
        const now = Date.now();
        let q = rate.get(c);
        if (!q) { q = { at: now, n: 0, chat: 0 }; rate.set(c, q); }
        if (now - q.chat < CHAT_GAP_MS) return true;
        const text = cleanChat(m.text);
        if (!text) return true;
        q.chat = now;
        toAll(r, { t: 'room_chat', name: c.name, text });
    } else if (t === 'room_over') {
        if (r.members[0].c !== c) return true;
        finish(r, m).catch((e) => console.error('team run', e));
    }
    return true;
}

interface TeamRow { names: string[]; chars: string[]; time_sec: number; level: number; kills: number }
const boardCache = new Map<number, { at: number; rows: TeamRow[] }>();

/** Thiên Bảng đội: ?week= . Mỗi đội cùng thành viên chỉ một dòng, ván sống lâu nhất */
export async function teamBoard(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const q = new URL(req.url || '/', 'http://x').searchParams;
    const week = Number(q.get('week') || weekNow());
    if (!Number.isInteger(week)) throw new HttpError(400, 'bad_week');
    let hit = boardCache.get(week);
    if (!hit || Date.now() - hit.at > 15_000) {
        const rows = await sql<TeamRow[]>`
            select names, chars, time_sec, level, kills from (
                select distinct on (array(select unnest(user_ids) order by 1)) names, chars, time_sec, level, kills, finished_at
                from team_runs where week = ${week}
                order by array(select unnest(user_ids) order by 1), time_sec desc, finished_at asc
            ) t order by time_sec desc, finished_at asc limit 50`;
        hit = { at: Date.now(), rows };
        if (boardCache.size > 50) boardCache.clear();
        boardCache.set(week, hit);
    }
    let mine: { rank: number; time: number } | null = null;
    const a = await authOf(req);
    if (a) {
        const b = await sql<{ best: number | null }[]>`select max(time_sec) as best from team_runs where week = ${week} and ${a.sub} = any(user_ids)`;
        const best = b[0].best;
        if (best !== null) mine = { rank: hit.rows.filter((r) => r.time_sec > best).length + 1, time: best };
    }
    sendHttp(res, 200, {
        board: 'team', week, mine,
        rows: hit.rows.map((r, i) => ({ rank: i + 1, names: r.names, chars: r.chars, time: r.time_sec, level: r.level, kills: r.kills })),
    });
}
