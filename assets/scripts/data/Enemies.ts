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
    realm?: number; // Yêu Vương xuất hiện ở cảnh giới này (chỉ số trong REALMS)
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
    id: 'boss', name: 'Hoả Hồ Yêu Vương', shape: 'tiger', hp: 900, speed: 78, dmg: 18, radius: 40, xp: 80,
    c1: '#ff9a4a', c2: '#4a2a12', minTime: 0, weight: 0, sprite: 'ymon_fox', size: 192, flying: true, bossKind: 'beast', realm: 0,
    desc: 'Hồ yêu lửa tu hành ngàn năm. Lao thẳng vào người và phun vòng hoả châu.',
};

/** Yêu Vương cảnh Trúc Cơ: nhanh hơn, bắn xoắn ốc, gọi Huyết Bức hộ giá */
export const BOSS2: EnemyDef = {
    id: 'boss2', name: 'Hồng Long Ma Vương', shape: 'tiger', hp: 1500, speed: 92, dmg: 22, radius: 42, xp: 140,
    c1: '#ff6a9a', c2: '#4a0f2a', minTime: 0, weight: 0, sprite: 'ymon_seahorse', size: 192, flying: true, bossKind: 'blood', realm: 1,
    desc: 'Long ma hồng sống dưới đầm máu. Bắn huyết châu xoắn ốc và triệu hồi Huyết Bức.',
};

/** Trùm cuối: xuất hiện sau Cửu Trọng Thiên Kiếp (khi đã lên Độ Kiếp) */
export const FINAL_BOSS: EnemyDef = {
    id: 'tam_ma', name: 'Tâm Ma · Kiếp Ma Thiên Tôn', shape: 'tiger', hp: 9000, speed: 86, dmg: 30, radius: 50, xp: 0,
    c1: '#ff5a4a', c2: '#2a0a0a', minTime: 0, weight: 0, sprite: 'mon_tamma', size: 288, flying: true, bossKind: 'heart',
    desc: 'Tâm ma của chính người tu đạo, hiện hình lúc độ kiếp thành một quỷ tướng song đao khổng lồ. Gọi thiên lôi, bắn ma châu và phân thân. Trảm được nó mới phi thăng.',
};

/** Mỗi cảnh giới một Yêu Vương riêng, mỗi con một hình quái từ bộ CC0. */
const REALM_BOSS = (d: Omit<EnemyDef, 'minTime' | 'weight' | 'flying' | 'size'>): EnemyDef =>
    ({ minTime: 0, weight: 0, flying: true, size: 192, ...d });

export const REALM_BOSSES: EnemyDef[] = [
    BOSS,
    BOSS2,
    REALM_BOSS({ id: 'boss_kim', name: 'Thạch Thứu Yêu Vương', shape: 'tiger', hp: 2200, speed: 80, dmg: 24, radius: 42, xp: 180,
        c1: '#c08a4a', c2: '#3a2412', sprite: 'ymon_owl', bossKind: 'beast', realm: 2,
        desc: 'Cú yêu đá núi, đôi cánh rộng che trời. Phun vòng lông vũ đá.' }),
    REALM_BOSS({ id: 'boss_tuho', name: 'Tử Tinh Yêu Vương', shape: 'tiger', hp: 2800, speed: 90, dmg: 26, radius: 40, xp: 220,
        c1: '#b070ff', c2: '#2a1a4a', sprite: 'ymon_spike', bossKind: 'blood', realm: 3,
        desc: 'Yêu tinh tím đầy gai, sinh ra từ tử tinh. Bắn huyết châu và triệu hồi Huyết Bức.' }),
    REALM_BOSS({ id: 'boss_lan', name: 'Ngưu Ma Vương', shape: 'tiger', hp: 3500, speed: 84, dmg: 30, radius: 44, xp: 280,
        c1: '#8a5a3a', c2: '#2a1a10', sprite: 'ymon_bison', bossKind: 'beast', realm: 4,
        desc: 'Trâu ma lông đen to như núi. Lao tới húc người rồi phun vòng hoả châu.' }),
    REALM_BOSS({ id: 'boss_bang', name: 'Mãng Xà Vương', shape: 'tiger', hp: 4300, speed: 96, dmg: 34, radius: 42, xp: 340,
        c1: '#6ad06a', c2: '#1a3a1a', sprite: 'ymon_cobra', bossKind: 'blood', realm: 5,
        desc: 'Mãng xà tu luyện nhiều năm, nhanh như chớp. Gọi Huyết Bức bay đến hộ giá.' }),
    REALM_BOSS({ id: 'boss_long', name: 'Thanh Long Ma Vương', shape: 'tiger', hp: 5300, speed: 88, dmg: 38, radius: 46, xp: 420,
        c1: '#3aa5a0', c2: '#0a3a3a', sprite: 'ymon_dino', bossKind: 'beast', realm: 6,
        desc: 'Thanh long ma hoá từ rồng cũ, nuốt linh khí hợp thể. Lao thẳng vào người và phun vòng ma châu.' }),
    REALM_BOSS({ id: 'boss_phuong', name: 'Thạch Long Đại Thừa', shape: 'tiger', hp: 6500, speed: 100, dmg: 44, radius: 42, xp: 500,
        c1: '#5a9ad0', c2: '#1a2a4a', sprite: 'ymon_longneck', bossKind: 'blood', realm: 7,
        desc: 'Cự long cổ đại, đạo pháp đại thành. Bắn huyết châu xoắn ốc và triệu hồi Huyết Bức.' }),
];

export const ALL_BOSSES: EnemyDef[] = [...REALM_BOSSES, FINAL_BOSS];

export function findEnemyDef(id: string): EnemyDef | null {
    for (const d of ENEMIES) if (d.id === id) return d;
    for (const d of ALL_BOSSES) if (d.id === id) return d;
    return null;
}
