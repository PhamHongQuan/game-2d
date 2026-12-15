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
}

export const BEASTS: BeastDef[] = [
    { id: 'thanh_long', name: 'Thanh Long', price: 0, color: '#4fd8a0', desc: 'Hồi chiêu nhanh hơn 8%', apply: (s) => { s.cdMult *= 0.92; } },
    { id: 'bach_ho', name: 'Bạch Hổ', price: 0, color: '#e8eef8', desc: '+6% bạo kích', apply: (s) => { s.crit += 0.06; } },
    { id: 'chu_tuoc', name: 'Chu Tước', price: 0, color: '#ff6a3a', desc: '+10% phạm vi chiêu', apply: (s) => { s.areaMult *= 1.1; } },
    { id: 'huyen_vu', name: 'Huyền Vũ', price: 0, color: '#5a8fd8', desc: '+2 giáp, +8% sinh lực', apply: (s) => { s.armor += 2; s.maxHp *= 1.08; } },
    { id: 'ky_lan', name: 'Kỳ Lân', price: 0, color: '#ffd76a', desc: '+10% tu vi, +20% tầm hút vật phẩm', apply: (s) => { s.xpMult *= 1.1; s.pickup *= 1.2; } },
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
