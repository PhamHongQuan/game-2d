export interface Realm {
    name: string;
    c1: string; // màu chính của aura
    c2: string; // màu phụ
    desc: string;
}

/** Cảnh giới tu tiên — mỗi cảnh giới có aura riêng (xem game/Aura.ts) */
export const REALMS: Realm[] = [
    { name: 'Luyện Khí', c1: '#9fd8ff', c2: '#ffffff', desc: 'Dẫn linh khí nhập thể' },
    { name: 'Trúc Cơ', c1: '#6fe39a', c2: '#d6ffe4', desc: 'Đắp nền đạo cơ, linh lực hoá lỏng' },
    { name: 'Kết Đan', c1: '#ffcf4a', c2: '#fff4c2', desc: 'Kim đan thành hình trong đan điền' },
    { name: 'Nguyên Anh', c1: '#b98bff', c2: '#f0e0ff', desc: 'Phá đan thành anh, nguyên thần xuất khiếu' },
    { name: 'Hoá Thần', c1: '#ff7a45', c2: '#ffd2a8', desc: 'Nguyên anh hoá thần, cảm ngộ thiên địa' },
    { name: 'Luyện Hư', c1: '#4fc3ff', c2: '#c9f0ff', desc: 'Luyện thần hoàn hư' },
    { name: 'Hợp Thể', c1: '#ff5aa8', c2: '#ffd0ea', desc: 'Thân thần hợp nhất' },
    { name: 'Đại Thừa', c1: '#f4f4ff', c2: '#ffe28a', desc: 'Đạo pháp đại thành' },
    { name: 'Độ Kiếp', c1: '#fff07a', c2: '#a8d8ff', desc: 'Đối mặt thiên kiếp, phi thăng tiên giới' },
];

export const STAGES = ['Sơ Kỳ', 'Trung Kỳ', 'Hậu Kỳ', 'Đỉnh Phong', 'Đại Viên Mãn'];
export const LEVELS_PER_REALM = 5;

export function realmOfLevel(lv: number): number {
    return Math.min(REALMS.length - 1, Math.floor((lv - 1) / LEVELS_PER_REALM));
}

export function stageOfLevel(lv: number): number {
    const r = realmOfLevel(lv);
    return Math.min(STAGES.length - 1, lv - 1 - r * LEVELS_PER_REALM);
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
export function isBottleneck(lv: number): boolean {
    return lv % LEVELS_PER_REALM === 0 && realmOfLevel(lv) < REALMS.length - 1;
}
