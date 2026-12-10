import { createServer } from 'node:http';
import { config } from './config.ts';
import { sql, migrate } from './db.ts';
import { HttpError, send, cors } from './http.ts';
import { route } from './routes.ts';
import { handleUpgrade, closeWs } from './ws.ts';

await migrate();

// ván bắt đầu mà không bao giờ nộp: dọn sau 7 ngày, đủ lâu cho ván lưu dở rồi chơi tiếp
setInterval(() => {
    sql`delete from runs where finished_at is null and started_at < now() - interval '7 days'`.catch((e) => console.error('cleanup runs', e));
}, 3600_000).unref();

const server = createServer(async (req, res) => {
    try {
        if (cors(req, res)) return;
        await route(req, res);
    } catch (e) {
        if (e instanceof HttpError) { send(res, e.status, { error: e.message }); return; }
        console.error(req.method, req.url, e);
        if (!res.headersSent) send(res, 500, { error: 'internal' });
    }
});
server.on('upgrade', handleUpgrade);
server.headersTimeout = 15_000;
server.requestTimeout = 30_000;
server.listen(config.port, () => console.log('server listening on :' + config.port));

// Coolify gửi SIGTERM khi deploy bản mới: đóng kết nối gọn rồi mới thoát
let stopping = false;
async function shutdown(): Promise<void> {
    if (stopping) return;
    stopping = true;
    closeWs();
    server.close();
    await sql.end({ timeout: 5 });
    process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
