import { sys } from 'cc';
import { Net } from '../core/Net';
import { BALANCE, TONG_MON } from './Balance';
import { ENEMIES, REALM_BOSSES, FINAL_BOSS } from './Enemies';
import { BEASTS } from './Beasts';
import { CHARACTERS } from './Characters';

/** số chỉnh từ trang admin: nhóm → id → trường → giá trị. Mặc định nằm trong code, server chỉ giữ phần sửa */
type Overrides = { [group: string]: { [id: string]: { [field: string]: number } } };
type Nums = { [k: string]: unknown };

const KEY = 'tutien_cfg';
/** giá trị gốc của mọi ô đã ghi đè, để bỏ ghi đè thì trả về đúng mặc định */
const orig = new Map<string, { o: Nums; k: string; v: number }>();

function target(group: string, id: string, field: string): Nums | null {
    switch (group) {
        case 'balance': return field === 'v' ? BALANCE as unknown as Nums : null;
        case 'enemies': return ([...ENEMIES, ...REALM_BOSSES, FINAL_BOSS].find(d => d.id === id) as unknown as Nums) || null;
        case 'chars': {
            const c = CHARACTERS.find(c => c.id === id);
            return !c ? null : (field === 'price' ? c as unknown as Nums : c.base as unknown as Nums);
        }
        case 'beasts': {
            const b = BEASTS.find(b => b.id === id);
            return !b ? null : (field === 'price' ? b as unknown as Nums : b.atk as unknown as Nums);
        }
        case 'tongMon': return (TONG_MON.find(t => t.id === id) as unknown as Nums) || null;
    }
    return null;
}

function apply(ov: Overrides) {
    for (const r of orig.values()) r.o[r.k] = r.v;
    for (const group in ov) for (const id in ov[group]) for (const field in ov[group][id]) {
        const v = ov[group][id][field], o = target(group, id, field), k = group === 'balance' ? id : field;
        if (!o || typeof o[k] !== 'number' || typeof v !== 'number' || !isFinite(v)) continue;
        const key = group + '.' + id + '.' + field;
        if (!orig.has(key)) orig.set(key, { o, k, v: o[k] as number });
        o[k] = v;
    }
}

/** áp bản đã lưu trên máy ngay, rồi tải bản mới; mất mạng thì chơi bằng bản cũ hoặc mặc định */
export function loadTuning(): void {
    try { const s = sys.localStorage.getItem(KEY); if (s) apply(JSON.parse(s) as Overrides); } catch (e) { /* bản lưu hỏng thì bỏ qua */ }
    Net.req<Overrides>('GET', '/config').then(r => {
        if (!r.ok || !r.data || typeof r.data !== 'object') return;
        apply(r.data);
        sys.localStorage.setItem(KEY, JSON.stringify(r.data));
    });
}
