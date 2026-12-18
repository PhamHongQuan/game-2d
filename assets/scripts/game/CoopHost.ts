import type { Node, Color } from 'cc';
import { mkNode } from '../core/UI';
import type { Avatar } from './Avatar';
import { Aura } from './Aura';
import { auraStyleOf } from '../data/Realms';
import { createCharacter, getCharacter } from '../data/Characters';
import type { Character } from './characters/Character';
import { getSkillDef, PHAT, phatDecoys, THI, thiBodies, maDeathQueue } from './Skills';
import { corpses } from './SkillsThi';
import type { Skill } from './SkillBase';
import type { Fx } from './Fx';
import type { CharHost } from './characters/Character';
import type { Enemy, PlayerStats, ProjectileSpec } from './Types';
import type { BeastDef } from '../data/Beasts';
import type { Game } from './Game';

/** phần đồng đội MateHost cần đọc; trùng các trường của Mate trong GameCoop.ts */
export interface MateView { x: number; y: number; hp: number; realm: number; down: boolean; node: Node; avatar: Avatar | null }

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

    constructor(private g: Game, private m: MateView, private st: PlayerStats, public beast: BeastDef | null) {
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

type Bag = Record<string, unknown>;
/** giá trị đầu của trạng thái chung các chiêu Phật Tu, Thi Tu, lấy lúc nạp file khi chưa ai đụng tới */
const PHAT0: Bag = { ...PHAT };
const THI0: Bag = { ...THI };

function swapObj(o: Bag, s: Bag) {
    for (const k of Object.keys(o)) { const t = o[k]; o[k] = s[k]; s[k] = t; }
}
function swapArr(a: unknown[], s: unknown[]) {
    const t = a.splice(0, a.length, ...s);
    s.length = 0;
    for (const x of t) s.push(x);
}

/**
 * Hình của một đồng đội trên máy này: aura, nhân vật thật và các chiêu thật chạy trên MateHost, không gây sát thương.
 * Chiêu Phật Tu, Thi Tu, Ma Tu giữ trạng thái ở biến chung của file, nên mỗi lần chạy phần của đồng đội
 * thì đổi chỗ trạng thái đó với kho riêng, chạy xong đổi lại, nhân vật của mình không bị lẫn.
 */
export class MateKit {
    readonly ch: Character;
    readonly host: MateHost;
    readonly aura: Aura;
    skills: Skill[] = [];
    private skKey = '';
    private st: PlayerStats;
    private phat: Bag = { ...PHAT0, dinh: [] };
    private thi: Bag = { ...THI0 };
    private bodies: unknown[] = [];
    private decoys: unknown[] = [];
    private dead: unknown[] = [];
    private souls: unknown[] = [];
    private auraT = 0;
    private shown = true;

    constructor(private g: Game, private m: MateView, charId: string, beast: BeastDef | null) {
        const def = getCharacter(charId);
        this.ch = createCharacter(charId);
        this.st = { ...this.ch.base };
        this.host = new MateHost(g, m, this.st, beast);
        this.aura = new Aura(g.auraLayer, def.realms, auraStyleOf(def.id));
        this.aura.front.parent = g.playerLayer;
        this.run(() => this.ch.attach(this.host));
    }

    private swap() {
        swapObj(PHAT as unknown as Bag, this.phat);
        swapObj(THI as unknown as Bag, this.thi);
        swapArr(thiBodies, this.bodies);
        swapArr(phatDecoys, this.decoys);
        swapArr(corpses, this.dead);
        swapArr(maDeathQueue, this.souls);
    }

    private run(fn: () => void) {
        this.swap();
        try { fn(); } finally { this.swap(); }
    }

    /** tầng nhân vật, chiêu đang học "id:cấp,...", vài chỉ số ảnh hưởng hình chiêu */
    sync(tier: number, key: string, st: number[]) {
        this.ch.setPreviewTier(tier);
        if (st.length >= 4) {
            this.st.areaMult = st[0]; this.st.cdMult = st[1]; this.st.projBonus = st[2]; this.st.dmgMult = st[3];
            if (st.length >= 6) { this.st.bellCut = st[4]; this.st.thiGuard = st[5]; }
        }
        if (key === this.skKey) return;
        this.skKey = key;
        this.run(() => {
            const next: Skill[] = [];
            for (const part of key ? key.split(',') : []) {
                const [id, lv] = part.split(':');
                let s = this.skills.find((o) => o.def.id === id);
                if (!s) {
                    const d = getSkillDef(id);
                    if (!d || d.kind !== 'active' || !d.make) continue;
                    s = d.make(d);
                }
                s.level = Math.max(1, +lv || 1);
                next.push(s);
            }
            for (const s of this.skills) if (next.indexOf(s) < 0) s.destroy();
            this.skills = next;
        });
    }

    ult() {
        if (!this.ch.hasUlt) return;
        this.run(() => {
            if (this.ch.casting) this.ch.stopUlt();
            this.ch.previewCast();
        });
    }

    /** quái chết gần đồng đội: cho nhân vật đồng đội thấy, vd. Thi Tu dựng xác, Ma Tu gom oán hồn */
    kill(e: Enemy) {
        this.run(() => this.ch.onEnemyKilled(e));
    }

    /** near: đồng đội đang trong hoặc sát khung nhìn; ở xa thì tắt hết, khỏi tốn công vẽ */
    update(dt: number, near: boolean) {
        if (this.shown !== near) {
            this.shown = near;
            this.aura.node.active = near;
            this.aura.front.active = near;
        }
        if (!near) return;
        const m = this.m, ch = this.ch;
        this.run(() => {
            ch.update(dt);
            if (ch.casting) ch.updateUlt(dt);
            if (!m.down) for (const s of this.skills) s.update(dt, this.host);
        });
        // aura vẽ lại cả khối mỗi lần, đồng đội chỉ cần 30 lần một giây
        this.auraT += dt;
        if (this.auraT < 1 / 30) return;
        const big = m.node.scale.x;
        this.aura.setPosition(m.x, m.y + 20 * (big - 1) + (ch.casting && m.avatar ? m.avatar.lift * big : 0));
        this.aura.setScale(big);
        this.aura.update(this.auraT, m.realm, this.g.time);
        this.auraT = 0;
    }

    destroy() {
        this.run(() => {
            if (this.ch.casting) this.ch.stopUlt();
            for (const s of this.skills) s.destroy();
            for (const b of thiBodies) { const n = (b as { node?: Node }).node; if (n && n.isValid) n.destroy(); }
            for (const b of phatDecoys) if (b.node.isValid) b.node.destroy();
        });
        this.skills = [];
        if (this.host.hud.isValid) this.host.hud.destroy();
        if (this.aura.node.isValid) this.aura.node.destroy();
        if (this.aura.front.isValid) this.aura.front.destroy();
    }
}
