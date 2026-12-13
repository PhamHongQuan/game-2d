import { Node, Graphics, Color, Sprite } from 'cc';
import { mkNode, hex, rgba } from '../core/UI';
import { Art } from './Art';
import { Sprites } from './Sprites';
import { Audio } from '../core/Audio';
import type { GameApi, Enemy } from './Types';
import { TAU, OPAQUE, THUNDER, SLASH, SPARK, CSLASH, RUNEBURST, SHIELD, LOI_TIA, KIEM_HA, HUYET_AN, HUYET_GIOT, DOAN_HON_AN, DOAN_HON, THOI_KHONG_BANG, LOI_KIEM, boltSprites, angDiff, Skill } from './SkillBase';

// ======================= KIẾM TU =======================

/** Đánh thường: Phi Kiếm — bắn kiếm vào kẻ địch gần nhất (vệt đuôi kiếm vẽ trong Game.updateProjectiles) */
export class PhiKiem extends Skill {
    private col = hex('#bfe6ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const t = g.nearestEnemy(g.px, g.py, 480);
        if (!t) { this.timer = 0.1; return; }
        const lv = this.level;
        this.timer = this.cd = (0.95 - 0.08 * (lv - 1)) * g.stats.cdMult;
        const n = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0) + g.stats.projBonus;
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const dmg = 9.2 + 3.7 * (lv - 1);
        const pierce = (lv >= 4 ? 1 : 0) + (lv >= 6 ? 1 : 0);
        for (let i = 0; i < n; i++) {
            const a = base + (i - (n - 1) / 2) * 0.16;
            g.spawnProjectile({ kind: 'sword', x: g.px, y: g.py + 6, angle: a, speed: 560, dmg, pierce, life: 1.3, radius: 9 });
        }
        // kiếm quang loé lên ở tay khi xuất kiếm
        const ox = g.px + Math.cos(base) * 22, oy = g.py + 6 + Math.sin(base) * 22;
        g.fx.spr(SPARK, ox, oy, 44, 0.16, { tint: this.col });
        for (let i = 0; i < 3; i++) {
            const a = base + (Math.random() - 0.5) * 1.2;
            g.fx.particle(ox, oy, Math.cos(a) * 140, Math.sin(a) * 140, 0.2, 2, this.col, 6);
        }
        Audio.play('kiem_phi');
    }
}

/** Chiêu cơ bản: Kiếm Khí Trảm — chém hình bán nguyệt */
export class KiemKhi extends Skill {
    private col = hex('#dff4ff');
    private col2 = hex('#7fd0ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        // phạm vi chỉ ăn 40% phần tăng diện rộng (cảnh giới / Pháp Tướng), tránh lưỡi chém to bằng màn hình
        const R = (82 + 6 * (lv - 1)) * (1 + (g.stats.areaMult - 1) * 0.4);
        const t = g.nearestEnemy(g.px, g.py, R + 120);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (2.2 - 0.17 * (lv - 1)) * g.stats.cdMult;
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const dirs = lv >= 6 ? 3 : lv >= 4 ? 2 : 1;
        const half = 0.95;
        const dmg = 16.6 + 6.4 * (lv - 1);
        const cx = g.px, cy = g.py + 4;
        const fx = g.fx;
        const list = g.enemiesInRadius(cx, cy, R);
        // vệt chém pixel: lưỡi cong nằm bên phải ô 32px, bán kính ~11px
        const size = Math.round(R * 32 / 11 / 8) * 8;
        let cuts = 0;
        for (let d = 0; d < dirs; d++) {
            const a = base + d * TAU / dirs;
            const deg = a * 180 / Math.PI;
            // lưỡi chém pixel; thiếu hình thì vẽ lưỡi liềm bằng code
            if (!fx.spr(SLASH, cx, cy, size, 0.3, { rot: deg })) fx.slash(cx, cy, a, R * 1.05, half * 2, R * 0.32, this.col2, 0.34);
            // tia kiếm khí văng dọc mép lưỡi chém
            for (let i = 0; i < 7; i++) {
                const ta = a - half + 2 * half * i / 6;
                const ux = Math.cos(ta), uy = Math.sin(ta);
                const rr = R * (0.7 + Math.random() * 0.3);
                const sp = 90 + Math.random() * 120;
                fx.particle(cx + ux * rr, cy + uy * rr, ux * sp - uy * 60, uy * sp + ux * 60, 0.35, 2.2 + Math.random() * 1.5, i & 1 ? this.col : this.col2, 4);
            }
            for (const e of list) {
                if (!e.alive) continue;
                const ang = Math.atan2(e.y - cy, e.x - cx);
                if (Math.abs(angDiff(ang, a)) > half) continue;
                g.damageEnemy(e, dmg, Math.cos(ang) * 160, Math.sin(ang) * 160);
                // vết chém trên người quái
                if (cuts++ < 8) fx.spr(SLASH, e.x, e.y + 6, 44, 0.2, { rot: deg + 90 + (Math.random() - 0.5) * 50, tint: this.col });
            }
        }
        g.shake(1.5);
        Audio.play('kiem_khi');
    }
}

/** Hộ Thể Kiếm Trận — kiếm bay vòng quanh người, lần lượt phóng vào địch rồi nổ, kiếm đã phóng phải chờ hồi lại */
interface HoSlot { st: 0 | 1 | 2; t: number; x: number; y: number; tgt: Enemy | null; tx: number; ty: number; }
export class HoThe extends Skill {
    private nodes: Node[] = [];
    private slots: HoSlot[] = [];
    private gfx: Graphics | null = null;
    private angle = 0;
    private col = hex('#ffd76a');
    private col2 = hex('#fff4c8');
    private blue = hex('#a8dcff');
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        const lv = this.level;
        const n = Math.min(9, 1 + lv + g.stats.projBonus);
        if (!this.gfx) {
            const gn = mkNode('HoTheTrail', g.underLayer);
            this.gfx = gn.addComponent(Graphics);
        }
        while (this.nodes.length < n) {
            const node = mkNode('OrbitSword', g.projLayer);
            if (Sprites.has('proj_sword')) Sprites.make(node, 'proj_sword', 92, 92);
            else Art.projectile(node.addComponent(Graphics), 'orbit');
            this.nodes.push(node);
            this.slots.push({ st: 0, t: 0, x: 0, y: 0, tgt: null, tx: 0, ty: 0 });
        }
        this.angle += dt * (2.6 + 0.2 * lv);
        const R = (70 + 4 * lv) * g.stats.areaMult;
        // vòng nhìn nghiêng thành elip để kiếm đứng có chiều sâu
        const RY = R * 0.5;
        const dmg = 6.4 + 2.8 * (lv - 1);
        const cx = g.px, cy = g.py + 6;
        // phóng kiếm: mỗi nhịp một thanh đang trên vòng bay vào địch gần nhất
        this.timer -= dt;
        if (this.timer <= 0) {
            const t = g.nearestEnemy(cx, cy, 380);
            let pick = -1, best = 1e9;
            if (t) for (let i = 0; i < n; i++) {
                if (this.slots[i].st !== 0) continue;
                const a = this.angle + i * TAU / n;
                const d = (cx + Math.cos(a) * R - t.x) ** 2 + (cy + Math.sin(a) * RY - t.y) ** 2;
                if (d < best) { best = d; pick = i; }
            }
            if (t && pick >= 0) {
                const a = this.angle + pick * TAU / n;
                const sl = this.slots[pick];
                sl.st = 1; sl.t = 1.2; sl.tgt = t;
                sl.x = cx + Math.cos(a) * R; sl.y = cy + Math.sin(a) * RY;
                sl.tx = t.x; sl.ty = t.y;
                this.timer = this.cd = (lv >= 6 ? 0.65 : 0.9) * g.stats.cdMult;
                g.fx.spr(SPARK, sl.x, sl.y, 40, 0.15, { tint: this.col2 });
                Audio.play('kiem_ho');
            } else this.timer = 0.15;
        }
        const gr = this.gfx;
        gr.clear();
        // vòng kiếm khí mờ
        this.tmp.set(this.col.r, this.col.g, this.col.b, 34);
        gr.strokeColor = this.tmp;
        gr.lineWidth = 2;
        gr.ellipse(cx, cy, R, RY);
        gr.stroke();
        const TAIL = 0.75, SEG = 6;
        // thời gian một thanh kiếm đã phóng mọc lại trên vòng, giảm theo cấp
        const regen = (5.2 - 0.5 * (lv - 1)) * g.stats.cdMult;
        for (let i = 0; i < n; i++) {
            const node = this.nodes[i];
            const sl = this.slots[i];
            if (sl.st === 1) { this.fly(sl, node, dt, g, regen); continue; }
            if (sl.st === 2) {
                sl.t -= dt;
                if (sl.t > 0) { node.active = false; continue; }
                sl.st = 0; sl.t = 0.25;
            }
            node.active = true;
            const a = this.angle + i * TAU / n;
            const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * RY;
            // depth: 0 ở xa nhất phía sau, 1 ở gần nhất phía trước
            const depth = (1 - Math.sin(a)) / 2;
            // vệt kiếm quang: cung phía sau lưỡi kiếm, mảnh và mờ dần
            for (let s = 0; s < SEG; s++) {
                const a0 = a - TAU * 0.012 - TAIL * s / SEG, a1 = a - TAU * 0.012 - TAIL * (s + 1) / SEG;
                const f = 1 - s / SEG;
                this.tmp.set(this.col2.r, this.col2.g, this.col2.b, 150 * f * (0.5 + 0.5 * depth));
                gr.strokeColor = this.tmp;
                gr.lineWidth = 1 + 6 * f;
                gr.moveTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * RY);
                gr.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * RY);
                gr.stroke();
            }
            // nửa sau đi vào lớp dưới nhân vật, nửa trước nằm trên
            const parent = depth < 0.5 ? g.underLayer : g.projLayer;
            if (node.parent !== parent) node.setParent(parent);
            node.setPosition(x, y);
            // quầng sáng sau lưỡi kiếm, ảnh kiếm gốc trong mờ nên cần nền sáng để nổi
            this.tmp.set(this.blue.r, this.blue.g, this.blue.b, 70 + 60 * depth);
            gr.fillColor = this.tmp;
            gr.ellipse(x, y, 9, 34);
            gr.fill();
            // kiếm vừa mọc lại thì phóng to dần
            const grow = sl.t > 0 ? 1 - sl.t / 0.25 : 1;
            if (sl.t > 0) sl.t -= dt;
            const sc = (0.88 + 0.24 * depth) * grow;
            node.setScale(sc, sc);
            // ảnh kiếm gốc đã mũi chĩa lên
            node.angle = 0;
            const sp = node.getComponentInChildren(Sprite);
            if (sp) {
                const v = (215 + 40 * depth) / 255;
                this.tmp.set(this.blue.r * v, this.blue.g * v, this.blue.b * v, 255);
                sp.color = this.tmp;
            }
            const list = g.enemiesInRadius(x, y, 18);
            for (const e of list) {
                if ((e.hitT['ho'] || 0) > g.time) continue;
                e.hitT['ho'] = g.time + 0.4;
                g.damageEnemy(e, dmg, Math.cos(a) * 90, Math.sin(a) * 90);
                g.fx.spr(SLASH, e.x, e.y + 6, 44, 0.18, { rot: a * 180 / Math.PI + 90, tint: this.col });
                g.fx.burst(e.x, e.y, this.col, 3, 140, 2, 0.25);
            }
        }
    }
    /** kiếm đang bay: bám theo mục tiêu, chạm địch hoặc hết giờ thì nổ */
    private fly(sl: HoSlot, node: Node, dt: number, g: GameApi, regen: number) {
        if (sl.tgt && sl.tgt.alive) { sl.tx = sl.tgt.x; sl.ty = sl.tgt.y; }
        const dx = sl.tx - sl.x, dy = sl.ty - sl.y;
        const d = Math.hypot(dx, dy);
        const step = 680 * dt;
        sl.t -= dt;
        if (d <= step + 10 || sl.t <= 0) {
            if (d <= step + 10) { sl.x = sl.tx; sl.y = sl.ty; }
            this.boom(sl.x, sl.y, g);
            sl.st = 2; sl.t = regen; sl.tgt = null;
            node.active = false;
            return;
        }
        sl.x += dx / d * step; sl.y += dy / d * step;
        if (node.parent !== g.projLayer) node.setParent(g.projLayer);
        node.active = true;
        node.setPosition(sl.x, sl.y);
        node.setScale(1, 1);
        // ảnh kiếm mũi chĩa lên nên trừ 90 độ để mũi theo hướng bay
        node.angle = Math.atan2(dy, dx) * 180 / Math.PI - 90;
        const sp = node.getComponentInChildren(Sprite);
        if (sp) sp.color = this.blue;
        g.fx.particle(sl.x, sl.y, 0, 0, 0.22, 2.5, this.col, 4);
    }
    private boom(x: number, y: number, g: GameApi) {
        const lv = this.level;
        const r = (52 + (lv >= 4 ? 14 : 0)) * g.stats.areaMult;
        const dmg = 18 + 7 * (lv - 1) + (lv >= 5 ? 6 : 0);
        for (const e of g.enemiesInRadius(x, y, r)) {
            const a = Math.atan2(e.y - y, e.x - x);
            g.damageEnemy(e, dmg, Math.cos(a) * 180, Math.sin(a) * 180);
        }
        g.fx.spr(SPARK, x, y + 6, r * 1.4, 0.22, { tint: this.col2 });
        g.fx.ring(x, y, 8, r, this.col, 0.3, 4);
        g.fx.burst(x, y, this.col, 10, 220, 2.5, 0.35);
        g.shake(1.2);
        Audio.play('kiem_ho_no', 0.7);
    }
    destroy() {
        for (const n of this.nodes) if (n.isValid) n.destroy();
        this.nodes.length = 0;
        this.slots.length = 0;
        if (this.gfx && this.gfx.node.isValid) this.gfx.node.destroy();
        this.gfx = null;
    }
}

interface BigSword { node: Node; sp: Sprite; }

/** Thiên Kiếm Phá Không — cự kiếm từ trời giáng xuống, cắm xuống đất rồi tan */
export class VanKiem extends Skill {
    private pool: BigSword[] = [];
    private all: BigSword[] = []; // mọi cự kiếm đã tạo (kể cả đang rơi / đang cắm) để dọn khi huỷ chiêu
    private glow = rgba(150, 210, 255, 90);
    private blade = hex('#eef8ff');
    private mark = hex('#9fd8ff');
    private shadow = hex('#000000');
    private crack = hex('#2a2a35');
    private dirt = hex('#b9a88a');
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        if (!g.nearestEnemy(g.px, g.py, 500)) { this.timer = 0.2; return; }
        const lv = this.level;
        this.timer = this.cd = (4.6 - 0.35 * (lv - 1)) * g.stats.cdMult;
        const n = 2 + lv + g.stats.projBonus;
        const dmg = 29.4 + 10.1 * (lv - 1);
        const R = (62 + 4 * lv) * g.stats.areaMult;
        for (let i = 0; i < n; i++) {
            const e = g.randomEnemyNear(g.px, g.py, 450);
            const tx = e ? e.x + (Math.random() - 0.5) * 20 : g.px + (Math.random() - 0.5) * 500;
            const ty = e ? e.y + (Math.random() - 0.5) * 20 : g.py + (Math.random() - 0.5) * 360;
            this.drop(g, tx, ty, 0.12 + i * 0.09, dmg, R);
        }
    }

    private drop(g: GameApi, tx: number, ty: number, delay: number, dmg: number, R: number) {
        const fall = 0.3;
        const fx = g.fx;
        // cự kiếm pixel tự vẽ (36px -> 144): gốc mũi chĩa LÊN -> lật 180° cho mũi chĩa xuống đất
        let bs: BigSword | null = null;
        if (Sprites.has('proj_bigsword')) {
            bs = this.pool.pop() || null;
            if (!bs) {
                const node = mkNode('BigSword', g.projLayer);
                const sp = Sprites.make(node, 'proj_bigsword', 144, 144);
                node.angle = 180;
                bs = { node, sp };
                this.all.push(bs);
            }
            bs.node.active = false;
            bs.sp.color = OPAQUE;
        }
        const TIP = 64; // tâm sprite cao hơn mũi kiếm 72px (mũi cắm sâu ~8px)
        fx.add(delay + fall, (gr, k, ef) => {
            const tt = ef.t - delay;
            const pre = Math.min(1, ef.t / (delay + fall));
            const p = tt < 0 ? 0 : tt / fall;
            // vòng ấn định mục tiêu thu dần + bóng kiếm lớn dần
            gr.lineWidth = 2;
            gr.strokeColor = fx.col(this.mark, 80 + 140 * pre);
            gr.circle(tx, ty, R * (1.05 - 0.45 * pre));
            gr.stroke();
            const sr = 6 + 22 * p;
            gr.fillColor = fx.col(this.shadow, 30 + 80 * p);
            gr.ellipse(tx, ty, sr, sr * 0.4);
            gr.fill();
            if (tt < 0) return;
            const h = (1 - p) * (1 - p) * 360;
            if (bs) {
                bs.node.active = true;
                bs.node.setPosition(tx, ty + h + TIP);
            } else {
                Art.bigSwordDown(gr, tx, ty + h, 1.1, this.glow, this.blade);
            }
            // vài đường tốc độ mảnh hai bên lưỡi kiếm (không vẽ vệt lửa phía sau cho khỏi giống tên lửa)
            if (p < 0.9) {
                const y0 = ty + h + TIP - 20, len = 70 * (1 - p) + 20;
                gr.lineWidth = 1.5;
                gr.strokeColor = fx.col(this.blade, 150 * (1 - p));
                gr.moveTo(tx - 18, y0 + 30); gr.lineTo(tx - 18, y0 + 30 + len);
                gr.moveTo(tx + 18, y0 + 10); gr.lineTo(tx + 18, y0 + 10 + len);
                gr.moveTo(tx - 9, y0 + 90); gr.lineTo(tx - 9, y0 + 90 + len * 0.7);
                gr.moveTo(tx + 10, y0 + 80); gr.lineTo(tx + 10, y0 + 80 + len * 0.6);
                gr.stroke();
            }
        }, () => {
            for (const e of g.enemiesInRadius(tx, ty, R)) {
                const a = Math.atan2(e.y - ty, e.x - tx);
                g.damageEnemy(e, dmg, Math.cos(a) * 200, Math.sin(a) * 200);
            }
            // kiếm cắm xuống đất một lúc rồi mờ dần
            if (bs) {
                const b = bs;
                b.node.setPosition(tx, ty + TIP - 10);
                fx.add(0.5, (_gr, kk) => {
                    const a = kk < 0.4 ? 255 : 255 * (1 - (kk - 0.4) / 0.6);
                    this.tmp.set(255, 255, 255, a);
                    b.sp.color = this.tmp;
                }, () => { b.node.active = false; b.sp.color = OPAQUE; this.pool.push(b); });
            }
            this.cracks(g, tx, ty, R);
            fx.flash(tx, ty + 4, R * 0.55, this.blade, 0.2);
            fx.ring(tx, ty, 10, R * 1.15, this.mark, 0.38, 5, true);
            fx.ring(tx, ty, 4, R * 0.7, this.blade, 0.24, 3, true);
            fx.burst(tx, ty, this.blade, 10, 260, 3, 0.45);
            fx.burst(tx, ty, this.dirt, 8, 200, 2.5, 0.5);
            fx.pillar(tx, ty, 170, R * 0.35, this.blade, 0.28);
            fx.vortex(tx, ty, R * 0.9, this.mark, 0.45, 3);
            g.shake(3);
            Audio.play('kiem_thien');
        });
    }

    destroy() {
        for (const b of this.all) if (b.node.isValid) b.node.destroy();
        this.all.length = 0;
        this.pool.length = 0;
    }

    /** vết nứt toả ra trên mặt đất */
    private cracks(g: GameApi, x: number, y: number, R: number) {
        const lines: number[][] = [];
        const n = 5 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
            const a = (i + Math.random() * 0.6) * TAU / n;
            const pts = [x, y];
            let cx = x, cy = y;
            const len = R * (0.45 + Math.random() * 0.35);
            for (let s = 1; s <= 3; s++) {
                const aa = a + (Math.random() - 0.5) * 0.7;
                cx += Math.cos(aa) * len / 3;
                cy += Math.sin(aa) * len / 3 * 0.55; // phối cảnh nhìn xiên
                pts.push(cx, cy);
            }
            lines.push(pts);
        }
        const fx = g.fx;
        fx.add(0.9, (gr, k) => {
            gr.lineWidth = 3 * (1 - k * 0.5);
            gr.strokeColor = fx.col(this.crack, 170 * (1 - k));
            for (const p of lines) {
                gr.moveTo(p[0], p[1]);
                for (let i = 2; i < p.length; i += 2) gr.lineTo(p[i], p[i + 1]);
            }
            gr.stroke();
        });
    }
}

/**
 * Thiên Lôi Kiếm Quyết — thiên lôi giáng xuống rồi lan truyền giữa các kẻ địch.
 * Cấp cao: tầm lan xa hơn, lan nhiều lần hơn, cấp 4 giáng 2 đạo, cấp 6 giáng 3 đạo cùng lúc.
 */
export class LoiKiem extends Skill {
    private col = hex('#ffe27a'); // cùng màu sét pixel
    private core = hex('#ffffff');
    private sky = hex('#e6f2ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const first = g.nearestEnemy(g.px, g.py, 480);
        if (!first) { this.timer = 0.1; return; }
        const lv = this.level;
        this.timer = this.cd = (2.0 - 0.15 * (lv - 1)) * g.stats.cdMult;
        const heads = lv >= 6 ? 3 : lv >= 4 ? 2 : 1;
        const hops = 1 + lv; // số lần lan sau mục tiêu đầu (cấp 1: trúng 3 kẻ địch)
        const dmg = 12.9 + 4.6 * (lv - 1);
        const range = (190 + 15 * lv) * g.stats.areaMult;
        const hit: { [id: number]: boolean } = {};
        // tụ lôi trên đầu kiếm
        g.fx.spr(SPARK, g.px, g.py + 18, 52 + 8 * heads, 0.22, { tint: this.col });
        let start: Enemy | null = first;
        for (let h = 0; h < heads && start; h++) {
            this.chain(g, start, hops, dmg, range, hit);
            // đạo tiếp theo nhắm kẻ địch khác chưa bị đánh
            start = null;
            let bd = 480 * 480;
            for (const e of g.enemiesInRadius(g.px, g.py, 480)) {
                if (hit[e.id] || !g.inReach(e)) continue;
                const d = (e.x - g.px) * (e.x - g.px) + (e.y - g.py) * (e.y - g.py);
                if (d < bd) { bd = d; start = e; }
            }
        }
        g.shake(1 + 0.4 * heads);
        Audio.play('kiem_loi');
    }

    private chain(g: GameApi, first: Enemy, hops: number, dmg: number, range: number, hit: { [id: number]: boolean }) {
        const fx = g.fx;
        const pts: number[] = [g.px, g.py + 14];
        // thiên lôi đánh thẳng từ trời xuống mục tiêu đầu tiên
        const fx0 = first.x, fy0 = first.y;
        const own = Sprites.has(LOI_TIA[0]);
        if (!own) fx.bolt([fx0 + (Math.random() - 0.5) * 60, fy0 + 480, fx0 + (Math.random() - 0.5) * 40, fy0 + 240, fx0, fy0], this.sky, 0.3, 3);
        const sky = Sprites.has(LOI_KIEM[0]) ? LOI_KIEM : THUNDER;
        fx.spr(sky, fx0, fy0 + 60, 160, 0.35);
        fx.ring(fx0, fy0, 8, 70, this.col, 0.3, 4, true);
        fx.pillar(fx0, fy0, 420, 22, this.col, 0.3);
        let cur: Enemy | null = first;
        for (let c = 0; c <= hops && cur; c++) {
            const x = cur.x, y = cur.y;
            hit[cur.id] = true;
            pts.push(x, y);
            g.damageEnemy(cur, dmg);
            fx.flash(x, y + 4, 24, this.col, 0.18);
            fx.burst(x, y, this.col, 5, 150, 2.5, 0.3);
            if (c > 0) fx.spr(sky, x, y + 24, 80, 0.3);
            fx.spr(SPARK, x, y, 64, 0.2, { tint: this.col });
            let best: Enemy | null = null, bd = 1e9;
            for (const e of g.enemiesInRadius(x, y, range)) {
                if (hit[e.id] || !g.inReach(e)) continue; // sét không lan ra mép màn hình
                const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
                if (d < bd) { bd = d; best = e; }
            }
            cur = best;
        }
        // tia sét lan: hình riêng nếu có, không thì tia vàng + lõi trắng vẽ bằng code
        if (own) boltSprites(g, pts, 0.28, 48);
        else {
            fx.bolt(pts, this.col, 0.28, 3);
            fx.bolt(pts, this.core, 0.16, 1.2);
        }
    }
}

interface WindSlash { x: number; y: number; a: number; len: number; bend: number; t: number; life: number; }

/**
 * Kiếm Vực — trường kiếm ý quanh người, gây sát thương liên tục và làm chậm.
 * Hình ảnh: kiếm khí vô hình cuồn cuộn — các vệt chém cong trắng xanh loé lên ngẫu nhiên khắp vực
 * (không có thanh kiếm nào, khác hẳn Hộ Thể là kiếm bay vòng quanh người).
 */
export class KiemVuc extends Skill {
    private node: Node | null = null; // vết kiếm cào trên mặt đất (dưới quái)
    private gfx: Graphics | null = null;
    private top: Node | null = null; // vệt kiếm khí (đè lên quái)
    private topG: Graphics | null = null;
    private slashes: WindSlash[] = [];
    private dom: Sprite | null = null; // hình kiếm vực riêng trên mặt đất (art/CONG_PHAP.md)
    private spawnT = 0;
    private tick = 0;
    private c1 = hex('#7fc8ff');
    private c2 = hex('#eaf8ff');
    private dark = hex('#10284a');
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        if (!this.node) {
            this.node = mkNode('KiemVuc', g.underLayer);
            this.gfx = this.node.addComponent(Graphics);
            this.top = mkNode('KiemVucSlash', g.projLayer);
            this.topG = this.top.addComponent(Graphics);
            if (Sprites.has('skill_kiem_vuc')) this.dom = Sprites.make(this.node, 'skill_kiem_vuc', 100, 100);
        }
        const lv = this.level;
        const R = (85 + 12 * (lv - 1)) * g.stats.areaMult;
        this.node.setPosition(g.px, g.py);
        this.top!.setPosition(g.px, g.py);
        const gr = this.gfx!;
        gr.clear();
        this.topG!.clear();
        this.updateSlashes(dt, R, this.topG!, g);
        if (this.dom) {
            // đúng bằng vùng gây sát thương, xoay chậm, thở nhẹ
            const sc = R * 2 / 100;
            this.dom.node.setScale(sc, sc, 1);
            this.dom.node.angle -= dt * 18;
            this.tmp.set(255, 255, 255, 95 + 20 * Math.sin(g.time * 3));
            this.dom.color = this.tmp;
        }

        this.tick -= dt;
        if (this.tick > 0) return;
        this.tick = 0.5;
        const dmg = 4.6 + 2.8 * (lv - 1);
        // kiếm vực đập theo nhịp sát thương: sóng sáng nở từ tâm ra mép vùng
        g.fx.ring(g.px, g.py, R * 0.3, R, this.c2, 0.4, 3);
        Audio.play('kiem_vuc');
        let cuts = 0;
        for (const e of g.enemiesInRadius(g.px, g.py, R)) {
            e.slowT = 0.6;
            e.slowMul = 0.65 - 0.03 * lv;
            g.damageEnemy(e, dmg);
            // kiếm khí cứa lên người quái
            if (cuts++ < 3) g.fx.spr(SLASH, e.x, e.y + 6, 36, 0.16, { rot: Math.random() * 360, tint: this.c2 });
        }
        // gió kiếm cuốn bụi linh khí theo vòng xoáy
        for (let i = 0; i < 3; i++) {
            const a = Math.random() * TAU, d = R * (0.3 + Math.random() * 0.6);
            const sp = 60 + Math.random() * 60;
            g.fx.particle(g.px + Math.cos(a) * d, g.py + Math.sin(a) * d, -Math.sin(a) * sp, Math.cos(a) * sp, 0.5, 1.6, this.c2, 3);
        }
    }

    /** vệt chém cong: quét ra trong 35% đầu đời rồi mờ dần, dày ở giữa nhọn hai đầu */
    private updateSlashes(dt: number, R: number, gr: Graphics, g: GameApi) {
        this.spawnT -= dt;
        const every = 0.2 - 0.012 * this.level; // cấp cao chém dày hơn, vẫn thưa để chiêu khác còn nổi
        const pixel = Sprites.has(SLASH[0]);
        while (this.spawnT <= 0) {
            this.spawnT += every;
            const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * R * 0.8;
            if (pixel) {
                // cùng vệt chém pixel với Kiếm Khí Trảm: loé ở chỗ ngẫu nhiên, góc ngẫu nhiên, xanh / trắng xen kẽ
                const size = Math.round((48 + Math.random() * 24) / 8) * 8;
                g.fx.spr(SLASH, g.px + Math.cos(a) * d, g.py + Math.sin(a) * d, size, 0.26,
                    { rot: Math.random() * 360, tint: Math.random() < 0.5 ? this.c1 : this.c2, s1: 1.15 });
                continue;
            }
            this.slashes.push({
                x: Math.cos(a) * d, y: Math.sin(a) * d,
                a: Math.random() * TAU,
                len: R * (0.42 + Math.random() * 0.25),
                bend: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.25),
                t: 0, life: 0.34 + Math.random() * 0.08,
            });
        }
        const arr = this.slashes;
        for (let i = arr.length - 1; i >= 0; i--) {
            const sl = arr[i];
            sl.t += dt;
            if (sl.t >= sl.life) {
                arr[i] = arr[arr.length - 1];
                arr.pop();
                continue;
            }
            const k = sl.t / sl.life;
            const sweep = Math.min(1, k / 0.35); // phần vệt đã quét ra
            const fade = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65;
            // viền tối (nổi trên nền cỏ / cát / tuyết) + quầng xanh + lõi trắng
            this.crescent(gr, sl, sweep, 11, this.dark, 110 * fade); // (chỉ dùng khi chưa nạp được sprite)
            this.crescent(gr, sl, sweep, 8, this.c1, 200 * fade);
            this.crescent(gr, sl, sweep, 3.5, this.c2, 255 * fade);
            // tia sáng ở đầu vệt lúc đang quét
            if (k < 0.35) {
                const u = sweep - 0.5;
                const ux = Math.cos(sl.a), uy = Math.sin(sl.a);
                const off = (0.25 - u * u) * sl.len * sl.bend;
                const hx = sl.x + ux * u * sl.len - uy * off, hy = sl.y + uy * u * sl.len + ux * off;
                this.tmp.set(255, 255, 255, 230);
                gr.fillColor = this.tmp;
                gr.circle(hx, hy, 3.5);
                gr.fill();
            }
        }
    }

    /** vẽ 1 vệt chém hình lưỡi liềm dọc theo đường cong (thân dày `w`, nhọn hai đầu) */
    private crescent(gr: Graphics, sl: WindSlash, sweep: number, w: number, col: Color, alpha: number) {
        const steps = 10;
        const ux = Math.cos(sl.a), uy = Math.sin(sl.a); // hướng vệt
        const nx = -uy, ny = ux; // pháp tuyến (độ cong)
        const top: number[] = [], bot: number[] = [];
        for (let i = 0; i <= steps; i++) {
            const u = (i / steps) * sweep; // 0..sweep dọc theo vệt
            const s = u - 0.5;
            const along = s * sl.len;
            const off = (0.25 - s * s) * sl.len * sl.bend; // cong dạng parabol
            const px = sl.x + ux * along + nx * off, py = sl.y + uy * along + ny * off;
            const th = Math.sin(Math.PI * (i / steps)) * w; // dày giữa, nhọn hai đầu
            top.push(px + nx * th, py + ny * th);
            bot.push(px - nx * th, py - ny * th);
        }
        this.tmp.set(col.r, col.g, col.b, Math.max(0, Math.min(255, alpha)));
        gr.fillColor = this.tmp;
        gr.moveTo(top[0], top[1]);
        for (let i = 2; i < top.length; i += 2) gr.lineTo(top[i], top[i + 1]);
        for (let i = bot.length - 2; i >= 0; i -= 2) gr.lineTo(bot[i], bot[i + 1]);
        gr.close();
        gr.fill();
    }

    destroy() {
        if (this.node && this.node.isValid) this.node.destroy();
        if (this.top && this.top.isValid) this.top.destroy();
        this.node = null;
        this.top = null;
        this.dom = null;
        this.slashes.length = 0;
    }
}

// ======================= DANH SÁCH =======================

/** Kiếm Hà Liệt Diễm: dải kiếm lửa thẳng về phía kẻ địch gần nhất, xuyên qua mọi quái trên đường */
export class KiemHa extends Skill {
    private col = hex('#ff9a5a');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = g.nearestEnemy(g.px, g.py, 520);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (3.0 - 0.2 * (lv - 1) - (lv >= 6 ? 0.4 : 0)) * g.stats.cdMult;
        const len = (340 + 30 * (lv - 1)) * g.stats.areaMult;
        const half = 26 + 3 * (lv - 1);
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const dmg = 23.9 + 8.3 * (lv - 1) + (lv >= 6 ? 14 : 0);
        const own = Sprites.has(KIEM_HA[0]);
        // số dải kiếm: 1, lv3 thành 2, lv6 thành 3, xoè quạt. Mỗi quái chỉ trúng một lần dù các dải chồng nhau gần người
        const lines = 1 + (lv >= 3 ? 1 : 0) + (lv >= 6 ? 1 : 0);
        const hit = new Set<Enemy>();
        const near = g.enemiesInRadius(g.px, g.py, len + 40);
        for (let k = 0; k < lines; k++) {
            const a = base + (k - (lines - 1) / 2) * 0.32;
            const ux = Math.cos(a), uy = Math.sin(a);
            for (const e of near) {
                if (hit.has(e)) continue;
                const vx = e.x - g.px, vy = e.y - g.py;
                const along = vx * ux + vy * uy;
                const across = Math.abs(-vx * uy + vy * ux);
                if (along < 0 || along > len + e.radius || across > half + e.radius) continue;
                hit.add(e);
                g.damageEnemy(e, dmg, ux * 240, uy * 240);
            }
            // lõi sáng chạy dọc dải kiếm, dưới lớp lửa pixel
            g.fx.streak(g.px, g.py, g.px + ux * len, g.py + uy * len, this.col, 0.35, half * 0.5);
            // vệt chém pixel dọc theo dải kiếm, mỗi đoạn lệch nhẹ để trông như lửa cuộn
            const n = Math.ceil(len / 64);
            for (let i = 0; i <= n; i++) {
                const d = len * i / n;
                // hình riêng: đoạn dải kiếm lửa (cháy lặp khung); chưa có: vệt chém nhuộm cam
                if (own) g.fx.spr(KIEM_HA, g.px + ux * d, g.py + uy * d, 72 + 4 * lv, 0.4, { rot: a * 180 / Math.PI, loop: true, fps: 14 });
                else g.fx.spr(SLASH, g.px + ux * d, g.py + uy * d, 70 + 4 * lv, 0.3, { rot: a * 180 / Math.PI, tint: this.col });
            }
        }
        g.shake(4);
        Audio.play('kiem_ha');
    }
}

/** Huyết Kiếm Ấn: đánh dấu một kẻ địch, mỗi 0,5 giây gây sát thương và hút máu về người chơi */
export class HuyetKiem extends Skill {
    private target: Enemy | null = null;
    private left = 0;
    private tick = 0;
    private sealT = 0;
    private linkT = 0;
    private col = hex('#e0506a');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.target) {
            const e = this.target;
            this.left -= dt;
            this.tick -= dt;
            this.sealT -= dt;
            this.linkT -= dt;
            if (this.left <= 0 || !e.alive) { this.target = null; return; }
            // ấn máu dưới chân quái, làm mới mỗi giây
            if (this.sealT <= 0) {
                this.sealT = 1.0;
                if (Sprites.has(HUYET_AN[0])) g.fx.spr(HUYET_AN, e.x, e.y, 96, 1.0, { loop: true, fps: 8 });
                else g.fx.spr(RUNEBURST, e.x, e.y, 96, 1.0, { tint: this.col });
            }
            // tia máu bốc lên dọc đường từ quái về người chơi
            if (this.linkT <= 0) {
                this.linkT = 0.12;
                const k = Math.random();
                const lx = e.x + (g.px - e.x) * k, ly = e.y + (g.py + 6 - e.y) * k;
                if (Sprites.has(HUYET_GIOT)) g.fx.spr(HUYET_GIOT, lx, ly, 18, 0.3, { vy: 30 });
                else g.fx.spr(SPARK, lx, ly, 28, 0.3, { tint: hex('#ff3050') });
            }
            if (this.tick <= 0) {
                this.tick = 0.5;
                g.damageEnemy(e, 7.4 + 2.8 * (this.level - 1));
                g.heal(1 + 0.5 * this.level);
                Audio.play('kiem_huyet_hut', 0.3); // nhịp hút máu, nhỏ vì lặp lại
                // giọt máu bay từ quái về người chơi
                for (let i = 0; i < 6; i++) {
                    const sx = e.x + (Math.random() - 0.5) * e.radius * 2, sy = e.y + (Math.random() - 0.5) * e.radius * 2;
                    if (Sprites.has(HUYET_GIOT)) g.fx.spr(HUYET_GIOT, sx, sy, 16, 0.5, { vx: (g.px - sx) * 1.6, vy: (g.py + 6 - sy) * 1.6 });
                    else g.fx.particle(sx, sy, (g.px - sx) * 1.6, (g.py + 6 - sy) * 1.6, 0.5, 5, this.col, 0);
                }
                // máu về tới thân: vòng đỏ dưới chân và cột sáng mảnh
                g.fx.ring(g.px, g.py, 6, 44, this.col, 0.3, 3, true);
                g.fx.pillar(g.px, g.py, 80, 14, this.col, 0.3);
            }
            return;
        }
        if (this.timer > 0) return;
        const t = g.nearestEnemy(g.px, g.py, 560);
        if (!t) { this.timer = 0.15; return; }
        this.target = t;
        this.left = 4 + 0.5 * (this.level - 1);
        this.tick = 0;
        this.sealT = 0;
        this.linkT = 0;
        this.timer = this.cd = (6 - 0.4 * (this.level - 1)) * g.stats.cdMult;
        Audio.play('kiem_huyet_an', 0.7); // ấn máu hiện ra
    }
}

/** Đoạn Hồn Kiếm: sau 1,2 giây chém kẻ địch có sinh lực cao nhất trong tầm, sát thương theo % sinh lực tối đa cộng hằng số; Yêu Vương bị giới hạn 18% sinh lực mỗi đòn */
export class DoanHon extends Skill {
    private target: Enemy | null = null;
    private wait = 0;
    private total = 1.2;
    private col = hex('#c9a0ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.target) {
            const e = this.target;
            if (!e.alive) { this.target = null; return; }
            this.wait -= dt;
            // hạt tím bay vào tâm trong lúc tụ lực
            const k = Math.max(0, this.wait) / this.total;
            for (let i = 0; i < 2; i++) {
                const a = Math.random() * TAU, d = 60 + 30 * k;
                const sx = e.x + Math.cos(a) * d, sy = e.y + Math.sin(a) * d;
                g.fx.particle(sx, sy, (e.x - sx) * 3, (e.y - sy) * 3, 0.3, 3, this.col, 0);
            }
            if (this.wait > 0) return;
            const lv = this.level;
            // % sinh lực tối đa + lượng cố định; Yêu Vương chịu thêm hệ số giảm, elite có trần để không bị hạ trong một đòn
            const pct = 0.12 + 0.035 * (lv - 1), flat = 27.6 + 18.4 * (lv - 1);
            const mult = e.boss ? (lv >= 6 ? 0.7 : 0.45) : 1;
            g.damageEnemy(e, (e.maxHp * pct + flat) * mult, 0, 0, e.boss ? 0.18 : e.elite ? 0.4 : 0);
            Audio.play('kiem_doan_tram', 2); // tiếng nổ mạnh khi chém
            Audio.play('slash');
            // vệt chém lớn ngang quái
            const rot = Math.random() * 360;
            if (Sprites.has(DOAN_HON[0])) g.fx.spr(DOAN_HON, e.x, e.y, 160, 0.4, { rot });
            else g.fx.spr(CSLASH, e.x, e.y, 150, 0.35, { rot, tint: this.col });
            // hồn bị chém đứt bốc thành cột sáng
            g.fx.pillar(e.x, e.y, 300, 40, this.col, 0.45);
            g.fx.ring(e.x, e.y, 10, 120, this.col, 0.35, 5, true);
            g.shake(6);
            this.target = null;
            return;
        }
        if (this.timer > 0) return;
        const t = this.richest(g);
        if (!t) { this.timer = 0.15; return; }
        this.target = t;
        this.wait = this.total;
        this.timer = this.cd = (8 - 0.3 * (this.level - 1)) * g.stats.cdMult;
        Audio.play('kiem_doan_tu', 0.6); // bắt đầu tụ lực
        // ký hiệu tụ lực dưới chân quái, kéo dài suốt thời gian chờ
        if (Sprites.has(DOAN_HON_AN[0])) g.fx.spr(DOAN_HON_AN, t.x, t.y, 120, this.total, { loop: true, fps: 8, ground: true });
        else g.fx.spr(RUNEBURST, t.x, t.y, 110, this.total, { tint: this.col });
    }

    /** mục tiêu có sinh lực hiện tại cao nhất trong tầm định vị; từ cấp 3 tầm nhân x1.5 (cấp này chỉ có tầm, không có nâng khác) */
    private richest(g: GameApi): Enemy | null {
        const k = this.level >= 3 ? 1.5 : 1;
        let best: Enemy | null = null;
        for (const e of g.enemiesInRadius(g.px, g.py, 560 * k)) {
            if (!g.inReach(e, k)) continue;
            if (!best || e.hp > best.hp) best = e;
        }
        return best;
    }
}

/** Thời Không Đình Trệ: khi có từ 3 quái trở lên quanh người, đóng băng chúng (trừ Yêu Vương) */
export class ThoiKhong extends Skill {
    private col = hex('#8fd3ff');
    private frozen: { e: Enemy; life: number; sfx: number }[] = [];
    update(dt: number, g: GameApi) {
        this.frozen = this.frozen.filter(f => (f.life -= dt) > 0 && f.e.alive);
        // lớp băng dưới chân từng quái bị đóng băng, làm mới mỗi 0,3 giây
        for (const f of this.frozen) {
            f.sfx -= dt;
            if (f.sfx <= 0) {
                f.sfx = 0.3;
                if (Sprites.has(THOI_KHONG_BANG)) g.fx.spr(THOI_KHONG_BANG, f.e.x, f.e.y, f.e.radius * 3, 0.35);
                else g.fx.spr(SHIELD, f.e.x, f.e.y - f.e.radius * 0.5, f.e.radius * 3, 0.35, { tint: this.col });
            }
        }
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const R = (230 + 15 * (lv - 1)) * g.stats.areaMult;
        const list = g.enemiesInRadius(g.px, g.py, R).filter(e => !e.boss);
        if (list.length < 3) { this.timer = 0.25; return; }
        this.timer = this.cd = (12 - 0.8 * (lv - 1) - (lv >= 6 ? 2 : 0)) * g.stats.cdMult;
        const dur = 1.2 + 0.25 * lv;
        for (const e of list) {
            e.slowT = dur;
            e.slowMul = 0;
            this.frozen.push({ e, life: dur, sfx: 0 });
            g.damageEnemy(e, 5.5 + 1.8 * (lv - 1));
            g.fx.particle(e.x, e.y, (Math.random() - 0.5) * 160, (Math.random() - 0.5) * 160, 0.4, 3, this.col, 2);
        }
        // phát chiêu: sóng thời gian nở từ người chơi, xoáy ngược chiều quanh thân
        g.fx.ring(g.px, g.py, 20, R, this.col, 0.6, 6, true);
        g.fx.ring(g.px, g.py, 10, R * 0.6, this.col, 0.45, 4, true);
        g.fx.vortex(g.px, g.py, R * 0.55, this.col, 0.8, 4);
        g.shake(5);
        Audio.play('kiem_thoi_khong', 0.9); // chưa có file thì phát tiếng linh khí rít
    }
}
