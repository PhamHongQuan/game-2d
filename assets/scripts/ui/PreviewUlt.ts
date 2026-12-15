import type { Node, Color } from 'cc';
import type { Avatar } from '../game/Avatar';
import type { Fx } from '../game/Fx';
import type { CharHost } from '../game/characters/Character';
import type { Enemy, PlayerStats, ProjectileSpec } from '../game/Types';
import type { PreviewScreen } from './PreviewScreen';
import type { BeastDef } from '../data/Beasts';

/**
 * Cho nhân vật thật chạy Tuyệt Kỹ trên sân tập Luyện Công Trường:
 * khung sân đóng vai màn hình, tượng đá đóng vai yêu thú, người chơi đứng ở tâm sân.
 */
export class PreviewHost implements CharHost {
    constructor(private s: PreviewScreen) { }

    // sân tập nhỏ như màn điện thoại nên dùng cỡ chữ và khung điện ảnh của màn dọc
    portrait = true;
    iframe = 0;
    playerDir = 0;
    state = 'play';
    dying: object | null = null;

    get w(): number { return this.s.aW; }
    get h(): number { return this.s.aH; }
    get zoom(): number { return this.s.zm; }
    get hud(): Node { return this.s.hud; }
    get world(): Node { return this.s.world; }
    get playerLayer(): Node { return this.s.playerLayer; }
    get playerNode(): Node { return this.s.playerNode; }
    get avatar(): Avatar | null { return this.s.avatar; }
    get enemies(): Enemy[] { return this.s.dummies; }
    get realm(): number { return this.s.realm; }
    get hp(): number { return this.s.stats.maxHp; }
    set hp(_v: number) { }
    get time(): number { return this.s.time; }
    get px(): number { return this.s.px; }
    get py(): number { return this.s.py; }
    get stats(): PlayerStats { return this.s.stats; }
    get fx(): Fx { return this.s.fx; }
    get projLayer(): Node { return this.s.projLayer; }
    get underLayer(): Node { return this.s.underLayer; }
    get beast(): BeastDef | null { return this.s.beast; }

    nearestEnemy(x: number, y: number, maxR: number): Enemy | null { return this.s.nearestEnemy(x, y, maxR); }
    visible(e: Enemy): boolean { return this.s.visible(e); }
    inReach(e: Enemy): boolean { return this.s.inReach(e); }
    enemiesInRadius(x: number, y: number, r: number): Enemy[] { return this.s.enemiesInRadius(x, y, r); }
    randomEnemyNear(x: number, y: number, r: number): Enemy | null { return this.s.randomEnemyNear(x, y, r); }
    damageEnemy(e: Enemy, base: number, kx = 0, ky = 0, maxFrac?: number) { this.s.damageEnemy(e, base, kx, ky, maxFrac); }
    spawnProjectile(spec: ProjectileSpec) { this.s.spawnProjectile(spec); }
    shake(a: number) { this.s.shake(a); }
    castPose(pose: 'atk' | 'cast' | 'jmp' | 'raise', dur: number) { this.s.castPose(pose, dur); }
    screenFlash(t: number, r: number, g: number, b: number) { this.s.screenFlash(t, r, g, b); }
    floatText(x: number, y: number, str: string, color: Color, size: number) { this.s.floatText(x, y, str, color, size); }
    recalcStats() { this.s.recalcStats(); }

    // sân tập không có máu thật, đạn địch, joystick hay bảng thông báo
    heal(_v: number, _silent?: boolean) { }
    selfDamage(_v: number) { }
    clearForCinematic() { }
    clearHostileShots() { }
    openStory(_id: string) { }
    firstTip(_id: string, _title: string, _sub: string) { }
}
