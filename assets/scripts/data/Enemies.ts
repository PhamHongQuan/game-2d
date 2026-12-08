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
    id: 'boss', name: 'Xích Diện Ma Vương', shape: 'tiger', hp: 900, speed: 78, dmg: 18, radius: 40, xp: 80,
    c1: '#ff9a4a', c2: '#4a2a12', minTime: 0, weight: 0, sprite: 'boss_balrog', size: 300, flying: true, bossKind: 'beast', realm: 0,
    desc: 'Ma vương da đỏ như máu khô, sừng cong như lưỡi hái, cao bằng ba người. Bước tới đâu đất nứt tới đó. Phun vòng hoả châu toả khắp bốn phía, rồi dựng vòng lửa vây quanh kẻ địch, chỉ giữa vòng là an toàn.',
};

/** Yêu Vương cảnh Trúc Cơ: nhanh hơn, bắn xoắn ốc, gọi Huyết Bức hộ giá */
export const BOSS2: EnemyDef = {
    id: 'boss2', name: 'Hồng Long Ma Vương', shape: 'tiger', hp: 1500, speed: 92, dmg: 22, radius: 42, xp: 140,
    c1: '#ff6a9a', c2: '#4a0f2a', minTime: 0, weight: 0, sprite: 'boss_red_dragon', size: 240, flying: true, bossKind: 'blood', realm: 1,
    desc: 'Ác long vảy đỏ thẫm, cánh như hai lá cờ máu, ngủ trên đầm máu. Phun lửa hình nón trước mặt và gọi thiên hoả rơi xuống chỗ kẻ địch đang đứng.',
};

/** Trùm cuối: xuất hiện sau Cửu Trọng Thiên Kiếp (khi đã lên Độ Kiếp) */
export const FINAL_BOSS: EnemyDef = {
    id: 'tam_ma', name: 'Kiếp Ma Thiên Tôn', shape: 'tiger', hp: 9000, speed: 86, dmg: 30, radius: 50, xp: 0,
    c1: '#ff5a4a', c2: '#2a0a0a', minTime: 0, weight: 0, sprite: 'mon_tamma', size: 288, flying: true, bossKind: 'heart',
    desc: 'Tâm ma của chính người tu đạo, hiện hình lúc độ kiếp thành một quỷ tướng song đao khổng lồ. Ba giai đoạn: song đao trảm, thiên lôi, phân thân, Ma Vực thu hồn, thuấn ảnh sát và bát phương đao vực. Trảm được nó mới phi thăng.',
};

/** Mỗi cảnh giới một Yêu Vương riêng, hình có hoạt ảnh đi 4 hướng từ art/boss. */
const REALM_BOSS = (d: Omit<EnemyDef, 'minTime' | 'weight' | 'flying'>): EnemyDef =>
    ({ minTime: 0, weight: 0, flying: true, size: 192, ...d });

export const REALM_BOSSES: EnemyDef[] = [
    BOSS,
    BOSS2,
    REALM_BOSS({ id: 'boss_kim', name: 'Hắc Ám Tử Thần', shape: 'tiger', hp: 2200, speed: 80, dmg: 24, radius: 42, xp: 180,
        c1: '#8a8aa8', c2: '#14141e', sprite: 'boss_black_death', size: 256, bossKind: 'beast', realm: 2,
        desc: 'Tử thần áo đen tay cầm lưỡi hái, dưới mũ trùm không có mặt, chỉ có bóng tối. Quét lưỡi hái hình quạt, rồi tan vào khói, hiện ra cạnh kẻ địch và lao tới gặt hồn.' }),
    REALM_BOSS({ id: 'boss_tuho', name: 'Bạch Cốt Ma Tôn', shape: 'tiger', hp: 2800, speed: 90, dmg: 26, radius: 40, xp: 220,
        c1: '#e05a5a', c2: '#3a0e0e', sprite: 'boss_high_lich', size: 256, bossKind: 'blood', realm: 3,
        desc: 'Ma tôn chỉ còn bộ xương, đầu đội vương miện, áo choàng nhuốm máu, luyện hồn người làm pháp khí. Gọi Cương Thi đội đất chui lên vây quanh và bắn huyết châu xoắn ốc.' }),
    REALM_BOSS({ id: 'boss_lan', name: 'Ngưu Ma Vương', shape: 'tiger', hp: 3500, speed: 84, dmg: 30, radius: 44, xp: 280,
        c1: '#4a6ad0', c2: '#141e3a', sprite: 'boss_mino_king', size: 256, bossKind: 'beast', realm: 4,
        desc: 'Ngưu ma sừng trắng, da xanh như sắt nguội, khoác giáp vương giả, to như núi. Dậm chân làm rung chuyển cả vùng quanh mình, và húc ba lần liên tiếp, mỗi lần ngắm lại.' }),
    REALM_BOSS({ id: 'boss_bang', name: 'Vạn Xà Ma Vương', shape: 'tiger', hp: 4300, speed: 96, dmg: 34, radius: 42, xp: 340,
        c1: '#3a8ad0', c2: '#0e1e3a', sprite: 'boss_king_cobra', size: 240, bossKind: 'blood', realm: 5,
        desc: 'Mãng xà chúa vảy lam, bành mang như chiếc ô, một hơi độc giết cả đội tu sĩ. Phun độc thành vũng trên mặt đất và bắn ba loạt độc nha thẳng vào người.' }),
    REALM_BOSS({ id: 'boss_long', name: 'Song Đầu Thanh Giao', shape: 'tiger', hp: 5300, speed: 88, dmg: 38, radius: 46, xp: 420,
        c1: '#3a7ad0', c2: '#0a1a3a', sprite: 'boss_twin_head_dragon', size: 284, bossKind: 'beast', realm: 6,
        desc: 'Giao long hai đầu ma hoá, sải cánh che kín trời, nuốt linh khí của cả tu sĩ Hợp Thể. Hai đầu xoay vòng phun châu theo bốn tay xoắn, và chém sóng nước hình chữ thập rồi chữ X.' }),
    REALM_BOSS({ id: 'boss_phuong', name: 'Cốt Long Đại Thừa', shape: 'tiger', hp: 6500, speed: 100, dmg: 44, radius: 42, xp: 500,
        c1: '#5a9ad0', c2: '#1a2a4a', sprite: 'boss_bone_dragon', size: 244, bossKind: 'blood', realm: 7,
        desc: 'Cự long chết từ thượng cổ, xác khô vẫn còn mang đạo pháp đại thành. Gai xương trồi lên thành ba hàng về phía kẻ địch, và mở xoáy tử khí hút người lại gần rồi nổ vòng cốt châu.' }),
    REALM_BOSS({ id: 'boss_thien_loi', name: 'Lôi Hống Ma Tôn', shape: 'tiger', hp: 7800, speed: 96, dmg: 48, radius: 44, xp: 600,
        c1: '#b08cff', c2: '#1e1438', sprite: 'boss_loi_hong', size: 256, bossKind: 'beast', realm: 8,
        desc: 'Ma tôn mang tàn lôi của Cửu Trọng Thiên Kiếp, thân quấn tia sét tím. Bắt liên hoàn ba đạo thiên lôi theo người chơi, rồi bủa một vòng lôi quanh mình chỉ chừa vài khe hở để né.' }),
];

export const ALL_BOSSES: EnemyDef[] = [...REALM_BOSSES, FINAL_BOSS];

/**
 * Yêu Vương canh cảnh giới thứ realm của một hệ có realmCount cảnh giới.
 * Cảnh giới cuối luôn do Lôi Hống canh cửa thiên kiếp, nên hệ ít cảnh giới hơn sẽ bỏ qua Yêu Vương thừa.
 */
export function realmBossIndex(realmCount: number, realm: number): number {
    const last = REALM_BOSSES.length - 1;
    return realm >= realmCount - 1 ? last : Math.min(Math.max(0, realm), last - 1);
}

export function findEnemyDef(id: string): EnemyDef | null {
    for (const d of ENEMIES) if (d.id === id) return d;
    for (const d of ALL_BOSSES) if (d.id === id) return d;
    return null;
}

/** mỗi Yêu Vương có 2 chiêu riêng, dùng luân phiên; không con nào trùng chiêu con nào */
export const BOSS_SKILLS: { [id: string]: string[] } = {
    boss: ['fireRing', 'hellCircle'],
    boss2: ['breath', 'meteor'],
    boss_kim: ['scythe', 'shadowStep'],
    boss_tuho: ['raiseDead', 'soulSpiral'],
    boss_lan: ['stomp', 'charge3'],
    boss_bang: ['venom', 'fangs'],
    boss_long: ['twinSpin', 'tideCross'],
    boss_phuong: ['boneSpikes', 'soulVortex'],
    boss_thien_loi: ['thunderChain', 'thunderRing'],
};
export const BOSS_SKILL_NAME: { [k: string]: string } = {
    fireRing: 'Hoả Châu Hoàn', hellCircle: 'Hoả Ngục Trận',
    breath: 'Long Viêm Thổ Tức', meteor: 'Thiên Hoả Lưu Tinh',
    scythe: 'Tử Liêm Hoành Tảo', shadowStep: 'Quỷ Ảnh Thuấn Bộ',
    raiseDead: 'Cốt Binh Phục Sinh', soulSpiral: 'Huyết Hồn Xoáy',
    stomp: 'Chấn Thiên Đạp Địa', charge3: 'Cuồng Ngưu Tam Xung',
    venom: 'Vạn Độc Phún Vụ', fangs: 'Độc Nha Liên Xạ',
    twinSpin: 'Song Long Hồi Toàn', tideCross: 'Thuỷ Long Thập Tự',
    boneSpikes: 'Cốt Thứ Liên Hoàn', soulVortex: 'Tử Khí Hấp Hồn',
    thunderChain: 'Thiên Lôi Liên Hoàn', thunderRing: 'Lôi Vòng Phong Toả',
};
