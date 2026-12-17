import type { IncomingMessage, ServerResponse } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { config } from './config.ts';
import { sql } from './db.ts';
import { HttpError, send, clientIp, limiter, readJson, str } from './http.ts';
import { sendMail } from './account.ts';
import { onlineCount } from './ws.ts';

/** trang thống kê cho admin: GET /admin là trang HTML, trang gọi GET /admin/stats kèm Bearer ADMIN_TOKEN */
const adminLimit = limiter(30, 60);
const TZ = 'Asia/Ho_Chi_Minh';

function checkAdmin(req: IncomingMessage): void {
    adminLimit(clientIp(req));
    const want = config.adminToken;
    if (want.length < 24) throw new HttpError(404, 'not_found');
    const h = req.headers.authorization || '';
    const got = Buffer.from(h.startsWith('Bearer ') ? h.slice(7) : ''), exp = Buffer.from(want);
    if (got.length !== exp.length || !timingSafeEqual(got, exp)) throw new HttpError(401, 'unauthorized');
}

/** khoảng thời gian trang thống kê được chọn, mặc định 14 ngày */
const RANGES = [7, 14, 30, 90];

export async function adminStats(req: IncomingMessage, res: ServerResponse): Promise<void> {
    checkAdmin(req);
    const q = Number(new URL(req.url || '/', 'http://x').searchParams.get('days'));
    const days = RANGES.includes(q) ? q : 14;
    const since = sql`now() - make_interval(days => ${days})`;
    const [totals] = await sql<{ users: number; new_users: number; players: number; finished: number; avg_time: number | null; chats: number; banned: number }[]>`
        select (select count(*)::int from users where not pending) as users,
               (select count(*)::int from users where not pending and created_at > ${since}) as new_users,
               (select count(distinct user_id)::int from runs where started_at > ${since}) as players,
               (select count(*)::int from runs where finished_at > ${since}) as finished,
               (select round(avg(time_sec))::int from runs where finished_at > ${since}) as avg_time,
               (select count(*)::int from chat where at > ${since}) as chats,
               (select count(*)::int from users where banned) as banned`;
    // mỗi ngày trong khoảng theo giờ Việt Nam, ngày không có gì vẫn có dòng; cũ trước mới sau
    const daily = await sql<{ day: string; new_users: number; players: number; runs: number; finished: number; avg_time: number | null; chats: number }[]>`
        with d as (select generate_series((now() at time zone ${TZ})::date - ${days - 1}::int, (now() at time zone ${TZ})::date, '1 day')::date as day)
        select to_char(d.day, 'YYYY-MM-DD') as day,
            (select count(*)::int from users u where not u.pending and (u.created_at at time zone ${TZ})::date = d.day) as new_users,
            (select count(distinct r.user_id)::int from runs r where (r.started_at at time zone ${TZ})::date = d.day) as players,
            (select count(*)::int from runs r where (r.started_at at time zone ${TZ})::date = d.day) as runs,
            (select count(*)::int from runs r where (r.finished_at at time zone ${TZ})::date = d.day) as finished,
            (select round(avg(r.time_sec))::int from runs r where (r.finished_at at time zone ${TZ})::date = d.day) as avg_time,
            (select count(*)::int from chat c where (c.at at time zone ${TZ})::date = d.day) as chats
        from d order by d.day`;
    const chars = await sql<{ char_id: string; runs: number; players: number; avg_time: number; max_time: number; avg_level: number }[]>`
        select char_id, count(*)::int as runs, count(distinct user_id)::int as players, round(avg(time_sec))::int as avg_time,
            round(max(time_sec))::int as max_time, round(avg(level)::numeric, 1)::float8 as avg_level
        from runs where finished_at > ${since} group by char_id order by runs desc`;
    // cảnh giới xếp theo thứ tự tu luyện: cảnh giới cao hơn luôn ứng với cấp cao hơn
    const realms = await sql<{ realm_name: string; runs: number }[]>`
        select realm_name, count(*)::int as runs from runs
        where finished_at > ${since} group by realm_name order by min(level)`;
    const lengths = await sql<{ bucket: number; runs: number }[]>`
        select case when time_sec < 60 then 0 when time_sec < 180 then 1 when time_sec < 300 then 2
                    when time_sec < 600 then 3 when time_sec < 1200 then 4 else 5 end as bucket,
            count(*)::int as runs
        from runs where finished_at > ${since} group by 1 order by 1`;
    const names = ['Dưới 1 phút', '1 đến 3 phút', '3 đến 5 phút', '5 đến 10 phút', '10 đến 20 phút', 'Trên 20 phút'];
    send(res, 200, {
        days, online: onlineCount(), totals, daily, chars, realms,
        lengths: names.map((bucket, i) => ({ bucket, runs: lengths.find((l) => l.bucket === i)?.runs || 0 })),
    });
}

/** góp ý gần đây kèm chủ đề; mailable là có email đã xác thực để báo tin */
export async function adminFeedback(req: IncomingMessage, res: ServerResponse): Promise<void> {
    checkAdmin(req);
    const items = await sql<{ id: number; ticket_id: number | null; name: string; text: string; ua: string; at: string; notified: boolean; mailable: boolean }[]>`
        select f.id::int, f.ticket_id::int, u.username as name, f.text, f.ua, f.created_at as at, f.notified_at is not null as notified,
            (u.email_verified and u.email is not null) as mailable
        from feedback f join users u on u.id = f.user_id
        order by f.created_at desc limit 500`;
    const tickets = await sql<{ id: number; title: string; at: string }[]>`
        select id::int, title, created_at as at from tickets order by created_at desc`;
    send(res, 200, { items, tickets });
}

/** xếp góp ý vào chủ đề: body { ticket } là chủ đề có sẵn, { title } tạo chủ đề mới, { ticket: null } bỏ xếp */
export async function adminFeedbackTicket(req: IncomingMessage, res: ServerResponse, params: string[]): Promise<void> {
    checkAdmin(req);
    const b = await readJson(req);
    let ticket: number | null = null;
    if (typeof b.title === 'string') {
        const [t] = await sql<{ id: number }[]>`insert into tickets (title) values (${str(b.title, 1, 120, 'bad_title')}) returning id::int`;
        ticket = t.id;
    } else if (typeof b.ticket === 'number') ticket = b.ticket;
    const r = await sql`update feedback set ticket_id = ${ticket} where id = ${Number(params[0])}`;
    if (!r.count) throw new HttpError(404, 'not_found');
    send(res, 200, { ok: true, ticket });
}

/** Resend mặc định cho 2 thư mỗi giây */
const MAIL_GAP_MS = 600;

/** báo tin cho mọi người trong chủ đề chưa được báo. Đánh dấu trước khi gửi nên bấm hai lần không gửi trùng */
export async function adminTicketNotify(req: IncomingMessage, res: ServerResponse, params: string[]): Promise<void> {
    checkAdmin(req);
    const b = await readJson(req);
    const subject = str(b.subject, 3, 150, 'bad_subject');
    const body = str(b.body, 5, 5000, 'bad_body');
    const rows = await sql<{ email: string; name: string; text: string }[]>`
        with marked as (
            update feedback f set notified_at = now()
            from users u
            where f.user_id = u.id and f.ticket_id = ${Number(params[0])} and f.notified_at is null
                and u.email_verified and u.email is not null
            returning f.user_id, f.text, f.created_at
        )
        select distinct on (m.user_id) u.email, u.username as name, m.text
        from marked m join users u on u.id = m.user_id
        order by m.user_id, m.created_at`;
    send(res, 200, { sent: rows.length });
    // gửi từng người một để không lộ email của nhau
    for (const r of rows) {
        const text = 'Chào ' + r.name + ',\n\n' + body + '\n\n---\nGóp ý của đạo hữu:\n' + r.text;
        await sendMail(r.email, subject, text, '', config.feedbackTo).catch((e) => console.error('mail failed', e));
        await new Promise((ok) => setTimeout(ok, MAIL_GAP_MS));
    }
}

type Overrides = { [group: string]: { [id: string]: { [field: string]: number } } };
type Defaults = { [group: string]: { [id: string]: { [field: string]: number | string } } };
/** tools/dump_config.mjs sinh từ code game */
const DEFAULTS = JSON.parse(readFileSync(new URL('./game-defaults.json', import.meta.url), 'utf8')) as Defaults;

async function readConfig(): Promise<Overrides> {
    const rows = await sql<{ data: Overrides }[]>`select data from game_config where id = 1`;
    return rows.length ? rows[0].data : {};
}

/** game tải lúc khởi động, ai cũng đọc được */
export async function publicConfig(_req: IncomingMessage, res: ServerResponse): Promise<void> {
    send(res, 200, await readConfig());
}

export async function adminConfig(req: IncomingMessage, res: ServerResponse): Promise<void> {
    checkAdmin(req);
    send(res, 200, { defaults: DEFAULTS, overrides: await readConfig() });
}

/** chỉ nhận trường số có trong mặc định, số không âm; giá trị bằng mặc định thì bỏ */
export async function adminConfigSave(req: IncomingMessage, res: ServerResponse): Promise<void> {
    checkAdmin(req);
    const b = await readJson(req, 64 * 1024);
    const out: Overrides = {};
    for (const [g, ids] of Object.entries(b)) {
        if (!DEFAULTS[g] || !ids || typeof ids !== 'object') throw new HttpError(400, 'bad_group');
        for (const [id, fields] of Object.entries(ids as Record<string, unknown>)) {
            if (!DEFAULTS[g][id] || !fields || typeof fields !== 'object') throw new HttpError(400, 'bad_id');
            for (const [f, v] of Object.entries(fields as Record<string, unknown>)) {
                const d = DEFAULTS[g][id][f];
                if (typeof d !== 'number') throw new HttpError(400, 'bad_field');
                if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e7) throw new HttpError(400, 'bad_value');
                if (v === d) continue;
                ((out[g] ??= {})[id] ??= {})[f] = v;
            }
        }
    }
    await sql`insert into game_config (id, data) values (1, ${sql.json(out)})
        on conflict (id) do update set data = excluded.data, updated_at = now()`;
    send(res, 200, { overrides: out });
}

export async function adminPage(req: IncomingMessage, res: ServerResponse): Promise<void> {
    adminLimit(clientIp(req));
    if (config.adminToken.length < 24) throw new HttpError(404, 'not_found');
    res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, no-transform',
        'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; connect-src 'self'; frame-ancestors 'none'",
        'x-robots-tag': 'noindex',
    });
    res.end(PAGE);
}

const PAGE = readFileSync(new URL('./admin.html', import.meta.url), 'utf8');
