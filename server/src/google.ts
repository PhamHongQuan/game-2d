import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { config } from './config.ts';
import { sql } from './db.ts';
import { signToken } from './auth.ts';
import { HttpError, send, readJson, clientIp, limiter, str, originAllowed } from './http.ts';

/**
 * Đăng nhập Google kiểu chuyển trang, không cần popup hay nút DOM (game vẽ trên canvas):
 * game -> /auth/google/start -> Google -> /auth/google/callback -> game#glogin=<mã một lần>
 * -> game gửi mã đó lên /auth/google/redeem để lấy token.
 * Mã một lần thay cho token thật để token không nằm trong lịch sử trình duyệt.
 */
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const STATE_COOKIE = 'g_state';
const USERNAME_CHARS = /[^\p{L}\p{N}_]/gu;

const startLimit = limiter(20, 60);
const redeemLimit = limiter(20, 60);

/** mã một lần, sống 2 phút, chỉ trong bộ nhớ */
const codes = new Map<string, { userId: number; name: string; exp: number }>();
setInterval(() => {
    const now = Date.now();
    for (const [k, v] of codes) if (v.exp < now) codes.delete(k);
}, 60_000).unref();

function enabled(): boolean {
    return !!(config.googleClientId && config.googleClientSecret && config.publicApiUrl);
}

function redirectUri(): string {
    return config.publicApiUrl + '/auth/google/callback';
}

function hmac(s: string): string {
    return createHmac('sha256', config.jwtSecret).update('g:' + s).digest('base64url');
}

/** state = nonce.ret.chữ ký; nonce còn được đặt vào cookie để chặn người khác ép đăng nhập vào tài khoản của họ */
function makeState(nonce: string, ret: string): string {
    const body = nonce + '.' + Buffer.from(ret).toString('base64url');
    return body + '.' + hmac(body);
}

function readState(state: string): { nonce: string; ret: string } | null {
    const [nonce, ret64, sig] = state.split('.');
    if (!nonce || !ret64 || !sig) return null;
    const want = Buffer.from(hmac(nonce + '.' + ret64)), got = Buffer.from(sig);
    if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
    return { nonce, ret: Buffer.from(ret64, 'base64url').toString('utf8') };
}

function cookieOf(req: IncomingMessage, name: string): string {
    for (const part of (req.headers.cookie || '').split(';')) {
        const [k, ...v] = part.trim().split('=');
        if (k === name) return v.join('=');
    }
    return '';
}

function redirect(res: ServerResponse, url: string, cookie?: string): void {
    const h: { [k: string]: string } = { location: url, 'cache-control': 'no-store' };
    if (cookie) h['set-cookie'] = cookie;
    res.writeHead(302, h);
    res.end();
}

/** trang game chỉ được là origin đã khai trong CORS_ORIGINS, tránh bị lợi dụng chuyển hướng sang trang lạ */
function safeRet(v: string | null): string | null {
    if (!v) return null;
    try {
        const u = new URL(v);
        if (u.origin === 'null' || !originAllowed(u.origin) || config.corsOrigins.includes('*')) return null;
        return u.origin + u.pathname;
    } catch {
        return null;
    }
}

export async function googleStart(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (!enabled()) throw new HttpError(404, 'google_disabled');
    startLimit(clientIp(req));
    const ret = safeRet(new URL(req.url || '/', 'http://x').searchParams.get('ret'));
    if (!ret) throw new HttpError(400, 'bad_return_url');
    const nonce = randomBytes(16).toString('base64url');
    const q = new URLSearchParams({
        client_id: config.googleClientId,
        redirect_uri: redirectUri(),
        response_type: 'code',
        scope: 'openid email profile',
        state: makeState(nonce, ret),
        prompt: 'select_account',
    });
    const secure = config.publicApiUrl.startsWith('https:') ? '; Secure' : '';
    redirect(res, AUTH_URL + '?' + q, `${STATE_COOKIE}=${nonce}; Max-Age=600; Path=/auth/google; HttpOnly; SameSite=Lax${secure}`);
}

interface GoogleClaims { iss: string; aud: string; sub: string; email?: string; email_verified?: boolean; name?: string; given_name?: string }

export async function googleCallback(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (!enabled()) throw new HttpError(404, 'google_disabled');
    const q = new URL(req.url || '/', 'http://x').searchParams;
    const st = readState(q.get('state') || '');
    const ret = st ? safeRet(st.ret) : null;
    if (!st || !ret) throw new HttpError(400, 'bad_state');
    const clear = `${STATE_COOKIE}=; Max-Age=0; Path=/auth/google`;
    const fail = (code: string) => redirect(res, ret + '#glogin_error=' + code, clear);
    if (cookieOf(req, STATE_COOKIE) !== st.nonce) return fail('bad_state');
    const code = q.get('code');
    if (!code) return fail(q.get('error') === 'access_denied' ? 'cancelled' : 'google_failed');

    const tr = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            code, client_id: config.googleClientId, client_secret: config.googleClientSecret,
            redirect_uri: redirectUri(), grant_type: 'authorization_code',
        }),
    }).catch(() => null);
    if (!tr || !tr.ok) return fail('google_failed');
    const tok = await tr.json() as { id_token?: string };
    if (!tok.id_token) return fail('google_failed');
    // id_token nhận thẳng từ Google qua HTTPS nên không cần tự kiểm chữ ký, chỉ kiểm nội dung
    let c: GoogleClaims;
    try { c = JSON.parse(Buffer.from(tok.id_token.split('.')[1], 'base64url').toString('utf8')); } catch { return fail('google_failed'); }
    if (c.aud !== config.googleClientId || (c.iss !== 'https://accounts.google.com' && c.iss !== 'accounts.google.com') || !c.sub) return fail('google_failed');

    const u = await findOrCreate(c);
    const one = randomBytes(24).toString('base64url');
    codes.set(one, { userId: u.id, name: u.name, exp: Date.now() + 120_000 });
    redirect(res, ret + '#glogin=' + one, clear);
}

async function findOrCreate(c: GoogleClaims): Promise<{ id: number; name: string }> {
    const email = c.email_verified ? c.email || null : null;
    const found = await sql<{ id: number; username: string }[]>`select id, username from users where google_sub = ${c.sub}`;
    if (found.length) {
        await sql`update users set last_login = now(), email = coalesce(${email}, email) where id = ${found[0].id}`;
        return { id: Number(found[0].id), name: found[0].username };
    }
    // đạo hiệu lấy từ tên Google, trùng thì thêm số
    let base = (c.given_name || c.name || (c.email || '').split('@')[0] || 'dao_huu').normalize('NFC').replace(/\s+/g, '_').replace(USERNAME_CHARS, '');
    if (base.length < 3) base = 'dao_huu';
    base = base.slice(0, 15);
    for (let i = 0; i < 20; i++) {
        const name = i === 0 ? base : base + '_' + Math.floor(Math.random() * 9000 + 1000);
        const rows = await sql<{ id: number }[]>`
            insert into users (username, username_lower, google_sub, email, last_login)
            values (${name}, ${name.toLowerCase()}, ${c.sub}, ${email}, now())
            on conflict do nothing returning id`;
        if (rows.length) return { id: Number(rows[0].id), name };
        // có thể là trùng google_sub do hai lần đăng nhập cùng lúc
        const again = await sql<{ id: number; username: string }[]>`select id, username from users where google_sub = ${c.sub}`;
        if (again.length) return { id: Number(again[0].id), name: again[0].username };
    }
    throw new HttpError(500, 'username_exhausted');
}

export async function googleRedeem(req: IncomingMessage, res: ServerResponse): Promise<void> {
    redeemLimit(clientIp(req));
    const b = await readJson(req);
    const code = str(b.code, 10, 100, 'bad_code');
    const c = codes.get(code);
    codes.delete(code);
    if (!c || c.exp < Date.now()) throw new HttpError(400, 'bad_code');
    send(res, 200, { token: signToken(c.userId, c.name), user: { id: c.userId, name: c.name } });
}
