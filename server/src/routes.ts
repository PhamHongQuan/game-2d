import type { IncomingMessage, ServerResponse } from 'node:http';
import { sql } from './db.ts';
import { hashPassword, verifyPassword, signToken } from './auth.ts';
import { HttpError, send, readJson, clientIp, requireAuth, authOf, limiter, str, num } from './http.ts';
import { broadcast } from './ws.ts';
import { teamBoard } from './rooms.ts';
import { googleStart, googleCallback, googleRedeem } from './google.ts';
import { adminPage, adminStats, adminFeedback, adminFeedbackTicket, adminTicketNotify, adminConfig, adminConfigSave, publicConfig } from './admin.ts';
import { accountRoutes, email as readEmail, issueCode } from './account.ts';

type Handler = (req: IncomingMessage, res: ServerResponse, params: string[]) => Promise<void>;

const SAVE_LIMIT = 256 * 1024;
const MAX_RUN_SEC = 4 * 3600;
const USERNAME = /^[\p{L}\p{N}_]{3,20}$/u;
/** trùng REALMS trong game, cảnh giới = floor((cấp - 1) / 5), tối đa Độ Kiếp */
const REALM_NAMES = ['Luyện Khí', 'Trúc Cơ', 'Kim Đan', 'Nguyên Anh', 'Hóa Thần', 'Luyện Hư', 'Hợp Thể', 'Đại Thừa', 'Độ Kiếp'];
// ponytail: chặn số liệu sửa tay lộ liễu, chưa chặn được bản game bị sửa; muốn chặn thì gửi mốc định kỳ qua ws
const MAX_KILLS_PER_SEC = 60;

const registerLimit = limiter(5, 600);
const loginLimit = limiter(10, 60);
// theo tên đăng nhập chỉ đếm lần sai, ngưỡng cao hơn: khó khoá tài khoản người khác, chủ tài khoản đăng nhập đúng không bị tính
const loginFailLimit = limiter(20, 900);
const saveLimit = limiter(30, 60);
const runLimit = limiter(6, 60);
const cpLimit = limiter(10, 60);
/** client gửi mốc mỗi 30 giây trong ván; ván dài hơn mức này phải có mốc gần cuối, cho lỡ 2 lần vì rớt mạng */
const CP_GAP = 90;

/** cùng công thức với weekIndex() trong game (tuần bắt đầu thứ Hai) */
function weekNow(): number {
    return Math.floor((Math.floor(Date.now() / 86400000) + 3) / 7);
}

/** `is not distinct from` không dùng được index runs_board, tách = / is null để Postgres quét theo index */
function weekIs(week: number | null) {
    return week === null ? sql`weekly_week is null` : sql`weekly_week = ${week}`;
}

function userOut(id: number, name: string) {
    return { token: signToken(id, name), user: { id, name } };
}

const register: Handler = async (req, res) => {
    registerLimit(clientIp(req));
    const b = await readJson(req);
    const name = str(b.username, 3, 20, 'bad_username');
    if (!USERNAME.test(name)) throw new HttpError(400, 'bad_username');
    const pass = str(b.password, 6, 72, 'bad_password');
    const email = readEmail(b.email);
    const taken = await sql`select 1 from users where lower(email) = ${email} and pass_hash is not null and not pending`;
    if (taken.length) throw new HttpError(409, 'email_taken');
    const hash = await hashPassword(pass);
    // bản chờ quá một ngày coi như bỏ; đăng ký lại cùng đạo hiệu khi đang chờ thì ghi đè, ai nhập mã trước người đó được
    await sql`delete from users where pending and created_at < now() - interval '1 day'`;
    const rows = await sql<{ id: number }[]>`
        insert into users (username, username_lower, pass_hash, email, pending) values (${name}, ${name.toLowerCase()}, ${hash}, ${email}, true)
        on conflict (username_lower) do update set username = excluded.username, pass_hash = excluded.pass_hash, email = excluded.email, created_at = now()
        where users.pending returning id`;
    if (!rows.length) throw new HttpError(409, 'username_taken');
    await issueCode(Number(rows[0].id), 'verify', email, name);
    send(res, 202, { pending: true });
};

const login: Handler = async (req, res) => {
    const b = await readJson(req);
    const name = str(b.username, 1, 40, 'bad_login');
    loginLimit(clientIp(req));
    const failKey = 'u:' + name.toLowerCase();
    loginFailLimit(failKey, true);
    const pass = str(b.password, 1, 200, 'bad_login');
    const rows = await sql<{ id: number; username: string; pass_hash: string | null }[]>`
        select id, username, pass_hash from users where username_lower = ${name.toLowerCase()} and not pending`;
    if (!rows.length || !rows[0].pass_hash || !(await verifyPassword(pass, rows[0].pass_hash))) {
        loginFailLimit(failKey);
        throw new HttpError(401, 'bad_login');
    }
    const u = rows[0];
    await sql`update users set last_login = now() where id = ${u.id}`;
    send(res, 200, userOut(Number(u.id), u.username));
};

const me: Handler = async (req, res) => {
    const a = await requireAuth(req);
    const rows = await sql<{ username: string; created_at: Date; email: string | null; email_verified: boolean; pass_hash: string | null }[]>`
        select username, created_at, email, email_verified, pass_hash from users where id = ${a.sub}`;
    if (!rows.length) throw new HttpError(401, 'unauthorized');
    const u = rows[0];
    send(res, 200, { id: a.sub, name: u.username, createdAt: u.created_at, email: u.email, emailVerified: u.email_verified, google: !u.pass_hash });
};

interface SaveRow { data: unknown; version: number; updated_at: Date }
function saveOut(r: SaveRow | undefined) {
    return r ? { data: r.data, version: r.version, updatedAt: r.updated_at } : { data: null, version: 0, updatedAt: null };
}

const getSave: Handler = async (req, res) => {
    const a = await requireAuth(req);
    const rows = await sql<SaveRow[]>`select data, version, updated_at from saves where user_id = ${a.sub}`;
    send(res, 200, saveOut(rows[0]));
};

/**
 * Ghi save. baseVersion là version client đọc được lần cuối (0 nếu chưa có trên server).
 * Lệch version nghĩa là máy khác đã ghi trước: trả 409 kèm bản trên server để client chọn.
 * force: true ghi đè bất kể version, dùng khi người chơi chọn giữ dữ liệu trên máy này.
 */
const putSave: Handler = async (req, res) => {
    const a = await requireAuth(req);
    saveLimit('s:' + a.sub);
    const b = await readJson(req, SAVE_LIMIT);
    if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) throw new HttpError(400, 'bad_data');
    const base = num(b.baseVersion, 0, 1e9, 'bad_version');
    const json = JSON.stringify(b.data);
    let rows: { version: number; updated_at: Date }[];
    if (b.force === true) {
        rows = await sql`
            insert into saves (user_id, data) values (${a.sub}, ${json}::jsonb)
            on conflict (user_id) do update set data = excluded.data, version = saves.version + 1, updated_at = now()
            returning version, updated_at`;
    } else if (base === 0) {
        rows = await sql`
            insert into saves (user_id, data) values (${a.sub}, ${json}::jsonb)
            on conflict (user_id) do nothing returning version, updated_at`;
    } else {
        rows = await sql`
            update saves set data = ${json}::jsonb, version = version + 1, updated_at = now()
            where user_id = ${a.sub} and version = ${base} returning version, updated_at`;
    }
    if (!rows.length) {
        const cur = await sql<SaveRow[]>`select data, version, updated_at from saves where user_id = ${a.sub}`;
        send(res, 409, { error: 'conflict', ...saveOut(cur[0]) });
        return;
    }
    send(res, 200, { version: rows[0].version, updatedAt: rows[0].updated_at });
};

const startRun: Handler = async (req, res) => {
    const a = await requireAuth(req);
    runLimit('r:' + a.sub);
    const b = await readJson(req);
    const charId = str(b.charId, 1, 40, 'bad_char');
    let week: number | null = null;
    if (b.weekly === true) {
        // tuần của client tính theo giờ máy, lệch tối đa một tuần so với giờ UTC của server
        const w = num(b.week, 0, 1e6, 'bad_week'), now = weekNow();
        if (Math.abs(w - now) > 1) throw new HttpError(400, 'bad_week');
        week = w;
    }
    const rows = await sql<{ id: string }[]>`
        insert into runs (user_id, char_id, weekly_week) values (${a.sub}, ${charId}, ${week}) returning id`;
    send(res, 201, { runId: rows[0].id });
};

/**
 * Kết thúc ván. Chống gian lận cơ bản: thời gian sống không được dài hơn thời gian thật
 * kể từ lúc bắt đầu ván, và mỗi ván chỉ nộp một lần.
 */
const finishRun: Handler = async (req, res, params) => {
    const a = await requireAuth(req);
    const id = params[0];
    const b = await readJson(req);
    const time = num(b.time, 0, MAX_RUN_SEC, 'bad_time');
    const level = Math.floor(num(b.level, 1, 1000, 'bad_level'));
    const kills = Math.floor(num(b.kills, 0, 1e7, 'bad_kills'));
    const realmName = str(b.realmName, 0, 40, 'bad_realm');
    const ascended = b.ascended === true;
    const realm = Math.min(REALM_NAMES.length - 1, Math.floor((level - 1) / 5));
    if (realmName !== REALM_NAMES[realm] || kills > 50 + time * MAX_KILLS_PER_SEC || (ascended && realm < REALM_NAMES.length - 1)) {
        console.warn('implausible run', a.sub, id, { time, level, kills, realmName, ascended });
        throw new HttpError(400, 'implausible');
    }
    const rows = await sql<{ weekly_week: number | null; char_id: string; elapsed: number; banned: boolean; cp_time: number | null; since_cp: number | null }[]>`
        select r.weekly_week, r.char_id, extract(epoch from now() - r.started_at)::float8 as elapsed, u.banned,
            r.cp_time, extract(epoch from now() - r.cp_at)::float8 as since_cp
        from runs r join users u on u.id = r.user_id
        where r.id = ${id} and r.user_id = ${a.sub} and r.finished_at is null`;
    if (!rows.length) throw new HttpError(404, 'run_not_found');
    const r = rows[0];
    if (time > r.elapsed + 30) throw new HttpError(400, 'time_mismatch');
    // ván dài phải có mốc gần cuối, và đoạn từ mốc đến lúc nộp không dài hơn thời gian thật đã trôi
    if (time > CP_GAP && (r.cp_time === null || r.since_cp === null || time - r.cp_time > CP_GAP || time - r.cp_time > r.since_cp + 10)) {
        console.warn('run without checkpoints', a.sub, id, { time, cp: r.cp_time, since: r.since_cp });
        throw new HttpError(400, 'checkpoint_missing');
    }
    const prev = await sql<{ best: number | null }[]>`
        select max(time_sec) as best from runs
        where user_id = ${a.sub} and finished_at is not null and ${weekIs(r.weekly_week)}`;
    const upd = await sql`
        update runs set finished_at = now(), time_sec = ${time}, level = ${level}, kills = ${kills},
            realm_name = ${realmName}, ascended = ${ascended}
        where id = ${id} and finished_at is null returning id`;
    if (!upd.length) throw new HttpError(404, 'run_not_found');
    const best = prev[0].best === null || time > prev[0].best;
    const rank = await rankOf(time, r.weekly_week, a.sub);
    if (best && !r.banned) {
        boardCache.clear();
        broadcast({ t: 'lb', board: r.weekly_week === null ? 'all' : 'weekly', name: a.name, charId: r.char_id, time, rank });
    }
    send(res, 200, { best, rank });
};

/**
 * Mốc giữa ván: thời gian trong game giữa hai mốc không được dài hơn thời gian thật, và số quái tăng hợp lý.
 * Mốc sai bị bỏ qua, không làm hỏng ván: game lưu dở rồi chơi tiếp có thể lùi về trước mốc cũ.
 */
const checkpoint: Handler = async (req, res, params) => {
    const a = await requireAuth(req);
    cpLimit('c:' + a.sub);
    const b = await readJson(req);
    const time = num(b.time, 0, MAX_RUN_SEC, 'bad_time');
    const kills = Math.floor(num(b.kills, 0, 1e7, 'bad_kills'));
    const upd = await sql`
        update runs set cp_time = ${time}, cp_kills = ${kills}, cp_at = now()
        where id = ${params[0]} and user_id = ${a.sub} and finished_at is null
            and ${time} - coalesce(cp_time, 0) <= extract(epoch from now() - coalesce(cp_at, started_at)) + 10
            and ${kills} - coalesce(cp_kills, 0) <= 50 + greatest(0, ${time} - coalesce(cp_time, 0)) * ${MAX_KILLS_PER_SEC}
        returning id`;
    send(res, upd.length ? 200 : 409, { ok: upd.length > 0 });
};

/** hạng = số người có ván sống lâu hơn + 1; chỉ quét các ván > time trên index runs_board */
async function rankOf(time: number, week: number | null, userId: number, charId = ''): Promise<number> {
    const rows = await sql<{ n: number }[]>`
        select count(distinct user_id)::int as n from runs r join users u on u.id = r.user_id and not u.banned
        where finished_at is not null and ${weekIs(week)} and time_sec > ${time} and user_id <> ${userId}
            ${charId ? sql`and char_id = ${charId}` : sql``}`;
    return rows[0].n + 1;
}

interface BoardRow { user_id: number; username: string; char_id: string; time_sec: number; level: number; realm_name: string; kills: number }
const boardCache = new Map<string, { at: number; rows: BoardRow[] }>();

/** ?board=all|weekly|team&week=&char=&limit= . Mỗi người chỉ một dòng: ván sống lâu nhất */
const leaderboard: Handler = async (req, res) => {
    const q = new URL(req.url || '/', 'http://x').searchParams;
    if (q.get('board') === 'team') { await teamBoard(req, res); return; }
    const weekly = q.get('board') === 'weekly';
    const week = weekly ? Number(q.get('week') || weekNow()) : null;
    if (week !== null && !Number.isInteger(week)) throw new HttpError(400, 'bad_week');
    const charId = q.get('char') || '';
    const limit = Math.min(100, Math.max(1, Number(q.get('limit')) || 50));
    const key = [week, charId, limit].join('|');
    let hit = boardCache.get(key);
    if (!hit || Date.now() - hit.at > 15_000) {
        const rows = await sql<BoardRow[]>`
            select * from (
                select distinct on (r.user_id) r.user_id, u.username, r.char_id, r.time_sec, r.level, r.realm_name, r.kills, r.finished_at
                from runs r join users u on u.id = r.user_id and not u.banned
                where r.finished_at is not null and ${weekIs(week)}
                    ${charId ? sql`and r.char_id = ${charId}` : sql``}
                order by r.user_id, r.time_sec desc, r.finished_at asc
            ) t order by time_sec desc, finished_at asc limit ${limit}`;
        hit = { at: Date.now(), rows };
        // week và char do client gửi lên tuỳ ý: chặn cache phình vô hạn
        if (boardCache.size > 200) boardCache.clear();
        boardCache.set(key, hit);
    }
    const out = hit.rows.map((r, i) => ({
        rank: i + 1, name: r.username, charId: r.char_id, time: r.time_sec, level: r.level, realmName: r.realm_name, kills: r.kills,
    }));
    // người đang đăng nhập: kèm hạng của chính mình dù không nằm trong top
    let mine: { rank: number; time: number } | null = null;
    const a = await authOf(req);
    if (a) {
        const b = await sql<{ best: number | null }[]>`
            select max(time_sec) as best from runs
            where user_id = ${a.sub} and finished_at is not null and ${weekIs(week)}
                ${charId ? sql`and char_id = ${charId}` : sql``}`;
        if (b[0].best !== null) mine = { rank: await rankOf(b[0].best, week, a.sub, charId), time: b[0].best };
    }
    send(res, 200, { board: weekly ? 'weekly' : 'all', week, rows: out, mine });
};

const health: Handler = async (_req, res) => {
    await sql`select 1`;
    send(res, 200, { ok: true });
};

const routes: { method: string; path: RegExp; fn: Handler }[] = [
    { method: 'GET', path: /^\/health$/, fn: health },
    { method: 'POST', path: /^\/auth\/register$/, fn: register },
    { method: 'POST', path: /^\/auth\/login$/, fn: login },
    { method: 'GET', path: /^\/auth\/google\/start$/, fn: googleStart },
    { method: 'GET', path: /^\/auth\/google\/callback$/, fn: googleCallback },
    { method: 'POST', path: /^\/auth\/google\/redeem$/, fn: googleRedeem },
    ...accountRoutes,
    { method: 'GET', path: /^\/me$/, fn: me },
    { method: 'GET', path: /^\/save$/, fn: getSave },
    { method: 'PUT', path: /^\/save$/, fn: putSave },
    { method: 'POST', path: /^\/runs$/, fn: startRun },
    { method: 'POST', path: /^\/runs\/([0-9a-f-]{36})\/finish$/, fn: finishRun },
    { method: 'POST', path: /^\/runs\/([0-9a-f-]{36})\/cp$/, fn: checkpoint },
    { method: 'GET', path: /^\/leaderboard$/, fn: leaderboard },
    { method: 'GET', path: /^\/admin\/?$/, fn: adminPage },
    { method: 'GET', path: /^\/admin\/stats$/, fn: adminStats },
    { method: 'GET', path: /^\/config$/, fn: publicConfig },
    { method: 'GET', path: /^\/admin\/config$/, fn: adminConfig },
    { method: 'PUT', path: /^\/admin\/config$/, fn: adminConfigSave },
    { method: 'GET', path: /^\/admin\/feedback$/, fn: adminFeedback },
    { method: 'POST', path: /^\/admin\/feedback\/(\d+)\/ticket$/, fn: adminFeedbackTicket },
    { method: 'POST', path: /^\/admin\/tickets\/(\d+)\/notify$/, fn: adminTicketNotify },
];

export async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const path = (req.url || '/').split('?')[0];
    for (const r of routes) {
        const m = r.path.exec(path);
        if (m && r.method === req.method) { await r.fn(req, res, m.slice(1)); return; }
    }
    throw new HttpError(404, 'not_found');
}
