import type { Node, Color } from 'cc';
import { mkNode } from '../core/UI';
import type { Avatar } from './Avatar';
import type { Fx } from './Fx';
import type { CharHost } from './characters/Character';
import type { Enemy, PlayerStats, ProjectileSpec } from './Types';
import type { BeastDef } from '../data/Beasts';
import type { Game } from './Game';

/** phần đồng đội MateHost cần đọc; trùng các trường của Mate trong GameCoop.ts */
export interface MateView { x: number; y: number; hp: number; realm: number; node: Node; avatar: Avatar | null }

/**
 * Cho Tuyệt Kỹ thật của đồng đội diễn trong thế giới máy này, giống PreviewHost ở Luyện Công Trường:
 * hiệu ứng, đạn, động tác hiện ở chỗ đồng đội đứng, còn sát thương đã tính ở máy người đó nên ở đây bỏ qua.
 * Màn tối, tên chiêu, chen hình vẽ vào một lớp HUD tắt sẵn để không che màn hình người khác.
 */
export class MateHost implements CharHost {
    hud: Node;
    iframe = 0;
    playerDir = 0;
    dying: object | null = null;

    constructor(private g: Game, private m: MateView, private st: PlayerStats, readonly beast: BeastDef | null) {
        this.hud = mkNode('MateUltHud', g.hud);
        this.hud.active = false;
    }

    get portrait(): boolean { return this.g.portrait; }
    get w(): number { return this.g.w; }
    get h(): number { return this.g.h; }
    get zoom(): number { return this.g.zoom; }
    get world(): Node { return this.g.world; }
    get playerLayer(): Node { return this.g.playerLayer; }
    get playerNode(): Node { return this.m.node; }
    get avatar(): Avatar | null { return this.m.avatar; }
    get enemies(): Enemy[] { return this.g.enemies; }
    get state(): string { return this.g.state === 'pause' ? 'play' : this.g.state; }
    get realm(): number { return this.m.realm; }
    get hp(): number { return this.m.hp; }
    set hp(_v: number) { }
    get time(): number { return this.g.time; }
    get px(): number { return this.m.x; }
    get py(): number { return this.m.y; }
    get stats(): PlayerStats { return this.st; }
    get fx(): Fx { return this.g.fx; }
    get projLayer(): Node { return this.g.projLayer; }
    get underLayer(): Node { return this.g.underLayer; }

    nearestEnemy(x: number, y: number, maxR: number): Enemy | null { return this.g.nearestEnemy(x, y, maxR); }
    visible(e: Enemy): boolean { return this.g.visible(e); }
    inReach(e: Enemy, k?: number): boolean { return this.g.inReach(e, k); }
    enemiesInRadius(x: number, y: number, r: number): Enemy[] { return this.g.enemiesInRadius(x, y, r); }
    randomEnemyNear(x: number, y: number, r: number): Enemy | null { return this.g.randomEnemyNear(x, y, r); }
    /** đạn Tuyệt Kỹ của đồng đội: chỉ để nhìn */
    spawnProjectile(spec: ProjectileSpec) {
        const c = this.g.coop;
        if (!c) return;
        c.replay = true;
        this.g.spawnProjectile({ ...spec, dmg: 0, child: true });
        this.g.projectiles[this.g.projectiles.length - 1].ghost = true;
        c.replay = false;
    }
    castPose(pose: 'atk' | 'cast' | 'jmp' | 'raise', dur: number) { this.m.avatar?.act(pose, dur); }
    floatText(x: number, y: number, str: string, color: Color, size: number) { this.g.floatText(x, y, str, color, size); }

    // sát thương, máu, rung và chớp màn hình thuộc về máy người thi triển
    damageEnemy(_e: Enemy, _base: number, _kx?: number, _ky?: number, _maxFrac?: number) { }
    shake(_a: number) { }
    screenFlash(_t: number, _r: number, _g: number, _b: number) { }
    heal(_v: number, _silent?: boolean) { }
    selfDamage(_v: number) { }
    recalcStats() { }
    clearForCinematic() { }
    clearHostileShots() { }
    openStory(_id: string) { }
    firstTip(_id: string, _title: string, _sub: string) { }
}
