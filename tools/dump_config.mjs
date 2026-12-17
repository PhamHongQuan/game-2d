// Ghi giá trị mặc định của các số chỉnh được từ trang admin ra server/src/game-defaults.json.
// tools/check.sh chạy file này nên JSON luôn khớp code game. Cần Node 22.18+ để chạy thẳng file .ts.
import { register } from 'node:module';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const scripts = new URL('assets/scripts/', root);

// game import không đuôi và import 'cc': thêm .ts, thay 'cc' bằng bản giả chỉ có sys
register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(s, ctx, next) {
    if (s === 'cc') return { url: 'data:text/javascript,export const sys={localStorage:{getItem(){return null},setItem(){}}}', shortCircuit: true };
    if (s.startsWith('.') && !/\\.[mc]?[jt]s$/.test(s)) return next(s + '.ts', ctx);
    return next(s, ctx);
}`));

const { BALANCE, TONG_MON } = await import(new URL('data/Balance.ts', scripts).href);
const { ENEMIES, REALM_BOSSES, FINAL_BOSS } = await import(new URL('data/Enemies.ts', scripts).href);
const { BEASTS } = await import(new URL('data/Beasts.ts', scripts).href);

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => typeof o[k] === 'number').map((k) => [k, o[k]]));

// chú thích cuối dòng trong Balance.ts làm nhãn
const labels = {};
for (const m of readFileSync(new URL('data/Balance.ts', scripts), 'utf8').matchAll(/^\s*(\w+):\s*[-\d.]+,\s*\/\/\s*(.+)$/gm)) labels[m[1]] = m[2].trim();
const balance = {};
// viewZoom chỉ đổi hình hiển thị, không phải cân bằng
for (const [k, v] of Object.entries(BALANCE)) if (typeof v === 'number' && k !== 'viewZoom') balance[k] = { name: labels[k] || '', v };

const enemies = {};
for (const d of ENEMIES) enemies[d.id] = { name: d.name, ...pick(d, ['hp', 'speed', 'dmg', 'xp', 'weight', 'minTime']) };
for (const d of [...REALM_BOSSES, FINAL_BOSS]) enemies[d.id] = { name: d.name, ...pick(d, ['hp', 'speed', 'dmg', 'xp']) };

// class nhân vật import cả engine nên đọc thẳng từ file: price và base viết trên một dòng
const chars = {};
const dir = new URL('game/characters/', scripts);
for (const f of readdirSync(dir).filter((f) => f.endsWith('.ts') && f !== 'Character.ts')) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    const id = /readonly id = '(\w+)'/.exec(src), name = /readonly name = '([^']+)'/.exec(src);
    const price = /readonly price = ([\d.]+)/.exec(src), base = /readonly base: PlayerStats = (\{[^}]+\})/.exec(src);
    if (!id || !price || !base) throw new Error('không đọc được chỉ số trong ' + f);
    chars[id[1]] = { name: name ? name[1] : id[1], price: Number(price[1]), ...new Function('return ' + base[1])() };
}

const beasts = {};
for (const b of BEASTS) beasts[b.id] = { name: b.name, price: b.price, ...pick(b.atk, ['cd', 'dmg', 'r', 'n', 'range']) };

const tongMon = {};
for (const t of TONG_MON) tongMon[t.id] = { name: t.name, cost: t.cost, max: t.max };

writeFileSync(new URL('server/src/game-defaults.json', root), JSON.stringify({ balance, enemies, chars, beasts, tongMon }, null, 1) + '\n');
