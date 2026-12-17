import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { sql } from './db.ts';
import { config } from './config.ts';
import { hashPassword, signToken } from './auth.ts';
import { HttpError, send, readJson, clientIp, requireAuth, limiter, str } from './http.ts';

type Handler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;
type Kind = 'verify' | 'reset';

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_MIN = 15, MAX_TRIES = 5;

const mailIpLimit = limiter(10, 3600);
const mailToLimit = limiter(3, 900);
const codeLimit = limiter(20, 600);
// ponytail: nhớ trong bộ nhớ, khởi động lại server là đếm lại; cần chặt hơn thì lưu vào bảng users
const FEEDBACK_GAP = 3600;
const feedbackAt = new Map<number, number>();
/** số giây còn phải chờ mới được gửi góp ý tiếp */
function feedbackWait(uid: number): number {
    const t = feedbackAt.get(uid);
    return t ? Math.max(0, Math.ceil(t / 1000 + FEEDBACK_GAP - Date.now() / 1000)) : 0;
}

export function email(v: unknown): string {
    const e = str(v, 3, 254, 'bad_email').toLowerCase();
    if (!EMAIL.test(e)) throw new HttpError(400, 'bad_email');
    return e;
}

function hashCode(code: string): string {
    return createHash('sha256').update(config.jwtSecret + ':' + code).digest('hex');
}

const esc = (v: string) => v.replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');

/** khung viền vuông góc cắt mép kiểu pixel: dựng bằng bảng vì Gmail bỏ box-shadow, border-radius và font ngoài */
function pixelBox(inner: string, edge: string, fill: string, px: number): string {
    const strip = `<tr><td width="${px}"></td><td height="${px}" style="background:${edge};font-size:0;line-height:0">&nbsp;</td><td width="${px}"></td></tr>`;
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">${strip}`
        + `<tr><td width="${px}" style="background:${edge}"></td><td style="background:${fill}">${inner}</td><td width="${px}" style="background:${edge}"></td></tr>${strip}</table>`;
}

/** icon thanh kiếm của bản web, web/pwa/app-icon.png; thư cần ảnh có địa chỉ công khai */
const GAME = config.corsOrigins.find((o) => o.startsWith('https://'));
const ICON = GAME ? GAME.replace(/\/+$/, '') + '/app-icon.png' : '';

function mailHtml(name: string, title: string, code: string, foot: string): string {
    const font = "'Courier New',Courier,monospace";
    // mã phải là một chuỗi liền trong HTML thì Gmail mới nhận ra và hiện nút sao chép, nên không tách ô từng số
    const digits = `<td>${pixelBox(`<div style="padding:12px 10px 12px 24px;font:bold 34px ${font};letter-spacing:14px;color:#ffe9a8">${code}</div>`, '#ffd76a', '#1c2440', 3)}</td>`;
    const body = `<div style="padding:28px 26px;font-family:${font};color:#c8d2e6">`
        + `<div style="font-size:12px;letter-spacing:3px;color:#8a6a20">&#9670; TU TIÊN &#9670; VẠN YÊU SINH TỒN &#9670;</div>`
        + `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:16px"><tr>`
        + (ICON ? `<td style="padding-right:14px">${pixelBox(`<img src="${ICON}" width="56" height="56" alt="" style="display:block;image-rendering:pixelated">`, '#8a6a20', '#0b0f1a', 3)}</td>` : '')
        + `<td><div style="font-size:22px;font-weight:bold;letter-spacing:2px;color:#ffd76a">${esc(title.toUpperCase())}</div>`
        + `<div style="margin-top:4px;font-size:14px">Đạo hiệu: <b style="color:#ffffff">${esc(name)}</b></div></td></tr></table>`
        + `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:26px auto"><tr>${digits}</tr></table>`
        + `<div style="font-size:13px;color:#6fe39a">&#9632; Mã có hạn ${CODE_MIN} phút.</div>`
        + (foot ? `<div style="margin-top:6px;font-size:13px;color:#ff8a7a">&#9632; ${esc(foot)}</div>` : '')
        + `</div>`;
    return `<!DOCTYPE html><html><body style="margin:0;padding:32px 12px;background:#0b0f1a">`
        + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center">`
        + `<div style="max-width:460px">${pixelBox(pixelBox(body, '#8a6a20', '#121624', 4), '#ffd76a', '#0b0f1a', 4)}</div>`
        + `</td></tr></table></body></html>`;
}

export async function sendMail(to: string, subject: string, text: string, html = '', replyTo = ''): Promise<void> {
    if (!config.resendApiKey || !to) { console.log('[mail]', to, subject, '\n' + text); return; }
    const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + config.resendApiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: config.mailFrom, to, subject, text, html: html || undefined, reply_to: replyTo || undefined }),
    });
    if (!r.ok) console.error('mail failed', r.status, await r.text());
}

/** tạo mã mới đè mã cũ và gửi đi. Không chờ gửi xong để thời gian phản hồi không lộ email có tồn tại hay không */
export async function issueCode(userId: number, kind: Kind, to: string, name: string): Promise<void> {
    mailToLimit(to);
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await sql`
        insert into email_codes (user_id, kind, code_hash, expires_at)
        values (${userId}, ${kind}, ${hashCode(code)}, now() + ${CODE_MIN + ' minutes'}::interval)
        on conflict (user_id, kind) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, tries = 0`;
    const subject = kind === 'verify' ? 'Mã xác thực email' : 'Mã đặt lại mật khẩu';
    const foot = kind === 'reset' ? 'Không yêu cầu đổi mật khẩu thì bỏ qua thư này.' : '';
    const text = 'Đạo hiệu: ' + name + '\n' + subject + ': ' + code + '\nMã có hạn ' + CODE_MIN + ' phút.' + (foot ? '\n' + foot : '');
    sendMail(to, code + ' là ' + subject.toLowerCase(), text, mailHtml(name, subject, code, foot)).catch((e) => console.error('mail failed', e));
}

/** mã đúng thì xoá luôn, mỗi mã chỉ dùng một lần. Sai quá MAX_TRIES lần thì mã hết hiệu lực */
async function useCode(userId: number, kind: Kind, code: unknown): Promise<void> {
    const c = str(code, 6, 6, 'wrong_code');
    const rows = await sql<{ code_hash: string }[]>`
        update email_codes set tries = tries + 1
        where user_id = ${userId} and kind = ${kind} and expires_at > now() and tries < ${MAX_TRIES}
        returning code_hash`;
    if (!rows.length) throw new HttpError(400, 'code_expired');
    if (!timingSafeEqual(Buffer.from(rows[0].code_hash), Buffer.from(hashCode(c)))) throw new HttpError(400, 'wrong_code');
    await sql`delete from email_codes where user_id = ${userId} and kind = ${kind}`;
}

/** gửi lại mã xác thực; có email mới thì đổi email rồi gửi */
const sendVerify: Handler = async (req, res) => {
    const a = await requireAuth(req);
    mailIpLimit(clientIp(req));
    const b = await readJson(req);
    const rows = await sql<{ username: string; email: string | null; email_verified: boolean; pass_hash: string | null }[]>`
        select username, email, email_verified, pass_hash from users where id = ${a.sub}`;
    if (!rows.length) throw new HttpError(401, 'unauthorized');
    const u = rows[0];
    let to = u.email;
    if (b.email !== undefined && b.email !== '') {
        if (!u.pass_hash) throw new HttpError(400, 'google_account');
        to = email(b.email);
        if (to !== u.email) {
            try {
                await sql`update users set email = ${to}, email_verified = false where id = ${a.sub}`;
            } catch (e) {
                if ((e as { code?: string }).code === '23505') throw new HttpError(409, 'email_taken');
                throw e;
            }
            u.email_verified = false;
        }
    }
    if (!to) throw new HttpError(400, 'bad_email');
    if (u.email_verified) { send(res, 200, { verified: true }); return; }
    await issueCode(a.sub, 'verify', to, u.username);
    send(res, 200, { sent: true });
};

const verifyEmail: Handler = async (req, res) => {
    const a = await requireAuth(req);
    codeLimit('u:' + a.sub);
    const b = await readJson(req);
    await useCode(a.sub, 'verify', b.code);
    await sql`update users set email_verified = true where id = ${a.sub}`;
    send(res, 200, { verified: true });
};

/** nhập đúng mã thì bản đăng ký chờ thành tài khoản và đăng nhập luôn */
const registerVerify: Handler = async (req, res) => {
    codeLimit(clientIp(req));
    const b = await readJson(req);
    const name = str(b.username, 3, 20, 'code_expired').toLowerCase();
    const rows = await sql<{ id: number; username: string }[]>`select id, username from users where username_lower = ${name} and pending`;
    if (!rows.length) throw new HttpError(400, 'code_expired');
    const id = Number(rows[0].id);
    await useCode(id, 'verify', b.code);
    try {
        await sql`update users set pending = false, email_verified = true, last_login = now() where id = ${id}`;
    } catch (e) {
        if ((e as { code?: string }).code === '23505') throw new HttpError(409, 'email_taken');
        throw e;
    }
    send(res, 200, { token: signToken(id, rows[0].username), user: { id, name: rows[0].username } });
};

/** luôn trả ok dù email không có, để không dò được email nào đã đăng ký */
const forgot: Handler = async (req, res) => {
    mailIpLimit(clientIp(req));
    const b = await readJson(req);
    const to = email(b.email);
    const rows = await sql<{ id: number; username: string }[]>`
        select id, username from users where lower(email) = ${to} and pass_hash is not null and not pending`;
    if (rows.length) {
        try { await issueCode(Number(rows[0].id), 'reset', to, rows[0].username); } catch (e) { if (!(e instanceof HttpError)) throw e; }
    }
    send(res, 200, { sent: true });
};

/** đổi mật khẩu bằng mã, thu hồi mọi token cũ rồi đăng nhập luôn */
const reset: Handler = async (req, res) => {
    codeLimit(clientIp(req));
    const b = await readJson(req);
    const to = email(b.email);
    const pass = str(b.password, 6, 72, 'bad_password');
    const rows = await sql<{ id: number; username: string }[]>`
        select id, username from users where lower(email) = ${to} and pass_hash is not null and not pending`;
    if (!rows.length) throw new HttpError(400, 'code_expired');
    const id = Number(rows[0].id);
    await useCode(id, 'reset', b.code);
    // lùi 1 giây: iat của token tính theo giây, token mới cấp ngay sau đây phải còn hiệu lực
    await sql`update users set pass_hash = ${await hashPassword(pass)}, email_verified = true,
        tokens_valid_after = now() - interval '1 second' where id = ${id}`;
    send(res, 200, { token: signToken(id, rows[0].username), user: { id, name: rows[0].username } });
};

/** góp ý gửi thẳng vào hộp thư dev, phải đăng nhập, mỗi tài khoản một lần một giờ. Có email đã xác thực thì bấm trả lời là tới người chơi */
const feedback: Handler = async (req, res) => {
    const a = await requireAuth(req);
    const b = await readJson(req);
    const text = str(b.text, 5, 1000, 'bad_feedback');
    const wait = feedbackWait(a.sub);
    if (wait) { send(res, 429, { error: 'rate_limited', wait }); return; }
    feedbackAt.set(a.sub, Date.now());
    const rows = await sql<{ email: string | null; email_verified: boolean }[]>`select email, email_verified from users where id = ${a.sub}`;
    const u = rows[0];
    const who = a.name + (u && u.email ? ' <' + u.email + '>' : '');
    const reply = u && u.email_verified && u.email ? u.email : '';
    const ua = String(req.headers['user-agent'] || '').slice(0, 200);
    await sql`insert into feedback (user_id, text, ua) values (${a.sub}, ${text}, ${ua})`;
    sendMail(config.feedbackTo, 'Góp ý từ ' + a.name, 'Người gửi: ' + who + '\nThiết bị: ' + ua + '\n\n' + text, '', reply)
        .catch((e) => console.error('mail failed', e));
    send(res, 200, { ok: true, wait: FEEDBACK_GAP });
};

const feedbackState: Handler = async (req, res) => {
    const a = await requireAuth(req);
    send(res, 200, { wait: feedbackWait(a.sub) });
};

/** đăng xuất mọi máy: token cấp trước lúc này hết hiệu lực */
const logoutAll: Handler = async (req, res) => {
    const a = await requireAuth(req);
    await sql`update users set tokens_valid_after = now() where id = ${a.sub}`;
    send(res, 200, { ok: true });
};

export const accountRoutes: { method: string; path: RegExp; fn: Handler }[] = [
    { method: 'POST', path: /^\/auth\/email$/, fn: sendVerify },
    { method: 'POST', path: /^\/auth\/email\/verify$/, fn: verifyEmail },
    { method: 'POST', path: /^\/auth\/register\/verify$/, fn: registerVerify },
    { method: 'POST', path: /^\/auth\/forgot$/, fn: forgot },
    { method: 'POST', path: /^\/auth\/reset$/, fn: reset },
    { method: 'POST', path: /^\/auth\/logout-all$/, fn: logoutAll },
    { method: 'POST', path: /^\/feedback$/, fn: feedback },
    { method: 'GET', path: /^\/feedback$/, fn: feedbackState },
];
