import { Save } from '../core/Save';
import type { PlayerStats } from '../game/Types';

/** linh thú bán ở Vạn Thú Các: mua một lần, nhân vật nào cũng mang được, mỗi nhân vật mang một con */
export interface BeastDef {
    id: string;
    name: string;
    price: number;
    /** màu nhận diện: hào quang trong cảnh Tuyệt Kỹ, chữ tên */
    color: string;
    desc: string;
    apply: (s: PlayerStats) => void;
    /** đòn đánh thường trong trận: tên, hồi chiêu giây, sát thương gốc, bán kính nổ, số mục tiêu,
     *  tầm tìm mục tiêu tính từ người, melee là lao tới cắn còn lại bắn từ xa, tiếng lúc ra đòn và lúc trúng */
    atk: { name: string; cd: number; dmg: number; r: number; n: number; range: number; melee: boolean; cast: string; hit: string };
}

export const BEASTS: BeastDef[] = [
    { id: 'thanh_long', name: 'Thanh Long', price: 0, color: '#4fd8a0', desc: 'Hồi chiêu nhanh hơn 8%', apply: (s) => { s.cdMult *= 0.92; }, atk: { name: 'Long Lôi', cd: 1.6, dmg: 8, r: 0, n: 3, range: 420, melee: false, cast: '', hit: 'lightning' } },
    { id: 'bach_ho', name: 'Bạch Hổ', price: 0, color: '#e8eef8', desc: '+6% bạo kích', apply: (s) => { s.crit += 0.06; }, atk: { name: 'Hổ Trảo', cd: 1.4, dmg: 16, r: 55, n: 1, range: 260, melee: true, cast: '', hit: 'ma_trao' } },
    { id: 'chu_tuoc', name: 'Chu Tước', price: 0, color: '#ff6a3a', desc: '+10% phạm vi chiêu', apply: (s) => { s.areaMult *= 1.1; }, atk: { name: 'Tước Hỏa', cd: 1.8, dmg: 9, r: 80, n: 1, range: 460, melee: false, cast: 'ma_viem', hit: 'phu_hoa' } },
    { id: 'huyen_vu', name: 'Huyền Vũ', price: 0, color: '#5a8fd8', desc: '+2 giáp, +8% sinh lực', apply: (s) => { s.armor += 2; s.maxHp *= 1.08; }, atk: { name: 'Vũ Thủy', cd: 2.2, dmg: 12, r: 85, n: 1, range: 220, melee: true, cast: '', hit: 'phu_ult_thuy' } },
    { id: 'ky_lan', name: 'Kỳ Lân', price: 0, color: '#ffd76a', desc: '+10% tu vi, +20% tầm hút vật phẩm', apply: (s) => { s.xpMult *= 1.1; s.pickup *= 1.2; }, atk: { name: 'Lân Quang', cd: 1.5, dmg: 11, r: 55, n: 1, range: 400, melee: false, cast: 'orb', hit: 'phu_kim_quang' } },
];

export function ownsBeast(id: string): boolean {
    return Save.data.beasts.indexOf(id) >= 0;
}

/** linh thú nhân vật đang mang, null nếu chưa mang hoặc chưa mua */
export function beastOf(charId: string): BeastDef | null {
    const id = Save.data.beastBy[charId];
    if (!id || !ownsBeast(id)) return null;
    return BEASTS.find(b => b.id === id) || null;
}
