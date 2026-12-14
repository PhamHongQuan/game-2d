export interface Realm {
    name: string;
    c1: string; // màu chính của aura
    c2: string; // màu phụ
    desc: string;
}

/** hệ hình ảnh aura / đột phá; Kiếm Tu dùng bộ gốc aura_ / breakthrough_ */
export type AuraStyle = 'kiem' | 'phu' | 'ma' | 'phat' | 'thi';

export function auraStyleOf(charId: string): AuraStyle {
    return charId === 'phu_tu' ? 'phu' : charId === 'ma_tu' ? 'ma' : charId === 'phat_tu' ? 'phat' : charId === 'thi_tu' ? 'thi' : 'kiem';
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
    { name: 'Luyện Khí', c1: '#ffe9b0', c2: '#fff8dd', desc: 'Phù Đồ: mới học dẫn linh khí vào giấy phù' },
    { name: 'Trúc Cơ', c1: '#ffd27a', c2: '#fff0c8', desc: 'Phù Sĩ: vẽ được bùa trừ tà' },
    { name: 'Kim Đan', c1: '#ffb050', c2: '#ffe0b0', desc: 'Phù Sư: thông phù pháp, sai được ngũ hành' },
    { name: 'Nguyên Anh', c1: '#8fd3ff', c2: '#dcf3ff', desc: 'Phù Linh: lá phù có linh tính, gọi thần sai quỷ' },
    { name: 'Hóa Thần', c1: '#6fe39a', c2: '#d8ffe8', desc: 'Phù Tông: đủ sức lập tông, trấn giữ một phương' },
    { name: 'Luyện Hư', c1: '#ff8a4a', c2: '#ffd2b0', desc: 'Phù Quân: ngũ hành quy về một' },
    { name: 'Hợp Thể', c1: '#c98bff', c2: '#f0e0ff', desc: 'Phù Tôn: vạn phù nghe lệnh' },
    { name: 'Đại Thừa', c1: '#fff2b8', c2: '#ffcf4a', desc: 'Phù Đế: một lá phù định càn khôn' },
    { name: 'Độ Kiếp', c1: '#fff2b8', c2: '#7ec8f0', desc: 'Phù Tiên: một nét bút mở cửa tiên giới' },
];

/** Cảnh giới của Ma Tu — cùng 9 bậc chuẩn, danh hiệu ma đạo ghi trong mô tả */
export const MA_REALMS: Realm[] = [
    { name: 'Luyện Khí', c1: '#a03050', c2: '#e0a0c0', desc: 'Ma Khí: tà khí nhập thể, tâm trí vẩn đục' },
    { name: 'Trúc Cơ', c1: '#b83a5a', c2: '#f0b8cc', desc: 'Ma Cơ: lấy sát niệm đắp nền' },
    { name: 'Kim Đan', c1: '#cc3355', c2: '#ffc2d0', desc: 'Ma Đan: kết đan bằng huyết khí' },
    { name: 'Nguyên Anh', c1: '#9a40c0', c2: '#e8c8ff', desc: 'Ma Anh: nguyên thần nhiễm ma' },
    { name: 'Hóa Thần', c1: '#7a2ad0', c2: '#d8b0ff', desc: 'Hóa Ma: thân người hoá ma, hết đường quay lại' },
    { name: 'Luyện Hư', c1: '#cc2244', c2: '#ffb0b8', desc: 'Ma Quân: sai khiến oán hồn cả một vùng' },
    { name: 'Hợp Thể', c1: '#e0392e', c2: '#ffd0a0', desc: 'Ma Tôn: vạn ma quy phục' },
    { name: 'Đại Thừa', c1: '#ff4a4a', c2: '#ffe0a0', desc: 'Ma Đế: nuốt cả linh khí trời đất' },
    { name: 'Độ Kiếp', c1: '#d8483a', c2: '#c8a0f0', desc: 'Ma Thần: qua kiếp thành thần, vạn giới run sợ' },
];

/** Cảnh giới của Phật Tu: cùng 9 bậc chuẩn, quả vị nhà Phật ghi trong mô tả */
export const PHAT_REALMS: Realm[] = [
    { name: 'Luyện Khí', c1: '#ffe9b0', c2: '#fff8e0', desc: 'Sơ Phát Tâm: mới quy y, học giữ giới' },
    { name: 'Trúc Cơ', c1: '#ffd27a', c2: '#fff0c8', desc: 'Trì Giới: thân tâm thanh tịnh' },
    { name: 'Kim Đan', c1: '#ffbf4a', c2: '#ffe6b0', desc: 'Nhập Định: tâm lặng như mặt hồ' },
    { name: 'Nguyên Anh', c1: '#ff9a5a', c2: '#ffd8b8', desc: 'Kim Thân: thân cứng như đồng' },
    { name: 'Hóa Thần', c1: '#e8a33c', c2: '#fff2b8', desc: 'Khai Tuệ: thấy rõ gốc rễ yêu tà' },
    { name: 'Luyện Hư', c1: '#ffb0c8', c2: '#ffe8f0', desc: 'Liên Hoa: sen nở dưới mỗi bước chân' },
    { name: 'Hợp Thể', c1: '#ffd76a', c2: '#ffffff', desc: 'La Hán: dứt hết phiền não' },
    { name: 'Đại Thừa', c1: '#fff2b8', c2: '#ffcf4a', desc: 'Bồ Tát: nguyện độ chúng sinh' },
    { name: 'Độ Kiếp', c1: '#fff2b8', c2: '#a8d8ff', desc: 'Thành Phật: qua kiếp, chứng quả' },
];

/** Cảnh giới của Thi Tu: cùng 9 bậc chuẩn, bậc luyện thi ghi trong mô tả */
export const THI_REALMS: Realm[] = [
    { name: 'Luyện Khí', c1: '#3a8a86', c2: '#a8f0e0', desc: 'Dưỡng Thi: học căng dây mực, giữ xác không rữa' },
    { name: 'Trúc Cơ', c1: '#3a9a90', c2: '#b8f8e8', desc: 'Khu Thi: lắc chuông là xác đứng dậy' },
    { name: 'Kim Đan', c1: '#40b0a0', c2: '#c8fff0', desc: 'Thiết Thi: luyện xác cứng như sắt' },
    { name: 'Nguyên Anh', c1: '#38a0b0', c2: '#b0f0ff', desc: 'Âm Thi: xác chứa âm khí, đi trong đêm không tiếng' },
    { name: 'Hóa Thần', c1: '#3a7ab0', c2: '#a8e0ff', desc: 'Phi Thi: xác nhảy xa, vồ mồi từ xa' },
    { name: 'Luyện Hư', c1: '#4a6ab0', c2: '#a8f8f0', desc: 'Dạ Xoa: xác mọc nanh, cắn nát giáp' },
    { name: 'Hợp Thể', c1: '#8a7a3a', c2: '#f0e0a0', desc: 'Ngân Thi: da xác ánh bạc, đao kiếm khó vào' },
    { name: 'Đại Thừa', c1: '#b09a3a', c2: '#fff0b0', desc: 'Kim Thân Thi: xác thành thân vàng, không mục' },
    { name: 'Độ Kiếp', c1: '#c8a040', c2: '#a8f8f0', desc: 'Thi Tổ: qua kiếp, cả nghĩa địa nghe lệnh' },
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
