import { Node, Sprite, Color, Graphics } from 'cc';
import { hex, mkNode } from '../core/UI';
import { Sprites } from './Sprites';
import { Audio } from '../core/Audio';
import type { GameApi, Enemy } from './Types';
import { FLAT } from './Fx';
import { TAU, SPARK, ROCK, RUNEBURST, SHIELD, RUNES, HOA_PHU_FX, BANG_PHU_FX, THO_PHU_FX, DOC_PHU_FX, THAI_HU_FX, BAO_PHU_FX, NO_LUA, NO_LUA_LON, NO_BANG, NO_VANG, PHEP_BANG, PHEP_THANH, PHEP_TIM, GAI_DA, KIM_QUANG, NO_SAO, PHU_LA, slowEnemy, addPhuMark, phuMarks, clearPhuMarks, phuThrow, bossFirst, bossOrDensest, nextTarget, Skill } from './SkillBase';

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
                if (Sprites.has(NO_LUA[0])) g.fx.spr(NO_LUA, tx, ty + 6, Math.round(R * 1.8), 0.5);
                else {
                    g.fx.ring(tx, ty, 6, R, this.core, 0.3, 3, true);
                    g.fx.flash(tx, ty, R * 0.7, this.core, 0.16);
                }
                g.fx.burst(tx, ty, this.col, 6, 120, 2.5, 0.4);
            });
        }
        g.shake(0.6);
        Audio.play('phu_hoa', 0.5);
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
            const iceFx = Sprites.has(NO_BANG[0]);
            if (iceFx) g.fx.spr(PHEP_BANG, tx, ty, Math.round(R * 2.4), 0.6, { ground: true });
            else {
                g.fx.spr(SHIELD, tx, ty, R * 2, 0.4, { tint: this.col });
                g.fx.ring(tx, ty, 4, R * 1.15, this.col, 0.5, 2, true);
            }
            // mảnh băng loé quanh vòng đóng băng
            for (let i = 0; i < 8; i++) {
                const a2 = i * TAU / 8;
                g.fx.spr(SPARK, tx + Math.cos(a2) * R * 0.8, ty + Math.sin(a2) * R * FLAT, 28, 0.3, { tint: this.core });
            }
            if (Sprites.has(BANG_PHU_FX[0])) g.fx.spr(BANG_PHU_FX, tx, ty, Math.round(R * 2.2), 0.5);
            if (iceFx) g.fx.spr(NO_BANG, tx, ty + 8, Math.round(R * 1.7), 0.55);
            else {
                // hàn khí bốc lên thành cột rồi tan
                g.fx.pillar(tx, ty, 150, R * 0.3, this.col, 0.35);
                g.fx.ring(tx, ty, 6, R, this.core, 0.35, 3, true);
            }
            g.fx.burst(tx, ty, this.core, 12, 180, 2.5, 0.5);
            g.shake(1.4);
            Audio.play('phu_bang', 0.6);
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
        if (Sprites.has(PHEP_THANH[0])) g.fx.spr(PHEP_THANH, g.px, g.py, Math.round(R * 2.2), 0.7, { ground: true });
        else {
            g.fx.ring(g.px, g.py, 8, R, this.core, 0.5, 4, true);
            // trận khai mở: cột kim quang dưới chân
            g.fx.pillar(g.px, g.py, 220, 26, this.col, 0.4);
        }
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
        Audio.play('phu_bat_quai', 0.7);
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
        if (Sprites.has(NO_VANG[0])) {
            g.fx.spr(PHEP_THANH, g.px, g.py, Math.round(f.r * 2.4), 0.6, { ground: true });
            g.fx.spr(NO_VANG, g.px, g.py + 10, Math.round(f.r * 1.4), 0.6);
        } else {
            g.fx.ring(g.px, g.py, 10, f.r, this.core, 0.45, 5, true);
            g.fx.pillar(g.px, g.py, 260, 34, this.col, 0.4);
            g.fx.flash(g.px, g.py, f.r * 0.6, this.core, 0.18);
        }
        g.fx.burst(g.px, g.py, this.col, 20, 300, 3, 0.6);
        g.shake(2);
        Audio.play('phu_bat_quai_no', 0.6);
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
        Audio.play('phu_tho', 0.5);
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
        if (Sprites.has(GAI_DA[0])) {
            // gai đá đâm lên quanh tâm trấn
            // gai nằm ở nửa dưới khung: đặt tâm khung cao hơn một nửa cỡ để chân gai đúng tâm vòng trấn
            const big = Math.round(t.r * 1.6), side = Math.round(t.r * 1.0);
            g.fx.spr(GAI_DA, t.x - t.r * 0.5, t.y + side * 0.5 - 2, side, 0.55);
            g.fx.spr(GAI_DA, t.x + t.r * 0.5, t.y + side * 0.5 - 2, side, 0.55);
            g.fx.spr(GAI_DA, t.x, t.y + big * 0.5 - t.r * 0.1, big, 0.6);
        } else {
            g.fx.ring(t.x, t.y, 8, t.r, this.core, 0.4, 4, true);
            g.fx.ring(t.x, t.y, 4, t.r * 1.2, this.dust, 0.5, 6, true);
            // đá vụn bắn lên theo cột đất
            g.fx.pillar(t.x, t.y, 120, t.r * 0.35, this.col, 0.3);
        }
        for (let i = 0; i < 4; i++) {
            const a2 = Math.random() * TAU, r2 = Math.random() * t.r * 0.8;
            g.fx.spr(ROCK, t.x + Math.cos(a2) * r2, t.y + Math.sin(a2) * r2 * FLAT, 38, 0.5);
        }
        g.fx.burst(t.x, t.y, this.core, 12, 200, 3, 0.5);
        g.shake(2.5);
        Audio.play('phu_tho_no');
    }

    destroy() { this.traps.length = 0; }
}

/** Mộc Phù Hồi Xuân — phù nổ thành hạt giống bám lên mục tiêu, dây leo quấn quanh thân, mỗi nhịp hút sinh lực thành đốm sáng bay về người chơi. Nạn nhân chết thì hạt giống nảy sang quái gần. */
interface MocPoison { e: Enemy; left: number; tick: number; dmg: number; spread: boolean; age: number; ph: number; }
export class DocPhu extends Skill {
    private col = hex('#8ccf6a');
    private core = hex('#d8f0b0');
    private poisons: MocPoison[] = [];
    private gfx: Graphics | null = null;
    private VINE0 = hex('#2a6b26');
    private VINE1 = hex('#5cc23c');
    private LEAF = hex('#a8e878');
    private ORB = hex('#6fd04a');
    private ORB_CORE = hex('#ecffd8');

    update(dt: number, g: GameApi) {
        this.updatePoisons(dt, g);
        this.drawVines(g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 500);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (5.4 - 0.35 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('cast', 0.18);
        // lá phù bay tới, nổ thành ba hạt giống nảy lên rồi bám vào mục tiêu
        phuThrow(g, g.px, g.py + 8, t.x, t.y, this.col, 0.22, () => {
            if (Sprites.has(DOC_PHU_FX[0])) g.fx.spr(DOC_PHU_FX, t.x, t.y, 90, 0.5, { ground: true });
            else g.fx.spr(RUNEBURST, t.x, t.y, 80, 0.5, { tint: this.col });
            g.fx.burst(t.x, t.y + 8, this.col, 6, 90, 2, 0.35);
            for (let i = 0; i < 3; i++) this.seed(g, t.x, t.y + 10, t, 0.18 + i * 0.05, (i - 1) * 26);
            g.fx.add(0.3, () => { }, () => {
                if (!t.alive) return;
                this.poison(g, t, 6 + 0.5 * lv, 6 + 2.2 * (lv - 1), true);
                addPhuMark(t, g, 1, 6);
            });
        });
        Audio.play('phu_moc', 0.5);
    }

    /** hạt giống pixel nảy theo đường vòng cung, đáp đúng thân mục tiêu dù nó đang chạy */
    private seed(g: GameApi, x0: number, y0: number, e: Enemy, life: number, side: number) {
        const P = 3;
        g.fx.add(life, (gr, k) => {
            const x1 = e.x, y1 = e.y + e.radius * 0.3;
            const x = x0 + (x1 - x0) * k + side * Math.sin(k * Math.PI) * 0.6;
            const y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 34;
            const sx = Math.round(x / P) * P, sy = Math.round(y / P) * P;
            gr.fillColor = g.fx.col(this.VINE0, 255);
            gr.rect(sx - P, sy - P * 1.5, P * 2, P * 3);
            gr.fill();
            gr.fillColor = g.fx.col(this.LEAF, 255);
            gr.rect(sx - P, sy, P, P);
            gr.fill();
        }, () => { if (e.alive) g.fx.spr(SPARK, e.x, e.y + e.radius * 0.3, 22, 0.15, { tint: this.core }); });
    }

    private poison(g: GameApi, e: Enemy, dur: number, dmg: number, spread: boolean) {
        for (const p of this.poisons) {
            if (p.e !== e) continue;
            p.left = Math.max(p.left, dur);
            p.dmg = Math.max(p.dmg, dmg);
            return;
        }
        this.poisons.push({ e, left: dur, tick: 0, dmg, spread, age: 0, ph: Math.random() * TAU });
    }

    /** dây leo pixel quấn xoắn quanh thân nạn nhân: nửa sau tối, nửa trước sáng, có lá nhú */
    private drawVines(g: GameApi) {
        if (!this.gfx) {
            this.gfx = mkNode('MocVines', g.projLayer).addComponent(Graphics);
        }
        const gr = this.gfx;
        gr.clear();
        const P = 3;
        const snap = (v: number) => Math.round(v / P) * P;
        for (const p of this.poisons) {
            const e = p.e;
            if (!e.alive) continue;
            const grow = Math.min(1, p.age / 0.4);
            const a = 255;
            const R = e.radius * 0.9, feet = e.y - e.radius * 0.5;
            const N = Math.ceil(e.radius * 2.2 * grow / P);
            for (let strand = 0; strand < 2; strand++) {
                for (let i = 0; i < N; i++) {
                    const ang = p.ph + strand * Math.PI + i * 0.32 + p.age * 1.6;
                    const taper = 1 - 0.3 * i / Math.max(1, N);
                    const x = snap(e.x + Math.cos(ang) * R * taper), y = snap(feet + i * P);
                    const front = Math.sin(ang) < 0;
                    gr.fillColor = g.fx.col(front ? this.VINE1 : this.VINE0, front ? a : a * 0.75);
                    gr.rect(x - P / 2, y, P, P);
                    gr.fill();
                    if (front && i % 4 === 2) {
                        gr.fillColor = g.fx.col(this.LEAF, a);
                        gr.rect(x + (Math.cos(ang) > 0 ? P / 2 : -P * 1.5), y + P, P, P);
                        gr.fill();
                    }
                }
            }
        }
    }

    /** một đốm sinh lực bay vòng cung từ nạn nhân về người chơi đang di chuyển */
    private orb(g: GameApi, x0: number, y0: number, delay: number) {
        const life = 0.5;
        const lift = 30 + Math.random() * 30, P = 3;
        g.fx.add(delay + life, (gr, k) => {
            const q = (k * (delay + life) - delay) / life;
            if (q < 0) return;
            const x1 = g.px, y1 = g.py + 18;
            const x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * lift;
            const sx = Math.round(x / P) * P, sy = Math.round(y / P) * P;
            gr.fillColor = g.fx.col(this.ORB, 230);
            gr.rect(sx - P * 1.5, sy - P / 2, P * 3, P);
            gr.rect(sx - P / 2, sy - P * 1.5, P, P * 3);
            gr.fill();
            gr.fillColor = g.fx.col(this.ORB_CORE, 255);
            gr.rect(sx - P / 2, sy - P / 2, P, P);
            gr.fill();
        }, () => g.fx.spr(SPARK, g.px, g.py + 18, 22, 0.15, { tint: this.core }));
    }

    private updatePoisons(dt: number, g: GameApi) {
        const arr = this.poisons;
        for (let i = arr.length - 1; i >= 0; i--) {
            const p = arr[i];
            if (!p.e.alive) {
                if (p.spread) {
                    const near = g.enemiesInRadius(p.e.x, p.e.y, 150).filter(o => o.alive && o !== p.e).slice(0, 2 + Math.floor(this.level / 2));
                    // hạt giống nảy từ xác sang từng con kế bên
                    for (const o of near) {
                        this.seed(g, p.e.x, p.e.y + 8, o, 0.3, 0);
                        this.poison(g, o, Math.max(1.5, p.left * 0.6), Math.max(1, Math.round(p.dmg * 0.6)), false);
                        addPhuMark(o, g, 1, 6);
                    }
                    g.fx.burst(p.e.x, p.e.y + 8, this.col, 8, 120, 2.5, 0.4);
                }
                arr.splice(i, 1);
                continue;
            }
            p.age += dt;
            p.left -= dt;
            p.tick -= dt;
            if (p.tick > 0) continue;
            p.tick = 0.5;
            g.damageEnemy(p.e, p.dmg);
            // hút sinh lực: độc gây bao nhiêu thì hồi lại một phần, giữ Phù Tu đứng vững
            g.heal(0.9 + 0.25 * (this.level - 1), true);
            const n = g.fx.busy() ? 1 : 3;
            for (let k = 0; k < n; k++) this.orb(g, p.e.x + (Math.random() - 0.5) * p.e.radius, p.e.y + p.e.radius * 0.5, k * 0.08);
        }
    }

    destroy() {
        this.poisons.length = 0;
        if (this.gfx && this.gfx.node.isValid) this.gfx.node.destroy();
        this.gfx = null;
    }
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
        const kq = Sprites.has(KIM_QUANG[0]);
        // tụ lực: vành kim quang hiện dưới đất trước khi nổ
        if (kq) g.fx.spr(PHEP_THANH, tx, ty, Math.round(R * 2.4), 0.75, { ground: true });
        g.fx.add(0.2, (gr, k) => {
            if (kq) return;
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
            if (kq) {
                // kim quang xông thẳng lên trời: chân chùm tia đặt đúng tâm nổ, nổ sao vàng ở gốc
                const h = Math.round(R * 2.6);
                g.fx.spr(KIM_QUANG, tx, ty + h / 2 - 6, h, 0.5);
                g.fx.spr(NO_SAO, tx, ty + 8, Math.round(R * 1.4), 0.45);
            } else {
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
            }
            g.shake(2);
            Audio.play('phu_kim_quang', 0.8);
        });
    }
}

/** Vạn Phù Tề Phát — phù bay lên xếp quạt trên đầu, lơ lửng một nhịp rồi lần lượt lao vào kẻ địch, nổ nhỏ tại điểm chạm. */
interface PhuLeaf { node: Node; sp: Sprite; st: 0 | 1 | 2; t: number; launch: number; fan: number; x: number; y: number; tgt: Enemy | null; vx: number; vy: number; }
export class VanPhuTePhat extends Skill {
    private col = hex('#ffd76a');
    private core = hex('#fff2b8');
    private leaves: PhuLeaf[] = [];
    private pool: PhuLeaf[] = [];
    private shot = 0;
    private dmg = 0;
    private R = 0;

    update(dt: number, g: GameApi) {
        this.updateLeaves(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 460);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (4.4 - 0.3 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('raise', 0.3);
        const n = 6 + lv;
        this.dmg = 11 + 3.8 * (lv - 1);
        this.R = (30 + 2 * lv) * g.stats.areaMult;
        for (let i = 0; i < n; i++) {
            const lf = this.pool.pop() || this.makeLeaf(g);
            lf.node.active = true;
            lf.st = 0; lf.t = 0; lf.tgt = null;
            // quạt trên đầu từ trái sang phải, lá trái phóng trước
            lf.fan = Math.PI * (0.85 - 0.7 * i / (n - 1));
            lf.launch = 0.5 + i * 0.05;
            lf.x = g.px; lf.y = g.py + 8;
            this.leaves.push(lf);
        }
        g.fx.spr('fx_runes_0', g.px, g.py, 84, 0.4, { tint: this.col, spin: 120, ground: true });
        Audio.play('phu_van_tu', 0.5);
    }

    private makeLeaf(g: GameApi): PhuLeaf {
        const node = mkNode('VanPhuLa', g.projLayer);
        const sp = Sprites.make(node, Sprites.has(PHU_LA) ? PHU_LA : 'proj_phu', 34, 34);
        return { node, sp, st: 0, t: 0, launch: 0, fan: 0, x: 0, y: 0, tgt: null, vx: 0, vy: 0 };
    }

    private updateLeaves(dt: number, g: GameApi) {
        const RISE = 0.3, FR = 64, SPEED = 720;
        const cx = g.px, cy = g.py + 34;
        for (let i = this.leaves.length - 1; i >= 0; i--) {
            const lf = this.leaves[i];
            lf.t += dt;
            if (lf.st < 2) {
                // bay lên chỗ trong quạt rồi lơ lửng, bám theo người
                const sx = cx + Math.cos(lf.fan) * FR, sy = cy + Math.sin(lf.fan) * FR * 0.8;
                const k = Math.min(1, lf.t / RISE), e = 1 - (1 - k) * (1 - k);
                const bob = lf.st === 1 ? Math.sin(lf.t * 9 + lf.fan * 4) * 2 : 0;
                lf.x = g.px + (sx - g.px) * e;
                lf.y = g.py + 8 + (sy - g.py - 8) * e + bob;
                if (k >= 1) lf.st = 1;
                lf.node.setPosition(lf.x, lf.y);
                lf.node.angle = lf.fan * 180 / Math.PI - 90;
                const sc = 0.4 + 0.6 * e;
                lf.node.setScale(sc, sc);
                if (lf.t >= lf.launch) {
                    lf.st = 2; lf.t = 0;
                    lf.tgt = this.pick(g);
                    const a = lf.tgt ? Math.atan2(lf.tgt.y - lf.y, lf.tgt.x - lf.x) : lf.fan;
                    lf.vx = Math.cos(a) * SPEED; lf.vy = Math.sin(a) * SPEED;
                    g.fx.spr(SPARK, lf.x, lf.y, 24, 0.15, { tint: this.core });
                    Audio.play('phu_van_bay', 0.35);
                }
                continue;
            }
            // lao vào mục tiêu, bám theo nếu nó di chuyển
            if (lf.tgt && lf.tgt.alive) {
                const a = Math.atan2(lf.tgt.y - lf.y, lf.tgt.x - lf.x);
                lf.vx = Math.cos(a) * SPEED; lf.vy = Math.sin(a) * SPEED;
            }
            lf.x += lf.vx * dt; lf.y += lf.vy * dt;
            lf.node.setPosition(lf.x, lf.y);
            lf.node.angle = Math.atan2(lf.vy, lf.vx) * 180 / Math.PI - 90;
            lf.node.setScale(1, 1);
            g.fx.particle(lf.x, lf.y, 0, 0, 0.2, 2, this.col, 4);
            const reach = lf.tgt && lf.tgt.alive && Math.hypot(lf.tgt.x - lf.x, lf.tgt.y - lf.y) < lf.tgt.radius + 10;
            if (reach || lf.t > 0.9) {
                this.boom(g, lf.x, lf.y);
                lf.node.active = false;
                this.leaves.splice(i, 1);
                this.pool.push(lf);
            }
        }
    }

    /** chia lá phù cho các kẻ địch gần nhất, lá sau nhắm con kế tiếp */
    private pick(g: GameApi): Enemy | null {
        const list = g.enemiesInRadius(g.px, g.py, 460).filter(e => e.alive);
        if (!list.length) return null;
        list.sort((p, q) => (p.x - g.px) ** 2 + (p.y - g.py) ** 2 - ((q.x - g.px) ** 2 + (q.y - g.py) ** 2));
        return list[this.shot++ % Math.min(list.length, 6)];
    }

    private boom(g: GameApi, x: number, y: number) {
        for (const e of g.enemiesInRadius(x, y, this.R)) {
            g.damageEnemy(e, this.dmg);
            addPhuMark(e, g, 1, 6);
        }
        if (Sprites.has(NO_VANG[0])) g.fx.spr(NO_VANG, x, y + 6, Math.round(this.R * 2.4), 0.4);
        else {
            g.fx.ring(x, y, 4, this.R, this.core, 0.24, 2, true);
            g.fx.flash(x, y, this.R * 0.6, this.col, 0.14);
        }
        g.fx.burst(x, y, this.col, 4, 110, 2, 0.32);
        Audio.play('phu_van_no', 0.3);
    }

    destroy() {
        for (const lf of this.leaves.concat(this.pool)) if (lf.node.isValid) lf.node.destroy();
        this.leaves.length = 0;
        this.pool.length = 0;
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
        Audio.play('phu_thai_hu', 0.8);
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
                if (Sprites.has(PHEP_TIM[0])) g.fx.spr(PHEP_TIM, f.x, f.y, Math.round(f.r * 2.4), 0.6);
                else {
                    g.fx.ring(f.x, f.y, 10, f.r, this.core, 0.4, 4, true);
                    g.fx.flash(f.x, f.y, f.r * 0.5, this.core, 0.2);
                }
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
        Audio.play('phu_bao_dan', 0.5);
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
        if (Sprites.has(NO_LUA_LON[0])) g.fx.spr(NO_LUA_LON, m.x, m.y + 10, Math.round(R * 1.8), 0.6);
        else {
            g.fx.ring(m.x, m.y, 8, R, this.core, 0.4, 4, true);
            g.fx.ring(m.x, m.y, 4, R * 1.2, this.col, 0.5, 6, true);
            g.fx.flash(m.x, m.y, R * 0.6, this.core, 0.2);
        }
        g.fx.burst(m.x, m.y, this.col, 12, 220, 3, 0.5);
        g.shake(2.5);
        Audio.play('phu_bao_no', 0.7);
    }

    destroy() { this.marks.length = 0; }
}

/** Diệt Vương Phù — lá phù truy mệnh dán lên trán mục tiêu, trấn nó đứng im rồi bùng cháy, sát thương theo sinh lực. */
interface DietSeal { e: Enemy; node: Node; sp: Sprite; st: 0 | 1; t: number; x: number; y: number; }
export class DietVuongPhu extends Skill {
    private col = hex('#ff7a3a');
    private core = hex('#fff2c0');
    private seals: DietSeal[] = [];
    private tmp = new Color();

    update(dt: number, g: GameApi) {
        this.updateSeals(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 560);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (9.5 - 0.5 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('raise', 0.3);
        const node = mkNode('DietVuongLa', g.projLayer);
        const sp = Sprites.make(node, Sprites.has(PHU_LA) ? PHU_LA : 'proj_phu', 44, 44);
        this.seals.push({ e: t, node, sp, st: 0, t: 0, x: g.px, y: g.py + 14 });
        g.fx.spr('fx_runes_0', g.px, g.py + 8, 80, 0.3, { tint: this.col, spin: 120 });
        Audio.play('phu_diet_nem', 0.8);
    }

    private updateSeals(dt: number, g: GameApi) {
        const FLY = 760, HOLD = 0.8;
        for (let i = this.seals.length - 1; i >= 0; i--) {
            const s = this.seals[i];
            const e = s.e;
            s.t += dt;
            // trán yêu quái: phía trên tâm thân một chút
            const hx = e.x, hy = e.y + e.radius * 0.9;
            if (s.st === 0) {
                // bay tới trán, xoay mũi theo hướng bay
                const dx = hx - s.x, dy = hy - s.y, d = Math.hypot(dx, dy);
                const step = FLY * dt;
                if (!e.alive || s.t > 1.2) { this.burn(g, s); this.seals.splice(i, 1); continue; }
                if (d <= step + 4) {
                    s.st = 1; s.t = 0; s.x = hx; s.y = hy;
                    slowEnemy(e, e.boss ? 0.4 : 0.02, HOLD);
                    // vòng phù văn đối xứng dưới chân, xoay chậm trong lúc trấn
                    g.fx.spr('fx_runes_0', e.x, e.y, Math.round(e.radius * 3.2 + 50), HOLD + 0.2, { tint: this.col, spin: 80, ground: true, fadeIn: 0.15 });
                    g.fx.spr(SPARK, hx, hy, 40, 0.2, { tint: this.core });
                    Audio.play('phu_diet_tran', 0.8);
                } else {
                    s.x += dx / d * step; s.y += dy / d * step;
                    s.node.angle = Math.atan2(dy, dx) * 180 / Math.PI - 90;
                }
                s.node.setPosition(s.x, s.y);
                continue;
            }
            // dán trên trán: bám theo quái, lắc nhẹ, sáng dần từ vàng sang đỏ rực
            const k = Math.min(1, s.t / HOLD);
            s.x = hx; s.y = hy;
            s.node.setPosition(hx + Math.sin(s.t * 40) * 1.5 * k, hy);
            s.node.angle = Math.sin(s.t * 9) * 6;
            const sc = 1 + 0.15 * k;
            s.node.setScale(sc, sc);
            this.tmp.set(255, 255 - 120 * k, 255 - 170 * k, 255);
            s.sp.color = this.tmp;
            if (Math.random() < dt * 14) g.fx.particle(hx + (Math.random() - 0.5) * 20, hy + 10, 0, 40 + Math.random() * 40, 0.4, 2, this.col, 1);
            if (s.t < HOLD && e.alive) continue;
            if (e.alive) {
                const lv = this.level;
                // ăn theo sinh lực mục tiêu để không bị lỗi thời khi Yêu Vương lên máu theo thời gian
                const pct = 0.025 + 0.005 * (lv - 1);
                const flat = 18.7 + 8.5 * (lv - 1);
                g.damageEnemy(e, e.maxHp * pct + flat, 0, 0, e.boss ? 0.05 : e.elite ? 0.3 : 0);
                addPhuMark(e, g, 2, 6);
            }
            this.burn(g, s);
            g.shake(5);
            Audio.play('phu_diet_no');
            this.seals.splice(i, 1);
        }
    }

    /** lá phù bùng cháy tại chỗ rồi biến mất */
    private burn(g: GameApi, s: DietSeal) {
        if (Sprites.has(NO_LUA[0])) {
            g.fx.spr(NO_SAO, s.x, s.y, 90, 0.3);
            g.fx.spr(NO_LUA, s.x, s.y + 10, 120, 0.5);
        } else {
            g.fx.flash(s.x, s.y, 40, this.core, 0.2);
            g.fx.ring(s.x, s.y, 6, 60, this.col, 0.35, 4);
        }
        g.fx.burst(s.x, s.y, this.col, 16, 240, 3, 0.5);
        if (s.node.isValid) s.node.destroy();
    }

    destroy() {
        for (const s of this.seals) if (s.node.isValid) s.node.destroy();
        this.seals.length = 0;
    }
}
