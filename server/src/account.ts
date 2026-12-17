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

export function email(v: unknown): string {
    const e = str(v, 3, 254, 'bad_email').toLowerCase();
    if (!EMAIL.test(e)) throw new HttpError(400, 'bad_email');
    return e;
}

function hashCode(code: string): string {
    return createHash('sha256').update(config.jwtSecret + ':' + code).digest('hex');
}

async function sendMail(to: string, subject: string, text: string): Promise<void> {
    if (!config.resendApiKey) { console.log('[mail]', to, subject, '\n' + text); return; }
    const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + config.resendApiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: config.mailFrom, to, subject, text }),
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
    const text = 'Đạo hiệu: ' + name + '\n' + subject + ': ' + code + '\nMã có hạn ' + CODE_MIN + ' phút.'
        + (kind === 'reset' ? '\nKhông yêu cầu đổi mật khẩu thì bỏ qua thư này.' : '');
    sendMail(to, subject, text).catch((e) => console.error('mail failed', e));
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
];
