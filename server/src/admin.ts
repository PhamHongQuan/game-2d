import type { IncomingMessage, ServerResponse } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { config } from './config.ts';
import { sql } from './db.ts';
import { HttpError, send, clientIp, limiter } from './http.ts';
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
