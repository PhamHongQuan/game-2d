import { hex } from '../core/UI';
import { Sprites } from './Sprites';
import { Audio } from '../core/Audio';
import type { GameApi, Enemy } from './Types';
import { FLAT } from './Fx';
import { TAU, SPARK, ROCK, RUNEBURST, SHIELD, RUNES, HOA_PHU_FX, BANG_PHU_FX, THO_PHU_FX, DOC_PHU_FX, THAI_HU_FX, BAO_PHU_FX, slowEnemy, addPhuMark, phuMarks, clearPhuMarks, phuThrow, bossFirst, bossOrDensest, nextTarget, Skill } from './SkillBase';

// ======================= PHÙ TU =======================

/** Hoả Phù — đánh thường: ném phù lửa, nổ nhỏ và gây cháy. */
export class HoaPhu extends Skill {
    private col = hex('#ff8a4a');
    private core = hex('#ffd06a');
    private burns: { e: Enemy; left: number; tick: number; dmg: number }[] = [];

    update(dt: number, g: GameApi) {
        this.tickBurns(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const n = lv >= 5 ? 3 : lv >= 3 ? 2 : 1;
        const targets = this.pick(g, 460, n);
        if (targets.length === 0) { this.timer = 0.12; return; }
        this.timer = this.cd = (0.95 - 0.06 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('cast', 0.18);
        const dmg = 7.6 + 3.4 * (lv - 1);
        const R = (45 + 5 * (lv - 1)) * g.stats.areaMult;
        const burnDmg = 2.5 + 1.1 * (lv - 1);
        const burnDur = lv >= 6 ? 4 : 3;
        for (let i = 0; i < targets.length; i++) {
            const e = targets[i], tx = e.x, ty = e.y;
            phuThrow(g, g.px, g.py + 8, tx, ty, this.col, 0.14 + i * 0.04, () => {
                for (const en of g.enemiesInRadius(tx, ty, R)) {
                    g.damageEnemy(en, dmg, (en.x - tx) * 2, (en.y - ty) * 2);
                    this.addBurn(en, burnDmg, burnDur);
                    addPhuMark(en, g, 1, 6);
                }
                // hình riêng giữ màu gốc, nhuộm thêm sẽ đục
                if (Sprites.has(HOA_PHU_FX[0])) g.fx.spr(HOA_PHU_FX, tx, ty, Math.round(R * 2.2), 0.4);
                else g.fx.ring(tx, ty, 4, R * 0.8, this.col, 0.26, 5, true);
                g.fx.ring(tx, ty, 6, R, this.core, 0.3, 3, true);
                g.fx.burst(tx, ty, this.col, 6, 120, 2.5, 0.4);
                g.fx.flash(tx, ty, R * 0.7, this.core, 0.16);
            });
        }
        g.shake(0.6);
        Audio.play('shoot', 0.5);
    }

    private pick(g: GameApi, maxR: number, n: number): Enemy[] {
        const list = g.enemiesInRadius(g.px, g.py, maxR).filter(e => g.inReach(e));
        // Yêu Vương / tinh anh luôn được ưu tiên, còn lại chọn quái gần nhất
        list.sort((a, b) => {
            const pa = a.boss ? 0 : a.elite ? 1 : 2;
            const pb = b.boss ? 0 : b.elite ? 1 : 2;
            if (pa !== pb) return pa - pb;
            const da = (a.x - g.px) * (a.x - g.px) + (a.y - g.py) * (a.y - g.py);
            const db = (b.x - g.px) * (b.x - g.px) + (b.y - g.py) * (b.y - g.py);
            return da - db;
        });
        return list.slice(0, n);
    }

    private tickBurns(dt: number, g: GameApi) {
        const arr = this.burns;
        for (let i = arr.length - 1; i >= 0; i--) {
            const b = arr[i];
            if (!b.e.alive || b.left <= 0) { arr.splice(i, 1); continue; }
            b.left -= dt;
            b.tick -= dt;
            if (b.tick > 0) continue;
            b.tick = 0.5;
            g.damageEnemy(b.e, b.dmg);
            g.fx.particle(b.e.x + (Math.random() - 0.5) * 14, b.e.y + 4, 0, 26, 0.24, 2, this.col, 2);
        }
    }

    private addBurn(e: Enemy, dmg: number, dur: number) {
        for (const b of this.burns) {
            if (b.e !== e) continue;
            b.left = Math.max(b.left, dur);
            b.dmg = Math.max(b.dmg, dmg);
            b.tick = Math.min(b.tick, 0.2);
            return;
        }
        this.burns.push({ e, left: dur, tick: 0.2, dmg });
    }

    destroy() { this.burns.length = 0; }
}

/** Hàn Băng Phù — băng vỡ tại cụm quái, sát thương tăng theo Phù Ấn và xoá ấn. */
export class HanBangPhu extends Skill {
    private col = hex('#8fd3ff');
    private core = hex('#e8f8ff');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossOrDensest(g, 420, 90);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (4.4 - 0.3 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('cast', 0.18);
        const tx = t.x, ty = t.y;
        const R = (92 + 8 * (lv - 1)) * g.stats.areaMult;
        const base = 22 + 8 * (lv - 1);
        g.fx.add(0.25, (gr, k) => {
            gr.lineWidth = 2;
            gr.strokeColor = g.fx.col(this.col, 120 + 100 * k);
            const r = R * (1.1 - 0.25 * k);
            gr.ellipse(tx, ty, r, r * FLAT);
            gr.stroke();
            gr.fillColor = g.fx.col(this.col, 35 * k);
            gr.ellipse(tx, ty, R * 0.6, R * 0.6 * FLAT);
            gr.fill();
        }, () => {
            for (const e of g.enemiesInRadius(tx, ty, R)) {
                const marks = phuMarks(e, g);
                g.damageEnemy(e, base * (1 + (0.22 + 0.02 * lv) * marks), 0, 0);
                clearPhuMarks(e);
                if (!e.boss) { e.slowT = 0.55; e.slowMul = 0; }
                else slowEnemy(e, 0.6, 1.1);
                g.fx.spr(SPARK, e.x, e.y + 4, 32, 0.2, { tint: this.core });
            }
            g.fx.spr(SHIELD, tx, ty, R * 2, 0.4, { tint: this.col });
            g.fx.ring(tx, ty, 4, R * 1.15, this.col, 0.5, 2, true);
            // mảnh băng loé quanh vòng đóng băng
            for (let i = 0; i < 8; i++) {
                const a2 = i * TAU / 8;
                g.fx.spr(SPARK, tx + Math.cos(a2) * R * 0.8, ty + Math.sin(a2) * R * FLAT, 28, 0.3, { tint: this.core });
            }
            if (Sprites.has(BANG_PHU_FX[0])) g.fx.spr(BANG_PHU_FX, tx, ty, Math.round(R * 2.2), 0.5);
            // hàn khí bốc lên thành cột rồi tan
            g.fx.pillar(tx, ty, 150, R * 0.3, this.col, 0.35);
            g.fx.ring(tx, ty, 6, R, this.core, 0.35, 3, true);
            g.fx.burst(tx, ty, this.core, 12, 180, 2.5, 0.5);
            g.shake(1.4);
            Audio.play('magnet', 0.6);
        });
    }
}

/** Bát Quái Phù Trận — mở trận pháp bám theo thân: theo nhịp gây sát thương, gắn Phù Ấn, hồi máu và làm chậm; tan thì nổ tung. */
export class BatQuaiPhuTran extends Skill {
    private col = hex('#ffd76a');
    private core = hex('#fff2b8');
    private field: { left: number; tick: number; r: number; dmg: number; heal: number; lv: number } | null = null;

    update(dt: number, g: GameApi) {
        this.updateField(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        this.timer = this.cd = (12.5 - 0.7 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('raise', 0.25);
        const R = (135 + 8 * (lv - 1)) * g.stats.areaMult;
        const dur = 5 + 0.4 * lv;
        this.field = { left: dur, tick: 0, r: R, dmg: 4.2 + 1.5 * (lv - 1), heal: 0.25 + 0.1 * lv, lv };
        if (Sprites.has(RUNES[0])) g.fx.spr(RUNES, g.px, g.py, Math.round(R * 2), 0.7, { tint: this.col, loop: true, fps: 8, spin: 60, ground: true });
        g.fx.ring(g.px, g.py, 8, R, this.core, 0.5, 4, true);
        // trận khai mở: cột kim quang dưới chân
        g.fx.pillar(g.px, g.py, 220, 26, this.col, 0.4);
        // tám điểm sáng bám vành trận bát quái
        for (let i = 0; i < 8; i++) {
            const a = i * TAU / 8;
            g.fx.spr(SPARK, g.px + Math.cos(a) * R, g.py + Math.sin(a) * R * FLAT, 26, 0.4, { tint: this.core });
        }
        // vòng trận bám theo người chơi suốt thời gian hiệu lực
        g.fx.add(dur, (gr, k) => {
            const fade = k > 0.86 ? Math.max(0, (1 - k) / 0.14) : 1;
            const spin = g.time * 0.8;
            gr.lineWidth = 3;
            gr.strokeColor = g.fx.col(this.col, 170 * fade);
            gr.ellipse(g.px, g.py, R, R * FLAT);
            gr.stroke();
            gr.lineWidth = 1.4;
            gr.strokeColor = g.fx.col(this.core, 120 * fade);
            gr.ellipse(g.px, g.py, R * 0.72, R * 0.72 * FLAT);
            gr.stroke();
            gr.fillColor = g.fx.col(this.col, 210 * fade);
            for (let i = 0; i < 8; i++) {
                const a = spin + i * TAU / 8;
                const x = g.px + Math.cos(a) * R * 0.86, y = g.py + Math.sin(a) * R * 0.86 * FLAT;
                gr.rect(x - 4, y - 1.5, 8, 3);
            }
            gr.fill();
        });
        Audio.play('magnet', 0.7);
    }

    private updateField(dt: number, g: GameApi) {
        const f = this.field;
        if (!f) return;
        f.left -= dt;
        f.tick -= dt;
        if (f.tick <= 0) {
            f.tick = 0.5;
            for (const e of g.enemiesInRadius(g.px, g.py, f.r)) {
                g.damageEnemy(e, f.dmg);
                addPhuMark(e, g, 1, 6);
                if (f.lv >= 5) slowEnemy(e, 0.85, 0.5);
            }
            g.heal(f.heal, true);
            for (let i = 0; i < 4; i++) {
                const a = Math.random() * TAU;
                g.fx.particle(g.px + Math.cos(a) * f.r * 0.7, g.py + Math.sin(a) * f.r * 0.7 * FLAT, -Math.cos(a) * 120, -Math.sin(a) * 120, 0.4, 2, this.core, 1);
            }
            g.fx.ring(g.px, g.py, f.r * 0.88, f.r, this.core, 0.32, 2, true);
        }
        if (f.left > 0) return;
        // tan trận: nổ tung, gắn ấn lần cuối
        for (const e of g.enemiesInRadius(g.px, g.py, f.r)) {
            g.damageEnemy(e, f.dmg * 2);
            addPhuMark(e, g, 1, 5);
        }
        g.fx.ring(g.px, g.py, 10, f.r, this.core, 0.45, 5, true);
        g.fx.pillar(g.px, g.py, 260, 34, this.col, 0.4);
        g.fx.burst(g.px, g.py, this.col, 20, 300, 3, 0.6);
        g.fx.flash(g.px, g.py, f.r * 0.6, this.core, 0.18);
        g.shake(2);
        Audio.play('impact', 0.6);
        this.field = null;
    }

    destroy() { this.field = null; }
}

/** Thổ Phù Trấn — đặt bẫy phù dưới đất; quái bước vào hoặc hết giờ thì đất đá trồi lên. */
export class ThoPhuTran extends Skill {
    private col = hex('#d8a05a');
    private core = hex('#ffe0a0');
    private dust = hex('#b08a5a');
    private traps: { x: number; y: number; r: number; left: number; arm: number; dmg: number }[] = [];

    update(dt: number, g: GameApi) {
        this.updateTraps(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossOrDensest(g, 400, 90);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (6.4 - 0.45 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('cast', 0.18);
        const R = (78 + 8 * (lv - 1)) * g.stats.areaMult;
        const dmg = 38.2 + 15.3 * (lv - 1);
        const n = lv >= 6 ? 2 : 1;
        let start: Enemy | null = t;
        for (let i = 0; i < n && start; i++) {
            this.traps.push({ x: start.x, y: start.y, r: R, left: 4.0, arm: 0.35, dmg });
            g.fx.spr('fx_runes_0', start.x, start.y, Math.round(R * 1.4), 4.0, { tint: this.col, spin: 40, loop: true, fps: 8, ground: true });
            g.fx.ring(start.x, start.y, 8, R, this.core, 0.4, 3, true);
            start = i + 1 < n ? nextTarget(g, start.x, start.y, R) : null;
        }
        Audio.play('magnet', 0.5);
    }

    private updateTraps(dt: number, g: GameApi) {
        const arr = this.traps;
        for (let i = arr.length - 1; i >= 0; i--) {
            const t = arr[i];
            t.left -= dt;
            t.arm -= dt;
            if (t.left <= 0) { this.spring(g, t); arr.splice(i, 1); continue; }
            if (t.arm > 0) continue;
            if (g.enemiesInRadius(t.x, t.y, t.r).length > 0) {
                this.spring(g, t);
                arr.splice(i, 1);
            }
        }
    }

    private spring(g: GameApi, t: { x: number; y: number; r: number; dmg: number }) {
        for (const e of g.enemiesInRadius(t.x, t.y, t.r)) {
            const a = Math.atan2(e.y - t.y, e.x - t.x);
            g.damageEnemy(e, t.dmg, Math.cos(a) * 320, Math.sin(a) * 320);
            if (this.level >= 5) addPhuMark(e, g, 1, 6);
        }
        if (Sprites.has(THO_PHU_FX[0])) g.fx.spr(THO_PHU_FX, t.x, t.y, Math.round(t.r * 2.2), 0.55, { ground: true });
        else g.fx.spr(ROCK, t.x, t.y + 10, 128, 0.5);
        g.fx.ring(t.x, t.y, 8, t.r, this.core, 0.4, 4, true);
        g.fx.ring(t.x, t.y, 4, t.r * 1.2, this.dust, 0.5, 6, true);
        // đá vụn bắn lên theo cột đất
        g.fx.pillar(t.x, t.y, 120, t.r * 0.35, this.col, 0.3);
        for (let i = 0; i < 4; i++) {
            const a2 = Math.random() * TAU, r2 = Math.random() * t.r * 0.8;
            g.fx.spr(ROCK, t.x + Math.cos(a2) * r2, t.y + Math.sin(a2) * r2 * FLAT, 38, 0.5);
        }
        g.fx.burst(t.x, t.y, this.core, 12, 200, 3, 0.5);
        g.shake(2.5);
        Audio.play('impact');
    }

    destroy() { this.traps.length = 0; }
}

/** Mộc Phù Hồi Xuân — gieo độc hút sinh lực: mỗi nhịp độc gây sát thương và hồi máu cho người chơi, lan sang quái gần khi nạn nhân chết. */
export class DocPhu extends Skill {
    private col = hex('#8ccf6a');
    private core = hex('#d8f0b0');
    private poisons: { e: Enemy; left: number; tick: number; dmg: number; spread: boolean }[] = [];

    update(dt: number, g: GameApi) {
        this.updatePoisons(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 500);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (5.4 - 0.35 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('cast', 0.18);
        this.poison(g, t, 6 + 0.5 * lv, 6 + 2.2 * (lv - 1), true);
        addPhuMark(t, g, 1, 6);
        if (Sprites.has(DOC_PHU_FX[0])) g.fx.spr(DOC_PHU_FX, t.x, t.y, 80, 0.5, { ground: true });
        else g.fx.spr(RUNEBURST, t.x, t.y, 72, 0.5, { tint: this.col });
        g.fx.ring(t.x, t.y, 4, 36, this.col, 0.3, 3, true);
        Audio.play('magnet', 0.5);
    }

    private poison(g: GameApi, e: Enemy, dur: number, dmg: number, spread: boolean) {
        for (const p of this.poisons) {
            if (p.e !== e) continue;
            p.left = Math.max(p.left, dur);
            p.dmg = Math.max(p.dmg, dmg);
            return;
        }
        this.poisons.push({ e, left: dur, tick: 0, dmg, spread });
        g.fx.spr(SPARK, e.x, e.y, 28, 0.2, { tint: this.core });
    }

    private updatePoisons(dt: number, g: GameApi) {
        const arr = this.poisons;
        for (let i = arr.length - 1; i >= 0; i--) {
            const p = arr[i];
            if (!p.e.alive) {
                if (p.spread) {
                    const near = g.enemiesInRadius(p.e.x, p.e.y, 150).filter(o => o.alive && o !== p.e).slice(0, 2 + Math.floor(this.level / 2));
                    for (const o of near) {
                        this.poison(g, o, Math.max(1.5, p.left * 0.6), Math.max(1, Math.round(p.dmg * 0.6)), false);
                        addPhuMark(o, g, 1, 6);
                    }
                    g.fx.ring(p.e.x, p.e.y, 10, 150, this.col, 0.4, 3, true);
                }
                arr.splice(i, 1);
                continue;
            }
            p.left -= dt;
            p.tick -= dt;
            if (p.tick > 0) continue;
            p.tick = 0.5;
            g.damageEnemy(p.e, p.dmg);
            // hút sinh lực: độc gây bao nhiêu thì hồi lại một phần, giữ Phù Tu đứng vững
            g.heal(0.9 + 0.25 * (this.level - 1), true);
            g.fx.particle(p.e.x, p.e.y, (g.px - p.e.x) * 1.5, (g.py - p.e.y) * 1.5, 0.35, 2, this.core, 4);
            g.fx.spr(SPARK, p.e.x + (Math.random() - 0.5) * 14, p.e.y + 4, 24, 0.18, { tint: this.col });
            // bọt độc nổi lên quanh mục tiêu
            g.fx.particle(p.e.x + (Math.random() - 0.5) * 22, p.e.y + 6, 0, 24 + Math.random() * 16, 0.5, 2.5, this.col, 2);
        }
    }

    destroy() { this.poisons.length = 0; }
}

/** Kim Quang Bạo Phù — kim quang nổ tại cụm quái, kích nổ Phù Ấn để tăng sát thương. */
export class KimQuangBaoPhu extends Skill {
    private col = hex('#ffe28a');
    private core = hex('#fff2b8');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossOrDensest(g, 460, 90);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (5.4 - 0.35 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('cast', 0.18);
        const tx = t.x, ty = t.y;
        const R = (95 + 8 * (lv - 1)) * g.stats.areaMult;
        const base = 26 + 9 * (lv - 1);
        g.fx.add(0.2, (gr, k) => {
            gr.lineWidth = 2;
            gr.strokeColor = g.fx.col(this.col, 120 + 100 * k);
            const r = R * (1.1 - 0.2 * k);
            gr.ellipse(tx, ty, r, r * FLAT);
            gr.stroke();
            gr.fillColor = g.fx.col(this.col, 30 + 40 * k);
            gr.ellipse(tx, ty, R * 0.55, R * 0.55 * FLAT);
            gr.fill();
        }, () => {
            for (const e of g.enemiesInRadius(tx, ty, R)) {
                const m = phuMarks(e, g);
                g.damageEnemy(e, base * (1 + (0.2 + 0.01 * lv) * m), 0, 0);
                clearPhuMarks(e);
            }
            // kim quang xông thẳng lên trời
            g.fx.pillar(tx, ty, 320, R * 0.4, this.col, 0.4);
            g.fx.ring(tx, ty, 6, R, this.core, 0.4, 4, true);
            g.fx.ring(tx, ty, 4, R * 1.2, this.col, 0.5, 2, true);
            // tia kim quang bắn ra từ vành nổ
            for (let i = 0; i < 8; i++) {
                const a2 = i * TAU / 8;
                g.fx.spr(SPARK, tx + Math.cos(a2) * R, ty + Math.sin(a2) * R * FLAT, 30, 0.28, { tint: this.core });
            }
            g.fx.flash(tx, ty, R * 0.7, this.core, 0.22);
            g.fx.burst(tx, ty, this.col, 14, 240, 3, 0.5);
            g.shake(2);
            Audio.play('impact', 0.8);
        });
    }
}

/** Vạn Phù Tề Phát — phóng một làn phù hình quạt, mỗi lá nổ nhỏ tại điểm chạm. */
export class VanPhuTePhat extends Skill {
    private col = hex('#ffd76a');
    private core = hex('#fff2b8');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 460);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (4.4 - 0.3 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('cast', 0.18);
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const n = 6 + lv;
        const dmg = 11 + 3.8 * (lv - 1);
        const R = (30 + 2 * lv) * g.stats.areaMult;
        const dist = Math.max(110, Math.min(360, Math.hypot(t.x - g.px, t.y - g.py)));
        for (let i = 0; i < n; i++) {
            const a = base + (i - (n - 1) / 2) * 0.075;
            const tx = g.px + Math.cos(a) * dist, ty = g.py + Math.sin(a) * dist;
            phuThrow(g, g.px, g.py + 8, tx, ty, this.col, 0.12 + i * 0.015, () => {
                for (const e of g.enemiesInRadius(tx, ty, R)) {
                    g.damageEnemy(e, dmg);
                    addPhuMark(e, g, 1, 6);
                }
                g.fx.ring(tx, ty, 4, R, this.core, 0.24, 2, true);
                g.fx.flash(tx, ty, R * 0.6, this.col, 0.14);
                g.fx.burst(tx, ty, this.col, 4, 110, 2, 0.32);
            });
        }
        g.fx.spr('fx_runes_0', g.px, g.py, 84, 0.3, { tint: this.col, spin: 120, ground: true });
        g.shake(1.5);
        Audio.play('shoot', 0.7);
    }
}

/** Thái Hư Phù — vòng xoáy hút kẻ địch vào tâm, gây sát thương theo nhịp và nổ tan khi kết thúc. */
export class ThaiHuPhu extends Skill {
    private col = hex('#c8a0f0');
    private core = hex('#efe0ff');
    private fields: { x: number; y: number; r: number; left: number; tick: number; pull: number; dmg: number }[] = [];

    update(dt: number, g: GameApi) {
        this.updateFields(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossOrDensest(g, 420, 100);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (8.2 - 0.6 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('raise', 0.25);
        const R = (110 + 10 * (lv - 1)) * g.stats.areaMult;
        const dur = 2.2 + 0.2 * lv;
        this.fields.push({ x: t.x, y: t.y, r: R, left: dur, tick: 0, pull: 180 + 25 * lv, dmg: 6 + 2.2 * (lv - 1) });
        if (Sprites.has(THAI_HU_FX[0])) g.fx.spr(THAI_HU_FX, t.x, t.y, Math.round(R * 2), dur, { loop: true, fps: 6, ground: true });
        else g.fx.spr(RUNEBURST, t.x, t.y, Math.round(R * 2), 0.6, { tint: this.col });
        g.fx.spr('fx_runes_0', t.x, t.y, Math.round(R * 1.6), dur, { tint: this.col, spin: 120, loop: true, fps: 8, ground: true });
        // lốc hư không cuốn quái vào tâm suốt thời gian trận
        g.fx.vortex(t.x, t.y, R * 0.8, this.col, dur, 4);
        g.fx.ring(t.x, t.y, 8, R, this.core, 0.5, 4, true);
        // tia sáng ở vành vòng xoáy
        for (let i = 0; i < 8; i++) {
            const a = i * TAU / 8;
            g.fx.spr(SPARK, t.x + Math.cos(a) * R, t.y + Math.sin(a) * R * FLAT, 26, 0.35, { tint: this.core });
        }
        Audio.play('magnet', 0.8);
    }

    private updateFields(dt: number, g: GameApi) {
        const arr = this.fields;
        for (let i = arr.length - 1; i >= 0; i--) {
            const f = arr[i];
            f.left -= dt;
            if (f.left <= 0) {
                for (const e of g.enemiesInRadius(f.x, f.y, f.r)) {
                    g.damageEnemy(e, f.dmg * (this.level >= 6 ? 2.8 : 2.1));
                    addPhuMark(e, g, 1, 5);
                }
                g.fx.ring(f.x, f.y, 10, f.r, this.core, 0.4, 4, true);
                g.fx.flash(f.x, f.y, f.r * 0.5, this.core, 0.2);
                g.fx.burst(f.x, f.y, this.col, 14, 220, 3, 0.5);
                arr.splice(i, 1);
                continue;
            }
            const list = g.enemiesInRadius(f.x, f.y, f.r);
            for (const e of list) {
                if (e.boss) continue;
                const dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1;
                if (d > 18) { e.kx = dx / d * f.pull; e.ky = dy / d * f.pull; }
            }
            f.tick -= dt;
            if (f.tick > 0) continue;
            f.tick = 0.4;
            for (const e of list) {
                g.damageEnemy(e, f.dmg);
                slowEnemy(e, 0.7, 0.5);
            }
            for (let k = 0; k < 5; k++) {
                const a = Math.random() * TAU, rr = Math.random() * f.r;
                g.fx.particle(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr * FLAT, -Math.cos(a) * 130, -Math.sin(a) * 130, 0.5, 2, this.col, 1);
            }
            g.fx.ring(f.x, f.y, 8, f.r, this.col, 0.35, 2, true);
        }
    }

    destroy() { this.fields.length = 0; }
}

/** Bạo Phù — gắn phù nổ lên mục tiêu, sau 1,2 giây phát nổ lan; chết sớm thì nổ sớm và mạnh hơn. */
export class BaoPhu extends Skill {
    private col = hex('#ff6a5a');
    private core = hex('#ffe0a0');
    private marks: { e: Enemy; x: number; y: number; left: number; total: number; dmg: number; r: number }[] = [];

    update(dt: number, g: GameApi) {
        this.updateMarks(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 500);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (6.5 - 0.45 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('cast', 0.18);
        const dmg = 30.6 + 11 * (lv - 1);
        const r = (78 + 8 * (lv - 1)) * g.stats.areaMult;
        this.marks.push({ e: t, x: t.x, y: t.y, left: 1.2, total: 1.2, dmg, r });
        addPhuMark(t, g, 2, 6);
        g.fx.spr(RUNEBURST, t.x, t.y, Math.round(r * 1.2), 1.2, { tint: this.col });
        g.fx.spr('fx_runes_0', t.x, t.y, 80, 1.2, { tint: this.col, spin: 90, loop: true, fps: 8, ground: true });
        Audio.play('magnet', 0.5);
    }

    private updateMarks(dt: number, g: GameApi) {
        const arr = this.marks;
        for (let i = arr.length - 1; i >= 0; i--) {
            const m = arr[i];
            m.left -= dt;
            if (!m.e.alive) {
                this.detonate(g, m, this.level >= 5 ? 1.5 : 1);
                arr.splice(i, 1);
                continue;
            }
            m.x = m.e.x;
            m.y = m.e.y;
            if (m.left <= 0) {
                this.detonate(g, m, 1);
                arr.splice(i, 1);
            }
        }
    }

    private detonate(g: GameApi, m: { x: number; y: number; dmg: number; r: number }, mult: number) {
        const R = m.r * mult, dmg = m.dmg * mult;
        for (const e of g.enemiesInRadius(m.x, m.y, R)) {
            const marks = phuMarks(e, g);
            g.damageEnemy(e, dmg * (1 + 0.2 * marks));
            clearPhuMarks(e);
        }
        if (Sprites.has(BAO_PHU_FX[0])) g.fx.spr(BAO_PHU_FX, m.x, m.y, Math.round(R * 2.2), 0.5);
        g.fx.ring(m.x, m.y, 8, R, this.core, 0.4, 4, true);
        g.fx.ring(m.x, m.y, 4, R * 1.2, this.col, 0.5, 6, true);
        g.fx.flash(m.x, m.y, R * 0.6, this.core, 0.2);
        g.fx.burst(m.x, m.y, this.col, 12, 220, 3, 0.5);
        g.shake(2.5);
        Audio.play('impact', 0.7);
    }

    destroy() { this.marks.length = 0; }
}

/** Diệt Vương Phù — dồn linh lực vào một lá phù, phóng thẳng vào mục tiêu ưu tiên Yêu Vương, sát thương đơn mục tiêu theo phần trăm sinh lực. */
export class DietVuongPhu extends Skill {
    private col = hex('#ff7a3a');
    private core = hex('#fff2c0');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 560);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (9.5 - 0.5 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('raise', 0.3);
        const e = t;
        // vệt ngắm và phù văn tụ lực ở tay
        g.fx.streak(g.px, g.py + 10, e.x, e.y, this.col, 0.22, 3);
        g.fx.spr('fx_runes_0', g.px, g.py + 8, 80, 0.3, { tint: this.col, spin: 120 });
        const dur = 0.24;
        if (Sprites.has('proj_phu')) {
            const dx = e.x - g.px, dy = e.y - (g.py + 10);
            const rot = Math.atan2(dy, dx) * 180 / Math.PI - 90;
            g.fx.spr('proj_phu', g.px, g.py + 10, 34, dur, { rot, tint: this.col, vx: dx / dur, vy: dy / dur });
        }
        g.fx.add(dur, () => {
            if (!e.alive) return;
            const x = e.x, y = e.y;
            // ăn theo sinh lực mục tiêu để không bị lỗi thời khi Yêu Vương lên máu theo thời gian
            const pct = 0.025 + 0.005 * (lv - 1);
            const flat = 18.7 + 8.5 * (lv - 1);
            g.damageEnemy(e, e.maxHp * pct + flat, 0, 0, e.boss ? 0.05 : e.elite ? 0.3 : 0);
            addPhuMark(e, g, 2, 6);
            if (Sprites.has('proj_bigphu')) g.fx.spr('proj_bigphu', x, y, 96, 0.4, { tint: this.col, rot: Math.random() * 360 - 180 });
            // phù nổ thành cột lửa, sóng nằm sát đất
            g.fx.pillar(x, y, 380, 44, this.col, 0.45);
            g.fx.ring(x, y, 10, 96, this.core, 0.45, 5, true);
            g.fx.ring(x, y, 6, 150, this.col, 0.55, 4, true);
            g.fx.flash(x, y, 80, this.core, 0.25);
            g.fx.burst(x, y, this.col, 24, 320, 4, 0.6);
            g.shake(6);
            Audio.play('impact');
        });
        Audio.play('shoot', 0.8);
    }
}
