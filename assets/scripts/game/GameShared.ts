import { Node, Graphics, Color, Label, Sprite } from 'cc';
import { TAU, hex, PAL } from '../core/UI';
import { FX_ROCK, FX_RUNEBURST, FX_CIRCLE, FX_SPARK, FX_SMOKE } from './Fx';

// hằng số và kiểu dùng chung giữa Game.ts và các file Game*.ts

export { TAU };
export const PLAYER_R = 14;
export const PLAYER_FOOT = 14; // vòng va chạm vật cản đặt ở chân, thấp hơn tâm nhân vật
export const MAX_ENEMIES = 320;
export const MAX_ACTIVE = 5; // chiêu chủ động chọn được (không tính Phi Kiếm đánh thường)
export const MAX_PASSIVE = 6;
export const MAX_TEXTS = 45;

export interface Pickup {
    node: Node; kind: string;
    x: number; y: number; value: number;
    magnet: boolean; spd: number; alive: boolean;
    born: number; // < 0: đã nảy xong
}

export interface FloatText { node: Node; label: Label; color: Color; life: number; x: number; y: number; }

export interface EnemyParts { node: Node; body: Node; flash: Node; ring: Node; bar: Graphics; sprite: Sprite | null; }

export const SMOKE = FX_SMOKE;
export const ROCK = FX_ROCK, RUNEBURST = FX_RUNEBURST, CIRCLE = FX_CIRCLE, SPARK = FX_SPARK;
export const AURA_UP = ['fx_aura_0', 'fx_aura_1', 'fx_aura_2', 'fx_aura_3'];
export const WALK_FPS = 8;
export const CRIT_TINT = new Color(255, 220, 90, 255);
export const CRIT_TEXT = PAL.gold;
export const DMG_TEXT_GAP = 0.3;
export const HIT_TINT = new Color(255, 110, 110, 255);
export const ELITE_TINT = new Color(255, 225, 140, 255);
export const NORMAL_TINT = new Color(255, 255, 255, 255);

// kích thước hiển thị vật phẩm / đạn khi dùng sprite pixel
// (pixel gốc Ninja Adventure 16px, phóng số nguyên lần để giữ nét)
export const PICKUP_SIZE: { [k: string]: number } = { xp1: 30, xp2: 40, xp3: 50, gold: 40, heal: 48, magnet: 48 };
export const PROJ_SIZE: { [k: string]: number } = { sword: 72, orbit: 72, orb: 48, bossorb: 48, ma_viem: 64, ma_shadow: 64 };
// sprite kiếm gốc chĩa mũi XUỐNG; cầu năng lượng / hoả cầu bay HƯỚNG LÊN
// góc bù để mũi sprite trùng hướng bay: trường kiếm tự vẽ & Katana đều chĩa LÊN (-90)
export const PROJ_ANGLE: { [k: string]: number } = { sword: -90, orbit: -90, orb: -90, bossorb: -90 };

/** key: 'up:<id>' nâng cấp, 'new:<id>' học mới, 'item:<i>' vật phẩm -> dựng lại được khi tải ván đã lưu */
export interface Choice { key: string; title: string; tag: string; desc: string; color: string; kind: string; icon: string; apply: () => void; sub?: () => Choice[]; }

export type State = 'play' | 'levelup' | 'pause' | 'story' | 'over' | 'offer';
/** 'hero' = bảng thông báo riêng của nhân vật (Character.storyText) */
export type StoryId = 'dokiep' | 'tamma' | 'phithang' | 'hero';
/** tag nội bộ của thẻ công pháp chưa học; thẻ hiện nhãn MỚI thay cho dòng chữ */
export const NEW_TAG = 'MỚI LĨNH NGỘ';
export const SWAP_TAG = 'ĐỔI CHIÊU';
/** tag thẻ -> nhãn góc trên phải thay cho dòng chữ: chữ, nền, quầng sáng */
export const CARD_BADGE: { [tag: string]: [string, string, Color] } = {
    [NEW_TAG]: ['MỚI', '#ff3d4f', new Color(255, 70, 70, 70)],
    [SWAP_TAG]: ['ĐỔI', '#8a4dff', new Color(160, 100, 255, 70)],
};
export const RESUME_DELAY = 0.5; // giây thế giới đứng yên sau khi đóng bảng, để kịp nhìn và chuẩn bị né
export const RUN_SAVE_EVERY = 3; // giây giữa 2 lần tự lưu ván
export const KIEP_WAVES = 9; // Cửu Trọng Thiên Kiếp
export const REACH = 0.78; // vùng tự nhắm mục tiêu = 78% nửa khung nhìn (xem inReach)
export const ASCEND_GOLD = 500;
// sét Độ Kiếp: tím và trắng tím, khác sét vàng-xanh của Thiên Lôi Kiếm Quyết
export const KIEP_COL = new Color(200, 150, 255, 255);
export const KIEP_HOT = new Color(250, 240, 255, 255);
/** màu sét theo đợt: tím (đợt 1-3), hồng tím đậm (4-6), đỏ máu (7-9) để thấy thiên kiếp ngày càng dữ */
export function kiepColor(w: number): Color {
    return w <= 3 ? KIEP_COL : w <= 6 ? new Color(255, 110, 200, 255) : new Color(255, 70, 90, 255);
}
export const HEART_COL = new Color(255, 90, 74, 255); // đỏ quỷ tướng
export const VENOM_COL = new Color(120, 230, 90, 255);
export const VORTEX_COL = new Color(150, 110, 230, 255);
export const ASCEND_COL = new Color(255, 233, 168, 255); // tiên quang
export const DOMAIN_COL = new Color(40, 8, 30, 255); // Ma Vực
/** Tâm Ma: bộ chiêu luân phiên theo giai đoạn (máu >66%, 33-66%, <33%) */
export const HEART_ROT = [
    ['slash', 'lightning', 'summon', 'slash', 'lightning'],
    ['domain', 'slash', 'blink', 'lightning', 'summon', 'slash', 'blink'],
    ['cross', 'blink', 'domain', 'lightning', 'blink', 'slash', 'summon', 'cross'],
];
export const HEART_GAP = [3.2, 2.7, 2.1]; // giây giữa hai chiêu
export const HEART_SKILL: { [k: string]: string } = {
    slash: 'Song Đao Trảm', cross: 'Bát Phương Đao Vực', lightning: 'Tâm Ma Thiên Lôi',
    summon: 'Tâm Ma Phân Thân', domain: 'Ma Vực Thu Hồn', blink: 'Thuấn Ảnh Sát',
};
export const BIOME_COLS = [hex('#9fe8a8'), hex('#ffd38a'), hex('#c8ccd8'), hex('#e6f6ff')]; // màu riêng từng vùng đất

