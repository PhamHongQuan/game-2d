import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { config } from './config.ts';
import { sql } from './db.ts';

const N = 16384, R = 8, P = 1, KEYLEN = 64;

function scryptAsync(pass: string, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> {
    return new Promise((ok, fail) => scrypt(pass, salt, KEYLEN, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? fail(e) : ok(k))));
}

/** định dạng lưu: scrypt$N$r$p$salt$hash, salt và hash ở base64url */
export async function hashPassword(pass: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await scryptAsync(pass, salt, N, R, P);
    return ['scrypt', N, R, P, salt.toString('base64url'), key.toString('base64url')].join('$');
}

export async function verifyPassword(pass: string, stored: string): Promise<boolean> {
    const [algo, n, r, p, salt, hash] = stored.split('$');
    if (algo !== 'scrypt' || !hash) return false;
    const want = Buffer.from(hash, 'base64url');
    const got = await scryptAsync(pass, Buffer.from(salt, 'base64url'), +n, +r, +p);
    return got.length === want.length && timingSafeEqual(got, want);
}

export interface TokenPayload { sub: number; name: string; exp: number; iat?: number }

const HEADER = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');

function sign(data: string): string {
    return createHmac('sha256', config.jwtSecret).update(data).digest('base64url');
}

export function signToken(userId: number, name: string): string {
    const now = Math.floor(Date.now() / 1000);
    const payload: TokenPayload = { sub: userId, name, iat: now, exp: now + config.tokenTtlSec };
    const body = HEADER + '.' + Buffer.from(JSON.stringify(payload)).toString('base64url');
    return body + '.' + sign(body);
}

export function verifyToken(token: string): TokenPayload | null {
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== HEADER) return null;
    const want = Buffer.from(sign(parts[0] + '.' + parts[1]));
    const got = Buffer.from(parts[2]);
    if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
    try {
        const p = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as TokenPayload;
        if (typeof p.sub !== 'number' || typeof p.exp !== 'number' || p.exp < Date.now() / 1000) return null;
        return p;
    } catch {
        return null;
    }
}

/** token còn hiệu lực: tài khoản còn tồn tại và token cấp sau lần thu hồi gần nhất. Token cũ không có iat coi như cấp lúc 0 */
// ponytail: một truy vấn theo khoá chính mỗi request có đăng nhập, thêm cache vài giây nếu tải lớn
export async function tokenValid(p: TokenPayload): Promise<boolean> {
    const rows = await sql<{ after: Date | null }[]>`select tokens_valid_after as after from users where id = ${p.sub}`;
    if (!rows.length) return false;
    const after = rows[0].after;
    return !after || (p.iat || 0) * 1000 > after.getTime();
}
