/**
 * Toàn bộ thông số cân bằng độ khó — chỉnh ở đây, không cần sửa logic.
 * (t = số giây đã sống sót)
 */
import type { PlayerStats } from '../game/Types';
export const BALANCE = {
    // --- người chơi ---
    iframe: 0.5, // giây bất tử sau khi trúng đòn
    contactCd: 0.8, // mỗi con quái chỉ cắn lại sau ngần này giây
    realmHp: 0.10, // +10% sinh lực mỗi cảnh giới
    realmDmg: 0.10, // +10% sát thương mỗi cảnh giới
    // --- quái ---
    hpPerMin: 0.22, // máu quái tăng tuyến tính theo phút
    hpQuadDiv: 420, // + (t / hpQuadDiv)^2 * hpQuadMul
    hpQuadMul: 1.0,
    dmgPer150s: 0.3, // sát thương quái tăng mỗi 150 giây
    spawnStart: 1.1, // giây giữa các đợt sinh quái lúc đầu
    spawnMin: 0.2,
    lifePrice: 150, // giá Hồi Sinh Đan (thêm 1 mạng) mua trước mỗi ván
    spawnMul: 0.57, // hệ số mật độ quái (sinh thường + thú triều); 0.57 = 2/3 của mức 0.85 cũ
    // quái ít đi 1/3 nhưng mỗi con đáng giá hơn: máu, tu vi, tỉ lệ rơi đồ nhân foeQuality; Yêu Vương không đổi
    foeQuality: 1.5,
    foeDmg: 1.2, // sát thương quái thường và tinh anh
    coopHp: 0.8, // Đấu Đội: mỗi người còn đứng thêm vào, máu quái tăng ngần này lần
    coopCount: 0.2, // Đấu Đội: mỗi người còn đứng thêm vào, số quái mỗi đợt tăng ngần này lần. Tăng máu rẻ hơn tăng số con về FPS
    coopCap: 150, // Đấu Đội: tối đa quái thường cho mỗi người còn đứng
    spawnRamp: 300, // sau ngần này giây thì nhịp sinh quái đạt tối đa
    groupEvery: 100, // cứ mỗi ngần này giây, mỗi đợt thêm 1 con
    eliteEvery: 50,
    tideEvery: 120,
    bossEvery: 45, // khoảng cách tối thiểu giữa hai Yêu Vương
    bossHpMult: 2.7, // máu Yêu Vương theo cảnh giới (nhân thêm vào máu gốc)
    bossKillHp: 0.7, // mỗi Yêu Vương đã trảm, con sau thêm ngần này lần máu gốc
    bossDash: 3.0, // tốc độ lao (x tốc độ thường)
    bossDashCd: 6,
    bossShootCd: 4.5,
    bossOrbs: 10, // số đạn mỗi vòng (+2 sau mỗi Yêu Vương bị trảm)
    bossOrbDmg: 0.42,
    rangedCd: 3.4, // Âm Hồn bắn mỗi ngần này giây
    rangedSpeed: 165,
    rangedDmg: 0.7, // hệ số sát thương đạn so với cắn
    // --- Thiên Kiếp (cuối game) ---
    finalBossHp: 10, // máu Tâm Ma = máu gốc (FINAL_BOSS.hp) x hệ số này, rồi tăng theo thời gian / số Yêu Vương đã trảm
    finalBossInvuln: 2.0, // giây bất tử khi Tâm Ma chuyển giai đoạn
    tribulationAt: 1200, // từ giây này quái mạnh lên rất nhanh để ván nào cũng có hồi kết
    tribulationRamp: 240, // hệ số nhân = 1 + ((t - tribulationAt) / tribulationRamp)^2
    // --- vàng ---
    coinChance: 0.035, // tỉ lệ rơi xu lúc đầu
    coinDecayKills: 1333, // tỉ lệ rơi giảm dần theo số quái đã diệt
    // --- tu vi ---
    // --- hiển thị ---
    viewZoom: 1.0, // phóng to thế giới (1.5 = pixel gốc x3, 2 = x4). Chỉ đổi hình, không đổi luật chơi
    xpTimeScale: 900, // tu vi mỗi con quái tăng (1 + t / xpTimeScale)
};

/** Tông Môn: tu luyện vĩnh viễn bằng vàng, dùng chung mọi nhân vật */
interface TongMonDef {
    id: string;
    name: string;
    icon: string;
    desc: string; // hiệu quả mỗi cấp
    max: number;
    cost: number; // giá cấp đầu; cấp sau nhân TONG_MON_GROW
    apply?: (s: PlayerStats, lv: number) => void;
}
const TONG_MON_GROW = 1.5;
export const TU_TAI_PCT = 0.05; // Tụ Tài: +5% vàng cuối ván mỗi cấp
export const TONG_MON: TongMonDef[] = [
    { id: 'luyen_the', name: 'Luyện Thể', icon: 'icon_phap_tuong', desc: '+4% sinh lực tối đa', max: 10, cost: 60, apply: (s, lv) => { s.maxHp *= 1 + 0.04 * lv; } },
    { id: 'sat_phat', name: 'Sát Phạt', icon: 'icon_kiem_y', desc: '+3% sát thương', max: 10, cost: 60, apply: (s, lv) => { s.dmgMult *= 1 + 0.03 * lv; } },
    { id: 'ho_the', name: 'Hộ Thể', icon: 'icon_kim_cang', desc: '+1 giáp', max: 5, cost: 80, apply: (s, lv) => { s.armor += lv; } },
    { id: 'hoi_xuan', name: 'Hồi Xuân', icon: 'icon_thanh_moc', desc: '+0,2 máu hồi mỗi giây', max: 5, cost: 60, apply: (s, lv) => { s.regen += 0.2 * lv; } },
    { id: 'than_phap', name: 'Thân Pháp', icon: 'icon_truy_phong', desc: '+2% tốc độ di chuyển', max: 5, cost: 60, apply: (s, lv) => { s.speed *= 1 + 0.02 * lv; } },
    { id: 'than_thuc', name: 'Thần Thức', icon: 'icon_than_thuc', desc: '+10% tầm hút vật phẩm', max: 5, cost: 40, apply: (s, lv) => { s.pickup *= 1 + 0.1 * lv; } },
    { id: 'ngo_tinh', name: 'Ngộ Tính', icon: 'icon_ngo_tinh', desc: '+4% tu vi nhận được', max: 5, cost: 80, apply: (s, lv) => { s.xpMult *= 1 + 0.04 * lv; } },
    { id: 'tu_tai', name: 'Tụ Tài', icon: 'icon_item_gold', desc: '+5% vàng cuối ván', max: 5, cost: 100 },
];
export function tongMonCost(t: TongMonDef, lv: number): number {
    return Math.round(t.cost * Math.pow(TONG_MON_GROW, lv));
}
