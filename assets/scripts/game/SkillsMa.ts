import { Node, Sprite, Color } from 'cc';
import { hex, mkNode } from '../core/UI';
import { Sprites } from './Sprites';
import type { SprOpts } from './Fx';
import { Audio } from '../core/Audio';
import type { GameApi, Enemy } from './Types';
import { FLAT } from './Fx';
import { TAU, SPARK, CSLASH, SMOKE, RUNEBURST, RUNES, angDiff, slowEnemy, bossFirst, bossOrDensest, Skill } from './SkillBase';

/** Ma Tu: vị trí quái vừa chết, OanHon đọc rồi xoá */
export const maDeathQueue: { x: number; y: number }[] = [];

// ======================= MA TU =======================

const MA_MAIN = hex('#9a40c0');
const MA_BLOOD = hex('#cc3355');
const MA_ACCENT = hex('#e0a0ff');
const MA_DARK = hex('#3a1050');

/**
 * Hình riêng của Ma Tu: đọc dải `skill_<tên>_0..n` trong atlas.
 * Chưa có hình thì rơi về hiệu ứng cũ, nên bỏ ảnh vào là chạy ngay, không cần sửa chiêu.
 * Trả true khi đã vẽ hình mới; `fo` là tuỳ chọn riêng cho hình cũ vì hình cũ thường phải nhuộm màu.
 */
export function maSkillFx(g: GameApi, base: string, fallback: string | string[] | null,
    x: number, y: number, size: number, life: number, o?: SprOpts, fo?: SprOpts): boolean {
    if (Sprites.has(base + '_0')) {
        const frames = Sprites.strip(base) || [base + '_0'];
        if (g.fx.spr(frames, x, y, size, life, o)) return true;
    } else if (Sprites.has(base)) {
        if (g.fx.spr(base, x, y, size, life, o)) return true;
    }
    if (fallback) g.fx.spr(fallback, x, y, size, life, fo || o);
    return false;
}

/** Huyết Trảo — quạt móng vuốt cận chiến, hồi máu mỗi lần trúng */
export class HuyetTrao extends Skill {
    private col = MA_BLOOD;
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        // Huyết Trảo là đòn đánh thường cận chiến: nới tầm vung và ăn nhiều hơn vào tầm đánh chung
        const R = (105 + 7 * lv) * (1 + (g.stats.areaMult - 1) * 0.6);
        const t = g.nearestEnemy(g.px, g.py, R + 100);
        if (!t) { this.timer = 0.1; return; }
        this.timer = this.cd = (0.85 - 0.06 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('atk', 0.14);
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const half = 0.7;
        const dmg = 10.2 + 4.2 * (lv - 1);
        const heal = 0.3 + 0.1 * lv;
        const dirs = lv >= 5 ? 2 : 1;
        const cx = g.px, cy = g.py + 4;
        // vuốt cỡ cố định, đặt ở mép tầm đánh: lên cấp thì vươn xa hơn chứ không phình to cả màn hình
        const reach = R * 0.62;
        const size = 104 + 3 * lv;
        for (let d = 0; d < dirs; d++) {
            const a = base + d * Math.PI;
            const deg = a * 180 / Math.PI;
            maSkillFx(g, 'skill_huyet_trao', CSLASH, cx + Math.cos(a) * reach, cy + Math.sin(a) * reach, size, 0.22,
                { rot: deg }, { rot: deg, tint: this.col });
            let hits = 0;
            for (const e of g.enemiesInRadius(cx, cy, R)) {
                if (!e.alive) continue;
                const ang = Math.atan2(e.y - cy, e.x - cx);
                if (Math.abs(angDiff(ang, a)) > half) continue;
                g.damageEnemy(e, dmg, Math.cos(ang) * 100, Math.sin(ang) * 100);
                hits++;
            }
            if (hits > 0) {
                g.heal(heal * Math.min(hits, 3), true);
                // máu bắn ra và vệt khói đỏ theo hướng vuốt
                const bx = cx + Math.cos(a) * R * 0.7, by = cy + Math.sin(a) * R * 0.5;
                g.fx.burst(bx, by, this.col, 3 + hits, 150, 2.5, 0.3);
            }
        }
        Audio.play('ma_trao');
    }
}

/** Ma Viêm — cầu lửa tà khí + vùng lửa nguyền DoT */
export class MaViem extends Skill {
    private col = hex('#b050e0');
    private fire = hex('#9030a0');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const t = bossFirst(g, 440);
        if (!t) { this.timer = 0.15; return; }
        const lv = this.level;
        this.timer = this.cd = (2.8 - 0.2 * (lv - 1)) * g.stats.cdMult;
        const n = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0);
        const dmg = 13.6 + 5.1 * (lv - 1);
        const zoneDmg = 4.2 + 1.7 * lv;
        const zoneR = (50 + 4 * lv) * g.stats.areaMult;
        const zoneDur = 2.5 + 0.3 * lv;
        g.castPose?.('cast', 0.18);
        for (let i = 0; i < n; i++) {
            const e = i === 0 ? t : g.randomEnemyNear(g.px, g.py, 440);
            if (!e) continue;
            const a = Math.atan2(e.y - g.py, e.x - g.px);
            g.spawnProjectile({ kind: 'ma_viem', x: g.px, y: g.py + 6, angle: a, speed: 420, dmg, pierce: 1, life: 1.2, radius: 10 });
            const tx = e.x, ty = e.y;
            g.fx.spr(SPARK, g.px + Math.cos(a) * 20, g.py + 6 + Math.sin(a) * 20, 40, 0.15, { tint: this.col });
            // vùng lửa nguyền tại vị trí mục tiêu
            const tickKey = 'mv' + (g.time * 100 | 0) + i;
            const col = this.fire;
            const zR = zoneR, zD = zoneDmg, api = g;
            const hasZone = maSkillFx(g, 'skill_ma_viem', null, tx, ty, Math.round(zR * 2), zoneDur,
                { loop: true, fps: 8, ground: true, fadeIn: 0.08 });
            // vòng tà hoả loé lên lúc đặt vùng
            g.fx.ring(tx, ty, 8, zR, this.fire, 0.35, 3, true);
            g.fx.flash(tx, ty, zR * 0.5, this.col, 0.18);
            let lastTick = -1;
            g.fx.add(zoneDur, (gr, k, ef) => {
                if (!hasZone) {
                    const alpha = k < 0.8 ? 90 : 90 * (1 - (k - 0.8) / 0.2);
                    gr.fillColor = api.fx.col(col, alpha);
                    const r = zR * (0.8 + 0.2 * Math.sin(k * 20));
                    gr.ellipse(tx, ty, r, r * FLAT);
                    gr.fill();
                }
                const tick = Math.floor(ef.t * 2);
                if (tick !== lastTick) {
                    lastTick = tick;
                    for (const e2 of api.enemiesInRadius(tx, ty, zR)) {
                        if ((e2.hitT[tickKey] || 0) > api.time) continue;
                        e2.hitT[tickKey] = api.time + 0.48;
                        api.damageEnemy(e2, zD);
                    }
                }
            });
        }
        Audio.play('ma_viem');
    }
}

/** Huyết Bạo — hiến 10% sinh lực, AoE nổ quanh thân; chỉ dùng khi sinh lực trên 60% */
export class HuyetBao extends Skill {
    private col = MA_BLOOD;
    private core = hex('#ff6688');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        if (!g.nearestEnemy(g.px, g.py, 400)) { this.timer = 0.2; return; }
        if (g.hp <= g.stats.maxHp * 0.6) { this.timer = 0.2; return; }
        const lv = this.level;
        this.timer = this.cd = (5.5 - 0.4 * (lv - 1)) * g.stats.cdMult;
        const cost = g.stats.maxHp * 0.10;
        g.selfDamage(cost);
        g.castPose?.('raise', 0.25);
        const R = (110 + 10 * lv) * g.stats.areaMult;
        const dmg = 34 + 12.8 * (lv - 1);
        for (const e of g.enemiesInRadius(g.px, g.py, R)) {
            const a = Math.atan2(e.y - g.py, e.x - g.px);
            g.damageEnemy(e, dmg, Math.cos(a) * 250, Math.sin(a) * 250);
        }
        const hasBurst = maSkillFx(g, 'skill_huyet_bao', null, g.px, g.py, Math.round(R * 2.2), 0.4, { s1: 1.15 });
        g.fx.ring(g.px, g.py, 15, R, this.core, 0.45, 5, true);
        g.fx.ring(g.px, g.py, Math.round(R * 0.5), Math.round(R * 1.15), this.col, 0.6, 2, true);
        g.fx.flash(g.px, g.py, R * 0.5, this.col, 0.2);
        // huyết khí phụt thẳng lên từ thân
        g.fx.pillar(g.px, g.py, 240, R * 0.3, this.col, 0.35);
        g.fx.burst(g.px, g.py, hasBurst ? MA_ACCENT : this.col, hasBurst ? 10 : 16, 260, 3, 0.5);
        g.shake(3);
        Audio.play('ma_huyet_bao', 0.8);
    }
}

/** Oán Hồn — quái chết sinh oán hồn bay đuổi theo quái khác, xuyên qua và cắn mọi con trên đường */
interface Ghost { node: Node; sp: Sprite | null; x: number; y: number; tgt: Enemy | null; t: number; id: number; fxT: number; }
export class OanHon extends Skill {
    private col = MA_ACCENT;
    private spirits: Ghost[] = [];
    private seq = 0;
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        const lv = this.level;
        const dmg = 6.8 + 3.4 * (lv - 1);
        const spd = 220 + 20 * lv;
        const maxSpirits = 3 + lv * 2;
        const LIFE = 1.6;
        const frames = Sprites.strip('skill_oan_hon');
        while (maDeathQueue.length > 0 && this.spirits.length < maxSpirits) {
            const p = maDeathQueue.shift()!;
            const tgt = g.nearestEnemy(p.x, p.y, 300);
            if (!tgt) continue;
            const node = mkNode('OanHon', g.projLayer);
            const sp = frames ? Sprites.make(node, frames[0], 46, 46) : null;
            this.spirits.push({ node, sp, x: p.x, y: p.y + 10, tgt, t: 0, id: this.seq++, fxT: 0 });
            g.fx.spr(SMOKE, p.x, p.y + 10, 50, 0.35, { tint: this.col });
            Audio.play('ma_oan_hon', 0.4);
        }
        maDeathQueue.length = 0;
        for (let i = this.spirits.length - 1; i >= 0; i--) {
            const s = this.spirits[i];
            s.t += dt;
            if (s.t >= LIFE) { s.node.destroy(); this.spirits.splice(i, 1); continue; }
            // bám mục tiêu, mục tiêu chết thì đổi sang con gần nhất
            if (!s.tgt || !s.tgt.alive) s.tgt = g.nearestEnemy(s.x, s.y, 300);
            let vx = 0;
            if (s.tgt) {
                const dx = s.tgt.x - s.x, dy = s.tgt.y + 8 - s.y, d = Math.hypot(dx, dy) || 1;
                vx = dx / d;
                s.x += dx / d * spd * dt; s.y += dy / d * spd * dt;
            } else s.y += 40 * dt;
            // con ma hiện liền mạch: lớn dần khi bốc lên từ xác, lắc lư, mờ đi cuối đời
            const grow = Math.min(1, s.t / 0.25);
            const face = vx < 0 ? -1 : 1;
            s.node.setPosition(s.x, s.y + Math.sin(s.t * 10 + s.id) * 3);
            s.node.setScale(face * grow, grow);
            if (s.sp && frames) {
                Sprites.set(s.sp, frames[Math.floor(s.t * 10) % frames.length]);
                this.tmp.set(255, 255, 255, 230 * Math.min(1, (LIFE - s.t) / 0.3));
                s.sp.color = this.tmp;
            }
            s.fxT -= dt;
            if (s.fxT <= 0) {
                s.fxT = s.sp ? 0.08 : 0.04;
                g.fx.particle(s.x - face * 12, s.y - 6, -face * 20, 10, 0.35, 2, this.col, 3);
            }
            for (const e of g.enemiesInRadius(s.x, s.y, 22)) {
                if ((e.hitT['oh' + s.id] || 0) > g.time) continue;
                e.hitT['oh' + s.id] = g.time + 0.5;
                g.damageEnemy(e, dmg);
                g.fx.spr(SMOKE, e.x, e.y, 36, 0.2, { tint: this.col });
            }
        }
    }
    destroy() {
        for (const s of this.spirits) if (s.node.isValid) s.node.destroy();
        this.spirits.length = 0;
    }
}

/** Huyết Nổ Ấn — đánh dấu quái, nổ dây chuyền */
export class HuyetNoAn extends Skill {
    private col = MA_BLOOD;
    private marks: { e: Enemy; t: number; node: Node; sp: Sprite; age: number }[] = [];
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        const lv = this.level;
        const markDur = 3 + 0.3 * lv;
        // đánh dấu
        if (this.timer <= 0) {
            const t = bossOrDensest(g, 400, 80);
            if (!t) { this.timer = 0.2; return; }
            this.timer = this.cd = (3.5 - 0.25 * (lv - 1)) * g.stats.cdMult;
            const n = 2 + lv;
            g.castPose?.('cast', 0.18);
            const list = g.enemiesInRadius(t.x, t.y, 100);
            let marked = 0;
            for (const e of list) {
                if (marked >= n) break;
                if (!e.alive) continue;
                this.addMark(g, e, g.time + markDur);
                g.fx.spr(SPARK, e.x, e.y + e.radius + 18, 30, 0.2, { tint: this.col });
                marked++;
            }
            Audio.play('ma_no_an', 0.5);
        }
        // kiểm tra nổ: quái mang dấu chết -> nổ dây chuyền
        const dmg = 18.7 + 6.8 * (lv - 1);
        const blastR = (55 + 5 * lv) * g.stats.areaMult;
        for (let i = this.marks.length - 1; i >= 0; i--) {
            const m = this.marks[i];
            if (m.t < g.time || !m.e.alive) {
                if (!m.e.alive) this.explode(g, m.e.x, m.e.y, dmg, blastR);
                m.node.destroy();
                this.marks.splice(i, 1);
            } else {
                // ấn máu lơ lửng trên đầu quái, đi theo nó, đập như tim, sắp hết giờ thì nháy nhanh
                m.age += dt;
                const left = m.t - g.time;
                const beat = 1 + 0.15 * Math.max(0, Math.sin(m.age * (left < 1 ? 18 : 7)));
                m.node.setPosition(m.e.x, m.e.y + m.e.radius + 20);
                m.node.setScale(beat, beat);
                m.node.angle = m.age * 60;
                const fr = Sprites.strip('skill_huyet_no_an');
                if (fr) Sprites.set(m.sp, fr[Math.floor(m.age * 10) % fr.length]);
            }
        }
    }

    /** Luyện Công Trường: tượng đá không chết thật nên cho dấu nổ ngay khi hết nhịp chờ */
    previewKill(g: GameApi) {
        const lv = this.level;
        const dmg = 18.7 + 6.8 * (lv - 1);
        const blastR = (55 + 5 * lv) * g.stats.areaMult;
        for (let i = this.marks.length - 1; i >= 0; i--) {
            const m = this.marks[i];
            this.explode(g, m.e.x, m.e.y, dmg, blastR);
            m.node.destroy();
            this.marks.splice(i, 1);
        }
    }

    private addMark(g: GameApi, e: Enemy, until: number) {
        const fr = Sprites.strip('skill_huyet_no_an');
        const node = mkNode('HuyetAn', g.projLayer);
        const sp = Sprites.make(node, fr ? fr[0] : 'fx_runes_0', 34, 34);
        if (!fr) sp.color = this.col;
        node.setPosition(e.x, e.y + e.radius + 20);
        this.marks.push({ e, t: until, node, sp, age: 0 });
    }

    private explode(g: GameApi, x: number, y: number, dmg: number, blastR: number) {
        for (const e of g.enemiesInRadius(x, y, blastR)) g.damageEnemy(e, dmg);
        const hasBurst = maSkillFx(g, 'skill_huyet_bao', null, x, y, Math.round(blastR * 2), 0.3);
        g.fx.ring(x, y, 6, blastR, MA_BLOOD, 0.4, 4, true);
        g.fx.flash(x, y, blastR * 0.5, MA_ACCENT, 0.16);
        if (!hasBurst) g.fx.burst(x, y, this.col, 8, 180, 2.5, 0.4);
        g.shake(1.5);
        Audio.play('ma_no_an_no', 0.5);
    }
    destroy() {
        for (const m of this.marks) if (m.node.isValid) m.node.destroy();
        this.marks.length = 0;
    }
}

/** Huyết Trận — vòng trận huyết, giữ chân quái + hồi máu cho Ma Tu bên trong */
export class HuyetTran extends Skill {
    private col = hex('#aa2244');
    private inner = hex('#dd4466');
    private active = false;
    private cx = 0;
    private cy = 0;
    private dur = 0;
    private elapsed = 0;
    update(dt: number, g: GameApi) {
        const lv = this.level;
        if (this.active) {
            this.elapsed += dt;
            if (this.elapsed >= this.dur) { this.active = false; return; }
            const R = (90 + 8 * lv) * g.stats.areaMult;
            const dmg = 3.4 + 1.7 * lv;
            // root quái trong trận
            for (const e of g.enemiesInRadius(this.cx, this.cy, R)) {
                slowEnemy(e, 0.15, 0.3);
                if ((e.hitT['ht'] || 0) > g.time) continue;
                e.hitT['ht'] = g.time + 0.5;
                g.damageEnemy(e, dmg);
            }
            // hồi máu nếu Ma Tu trong trận
            const dx = g.px - this.cx, dy = g.py - this.cy;
            if (dx * dx + dy * dy < R * R) g.heal((2 + 0.5 * lv) * dt, true);
            // vòng trận fx: hình riêng đã tự nhấp nháy thì chỉ rắc thêm ít hạt
            const hasField = Sprites.has('skill_huyet_tran_0') || Sprites.has('skill_huyet_tran');
            if (!hasField || Math.random() < 0.15) {
                g.fx.particle(this.cx + (Math.random() - 0.5) * R * 2, this.cy + (Math.random() - 0.5) * R * 2 * FLAT,
                    0, 20, 0.5, 2, this.col, 4);
                if (Math.random() < 0.3) {
                    const a = Math.random() * TAU;
                    g.fx.particle(this.cx + Math.cos(a) * R, this.cy + Math.sin(a) * R * FLAT,
                        -Math.sin(a) * 30, Math.cos(a) * 30, 0.4, 2, this.inner, 3);
                }
            }
            return;
        }
        this.timer -= dt;
        if (this.timer > 0) return;
        const t = bossOrDensest(g, 350, 90);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (10 - 0.6 * (lv - 1)) * g.stats.cdMult;
        this.cx = t.x; this.cy = t.y;
        this.dur = 4 + 0.5 * lv;
        this.elapsed = 0;
        this.active = true;
        g.castPose?.('raise', 0.25);
        const R = (90 + 8 * lv) * g.stats.areaMult;
        g.fx.ring(this.cx, this.cy, 10, R, this.col, 0.5, 4, true);
        g.fx.vortex(this.cx, this.cy, R * 0.7, this.inner, 0.8, 3);
        // 6 tia huyết khí bắn ra từ tâm trận
        for (let i = 0; i < 6; i++) {
            const a = i * TAU / 6;
            g.fx.streak(this.cx + Math.cos(a) * R * 0.2, this.cy + Math.sin(a) * R * 0.2 * FLAT,
                this.cx + Math.cos(a) * R, this.cy + Math.sin(a) * R * FLAT, this.inner, 0.4, 3);
        }
        const hasField = maSkillFx(g, 'skill_huyet_tran', null, this.cx, this.cy, Math.round(R * 2), this.dur,
            { loop: true, fps: 8, spin: -8, ground: true, fadeIn: 0.1 });
        if (!hasField) g.fx.spr(RUNES, this.cx, this.cy, Math.round(R * 2), 0.6, { tint: this.col, spin: -60, ground: true });
        Audio.play('ma_huyet_tran', 0.6);
    }
}

/** Tà Ảnh — phân thân bóng tối luôn đứng cạnh Ma Tu, lặp lại đánh cơ bản ở 60% sát thương */
export class TaAnh extends Skill {
    private col = MA_DARK;
    private node: Node | null = null;
    private sp: Sprite | null = null;
    private x = 0;
    private y = 0;
    private face = 1;
    private flashT = 0;
    private animT = 0;
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        this.follow(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        this.timer = this.cd = (1.6 - 0.1 * (lv - 1)) * g.stats.cdMult;
        const t = g.nearestEnemy(g.px, g.py, 400);
        if (!t) { this.timer = 0.1; return; }
        const sx = this.x, sy = this.y + 10;
        const a = Math.atan2(t.y - sy, t.x - sx);
        this.face = Math.cos(a) < 0 ? -1 : 1;
        this.flashT = 0.25;
        const dmg = (6.8 + 2.5 * (lv - 1)) * 0.6;
        const n = 1 + (lv >= 4 ? 1 : 0);
        for (let i = 0; i < n; i++) {
            const aa = a + (i - (n - 1) / 2) * 0.2;
            g.spawnProjectile({ kind: 'ma_shadow', x: sx, y: sy, angle: aa, speed: 500, dmg, pierce: 0, life: 1.0, radius: 8 });
        }
        g.fx.particle(sx, sy, 0, 20, 0.3, 2, MA_ACCENT, 4);
        // vệt bóng lao theo hướng bắn
        g.fx.streak(sx, sy, sx + Math.cos(a) * 60, sy + Math.sin(a) * 60, this.col, 0.18, 3);
        Audio.play('ma_ta_anh', 0.6);
    }

    /** phân thân bám sau lưng Ma Tu, hơi trễ nhịp như cái bóng; lúc ra đòn thì loé sáng và nhô tới */
    private follow(dt: number, g: GameApi) {
        const frames = Sprites.strip('skill_ta_anh');
        if (!this.node) {
            this.node = mkNode('TaAnh', g.projLayer);
            this.sp = Sprites.make(this.node, frames ? frames[0] : 'fx_smoke_0', 62, 62);
            this.x = g.px; this.y = g.py;
        }
        const tx = g.px - this.face * 40, ty = g.py + 4;
        const k = Math.min(1, dt * 6);
        this.x += (tx - this.x) * k; this.y += (ty - this.y) * k;
        this.animT += dt;
        this.flashT = Math.max(0, this.flashT - dt);
        const f = this.flashT / 0.25;
        this.node.setPosition(this.x + this.face * 8 * f, this.y + 22 + Math.sin(this.animT * 3) * 2);
        const sc = 1 + 0.12 * f;
        this.node.setScale(this.face * sc, sc);
        if (this.sp) {
            if (frames) Sprites.set(this.sp, frames[Math.floor(this.animT * 8) % frames.length]);
            // bóng mờ khi đứng chờ, đậm và ánh tím khi ra đòn
            this.tmp.set(200 + 55 * f, 170 + 60 * f, 255, 190 + 65 * f);
            this.sp.color = this.tmp;
        }
    }

    destroy() {
        if (this.node && this.node.isValid) this.node.destroy();
        this.node = null;
        this.sp = null;
    }
}

/** Ma Huyết Phún — hình nón phun máu + nguyền rủa */
export class MaHuyetPhun extends Skill {
    private col = MA_BLOOD;
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const t = g.nearestEnemy(g.px, g.py, 300);
        if (!t) { this.timer = 0.15; return; }
        const lv = this.level;
        this.timer = this.cd = (3.0 - 0.2 * (lv - 1)) * g.stats.cdMult;
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const half = 0.55 + 0.05 * lv;
        const R = (130 + 10 * lv) * g.stats.areaMult;
        const dmg = 12.8 + 5.1 * (lv - 1);
        const curseDur = 3 + 0.3 * lv;
        const curseMul = 0.4 + 0.1 * lv;
        const cx = g.px, cy = g.py + 4;
        g.castPose?.('cast', 0.18);
        for (const e of g.enemiesInRadius(cx, cy, R)) {
            if (!e.alive) continue;
            const ang = Math.atan2(e.y - cy, e.x - cx);
            if (Math.abs(angDiff(ang, base)) > half) continue;
            g.damageEnemy(e, dmg, Math.cos(ang) * 80, Math.sin(ang) * 80);
            e.curseT = Math.max(e.curseT || 0, curseDur);
            e.curseMul = Math.max(e.curseMul || 0, curseMul);
        }
        // spray fx: hình nón mở từ người chơi ra, nên dời tâm hình nửa tầm về phía mục tiêu
        const fxX = cx + Math.cos(base) * R * 0.5;
        const fxY = cy + Math.sin(base) * R * 0.5;
        const hasCone = maSkillFx(g, 'skill_ma_huyet_phun', null, fxX, fxY, Math.round(R * 2), 0.35,
            { rot: base * 180 / Math.PI });
        if (!hasCone) g.fx.spr(CSLASH, cx, cy, Math.round(R * 2), 0.35, { rot: base * 180 / Math.PI, tint: this.col });
        for (let i = 0; i < 10; i++) {
            const a = base - half + 2 * half * Math.random();
            const r = R * (0.3 + Math.random() * 0.7);
            g.fx.particle(cx + Math.cos(a) * r, cy + Math.sin(a) * r,
                Math.cos(a) * 60, Math.sin(a) * 60, 0.4, 3, this.col, 5);
        }
        g.shake(1.5);
        Audio.play('ma_huyet_phun');
    }
}

/** Ma Hóa — biến thân: AoE liên tục + tự gây sát thương, nổ khi kết thúc */
export class MaHoa extends Skill {
    private col = MA_MAIN;
    private transforming = false;
    private elapsed = 0;
    private dur = 0;
    private pulseT = 0;
    update(dt: number, g: GameApi) {
        const lv = this.level;
        if (this.transforming) {
            this.elapsed += dt;
            if (this.elapsed >= this.dur) {
                this.transforming = false;
                // explosion on end
                const R = (120 + 10 * lv) * g.stats.areaMult;
                const dmg = 42.5 + 15.3 * (lv - 1);
                for (const e of g.enemiesInRadius(g.px, g.py, R)) {
                    const a = Math.atan2(e.y - g.py, e.x - g.px);
                    g.damageEnemy(e, dmg, Math.cos(a) * 300, Math.sin(a) * 300);
                }
                const hasBurst = maSkillFx(g, 'skill_huyet_bao', null, g.px, g.py, Math.round(R * 2.5), 0.5, { s1: 1.2 });
                g.fx.ring(g.px, g.py, 20, R, MA_ACCENT, 0.5, 6, true);
                g.fx.pillar(g.px, g.py, 300, R * 0.3, this.col, 0.45);
                if (!hasBurst) g.fx.burst(g.px, g.py, this.col, 20, 300, 3.5, 0.6);
                g.shake(4);
                Audio.play('ma_hoa_no', 0.9);
                return;
            }
            // periodic AoE
            const aoeR = (70 + 6 * lv) * g.stats.areaMult;
            const aoeDmg = 6 + 3 * lv;
            const selfDmg = g.stats.maxHp * 0.015;
            g.selfDamage(selfDmg * dt);
            this.pulseT -= dt;
            if (this.pulseT <= 0) {
                this.pulseT = 0.5;
                maSkillFx(g, 'skill_ma_hoa', null, g.px, g.py, Math.round(aoeR * 2.1), 0.55,
                    { loop: true, fps: 10, ground: true, fadeIn: 0.12 });
            }
            if (Math.floor(this.elapsed * 4) !== Math.floor((this.elapsed - dt) * 4)) {
                for (const e of g.enemiesInRadius(g.px, g.py, aoeR)) {
                    g.damageEnemy(e, aoeDmg);
                }
                g.fx.ring(g.px, g.py, 5, aoeR, this.col, 0.3, 3, true);
            }
            // aura fx
            g.fx.particle(g.px + (Math.random() - 0.5) * aoeR * 1.5, g.py + (Math.random() - 0.5) * aoeR * 1.5 * FLAT,
                0, 30, 0.4, 2.5, this.col, 4);
            return;
        }
        this.timer -= dt;
        if (this.timer > 0) return;
        if (!g.nearestEnemy(g.px, g.py, 350)) { this.timer = 0.2; return; }
        this.timer = this.cd = (16 - 1 * (lv - 1)) * g.stats.cdMult;
        this.transforming = true;
        this.elapsed = 0;
        this.dur = 5 + 0.5 * lv;
        this.pulseT = 0;
        g.castPose?.('raise', 0.3);
        if (!maSkillFx(g, 'skill_ma_hoa', null, g.px, g.py, 180, 0.55,
            { loop: true, fps: 10, ground: true, fadeIn: 0.1 })) {
            g.fx.spr(RUNEBURST, g.px, g.py, 100, 0.5, { tint: this.col });
        }
        g.fx.burst(g.px, g.py, MA_ACCENT, 12, 200, 3, 0.4);
        g.fx.ring(g.px, g.py, 12, 140, MA_ACCENT, 0.45, 5, true);
        // ma khí cuộn quanh thân lúc biến thân
        g.fx.vortex(g.px, g.py, 110, this.col, 0.7, 4);
        Audio.play('ma_hoa', 0.6);
    }
    destroy() { this.transforming = false; }
}

/** Hồn Đoạt — giật hồn mục tiêu mạnh nhất, sát thương theo sinh lực tối đa, hạ gục thì hồi máu */
export class HonDoat extends Skill {
    private col = hex('#e0506a');
    private core = MA_ACCENT;
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const e = bossFirst(g, 420 + 15 * lv);
        if (!e) { this.timer = 0.15; return; }
        this.timer = this.cd = (6.5 - 0.4 * (lv - 1)) * g.stats.cdMult;
        const lowHp = e.hp / e.maxHp < 0.35 + 0.01 * (lv - 1);
        let dmg = 26 + 9 * (lv - 1) + e.maxHp * (0.02 + 0.006 * (lv - 1));
        if (lowHp) dmg *= 1.8;
        const a = Math.atan2(e.y - g.py, e.x - g.px);
        g.castPose?.('cast', 0.18);
        // xích hồn giật từ người chơi sang mục tiêu; hồn tàn thì đòn nặng hơn
        g.fx.bolt([g.px, g.py + 6,
            (g.px + e.x) / 2 + (Math.random() - 0.5) * 50, (g.py + e.y) / 2 + (Math.random() - 0.5) * 50,
            e.x, e.y], this.col, 0.24, 3);
        g.fx.streak(g.px, g.py + 6, e.x, e.y, this.core, 0.18, 5);
        if (!maSkillFx(g, 'skill_hon_doat', null, e.x, e.y, 96 + lv * 8, 0.3, { rot: a * 180 / Math.PI })) {
            g.fx.spr(CSLASH, e.x, e.y, 96 + lv * 8, 0.22, { rot: a * 180 / Math.PI, tint: this.col });
        }
        maSkillFx(g, 'skill_oan_hon', null, e.x, e.y, 26, 0.35,
            { vx: (g.px - e.x) / 0.35, vy: (g.py - e.y) / 0.35, loop: true, fps: 12 });
        g.fx.ring(e.x, e.y, 8, 80 + lv * 6, this.col, 0.35, 4, true);
        g.fx.ring(e.x, e.y, 4, 120 + lv * 8, this.core, 0.45, 2, true);
        g.fx.flash(e.x, e.y, 40 + lv * 4, this.core, 0.2);
        // hồn bị giật khỏi xác bốc thành cột sáng
        g.fx.pillar(e.x, e.y, 220, 30, this.col, 0.35);
        g.fx.burst(e.x, e.y, this.col, 12 + lv * 2, 240, 3, 0.5);
        g.shake(lowHp ? 4 : 2.5);
        Audio.play('ma_hon_doat');
        Audio.play('ma_hon_doat_no', 0.7);
        const wasAlive = e.alive;
        g.damageEnemy(e, dmg, 0, 0, e.boss ? 0.08 : e.elite ? 0.25 : 0);
        if (wasAlive && !e.alive) g.heal(2 + 1 * lv, true);
    }
}
