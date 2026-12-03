import type { PlayerStats } from '../game/Types';

export interface CharacterDef {
    id: string;
    name: string;
    title: string;
    desc: string;
    build: string;
    price: number;
    available: boolean; // false = đang phát triển
    robe: string;
    robe2: string;
    hair: string;
    accent: string;
    weapon: 'sword' | 'talisman';
    base: PlayerStats;
    bars: number[]; // Sinh lực, Tốc độ, Công kích, Phòng ngự (0..1) để hiển thị
    startSkills: string[]; // [đánh thường] luôn có; chiêu khác mở khi lên cấp
    basicName: string;
    skillName: string;
}

export const CHARACTERS: CharacterDef[] = [
    {
        id: 'kiem_tu',
        name: 'Lý Kiếm Phong',
        title: 'Kiếm Tu · Thanh Vân Kiếm Tông',
        desc: 'Thiếu niên kiếm tu, thân pháp cân bằng, lấy kiếm ngự địch. Càng tu luyện, kiếm trận càng dày đặc.',
        build: 'Hướng build: Phi kiếm số lượng · Kiếm trận cận chiến · Lôi kiếm bạo kích',
        price: 0,
        available: true,
        robe: '#e9eef5', robe2: '#5b8fd6', hair: '#1b1b2a', accent: '#f0c75e',
        weapon: 'sword',
        base: { maxHp: 120, speed: 190, armor: 1, dmgMult: 1, cdMult: 1, areaMult: 1, xpMult: 1, regen: 0.3, pickup: 70, crit: 0.05, projBonus: 0 },
        bars: [0.65, 0.6, 0.7, 0.5],
        startSkills: ['phi_kiem'],
        basicName: 'Phi Kiếm',
        skillName: 'Kiếm Khí Trảm',
    },
    {
        id: 'phu_tu',
        name: 'Tô Linh Nhi',
        title: 'Phù Tu · Ngũ Hành Phù Tông',
        desc: 'Thiếu nữ tinh thông phù lục ngũ hành. Thân thể yếu nhưng pháp thuật diện rộng cực mạnh.',
        build: 'Hướng build: Hoả phù thiêu đốt · Băng phù khống chế · Lôi phù dây chuyền',
        price: 3000,
        available: false,
        robe: '#f3d9e4', robe2: '#d64b6a', hair: '#2b1a24', accent: '#ffd36b',
        weapon: 'talisman',
        base: { maxHp: 85, speed: 205, armor: 0, dmgMult: 1.2, cdMult: 1, areaMult: 1.1, xpMult: 1, regen: 0.2, pickup: 80, crit: 0.05, projBonus: 0 },
        bars: [0.4, 0.7, 0.85, 0.3],
        startSkills: [],
        basicName: 'Hoả Phù',
        skillName: 'Băng Phong Phù',
    },
];

export function getCharacter(id: string): CharacterDef {
    for (const c of CHARACTERS) if (c.id === id) return c;
    return CHARACTERS[0];
}
