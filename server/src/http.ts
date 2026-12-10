import type { IncomingMessage, ServerResponse } from 'node:http';
import { config } from './config.ts';
import { verifyToken, tokenValid } from './auth.ts';
import type { TokenPayload } from './auth.ts';

export class HttpError extends Error {
    status: number;
    constructor(status: number, code: string) {
        super(code);
        this.status = status;
    }
}

export function send(res: ServerResponse, status: number, body: unknown): void {
    const s = JSON.stringify(body);
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(s), 'cache-control': 'no-store' });
    res.end(s);
}

export function readJson(req: IncomingMessage, limit = 16 * 1024): Promise<Record<string, unknown>> {
    return new Promise((ok, fail) => {
        const chunks: Buffer[] = [];
        let size = 0;
        req.on('data', (c: Buffer) => {
            size += c.length;
            if (size > limit) { fail(new HttpError(413, 'too_large')); req.destroy(); return; }
            chunks.push(c);
        });
        req.on('end', () => {
            try {
                const v: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
                if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error();
                ok(v as Record<string, unknown>);
            } catch {
                fail(new HttpError(400, 'bad_json'));
            }
        });
        req.on('error', fail);
    });
}

export function clientIp(req: IncomingMessage): string {
    const cf = req.headers['cf-connecting-ip'];
    if (config.trustCloudflare && typeof cf === 'string') return cf;
    const xf = req.headers['x-forwarded-for'];
    if (typeof xf === 'string') return xf.split(',')[0].trim();
    return req.socket.remoteAddress || '?';
}

export function originAllowed(origin: string | undefined): boolean {
    if (!origin) return true; // không phải trình duyệt, hoặc cùng origin
    return config.corsOrigins.includes('*') || config.corsOrigins.includes(origin);
}

/** gắn header CORS; trả true nếu là preflight đã trả lời xong */
export function cors(req: IncomingMessage, res: ServerResponse): boolean {
    const origin = req.headers.origin;
    if (origin && originAllowed(origin)) {
        res.setHeader('access-control-allow-origin', origin);
        res.setHeader('vary', 'Origin');
        res.setHeader('access-control-allow-headers', 'content-type, authorization');
        res.setHeader('access-control-allow-methods', 'GET, POST, PUT, OPTIONS');
        res.setHeader('access-control-max-age', '86400');
    }
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return true; }
    return false;
}

export async function authOf(req: IncomingMessage): Promise<TokenPayload | null> {
    const h = req.headers.authorization;
    if (!h || !h.startsWith('Bearer ')) return null;
    const p = verifyToken(h.slice(7));
    return p && (await tokenValid(p)) ? p : null;
}

export async function requireAuth(req: IncomingMessage): Promise<TokenPayload> {
    const u = await authOf(req);
    if (!u) throw new HttpError(401, 'unauthorized');
    return u;
}

/** giới hạn tần suất trong bộ nhớ: tối đa max lần mỗi windowSec giây cho mỗi key. peek: chỉ kiểm, không đếm */
export function limiter(max: number, windowSec: number): (key: string, peek?: boolean) => void {
    const hits = new Map<string, { n: number; reset: number }>();
    setInterval(() => {
        const now = Date.now();
        for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    }, 60_000).unref();
    return (key: string, peek = false) => {
        const now = Date.now();
        const h = hits.get(key);
        if (!h || h.reset < now) { if (!peek) hits.set(key, { n: 1, reset: now + windowSec * 1000 }); return; }
        if (peek ? h.n >= max : ++h.n > max) throw new HttpError(429, 'rate_limited');
    };
}

// ---- kiểm tra dữ liệu vào ----
export function str(v: unknown, min: number, max: number, code: string): string {
    if (typeof v !== 'string') throw new HttpError(400, code);
    const s = v.normalize('NFC').trim();
    if (s.length < min || s.length > max) throw new HttpError(400, code);
    return s;
}

export function num(v: unknown, min: number, max: number, code: string): number {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new HttpError(400, code);
    return v;
}
