import type { IncomingMessage, ServerResponse } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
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

export async function adminStats(req: IncomingMessage, res: ServerResponse): Promise<void> {
    checkAdmin(req);
    const [totals] = await sql<{ users: number; users_7d: number; runs: number; finished: number; banned: number }[]>`
        select (select count(*)::int from users) as users,
               (select count(*)::int from users where created_at > now() - interval '7 days') as users_7d,
               (select count(*)::int from runs) as runs,
               (select count(*)::int from runs where finished_at is not null) as finished,
               (select count(*)::int from users where banned) as banned`;
    // 14 ngày gần nhất theo giờ Việt Nam, ngày không có gì vẫn có dòng
    const days = await sql<{ day: string; new_users: number; players: number; runs: number; finished: number; avg_time: number | null; chats: number }[]>`
        with d as (select generate_series((now() at time zone ${TZ})::date - 13, (now() at time zone ${TZ})::date, '1 day')::date as day)
        select to_char(d.day, 'YYYY-MM-DD') as day,
            (select count(*)::int from users u where (u.created_at at time zone ${TZ})::date = d.day) as new_users,
            (select count(distinct r.user_id)::int from runs r where (r.started_at at time zone ${TZ})::date = d.day) as players,
            (select count(*)::int from runs r where (r.started_at at time zone ${TZ})::date = d.day) as runs,
            (select count(*)::int from runs r where (r.finished_at at time zone ${TZ})::date = d.day) as finished,
            (select round(avg(r.time_sec))::int from runs r where (r.finished_at at time zone ${TZ})::date = d.day) as avg_time,
            (select count(*)::int from chat c where (c.at at time zone ${TZ})::date = d.day) as chats
        from d order by d.day desc`;
    const chars = await sql<{ char_id: string; runs: number; players: number; avg_time: number; max_time: number; avg_level: number }[]>`
        select char_id, count(*)::int as runs, count(distinct user_id)::int as players, round(avg(time_sec))::int as avg_time,
            round(max(time_sec))::int as max_time, round(avg(level)::numeric, 1)::float8 as avg_level
        from runs where finished_at > now() - interval '30 days' group by char_id order by runs desc`;
    const realms = await sql<{ realm_name: string; runs: number }[]>`
        select realm_name, count(*)::int as runs from runs
        where finished_at > now() - interval '30 days' group by realm_name order by runs desc`;
    const lengths = await sql<{ bucket: string; runs: number }[]>`
        select case when time_sec < 60 then '1 dưới 1 phút' when time_sec < 180 then '2 1 đến 3 phút' when time_sec < 300 then '3 3 đến 5 phút'
                    when time_sec < 600 then '4 5 đến 10 phút' when time_sec < 1200 then '5 10 đến 20 phút' else '6 trên 20 phút' end as bucket,
            count(*)::int as runs
        from runs where finished_at > now() - interval '30 days' group by 1 order by 1`;
    send(res, 200, {
        online: onlineCount(), totals, days, chars, realms,
        lengths: lengths.map((l) => ({ bucket: l.bucket.slice(2), runs: l.runs })),
    });
}

export async function adminPage(req: IncomingMessage, res: ServerResponse): Promise<void> {
    adminLimit(clientIp(req));
    if (config.adminToken.length < 24) throw new HttpError(404, 'not_found');
    res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store',
        'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
        'x-robots-tag': 'noindex',
    });
    res.end(PAGE);
}

const PAGE = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Thống kê Tu Tiên</title>
<style>
body{font:14px/1.5 system-ui,sans-serif;background:#0b0f1c;color:#dfe6f3;margin:0;padding:24px;max-width:1100px}
h1{color:#ffd76a;font-size:22px;margin:0 0 16px}h2{color:#ffd76a;font-size:16px;margin:28px 0 8px}
.cards{display:flex;flex-wrap:wrap;gap:12px}.card{background:#151b2e;border:1px solid #2a3350;border-radius:10px;padding:12px 16px;min-width:130px}
.card b{display:block;font-size:24px;color:#fff;font-variant-numeric:tabular-nums}.card span{color:#8e9ab8;font-size:12px}
table{border-collapse:collapse;width:100%;background:#151b2e;border-radius:10px;overflow:hidden}
th,td{padding:6px 10px;text-align:right;border-bottom:1px solid #222a42;font-variant-numeric:tabular-nums}
th{color:#8e9ab8;font-weight:600;background:#11172a}th:first-child,td:first-child{text-align:left}
input,button{font:inherit;padding:8px 12px;border-radius:8px;border:1px solid #2a3350;background:#151b2e;color:#fff}
button{background:#2f5a48;cursor:pointer}#err{color:#ff8a7a}
</style></head><body>
<h1>Thống kê Tu Tiên</h1>
<div id="login"><input id="tok" type="password" placeholder="ADMIN_TOKEN" size="40"> <button id="go">Xem</button></div>
<p id="err"></p><div id="out"></div>
<script>
const K = 'tutien_admin_token';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const mmss = (s) => s == null ? '' : Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
const table = (head, rows) => '<table><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr>'
  + rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</table>';
async function load() {
  const tok = localStorage.getItem(K);
  if (!tok) return;
  const r = await fetch('/admin/stats', { headers: { authorization: 'Bearer ' + tok } });
  if (r.status === 401) { localStorage.removeItem(K); $('err').textContent = 'Sai mã'; $('login').style.display = ''; return; }
  if (!r.ok) { $('err').textContent = 'Lỗi ' + r.status; return; }
  const d = await r.json(), t = d.totals;
  $('login').style.display = 'none'; $('err').textContent = '';
  const card = (v, l) => '<div class="card"><b>' + esc(v) + '</b><span>' + esc(l) + '</span></div>';
  $('out').innerHTML = '<div class="cards">' + card(d.online, 'Đang online') + card(t.users, 'Tài khoản') + card(t.users_7d, 'Tài khoản mới 7 ngày')
    + card(t.finished, 'Ván đã xong') + card(t.runs - t.finished, 'Ván dở hoặc bỏ') + card(t.banned, 'Bị ban') + '</div>'
    + '<h2>14 ngày gần nhất</h2>' + table(['Ngày', 'Tài khoản mới', 'Người chơi', 'Ván bắt đầu', 'Ván xong', 'Sống TB', 'Tin chat'],
        d.days.map((x) => [x.day, x.new_users, x.players, x.runs, x.finished, mmss(x.avg_time), x.chats]))
    + '<h2>Nhân vật, 30 ngày</h2>' + table(['Nhân vật', 'Ván', 'Người chơi', 'Sống TB', 'Lâu nhất', 'Cấp TB'],
        d.chars.map((x) => [x.char_id, x.runs, x.players, mmss(x.avg_time), mmss(x.max_time), x.avg_level]))
    + '<h2>Thời gian sống mỗi ván, 30 ngày</h2>' + table(['Khoảng', 'Ván'], d.lengths.map((x) => [x.bucket, x.runs]))
    + '<h2>Cảnh giới khi kết thúc, 30 ngày</h2>' + table(['Cảnh giới', 'Ván'], d.realms.map((x) => [x.realm_name, x.runs]));
}
$('go').onclick = () => { localStorage.setItem(K, $('tok').value.trim()); load(); };
$('tok').onkeydown = (e) => { if (e.key === 'Enter') $('go').onclick(); };
load(); setInterval(load, 60000);
</script></body></html>`;
