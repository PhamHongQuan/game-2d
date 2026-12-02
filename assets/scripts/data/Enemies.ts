export interface EnemyDef {
    id: string;
    name: string;
    shape: string; // kiểu vẽ trong Art.enemy
    hp: number;
    speed: number;
    dmg: number;
    radius: number;
    xp: number;
    c1: string;
    c2: string;
    minTime: number; // giây bắt đầu xuất hiện
    maxTime?: number;
    weight: number;
    ranged?: boolean;
    flying?: boolean; // bay qua cây / đá / tượng
    sprite?: string; // tên trong atlas pixel
    size?: number; // kích thước hiển thị (px)
    facesLeft?: boolean; // sprite gốc quay mặt sang trái
    tint?: string; // nhuộm màu sprite (dùng chung hình nhưng khác loài)
    bossKind?: 'beast' | 'blood' | 'heart'; // kiểu chiêu của Yêu Vương
    desc?: string; // mô tả trong Đồ Giám
}

export const ENEMIES: EnemyDef[] = [
    { id: 'lang', desc: 'Sói yêu đầu đàn của rừng núi, chạy nhanh, thường kéo đến theo bầy.', name: 'Yêu Lang', shape: 'wolf', hp: 14, speed: 92, dmg: 7, radius: 16, xp: 1, c1: '#7d8794', c2: '#4a515c', minTime: 0, maxTime: 420, weight: 10, sprite: 'mon_lang', size: 64 },
    { id: 'doi', desc: 'Dơi hút máu bay lượn, bay qua cây và sông. Yếu nhưng rất nhanh.', name: 'Huyết Bức', shape: 'bat', hp: 7, speed: 135, dmg: 5, radius: 12, xp: 1, c1: '#8a1f3a', c2: '#4a0f22', minTime: 25, weight: 6, sprite: 'mon_doi', size: 48, flying: true },
    { id: 'thi', desc: 'Xác chết luyện thành, da cứng máu dày, đi chậm nhưng cắn rất đau.', name: 'Cương Thi', shape: 'ghoul', hp: 38, speed: 52, dmg: 12, radius: 18, xp: 3, c1: '#3a3f7a', c2: '#d9a93a', minTime: 60, weight: 5, sprite: 'mon_thi', size: 64 },
    { id: 'hon', desc: 'Oan hồn lơ lửng, giữ khoảng cách và bắn âm khí từ xa.', name: 'Âm Hồn', shape: 'ghost', hp: 24, speed: 70, dmg: 9, radius: 15, xp: 2, c1: '#c9b8ff', c2: '#6fb6ff', minTime: 100, weight: 3, ranged: true, sprite: 'mon_hon', size: 64, flying: true },
    { id: 'thach', desc: 'Đá núi hấp thụ linh khí ngàn năm hoá yêu. Cực trâu, đi chậm.', name: 'Thạch Yêu', shape: 'golem', hp: 140, speed: 40, dmg: 18, radius: 26, xp: 8, c1: '#6e665c', c2: '#9a9184', minTime: 270, weight: 1.5, sprite: 'mon_thach', size: 80 },
    { id: 'lang2', desc: 'Rắn độc khát máu, thay chỗ Yêu Lang ở giai đoạn sau. Nhanh và mạnh.', name: 'Huyết Xà', shape: 'wolf', hp: 40, speed: 120, dmg: 14, radius: 18, xp: 4, c1: '#8a3a2a', c2: '#3a1810', minTime: 360, weight: 6, sprite: 'mon_lang2', size: 64 },
];

export const BOSS: EnemyDef = {
    id: 'boss', name: 'Thiên Cẩu Yêu Vương', shape: 'tiger', hp: 900, speed: 78, dmg: 18, radius: 40, xp: 80,
    c1: '#5ad1ff', c2: '#123a4a', minTime: 0, weight: 0, sprite: 'mon_boss', size: 164, flying: true, bossKind: 'beast',
    desc: 'Yêu vương cai quản vạn yêu. Lao thẳng vào người và phun vòng yêu cầu.',
};

/** Yêu Vương thứ 2 trở đi xen kẽ: nhanh hơn, bắn xoắn ốc, gọi Huyết Bức hộ giá */
export const BOSS2: EnemyDef = {
    id: 'boss2', name: 'Huyết Nhãn Ma Vương', shape: 'tiger', hp: 1500, speed: 92, dmg: 22, radius: 42, xp: 140,
    c1: '#ff4a5a', c2: '#4a0f18', minTime: 0, weight: 0, sprite: 'mon_boss2', size: 150, flying: true, bossKind: 'blood',
    desc: 'Ma vương một mắt sinh ra từ huyết trì, uống máu vạn yêu. Bắn huyết châu xoắn ốc và triệu hồi Huyết Bức.',
};

/** Trùm cuối: xuất hiện sau Cửu Trọng Thiên Kiếp (khi đã lên Độ Kiếp) */
export const FINAL_BOSS: EnemyDef = {
    id: 'tam_ma', name: 'Tâm Ma · Kiếp Ma Thiên Tôn', shape: 'tiger', hp: 9000, speed: 86, dmg: 30, radius: 50, xp: 0,
    c1: '#ff5a4a', c2: '#2a0a0a', minTime: 0, weight: 0, sprite: 'mon_tamma', size: 288, flying: true, bossKind: 'heart',
    desc: 'Tâm ma của chính người tu đạo, hiện hình lúc độ kiếp thành một quỷ tướng song đao khổng lồ. Gọi thiên lôi, bắn ma châu và phân thân. Trảm được nó mới phi thăng.',
};

export const ALL_BOSSES: EnemyDef[] = [BOSS, BOSS2, FINAL_BOSS];

export function findEnemyDef(id: string): EnemyDef | null {
    for (const d of ENEMIES) if (d.id === id) return d;
    for (const d of ALL_BOSSES) if (d.id === id) return d;
    return null;
}
