import type { PlayerStats } from '../Types';
import { Character } from './Character';

/** Phù tu: mới có dữ liệu cho màn chọn nhân vật, bộ chiêu và hook riêng sẽ thêm khi mở khoá */
export class PhuTu extends Character {
    readonly id = 'phu_tu';
    readonly name = 'Tô Linh Nhi';
    readonly title = 'Phù tu Ngũ Hành Phù Tông';
    readonly desc = 'Thiếu nữ tinh thông phù lục ngũ hành. Thân thể yếu nhưng pháp thuật diện rộng cực mạnh.';
    readonly build = 'Hướng build: hoả phù thiêu đốt, băng phù khống chế, lôi phù dây chuyền';
    readonly price = 3000;
    readonly available = false;
    readonly robe = '#f3d9e4';
    readonly robe2 = '#d64b6a';
    readonly hair = '#2b1a24';
    readonly accent = '#ffd36b';
    readonly weapon = 'talisman';
    readonly base: PlayerStats = { maxHp: 85, speed: 205, armor: 0, dmgMult: 1.2, cdMult: 1, areaMult: 1.1, xpMult: 1, regen: 0.2, pickup: 80, crit: 0.05, projBonus: 0 };
    readonly bars = [0.4, 0.7, 0.85, 0.3];
    readonly startSkills: string[] = [];
    readonly basicName = 'Hoả Phù';
    readonly skillName = 'Băng Phong Phù';
}
