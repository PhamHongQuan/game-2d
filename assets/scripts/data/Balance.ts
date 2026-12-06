/**
 * Toàn bộ thông số cân bằng độ khó — chỉnh ở đây, không cần sửa logic.
 * (t = số giây đã sống sót)
 */
export const BALANCE = {
    // --- người chơi ---
    iframe: 0.5, // giây bất tử sau khi trúng đòn
    contactCd: 0.8, // mỗi con quái chỉ cắn lại sau ngần này giây
    realmHp: 0.15, // +15% sinh lực mỗi cảnh giới
    realmDmg: 0.15, // +15% sát thương mỗi cảnh giới
    // --- quái ---
    hpPerMin: 0.18, // máu quái tăng tuyến tính theo phút
    hpQuadDiv: 420, // + (t / hpQuadDiv)^2 * hpQuadMul
    hpQuadMul: 1.0,
    dmgPer150s: 0.3, // sát thương quái tăng mỗi 150 giây
    spawnStart: 1.1, // giây giữa các đợt sinh quái lúc đầu
    spawnMin: 0.2,
    lifePrice: 150, // giá Hồi Sinh Đan (thêm 1 mạng) mua trước mỗi ván
    spawnMul: 0.85, // hệ số mật độ quái (sinh thường + thú triều); 0.85 = bớt 15%
    spawnRamp: 300, // sau ngần này giây thì nhịp sinh quái đạt tối đa
    groupEvery: 100, // cứ mỗi ngần này giây, mỗi đợt thêm 1 con
    eliteEvery: 50,
    tideEvery: 120,
    bossEvery: 45, // khoảng cách tối thiểu giữa hai Yêu Vương
    bossHpMult: 3, // máu Yêu Vương theo cảnh giới (nhân thêm vào máu gốc)
    bossDash: 3.0, // tốc độ lao (x tốc độ thường)
    bossDashCd: 6,
    bossShootCd: 4.5,
    bossOrbs: 10, // số đạn mỗi vòng (+2 sau mỗi Yêu Vương bị trảm)
    bossOrbDmg: 0.5,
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
    coinDecayKills: 2000, // tỉ lệ rơi giảm dần theo số quái đã diệt
    // --- tu vi ---
    // --- hiển thị ---
    viewZoom: 1.0, // phóng to thế giới (1.5 = pixel gốc x3, 2 = x4). Chỉ đổi hình, không đổi luật chơi
    xpTimeScale: 900, // tu vi mỗi con quái tăng (1 + t / xpTimeScale)
};
