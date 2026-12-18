import type { Node, Graphics, Sprite, Color } from 'cc';
import type { EnemyDef } from '../data/Enemies';
import type { Fx } from './Fx';

export interface PlayerStats {
    maxHp: number;
    speed: number;
    armor: number;
    dmgMult: number;
    cdMult: number; // hệ số hồi chiêu (nhỏ hơn = nhanh hơn)
    areaMult: number;
    xpMult: number;
    regen: number; // máu hồi mỗi giây
    pickup: number; // bán kính hút vật phẩm
    crit: number; // tỉ lệ bạo kích (x2 sát thương)
    projBonus: number; // số kiếm/đạn cộng thêm
    bellCut?: number; // Phật Tu: số Âm chuông bớt cần, từ Hồng Chung Quyết
    thiGuard?: number; // Thi Tu: mức giảm sát thương tối đa của Thi Khí Hộ Thân
}

export interface Enemy {
    id: number;
    def: EnemyDef;
    node: Node;
    body: Node;
    flash: Node;
    ring: Node;
    bar: Graphics;
    sprite: Sprite | null; // null = đang dùng hình vẽ bằng code
    tint?: Color; // màu gốc của sprite (Yêu Vương nhuộm màu); không có = trắng
    dir: number; // hướng hoạt ảnh 0 xuống, 1 lên, 2 trái, 3 phải
    face: number; // hướng nhìn trái/phải thật: 1 phải, -1 trái
    faceT: number; // thời gian đang giữ hướng ngược, chống lật liên tục
    animT: number;
    x: number;
    y: number;
    kx: number;
    ky: number;
    hp: number;
    maxHp: number;
    dmg: number;
    speed: number;
    radius: number;
    xp: number;
    alive: boolean;
    elite: boolean;
    boss: boolean;
    flashT: number;
    slowT: number;
    slowMul: number;
    atkT: number;
    shootT: number;
    dashT: number;
    dashCd: number;
    dashX: number;
    dashY: number;
    hitT: { [key: string]: number };
    dmgAcc?: number;
    dmgAt?: number;
    noLoot?: boolean; // quái do Tâm Ma gọi ra / bị tiên quang quét: chết không rớt gì
    phuAn?: number; // số Phù Ấn đang mang
    phuT?: number; // thời điểm hết hạn Phù Ấn
    curseT?: number; // Ma Tu: nguyền rủa còn lại (giây), đánh vào hồi máu cho Ma Tu
    curseMul?: number; // hệ số hồi máu khi đánh quái bị nguyền
    nid?: number; // Đấu Đội: id quái trên máy chủ phòng
    nx?: number; // Đấu Đội: vị trí máy chủ phòng gửi, quái trượt dần tới
    ny?: number;
}

/** đạn đang bay trong ván */
export interface Projectile {
    node: Node; kind: string;
    x: number; y: number; vx: number; vy: number;
    dmg: number; pierce: number; life: number; radius: number;
    hostile: boolean; hit: Set<number>; alive: boolean;
    trailT?: number; // Phi Kiếm: hẹn giờ thả bóng vệt sáng
    child?: boolean; // kiếm ảnh tách ra, không tách tiếp
    src?: string; // kỹ năng bắn ra, để thống kê sát thương
    ghost?: boolean; // Đấu Đội: đạn của đồng đội, chỉ để nhìn
}

export interface ProjectileSpec {
    kind: string;
    x: number;
    y: number;
    angle: number;
    speed: number;
    dmg: number;
    pierce: number;
    life: number;
    radius: number;
    hostile?: boolean;
    /** kiếm ảnh tách ra (Nhân Kiếm Hợp Nhất) — không tách tiếp */
    child?: boolean;
}

/** Những gì kỹ năng được phép dùng từ Game */
export interface GameApi {
    time: number;
    px: number;
    py: number;
    stats: PlayerStats;
    fx: Fx;
    projLayer: Node;
    underLayer: Node;
    /** chỉ tính quái đang hiện trong màn hình (chiêu không tự đánh quái ngoài màn hình) */
    nearestEnemy(x: number, y: number, maxR: number): Enemy | null;
    /** quái có đang nằm trong khung hình không */
    visible(e: Enemy): boolean;
    /** trong vùng tự nhắm mục tiêu (khung giữa màn hình, không tính mép); k nhân rộng vùng (chiêu tăng tầm định vị) */
    inReach(e: Enemy, k?: number): boolean;
    enemiesInRadius(x: number, y: number, r: number): Enemy[];
    randomEnemyNear(x: number, y: number, r: number): Enemy | null;
    damageEnemy(e: Enemy, base: number, kx?: number, ky?: number, maxFrac?: number): void;
    spawnProjectile(spec: ProjectileSpec): void;
    shake(amount: number): void;
    /** hồi sinh lực cho người chơi (không vượt quá tối đa); silent = không hiện số hồi máu */
    heal(v: number, silent?: boolean): void;
    /** Ma Tu: tự gây sát thương, không chết (tối thiểu 1 HP) */
    selfDamage(v: number): void;
    /** sinh lực hiện tại của người chơi */
    readonly hp: number;
    /** diễn tư thế nhân vật nếu atlas có khung tương ứng; dùng cho Phù Tu */
    castPose?(pose: 'atk' | 'cast' | 'jmp' | 'raise', dur: number): void;
}
