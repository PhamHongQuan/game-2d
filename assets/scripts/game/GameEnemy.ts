import { Graphics } from 'cc';
import { mkNode, mkGfx, hex, rgba, PAL } from '../core/UI';
import { TIER_HP } from '../core/Save';
import { ENEMIES, BOSS_SKILLS } from '../data/Enemies';
import type { EnemyDef } from '../data/Enemies';
import { BALANCE } from '../data/Balance';
import { Art } from './Art';
import { Sprites } from './Sprites';
import { Audio } from '../core/Audio';
import { inDeepWater } from './World';
import { phatDecoys, DECOY_R2, thiBodies, thiLure } from './Skills';
import type { PhatDecoy } from './Skills';
import type { Enemy } from './Types';
import { TAU, PLAYER_R, MAX_ENEMIES, EnemyParts, WALK_FPS, ELITE_TINT, NORMAL_TINT } from './GameShared';
import type { Game } from './Game';

declare module './Game' {
    interface Game {
        spawnDist(): number;
        pickDef(pool: EnemyDef[]): EnemyDef;
        currentPool(): EnemyDef[];
        updateSpawner(dt: number): void;
        makeEnemyParts(def: EnemyDef): EnemyParts;
        spawnEnemy(def: EnemyDef, elite: boolean, boss: boolean, x?: number, y?: number): Enemy | null;
        drawBar(e: Enemy): void;
        rebuildGrid(): void;
        updateEnemies(dt: number): void;
        animateEnemy(e: Enemy, mx: number, my: number, dt: number): void;
        faceEnemy(e: Enemy, mx: number, dt: number): void;
        animateBoss(e: Enemy, mx: number, my: number, walks: boolean): void;
        compactEnemies(): void;
    }
}

/** Game: sinh quái, di chuyển, đánh chạm, hoạt ảnh. Gắn vào Game.prototype trong Game.ts */
export const EnemyMethods = {
    spawnDist(this: Game): number {
        return Math.sqrt(this.w * this.w + this.h * this.h) / 2 + 60;
    },

    pickDef(this: Game, pool: EnemyDef[]): EnemyDef {
        let total = 0;
        for (const d of pool) total += d.weight;
        let r = Math.random() * total;
        for (const d of pool) {
            r -= d.weight;
            if (r <= 0) return d;
        }
        return pool[0];
    },

    currentPool(this: Game): EnemyDef[] {
        const t = this.time;
        return ENEMIES.filter(d => t >= d.minTime && (d.maxTime === undefined || t < d.maxTime));
    },

    updateSpawner(this: Game, dt: number): void {
        if (this.arena) return; // trong trận Tâm Ma không có quái thường, Yêu Vương, thú triều
        const t = this.time;
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
            const B = BALANCE;
            this.spawnT = Math.max(B.spawnMin, B.spawnStart - (B.spawnStart - B.spawnMin) * t / B.spawnRamp) / B.spawnMul;
            if (this.arc === 1) this.spawnT *= 2; // đang độ kiếp: quái thưa hơn để còn né lôi
            const n = Math.round((1 + Math.floor(t / B.groupEvery)) * this.coopCountMul());
            const pool = this.currentPool();
            for (let i = 0; i < n; i++) this.spawnEnemy(this.pickDef(pool), false, false);
        }
        if (t >= this.nextElite) {
            this.nextElite += BALANCE.eliteEvery;
            this.spawnEnemy(this.pickDef(this.currentPool()), true, false);
        }
        if (t >= this.nextTide) {
            this.nextTide += BALANCE.tideEvery;
            if (this.arc !== 1) this.beastTide();
        }
        if (!this.tribulation && t >= BALANCE.tribulationAt) {
            this.tribulation = true;
            this.showBanner('THIÊN KIẾP GIÁNG LÂM', 'Yêu thú cuồng bạo. Trụ được bao lâu?', PAL.gold);
            Audio.play('tribulation');
            Audio.playMusic('tribulation');
            this.flashT = 0.6;
            this.flashColor.set(255, 240, 150, 255);
            this.shake(10);
        }
        // Yêu Vương ra theo mốc cảnh giới: hàng đợi được nạp khi đột phá, cách nhau tối thiểu bossEvery
        if (this.bossQueue.length > 0 && t >= this.nextBoss) {
            if (this.arc === 0 || this.arc === 3) {
                this.spawnBoss(this.bossQueue.shift()!);
                this.nextBoss = t + BALANCE.bossEvery;
            }
        }
    },

    makeEnemyParts(this: Game, def: EnemyDef): EnemyParts {
        const node = mkNode('E_' + def.id, this.enemyLayer);
        const rg = mkGfx('Ring', node);
        const rr = def.radius * 1.25;
        rg.fillColor = rgba(255, 200, 60, 45);
        rg.circle(0, 0, rr); rg.fill();
        rg.lineWidth = 2;
        rg.strokeColor = rgba(255, 210, 80, 200);
        rg.circle(0, 0, rr); rg.stroke();
        if (def.sprite && Sprites.has(def.sprite)) {
            const s = def.size || def.radius * 3;
            const body = mkNode('Body', node);
            const sp = Sprites.make(body, def.sprite, s, s, 0, s * 0.1);
            const flash = mkNode('Flash', node);
            const bar = mkGfx('Bar', node);
            return { node, body, flash, ring: rg.node, bar, sprite: sp };
        }
        const body = mkNode('Body', node);
        Art.enemy(body.addComponent(Graphics), def.shape, hex(def.c1), hex(def.c2), def.radius);
        const fl = mkGfx('Flash', node);
        fl.fillColor = rgba(255, 255, 255, 150);
        fl.circle(0, 0, def.radius * 0.9);
        fl.fill();
        const bar = mkGfx('Bar', node);
        return { node, body, flash: fl.node, ring: rg.node, bar, sprite: null };
    },

    spawnEnemy(this: Game, def: EnemyDef, elite: boolean, boss: boolean, x?: number, y?: number): Enemy | null {
        if (!boss && !elite && this.enemies.length >= (this.coop ? this.coopCap() : MAX_ENEMIES)) return null;
        if (this.coop && !this.coop.host && !this.coop.netSpawn) return null; // Đấu Đội: chỉ máy chủ phòng sinh quái
        const pool = this.enemyPool[def.id] || (this.enemyPool[def.id] = []);
        const parts = pool.pop() || this.makeEnemyParts(def);
        parts.node.active = true;
        parts.flash.active = false;
        const tint = def.tint ? hex(def.tint) : undefined;
        if (parts.sprite) parts.sprite.color = elite ? ELITE_TINT : (tint || NORMAL_TINT);
        parts.ring.active = elite;
        parts.bar.node.active = elite || boss;
        parts.bar.clear();
        const sc = elite ? 1.45 : 1;
        parts.node.setScale(sc, sc, 1);
        if (x === undefined || y === undefined) {
            const d = this.spawnDist();
            let cx = this.px, cy = this.py;
            if (this.coop) { this.coopCenter(); cx = this.coop.tx; cy = this.coop.ty; }
            for (let tries = 0; tries < 8; tries++) {
                const a = Math.random() * TAU;
                x = cx + Math.cos(a) * d;
                y = cy + Math.sin(a) * d;
                if (def.flying || !inDeepWater(x, y)) break; // quái đi bộ không mọc giữa sông
            }
        }
        const t = this.time;
        const B = BALANCE;
        const trib = t > B.tribulationAt ? 1 + Math.pow((t - B.tribulationAt) / B.tribulationRamp, 2) : 1;
        const hpScale = (1 + t / 60 * B.hpPerMin + Math.pow(t / B.hpQuadDiv, 2) * B.hpQuadMul) * trib;
        const dmgScale = (1 + t / 150 * B.dmgPer150s) * trib;
        let hp = def.hp * hpScale;
        if (elite) hp *= 7;
        if (boss) hp = def.bossKind === 'heart'
            ? def.hp * BALANCE.finalBossHp * (1 + t / 900) * (1 + this.bossKills * 0.25)
            : def.hp * BALANCE.bossHpMult * (1 + this.bossKills * BALANCE.bossKillHp) * (1 + t / 600);
        if (!boss) hp *= B.foeQuality;
        hp *= 1 + TIER_HP * this.tier; // luân hồi: quái dai thêm 10% máu mỗi bậc
        hp *= this.coopHpMul();
        const e: Enemy = {
            id: this.enemyId++, def, node: parts.node, body: parts.body, flash: parts.flash, ring: parts.ring, bar: parts.bar, sprite: parts.sprite, tint,
            x, y, kx: 0, ky: 0, dir: 0, face: x < this.px ? 1 : -1, faceT: 0, animT: Math.random(),
            hp, maxHp: hp, dmg: def.dmg * dmgScale * (elite ? 1.5 : 1) * (boss ? 1 : B.foeDmg),
            speed: def.speed * (elite ? 0.9 : 1) * (0.92 + Math.random() * 0.16),
            radius: def.radius * sc,
            xp: Math.ceil(def.xp * (1 + t / B.xpTimeScale) * (boss ? 1 : B.foeQuality)) * (elite ? 10 : 1),
            alive: true, elite, boss,
            flashT: 0, slowT: 0, slowMul: 1, atkT: 0,
            shootT: 1 + Math.random() * 2, dashT: 0, dashCd: 3, dashX: 0, dashY: 0,
            hitT: {},
        };
        e.node.setPosition(x, y);
        this.dexSeen.add(def.id);
        if (elite || boss) this.drawBar(e);
        this.enemies.push(e);
        return e;
    },

    drawBar(this: Game, e: Enemy): void {
        const g = e.bar;
        g.clear();
        const r = e.def.radius;
        const w = Math.max(30, r * 2), y = r + (e.boss ? 30 : 12);
        g.fillColor = rgba(0, 0, 0, 180);
        g.rect(-w / 2 - 1, y - 1, w + 2, 6);
        g.fill();
        g.fillColor = e.boss ? PAL.hot : PAL.gold;
        g.rect(-w / 2, y, w * Math.max(0, e.hp / e.maxHp), 4);
        g.fill();
    },

    rebuildGrid(this: Game): void {
        this.grid.clear();
        for (const e of this.enemies) if (e.alive) this.grid.insert(e);
    },

    updateEnemies(this: Game, dt: number): void {
        const px = this.px, py = this.py;
        const despawn = this.spawnDist() * 1.6;
        const near = this.scratch;
        const kDecay = Math.exp(-7 * dt);
        for (const e of this.enemies) {
            if (!e.alive) continue;
            // Phật Tu: tượng La Hán kéo quái thường trong tầm về phía mình
            let lure: PhatDecoy | null = null;
            if (phatDecoys.length && !e.boss) for (const s of phatDecoys) if (s.hp > 0 && s.node.isValid && (s.x - e.x) ** 2 + (s.y - e.y) ** 2 < DECOY_R2) { lure = s; break; }
            // Thi Tu: quái thường chạm thi binh thì đứng lại cắn nó
            if (!lure && thiBodies.length) lure = thiLure(e);
            // Đấu Đội: đuổi người gần nhất còn đứng; chạm đồng đội thì máy đồng đội tự tính máu
            let tx = px, ty = py, self = true;
            if (this.coop) { this.coopTarget(e); tx = this.coop.tx; ty = this.coop.ty; self = this.coop.tself; }
            let dx = (lure ? lure.x : tx) - e.x, dy = (lure ? lure.y : ty) - e.y;
            const d = Math.sqrt(dx * dx + dy * dy) || 1;
            dx /= d; dy /= d;
            if (e.slowT > 0) e.slowT -= dt;
            if (e.curseT && e.curseT > 0) e.curseT -= dt;
            let spd = e.speed * (e.slowT > 0 ? e.slowMul : 1);
            let mx = dx, my = dy;

            if (e.def.ranged) {
                if (d < 120) { mx = -dx; my = -dy; spd *= 0.6; }
                else if (d < 170) { mx = 0; my = 0; }
                e.shootT -= dt;
                if (e.shootT <= 0 && d < 420) {
                    e.shootT = BALANCE.rangedCd * (0.85 + Math.random() * 0.3);
                    this.spawnProjectile({ kind: 'orb', x: e.x, y: e.y + 6, angle: Math.atan2(dy, dx), speed: BALANCE.rangedSpeed, dmg: e.dmg * BALANCE.rangedDmg, pierce: 0, life: 3.5, radius: 7, hostile: true });
                    Audio.play('orb');
                }
            }
            if (e.boss) {
                e.dashCd -= dt;
                e.shootT -= dt;
                if (e.dashT > 0) {
                    e.dashT -= dt;
                    mx = e.dashX; my = e.dashY; spd *= BALANCE.bossDash;
                }
                if (e.def.bossKind !== 'heart') {
                    // Yêu Vương: 2 chiêu riêng dùng luân phiên
                    if (e.shootT <= 0 && e.dashT <= 0 && d < 640) {
                        e.shootT = BALANCE.bossShootCd;
                        const list = BOSS_SKILLS[e.def.id] || ['fireRing', 'soulSpiral'];
                        const i = e.hitT['_bi'] || 0;
                        e.hitT['_bi'] = i + 1;
                        this.bossSkill(e, list[i % list.length], dx, dy);
                    }
                } else if (e.shootT <= 0) {
                    e.shootT = BALANCE.bossShootCd;
                    const n = BALANCE.bossOrbs + this.bossKills * 2;
                    const off = Math.random() * TAU;
                    { // Tâm Ma: ma châu xoắn ốc, 4 vòng lệch góc nối tiếp nhau
                        for (let k = 0; k < 4; k++) {
                            this.fx.add(0.01 + k * 0.22, () => { }, () => {
                                if (e.alive && this.state === 'play') this.orbRing(e, Math.max(8, n - 2), off + k * 0.22, 165);
                            });
                        }
                    }
                }
                if (e.def.bossKind === 'heart') this.heartAI(e);
                if (e.hitT['_root'] > this.time && e.dashT <= 0) { mx = 0; my = 0; }
            }

            // tách quái khỏi nhau
            let sx = 0, sy = 0;
            this.grid.query(e.x, e.y, e.radius * 2, near);
            for (let i = 0; i < near.length; i++) {
                const o = near[i];
                if (o === e) continue;
                const ox = e.x - o.x, oy = e.y - o.y;
                const min = e.radius + o.radius;
                const dd2 = ox * ox + oy * oy;
                if (dd2 < min * min && dd2 > 0.0001) {
                    const dd = Math.sqrt(dd2);
                    const push = (min - dd) / min;
                    sx += ox / dd * push;
                    sy += oy / dd * push;
                }
            }
            const sep = e.boss ? 0 : spd * 1.2;
            const eox = e.x, eoy = e.y;
            e.x += (mx * spd + sx * sep + e.kx) * dt;
            e.y += (my * spd + sy * sep + e.ky) * dt;
            // quái đi bộ bị cây / đá chặn; quái bay thì bay qua
            if (!e.def.flying && this.obstacles.count > 0 && this.obstacles.resolve(e.x, e.y, e.radius * 0.85)) {
                e.x = this.obstacles.rx;
                e.y = this.obstacles.ry;
                // lách quanh vật cản để không kẹt sau thân cây
                this.obstacles.slide(e.x, e.y, mx, my);
                e.x += this.obstacles.rx * spd * 0.9 * dt;
                e.y += this.obstacles.ry * spd * 0.9 * dt;
            }
            // quái đi bộ không lội qua nước sâu: trượt dọc bờ
            if (!e.def.flying && inDeepWater(e.x, e.y)) {
                if (!inDeepWater(e.x, eoy)) e.y = eoy;
                else if (!inDeepWater(eox, e.y)) e.x = eox;
                else { e.x = eox; e.y = eoy; }
            }
            e.kx *= kDecay;
            e.ky *= kDecay;

            if (e.atkT > 0) e.atkT -= dt;
            if (d < e.radius + PLAYER_R && e.atkT <= 0 && !(e.hitT['_dinh'] > this.time)) {
                e.atkT = BALANCE.contactCd;
                if (lure) lure.hp -= e.dmg;
                else if (self) this.hurt(e.dmg);
            }
            if (e.flashT > 0) {
                e.flashT -= dt;
                if (e.flashT <= 0) {
                    e.flash.active = false;
                    if (e.sprite) e.sprite.color = e.elite ? ELITE_TINT : (e.tint || NORMAL_TINT);
                }
            }
            // quái quá xa -> dịch chuyển lên phía trước người chơi
            if (!e.boss && d > despawn) {
                const a = Math.random() * TAU;
                const sd = this.spawnDist();
                e.x = tx + Math.cos(a) * sd;
                e.y = ty + Math.sin(a) * sd;
            }
            e.node.setPosition(e.x, e.y);
            // Yêu Vương: bám hướng đuổi / hướng lao, không bám độ dời thật.
            // Độ dời còn cộng knockback mỗi lần trúng đòn nên hình quay trái/phải liên tục.
            // quái ngoài màn hình: bỏ hoạt ảnh, đỡ đổi khung sprite vô ích
            if (e.boss || this.visible(e)) this.animateEnemy(e, mx, my, dt);
        }
    },

    /** hoạt ảnh quái: 4 hướng nếu có, dải khung (boss) nếu có, không thì lật trái/phải */
    animateEnemy(this: Game, e: Enemy, mx: number, my: number, dt: number): void {
        e.animT += dt * (e.slowT > 0 ? 0.6 : 1);
        this.faceEnemy(e, mx, dt);
        const da = e.def.sprite ? Sprites.dirAnim(e.def.sprite) : null;
        if (e.sprite && e.def.sprite) {
            if (da) {
                const d = Sprites.dirOf(mx, my, e.dir);
                // trái/phải lấy theo hướng nhìn đã có trễ, khỏi rung khi mục tiêu gần trục dọc
                e.dir = d === 2 || d === 3 ? (e.face < 0 ? 2 : 3) : d;
                // Yêu Vương: các khung "đi" do AI vẽ không phải một chu kỳ bước sạch
                // (thân xoay qua lại giữa các khung) -> giữ 1 khung mỗi hướng, cho lắc lư bằng code
                const fi = e.boss ? 0 : Math.floor(e.animT * WALK_FPS) % 4;
                Sprites.set(e.sprite, da[e.dir][fi]);
            } else {
                const st = Sprites.strip(e.def.sprite);
                if (st) Sprites.set(e.sprite, st[Math.floor(e.animT * 10) % st.length]);
            }
        }
        if (e.boss) this.animateBoss(e, mx, my, !!da);
        else {
            const f = da ? 1 : e.def.facesLeft ? -e.face : e.face;
            const k = e.flashT > 0 ? e.flashT / 0.08 : 0; // trúng đòn: bè ngang, lún xuống rồi bật lại
            e.body.setScale(f * (1 + 0.16 * k), 1 - 0.14 * k, 1);
        }
    },

    /**
     * Lật trái/phải có trễ: khi mục tiêu gần như thẳng trên/dưới, mx dao động quanh 0 làm quái
     * quay qua quay lại mỗi khung hình. Chỉ đổi hướng khi lệch rõ và giữ đủ lâu.
     */
    faceEnemy(this: Game, e: Enemy, mx: number, dt: number): void {
        if (Math.abs(mx) < 0.12) { e.faceT = 0; return; }
        const want = mx > 0 ? 1 : -1;
        if (want === e.face) { e.faceT = 0; return; }
        e.faceT += dt;
        // Yêu Vương to xác: giữ hướng lâu hơn để không giật trái/phải khi người chơi lách quanh
        if (e.faceT >= (e.boss ? 0.4 : 0.15)) { e.face = want; e.faceT = 0; }
    },

    /**
     * Hoạt ảnh dựng bằng code cho boss (hình boss chỉ có 1 khung): thở phập phồng, bước đi nặng nề lắc lư,
     * gồng người trước khi bắn rồi bật lên lúc nhả chiêu, chồm người khi lao tới, giật lùi khi trúng đòn.
     * Co giãn lấy chân làm gốc để boss không bị "trôi" khỏi mặt đất.
     */
    animateBoss(this: Game, e: Enemy, mx: number, my: number, walks: boolean): void {
        const t = e.animT, mv = Math.min(1, Math.sqrt(mx * mx + my * my));
        // boss có hoạt ảnh đi 4 hướng thì hình đã tự quay mặt và tự bước: không lật, không lắc lư giả
        const face = walks ? 1 : e.def.facesLeft ? -e.face : e.face;
        // thở: phồng lên thì hẹp lại
        const br = Math.sin(t * 2.2);
        let sx = 1 - 0.025 * br, sy = 1 + 0.04 * br;
        let y = Math.sin(t * 2.5) * 3, ang = 0;
        if (e.dashT > 0) {
            // lao tới: chồm người về phía trước, kéo dài thân
            ang = -13 * e.face;
            sx *= 1.14; sy *= 0.9;
        } else if (mv > 0.1 && !walks) {
            // bước đi nặng nề: nhún, nén thân xuống; không lắc ngang để khỏi bị coi là quay trái/phải
            const step = t * 6.5;
            y += Math.abs(Math.sin(step)) * 7 * mv;
            sy *= 1 - 0.06 * mv * (1 - Math.abs(Math.sin(step)));
        }
        // gồng người trước khi bắn châu, rồi bật lên lúc nhả
        const cd = BALANCE.bossShootCd;
        if (e.shootT > 0 && e.shootT < 0.5) {
            const k = 1 - e.shootT / 0.5;
            sy *= 1 - 0.14 * k; sx *= 1 + 0.1 * k;
            ang += Math.sin(t * 60) * 2 * k; // run lên vì gồng sức
        } else if (cd - e.shootT < 0.22) {
            const k = 1 - (cd - e.shootT) / 0.22;
            sy *= 1 + 0.16 * k; sx *= 1 - 0.06 * k;
        }
        if (e.flashT > 0) { sx *= 0.95; sy *= 0.95; } // giật lùi khi trúng đòn
        y += (sy - 1) * e.def.size * 0.5; // giữ chân chạm đất khi co giãn
        e.body.setScale(face * sx, sy, 1);
        e.body.angle = ang;
        e.body.setPosition(0, y, 0);
    },

    compactEnemies(this: Game): void {
        const arr = this.enemies;
        let j = 0;
        for (let i = 0; i < arr.length; i++) if (arr[i].alive) arr[j++] = arr[i];
        arr.length = j;
    },
};
