import postgres from 'postgres';
import { readdir, readFile } from 'node:fs/promises';
import { config } from './config.ts';

export const sql = postgres(config.databaseUrl, {
    max: 10,
    idle_timeout: 30,
    onnotice: () => { },
});

/** chạy các file migrations/*.sql chưa chạy, theo thứ tự tên, mỗi file một transaction */
export async function migrate(): Promise<void> {
    const dir = new URL('../migrations/', import.meta.url);
    await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
    const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
    await sql.begin(async (tx) => {
        // nhiều instance khởi động cùng lúc thì chỉ một cái chạy migration
        await tx`select pg_advisory_xact_lock(727001)`;
        const done = new Set((await tx<{ name: string }[]>`select name from schema_migrations`).map((r) => r.name));
        for (const f of files) {
            if (done.has(f)) continue;
            const body = await readFile(new URL(f, dir), 'utf8');
            await tx.unsafe(body);
            await tx`insert into schema_migrations (name) values (${f})`;
            console.log('migration', f);
        }
    });
}
