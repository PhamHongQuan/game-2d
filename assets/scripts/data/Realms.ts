export interface Realm {
    name: string;
    c1: string; // màu chính của aura
    c2: string; // màu phụ
    desc: string;
}

/** hệ hình ảnh aura / đột phá; Kiếm Tu dùng bộ gốc aura_ / breakthrough_ */
export type AuraStyle = 'kiem' | 'phu' | 'ma';

export function auraStyleOf(charId: string): AuraStyle {
    return charId === 'phu_tu' ? 'phu' : charId === 'ma_tu' ? 'ma' : 'kiem';
}

/**
 * Cảnh giới của Kiếm Tu — mỗi cảnh giới có aura riêng (xem game/Aura.ts).
 * Phù Tu và Ma Tu dùng cùng 9 cảnh giới chuẩn; khác màu, aura và danh hiệu riêng trong mô tả.
 */
export const REALMS: Realm[] = [
    { name: 'Luyện Khí', c1: '#9fd8ff', c2: '#ffffff', desc: 'Dẫn linh khí nhập thể' },
    { name: 'Trúc Cơ', c1: '#6fe39a', c2: '#d6ffe4', desc: 'Đắp nền đạo cơ, linh lực hoá lỏng' },
    { name: 'Kim Đan', c1: '#ffcf4a', c2: '#fff4c2', desc: 'Kim đan thành hình trong đan điền' },
    { name: 'Nguyên Anh', c1: '#b98bff', c2: '#f0e0ff', desc: 'Phá đan thành anh, nguyên thần xuất khiếu' },
    { name: 'Hóa Thần', c1: '#ff7a45', c2: '#ffd2a8', desc: 'Nguyên anh hóa thần, cảm ngộ thiên địa' },
    { name: 'Luyện Hư', c1: '#4fc3ff', c2: '#c9f0ff', desc: 'Luyện thần hoàn hư' },
    { name: 'Hợp Thể', c1: '#ff5aa8', c2: '#ffd0ea', desc: 'Thân thần hợp nhất' },
    { name: 'Đại Thừa', c1: '#f4f4ff', c2: '#ffe28a', desc: 'Đạo pháp đại thành' },
    { name: 'Độ Kiếp', c1: '#fff07a', c2: '#a8d8ff', desc: 'Đối mặt thiên kiếp, phi thăng tiên giới' },
];

/** Cảnh giới của Phù Tu — cùng 9 bậc chuẩn, danh hiệu phù đạo ghi trong mô tả */
export const PHU_REALMS: Realm[] = [
    { name: 'Luyện Khí', c1: '#ffe9b0', c2: '#fff8dd', desc: 'Phù Đồ: nét bút đầu tiên, dẫn linh khí vào giấy phù' },
    { name: 'Trúc Cơ', c1: '#ffd27a', c2: '#fff0c8', desc: 'Phù Sĩ: phù lục ứng nghiệm, họa bùa trừ tà' },
    { name: 'Kim Đan', c1: '#ffb050', c2: '#ffe0b0', desc: 'Phù Sư: tinh thông phù pháp, hiệu lệnh ngũ hành' },
    { name: 'Nguyên Anh', c1: '#8fd3ff', c2: '#dcf3ff', desc: 'Phù Linh: phù sinh linh tính, triệu thần sai quỷ' },
    { name: 'Hóa Thần', c1: '#6fe39a', c2: '#d8ffe8', desc: 'Phù Tông: một tông phù đạo, trấn giữ một phương' },
    { name: 'Luyện Hư', c1: '#ff8a4a', c2: '#ffd2b0', desc: 'Phù Quân: phù quân xuất thế, ngũ hành quy nhất' },
    { name: 'Hợp Thể', c1: '#c98bff', c2: '#f0e0ff', desc: 'Phù Tôn: phù tôn chấn nhiếp, vạn phù triều bái' },
    { name: 'Đại Thừa', c1: '#fff2b8', c2: '#ffcf4a', desc: 'Phù Đế: phù đế giáng thế, một lá phù định càn khôn' },
    { name: 'Độ Kiếp', c1: '#fff2b8', c2: '#7ec8f0', desc: 'Phù Tiên: độ kiếp phi thăng, một nét bút mở tiên môn' },
];

/** Cảnh giới của Ma Tu — cùng 9 bậc chuẩn, danh hiệu ma đạo ghi trong mô tả */
export const MA_REALMS: Realm[] = [
    { name: 'Luyện Khí', c1: '#a03050', c2: '#e0a0c0', desc: 'Ma Khí: ma khí nhập thể, tâm trí vẩn đục' },
    { name: 'Trúc Cơ', c1: '#b83a5a', c2: '#f0b8cc', desc: 'Ma Cơ: đắp nền ma cơ, sát niệm hóa thành sức mạnh' },
    { name: 'Kim Đan', c1: '#cc3355', c2: '#ffc2d0', desc: 'Ma Đan: ma đan kết trong đan điền, huyết khí cuồn cuộn' },
    { name: 'Nguyên Anh', c1: '#9a40c0', c2: '#e8c8ff', desc: 'Ma Anh: ma anh thành hình, nguyên thần nhiễm ma' },
    { name: 'Hóa Thần', c1: '#7a2ad0', c2: '#d8b0ff', desc: 'Hóa Ma: thân hóa thành ma, bước sâu vào ma đạo' },
    { name: 'Luyện Hư', c1: '#cc2244', c2: '#ffb0b8', desc: 'Ma Quân: một phương ma quân, hiệu lệnh oán hồn' },
    { name: 'Hợp Thể', c1: '#e0392e', c2: '#ffd0a0', desc: 'Ma Tôn: ma tôn chấn động, vạn ma quy phục' },
    { name: 'Đại Thừa', c1: '#ff4a4a', c2: '#ffe0a0', desc: 'Ma Đế: ma đế giáng thế, thôn phệ thiên địa' },
    { name: 'Độ Kiếp', c1: '#d8483a', c2: '#c8a0f0', desc: 'Ma Thần: độ kiếp thành ma thần, vạn giới run sợ' },
];

export const STAGES = ['Sơ Kỳ', 'Trung Kỳ', 'Hậu Kỳ', 'Đỉnh Phong', 'Đại Viên Mãn'];
export const LEVELS_PER_REALM = 5;

export function realmOfLevel(lv: number, realms: Realm[] = REALMS): number {
    return Math.min(realms.length - 1, Math.floor((lv - 1) / LEVELS_PER_REALM));
}

export function stageOfLevel(lv: number): number {
    return Math.min(STAGES.length - 1, Math.max(0, lv - 1) % LEVELS_PER_REALM);
}

/** cấp cao nhất của một hệ cảnh giới */
export function maxLevelOf(realms: Realm[] = REALMS): number {
    return realms.length * LEVELS_PER_REALM;
}

/**
 * Quy đổi cảnh giới về thang 0..8 dùng chung cho cả 3 hệ.
 * Cả 3 hệ đều có 9 cảnh giới nên quy đổi trực tiếp.
 */
export function realmPower(realm: number, realms: Realm[] = REALMS): number {
    return realms.length > 1 ? realm / (realms.length - 1) * (REALMS.length - 1) : 0;
}

/**
 * Tu vi (xp) cần để lên cấp tiếp theo.
 * Cấp Đại Viên Mãn (cấp cuối mỗi cảnh giới) là "bình cảnh": cần gấp 1.8 lần để đột phá.
 */
export function xpForLevel(lv: number): number {
    // từ cấp 10 trở đi tu luyện chậm dần (x1 -> x1.7 ở cấp 20)
    const mid = 1 + 0.7 * Math.max(0, Math.min(1, (lv - 10) / 10));
    const base = (6 + 5 * lv + 0.8 * Math.pow(lv, 2.2)) * mid;
    const bottleneck = lv % LEVELS_PER_REALM === 0 ? 1.8 : 1;
    return Math.floor(base * bottleneck);
}

/** cấp hiện tại có đang ở bình cảnh (sắp đột phá) không */
export function isBottleneck(lv: number, realms: Realm[] = REALMS): boolean {
    return lv % LEVELS_PER_REALM === 0 && realmOfLevel(lv, realms) < realms.length - 1;
}
