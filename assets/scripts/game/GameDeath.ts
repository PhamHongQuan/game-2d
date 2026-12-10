import { mkGfx, mkLabel, rgba, setText, WHITE } from '../core/UI';
import { FINAL_BOSS } from '../data/Enemies';
import { Sprites } from './Sprites';
import { Audio } from '../core/Audio';
import type { Enemy } from './Types';
import { TAU, ROCK, HIT_TINT, NORMAL_TINT, HEART_COL, ASCEND_COL, DOMAIN_COL, RUNEBURST, CIRCLE, SPARK } from './GameShared';
import type { Game } from './Game';

declare module './Game' {
    interface Game {
        startDeath(e: Enemy): void;
        deathTimeScale(T: number): number;
        updateDeath(dt: number): void;
        drawCinematic(D: NonNullable<Game['dying']>, dt: number): void;
        drawBossBar(): void;
    }
}

/** Game: cái chết của quái và cảnh Tâm Ma tan biến, thanh máu boss. Gắn vào Game.prototype trong Game.ts */
export const DeathMethods = {
    /** đòn kết liễu Tâm Ma: không ai bị thương nữa, quái còn lại tan biến (không rớt đồ), bắt đầu cảnh chết */
    startDeath(this: Game, e: Enemy): void {
        this.char.stopUlt(); // đang thi triển Tuyệt Kỹ thì dừng để vào cảnh chết
        this.arc = 3;
        e.alive = false; // còn hiện trên màn để diễn cảnh chết
        e.bar.clear();
        this.domain = null;
        if (this.bossBarL) this.bossBarL.node.active = false;
        const g = mkGfx('Cinematic', this.hud);
        g.node.setSiblingIndex(0); // dưới lớp chớp màn hình và chữ HUD
        const motes: number[] = [];
        for (let i = 0; i < 70; i++) motes.push(Math.random(), Math.random(), 0.4 + Math.random() * 0.6);
        this.dying = { t: 0, e, popT: 0, rayT: 0, waveT: 0, boom: false, beam: false, titled: false, bx: e.x, by: e.y, lx: this.px, ly: this.py, g, motes, title: [] };
        for (const o of this.enemies) if (o.alive && !o.boss) { o.noLoot = true; this.damageEnemy(o, 1e6); }
        for (const p of this.projectiles) if (p.alive && p.hostile) p.life = 0;
        Audio.play('impact');
        Audio.play('thunder');
        this.shake(14);
        this.flashT = 0.6;
        this.flashColor.set(255, 255, 255, 255);
        this.fx.ring(e.x, e.y, 10, 260, WHITE, 0.5, 8);
        this.floatText(e.x, e.y + e.radius + 70, 'KHÔNG... KHÔNG THỂ NÀO!', HEART_COL, 30);
    },

    /** nhịp thời gian thế giới trong cảnh chết: khựng hình -> quay chậm -> khựng lúc nổ -> bình thường */
    deathTimeScale(this: Game, T: number): number {
        if (T < 0.3) return 0.04;
        if (T < 2.9) return 0.35;
        if (T < 3.05) return 0.05;
        if (T < 3.8) return 0.5;
        return 1;
    },

    /**
     * Cảnh Tâm Ma chết (~9 giây, giờ thật). Khung điện ảnh trượt vào, camera dí sát Tâm Ma đang quằn quại:
     * rung, chớp trắng dần, tia tiên quang xé thân, sóng xung kích. 3,0s nổ tung (khựng hình, loé trắng,
     * hồn ma phình ra rồi tan, đá vụn), camera lùi ra. Sau đó mây kiếp tách đôi, tia nắng thần thánh,
     * cột tiên quang giáng xuống, người chơi bay lên, kim quang rơi khắp màn hình, chữ PHI THĂNG hiện ra.
     */
    updateDeath(this: Game, dt: number): void {
        const D = this.dying!;
        D.t += dt;
        const e = D.e, T = D.t;
        this.px = D.lx; this.py = D.ly; // nhân vật đứng yên suốt cảnh kết
        if (!D.boom) {
            const amp = 3 + T * 7;
            e.body.setPosition((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp, 0);
            const sc = 1 + 0.25 * Math.min(1, T / 2.9);
            e.node.setScale(sc, sc, 1);
            if (e.sprite) {
                // chớp đỏ nhanh dần, gần nổ thì trắng loá
                const wk = Math.min(1, Math.max(0, (T - 1.6) / 1.2));
                if (Math.floor(T * (10 + T * 8)) % 2) e.sprite.color = HIT_TINT;
                else { this.tmpC.set(255, 255 - 20 * wk, 255 - 70 * wk, 255); e.sprite.color = this.tmpC; }
            }
            D.popT -= dt;
            if (D.popT <= 0 && T > 0.3) {
                D.popT = Math.max(0.05, 0.25 - T * 0.07);
                const x = e.x + (Math.random() - 0.5) * e.radius * 2.6, y = e.y + (Math.random() - 0.5) * e.radius * 2.6;
                this.fx.burst(x, y, Math.random() < 0.5 ? HEART_COL : ASCEND_COL, 10, 240, 3, 0.5);
                this.fx.spr(SPARK, x, y, 96, 0.35, { tint: ASCEND_COL });
                this.fx.flash(x, y, 40, ASCEND_COL, 0.2);
                Audio.play('hit');
                this.shake(2 + T * 2.5);
            }
            D.rayT -= dt;
            if (D.rayT <= 0 && T > 0.3) {
                // tia tiên quang xé ra từ thân Tâm Ma, càng về sau càng dày
                D.rayT = Math.max(0.08, 0.35 - T * 0.1);
                const a = Math.random() * TAU, L = 300 + Math.random() * 260, x = e.x, y = e.y;
                this.fx.add(1.2, (g, k) => {
                    const l = L * Math.min(1, k * 5);
                    g.lineWidth = 14 * (1 - k) + 2;
                    g.strokeColor = this.fx.col(ASCEND_COL, 120 * (1 - k));
                    g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
                    g.lineWidth = 4 * (1 - k) + 1;
                    g.strokeColor = this.fx.col(WHITE, 255 * (1 - k));
                    g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
                });
            }
            D.waveT -= dt;
            if (D.waveT <= 0 && T > 0.8) {
                D.waveT = 0.7;
                this.fx.ring(e.x, e.y, e.radius, e.radius * 4, HEART_COL, 0.6, 5);
                Audio.play('thunder', 0.6);
            }
            if (T >= 2.9) {
                D.boom = true;
                Audio.play('bossdie');
                Audio.play('lightning');
                Audio.play('impact');
                this.flashT = 1.2;
                this.flashColor.set(255, 250, 235, 255);
                this.shake(26);
                const x = e.x, y = e.y;
                // 3 lớp sóng xung kích nối tiếp
                this.fx.ring(x, y, 20, 900, ASCEND_COL, 1.4, 16);
                this.fx.ring(x, y, 10, 600, WHITE, 0.9, 10);
                this.fx.add(0.25, () => { }, () => this.fx.ring(x, y, 10, 1100, HEART_COL, 1.6, 8));
                this.fx.burst(x, y, HEART_COL, 90, 520, 6, 1.4);
                this.fx.burst(x, y, ASCEND_COL, 90, 380, 5, 1.8);
                this.fx.burst(x, y, WHITE, 40, 640, 4, 0.9);
                this.fx.spr(RUNEBURST, x, y, 384, 1.2, { s1: 2.4, tint: ASCEND_COL });
                this.fx.spr(CIRCLE, x, y, 256, 1.0, { s1: 4, tint: HEART_COL });
                for (let i = 0; i < 6; i++) this.fx.spr(ROCK, x + (Math.random() - 0.5) * 200, y + (Math.random() - 0.5) * 200, 192, 1.0);
                // hồn Tâm Ma phình ra rồi tan vào hư không
                const da = e.def.sprite ? Sprites.dirAnim(e.def.sprite) : null;
                const frames = da ? [da[e.dir][0]] : Sprites.strip(e.def.sprite || '');
                if (frames) this.fx.spr(frames[0], x, y + e.def.size * 0.1, e.def.size * 1.25, 1.4, { s1: 2.6, tint: HEART_COL });
                // trả hình Tâm Ma về kho
                e.node.active = false;
                e.node.setScale(1, 1, 1);
                e.body.setPosition(0, 0, 0);
                if (e.sprite) e.sprite.color = NORMAL_TINT;
                this.enemyPool[e.def.id].push({ node: e.node, body: e.body, flash: e.flash, ring: e.ring, bar: e.bar, sprite: e.sprite });
            }
        }
        if (T >= 4.0 && !D.beam) {
            D.beam = true;
            Audio.play('breakthrough');
            Audio.play('levelup');
            const bx = this.px, by = this.py, top = by + this.h / this.zoom;
            this.fx.add(5.0, (g, k) => {
                const w = 14 + 120 * Math.min(1, k * 4);
                const a = k < 0.85 ? 1 : (1 - k) / 0.15;
                const pulse = 1 + 0.15 * Math.sin(k * 40);
                g.fillColor = this.fx.col(ASCEND_COL, 60 * a);
                g.rect(bx - w * 1.6 * pulse, by - 50, w * 3.2 * pulse, top - by + 50); g.fill();
                g.fillColor = this.fx.col(ASCEND_COL, 110 * a);
                g.rect(bx - w, by - 40, w * 2, top - by + 40); g.fill();
                g.fillColor = this.fx.col(WHITE, 220 * a);
                g.rect(bx - w * 0.3, by - 30, w * 0.6, top - by + 30); g.fill();
            });
            this.fx.ring(bx, by, 10, 300, ASCEND_COL, 1.2, 8);
            this.fx.burst(bx, by, ASCEND_COL, 60, 300, 4, 2.0);
            this.fx.spr(RUNEBURST, bx, by, 256, 1.4, { s1: 1.8, tint: ASCEND_COL });
        }
        if (D.beam) {
            // người chơi được tiên quang nâng lên, vầng sáng toả theo nhịp
            const lift = 50 * Math.min(1, (T - 4.0) / 1.5) + 6 * Math.sin(T * 3);
            this.playerNode.setPosition(this.px, this.py + lift);
            this.aura.setPosition(this.px, this.py + lift);
            D.waveT -= dt;
            if (D.waveT <= 0) {
                D.waveT = 0.45;
                this.fx.ring(this.px, this.py + lift, 20, 160, ASCEND_COL, 0.8, 4);
                this.fx.burst(this.px, this.py + lift, ASCEND_COL, 8, 160, 3, 1.0);
            }
        }
        if (T >= 5.0 && !D.titled) {
            D.titled = true;
            const P = this.portrait;
            const t1 = mkLabel(this.hud, 'PHI THĂNG', P ? 56 : 84, ASCEND_COL, 0, this.h * 0.12, { bold: true, outline: true });
            const t2 = mkLabel(this.hud, 'Phàm cốt hoá tiên cốt, nhân gian bớt một tu sĩ', P ? 16 : 22, WHITE, 0, this.h * 0.12 - (P ? 52 : 74), { outline: true, width: P ? this.w - 40 : 0 });
            D.title.push(t1, t2);
            Audio.play('breakthrough');
        }
        for (let i = 0; i < D.title.length; i++) {
            // chữ to dần từ lớn về đúng cỡ và hiện dần
            const k = Math.min(1, (T - 5.0 - i * 0.4) / 0.6);
            const l = D.title[i];
            const sc = i === 0 ? 1 + 1.2 * (1 - k) * (1 - k) : 1;
            l.node.setScale(sc, sc, 1);
            const c = l.color;
            this.tmpC.set(c.r, c.g, c.b, 255 * Math.max(0, k));
            l.color = this.tmpC;
        }
        this.drawCinematic(D, dt);
        if (T >= 9.0) {
            for (const l of D.title) l.node.destroy();
            D.g.node.destroy();
            this.dying = null;
            this.storyPending = 'phithang';
        }
    },

    /** lớp điện ảnh trên màn hình: viền tối, khung đen trên dưới, mây kiếp tách đôi, tia nắng thần thánh, kim quang rơi */
    drawCinematic(this: Game, D: NonNullable<Game['dying']>, dt: number): void {
        const g = D.g, w = this.w, h = this.h, T = D.t;
        g.clear();
        // viền tối dày dần quanh Tâm Ma lúc hấp hối
        if (T < 3.2) {
            const k = Math.min(1, T / 1.2) * (T > 2.9 ? (3.2 - T) / 0.3 : 1);
            const R = Math.hypot(w, h) / 2;
            for (let i = 0; i < 6; i++) {
                g.lineWidth = R * 0.18;
                g.strokeColor = this.fx.col(DOMAIN_COL, 230 * k * (i + 1) / 6);
                g.circle(0, 0, R * (0.5 + i * 0.12));
                g.stroke();
            }
        }
        // sau khi nổ: mây kiếp đen che nửa trên tách đôi sang hai bên, lộ ra trời vàng và tia nắng
        if (D.boom) {
            const k = Math.min(1, Math.max(0, (T - 3.4) / 1.6));
            const open = k * k * (3 - 2 * k);
            const glow = Math.min(1, Math.max(0, (T - 3.2) / 0.8));
            g.fillColor = this.fx.col(ASCEND_COL, 70 * glow);
            g.rect(-w / 2, 0, w, h / 2); g.fill();
            // tia nắng toả từ đỉnh màn hình, xoay chậm
            const sx = 0, sy = h / 2 + 60;
            for (let i = 0; i < 14; i++) {
                const a = -Math.PI / 2 + (i - 6.5) * 0.17 + Math.sin(T * 0.6 + i) * 0.03;
                const L = h * 1.3, wd = 0.035 + 0.02 * (i % 3);
                g.fillColor = this.fx.col(i % 2 ? WHITE : ASCEND_COL, (i % 2 ? 40 : 60) * glow);
                g.moveTo(sx, sy);
                g.lineTo(sx + Math.cos(a - wd) * L, sy + Math.sin(a - wd) * L);
                g.lineTo(sx + Math.cos(a + wd) * L, sy + Math.sin(a + wd) * L);
                g.close(); g.fill();
            }
            if (open < 1) {
                const off = open * w * 0.6;
                g.fillColor = this.fx.col(DOMAIN_COL, 240);
                g.rect(-w / 2 - off, 0, w / 2, h / 2); g.fill();
                g.rect(off, 0, w / 2, h / 2); g.fill();
                g.fillColor = this.fx.col(HEART_COL, 90);
                g.rect(-off - 6, 0, 6, h / 2); g.fill();
                g.rect(off, 0, 6, h / 2); g.fill();
            }
            // kim quang rơi khắp màn hình
            const m = D.motes;
            for (let i = 0; i < m.length; i += 3) {
                m[i + 1] -= dt * 0.12 * m[i + 2];
                if (m[i + 1] < 0) { m[i + 1] += 1; m[i] = Math.random(); }
                const x = (m[i] - 0.5) * w + Math.sin(T * 2 + i) * 12, y = (m[i + 1] - 0.5) * h;
                const sz = 2 + 4 * m[i + 2];
                g.fillColor = this.fx.col(i % 2 ? WHITE : ASCEND_COL, 230 * glow);
                g.rect(x - sz / 2, y - sz / 2, sz, sz); g.fill();
            }
        }
        // khung đen điện ảnh trên và dưới
        const lb = h * 0.1 * Math.min(1, T / 0.5);
        g.fillColor = rgba(0, 0, 0, 255);
        g.rect(-w / 2, h / 2 - lb, w, lb); g.fill();
        g.rect(-w / 2, -h / 2, w, lb); g.fill();
    },

    /** thanh máu lớn của Tâm Ma trên đầu màn hình, có vạch chia 3 giai đoạn */
    drawBossBar(this: Game): void {
        let fb: Enemy | null = null;
        if (this.arc === 2) for (const o of this.enemies) if (o.alive && o.boss && o.def.bossKind === 'heart') { fb = o; break; }
        if (!fb) {
            if (this.bossBarL) this.bossBarL.node.active = false;
            return;
        }
        const P = this.portrait, T = this.h / 2;
        const bw = Math.min(560, this.w - 60), bh = P ? 12 : 14, y = T - (P ? 250 : 132);
        if (!this.bossBarL) this.bossBarL = mkLabel(this.hud, '', this.fs(16), HEART_COL, 0, y + bh + 14, { outline: true, bold: true });
        this.bossBarL.node.active = true;
        setText(this.bossBarL, 'Tâm Ma ' + FINAL_BOSS.name + ' · giai đoạn ' + (fb.hitT['_ph'] || 1) + '/3');
        const g = this.hudG;
        g.fillColor = rgba(0, 0, 0, 190);
        g.rect(-bw / 2 - 3, y - 3, bw + 6, bh + 6); g.fill();
        g.fillColor = fb.hitT['_inv'] > this.time ? ASCEND_COL : HEART_COL;
        g.rect(-bw / 2, y, bw * Math.max(0, fb.hp / fb.maxHp), bh); g.fill();
        g.fillColor = rgba(255, 255, 255, 210);
        for (const m of [0.33, 0.66]) { g.rect(-bw / 2 + bw * m - 1, y - 3, 2, bh + 6); g.fill(); }
    },
};
