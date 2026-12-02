import { Node, Graphics, Color, Sprite } from 'cc';
import { mkNode, hex, rgba, arcPath } from '../core/UI';
import { Art } from './Art';
import { Sprites } from './Sprites';
import { Audio } from '../core/Audio';
import type { GameApi, Enemy, PlayerStats } from './Types';

const TAU = Math.PI * 2;
const OPAQUE = new Color(255, 255, 255, 255);
const THUNDER = ['fx_thunder_2', 'fx_thunder_3', 'fx_thunder_4', 'fx_thunder_5', 'fx_thunder_6', 'fx_thunder_7'];
const SLASH = ['fx_slash_0', 'fx_slash_1', 'fx_slash_2', 'fx_slash_3'];
const SPARK = ['fx_spark_0', 'fx_spark_1', 'fx_spark_2', 'fx_spark_3', 'fx_spark_4'];
const ROCK = ['fx_rock_8', 'fx_rock_9', 'fx_rock_10', 'fx_rock_11', 'fx_rock_12', 'fx_rock_13'];
const CIRCLE = ['fx_circle_0', 'fx_circle_1', 'fx_circle_2', 'fx_circle_3'];
const SPIRIT = ['fx_spirit_0', 'fx_spirit_1', 'fx_spirit_2', 'fx_spirit_3', 'fx_spirit_4'];
const RUNES = ['fx_runes_0', 'fx_runes_1', 'fx_runes_2', 'fx_runes_3', 'fx_runes_4'];
const CSLASH = ['fx_cslash_0', 'fx_cslash_1', 'fx_cslash_2', 'fx_cslash_3'];
const SMOKE = ['fx_smoke_0', 'fx_smoke_1', 'fx_smoke_2', 'fx_smoke_3', 'fx_smoke_4', 'fx_smoke_5'];

function angDiff(a: number, b: number): number {
    let d = a - b;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    return d;
}

export interface SkillDef {
    id: string;
    name: string;
    short: string; // chữ viết tắt trên thanh kỹ năng
    kind: 'active' | 'passive';
    maxLevel: number;
    color: string;
    chars?: string[]; // nhân vật được dùng (bỏ trống = tất cả)
    desc: string[]; // desc[0] = mô tả khi học mới; desc[i] = cấp i+1 được thêm gì
    apply?: (s: PlayerStats, lv: number) => void; // cho bị động
    make?: (def: SkillDef) => Skill; // cho chủ động
}

export class Skill {
    def: SkillDef;
    level = 1;
    timer = 0;
    /** thời gian hồi chiêu đầy đủ của lần thi triển gần nhất (0 = chiêu duy trì liên tục, không có hồi chiêu) */
    cd = 0;
    constructor(def: SkillDef) { this.def = def; }
    update(dt: number, g: GameApi): void { }
    destroy(): void { }
}

// ======================= KIẾM TU =======================

/** Đánh thường: Phi Kiếm — bắn kiếm vào kẻ địch gần nhất (vệt đuôi kiếm vẽ trong Game.updateProjectiles) */
class PhiKiem extends Skill {
    private col = hex('#bfe6ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const t = g.nearestEnemy(g.px, g.py, 650);
        if (!t) { this.timer = 0.1; return; }
        const lv = this.level;
        this.timer = this.cd = (0.95 - 0.08 * (lv - 1)) * g.stats.cdMult;
        const n = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0) + g.stats.projBonus;
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const dmg = 10 + 4 * (lv - 1);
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
        Audio.play('shoot');
    }
}

/** Chiêu cơ bản: Kiếm Khí Trảm — chém hình bán nguyệt */
class KiemKhi extends Skill {
    private col = hex('#dff4ff');
    private col2 = hex('#7fd0ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        // phạm vi chỉ ăn một nửa phần tăng diện rộng (cảnh giới / Pháp Tướng), tránh lưỡi chém to bằng màn hình
        const R = (105 + 8 * (lv - 1)) * (1 + (g.stats.areaMult - 1) * 0.5);
        const t = g.nearestEnemy(g.px, g.py, R + 120);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (2.2 - 0.17 * (lv - 1)) * g.stats.cdMult;
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const dirs = lv >= 6 ? 3 : lv >= 4 ? 2 : 1;
        const half = 0.95;
        const dmg = 18 + 7 * (lv - 1);
        const cx = g.px, cy = g.py + 4;
        const fx = g.fx;
        const list = g.enemiesInRadius(cx, cy, R);
        // vệt chém pixel: lưỡi cong nằm bên phải ô 32px, bán kính ~11px
        const size = Math.round(R * 32 / 11 / 8) * 8;
        let cuts = 0;
        for (let d = 0; d < dirs; d++) {
            const a = base + d * TAU / dirs;
            const deg = a * 180 / Math.PI;
            // tàn ảnh xanh phía sau (to hơn, tan chậm hơn) + lưỡi chém trắng
            fx.spr(SLASH, cx, cy, size, 0.42, { rot: deg - 14, s1: 1.2, tint: this.col2 });
            if (!fx.spr(SLASH, cx, cy, size, 0.3, { rot: deg })) this.slashFx(g, cx, cy, R, a, half);
            this.wave(g, cx, cy, R, a, half);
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
        // chém 3 hướng: thêm vòng kiếm khí xoáy quanh thân
        if (dirs >= 3) fx.spr(CSLASH, cx, cy, Math.round(R * 2 * 32 / 26), 0.36, { tint: this.col2, s1: 1.1 });
        g.shake(1.5);
        Audio.play('slash');
    }

    /** sóng kiếm khí bay ra khỏi lưỡi chém */
    private wave(g: GameApi, cx: number, cy: number, R: number, a: number, half: number) {
        const fx = g.fx;
        const col = this.col2;
        fx.add(0.34, (gr, k) => {
            const rr = R * (0.95 + 0.45 * k);
            const h = half * (0.85 - 0.3 * k);
            gr.lineWidth = 6 * (1 - k) + 1;
            gr.strokeColor = fx.col(col, 190 * (1 - k));
            arcPath(gr, cx, cy, rr, a - h, a + h, 14);
            gr.stroke();
        });
    }

    private slashFx(g: GameApi, cx: number, cy: number, R: number, a: number, half: number) {
        const fx = g.fx;
        const col = this.col;
        fx.add(0.28, (gr, k) => {
            const rr = R * (0.8 + 0.2 * k);
            const inner = rr * (0.55 + 0.3 * k);
            const a0 = a - half, a1 = a + half;
            const steps = 14;
            gr.fillColor = fx.col(col, 210 * (1 - k));
            for (let i = 0; i <= steps; i++) {
                const t = a0 + (a1 - a0) * i / steps;
                const x = cx + Math.cos(t) * rr, y = cy + Math.sin(t) * rr;
                if (i === 0) gr.moveTo(x, y); else gr.lineTo(x, y);
            }
            for (let i = steps; i >= 0; i--) {
                const t = a0 + (a1 - a0) * i / steps;
                const w = Math.sin(Math.PI * i / steps);
                const r2 = rr - (rr - inner) * w;
                gr.lineTo(cx + Math.cos(t) * r2, cy + Math.sin(t) * r2);
            }
            gr.close();
            gr.fill();
        });
    }
}

/** Hộ Thể Kiếm Trận — kiếm bay vòng quanh người, kéo theo vệt kiếm quang */
class HoThe extends Skill {
    private nodes: Node[] = [];
    private gfx: Graphics | null = null;
    private angle = 0;
    private col = hex('#ffd76a');
    private col2 = hex('#fff4c8');
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        const lv = this.level;
        const n = Math.min(9, 1 + lv + g.stats.projBonus);
        if (!this.gfx) {
            const gn = mkNode('HoTheTrail', g.projLayer);
            gn.setSiblingIndex(0);
            this.gfx = gn.addComponent(Graphics);
        }
        while (this.nodes.length < n) {
            const node = mkNode('OrbitSword', g.projLayer);
            if (Sprites.has('proj_orbit')) Sprites.make(node, 'proj_orbit', 72, 72);
            else Art.projectile(node.addComponent(Graphics), 'orbit');
            this.nodes.push(node);
        }
        this.angle += dt * (2.6 + 0.2 * lv);
        const R = (70 + 4 * lv) * g.stats.areaMult;
        const dmg = 7 + 3 * (lv - 1);
        const cx = g.px, cy = g.py + 6;
        const gr = this.gfx;
        gr.clear();
        // vòng kiếm khí mờ
        this.tmp.set(this.col.r, this.col.g, this.col.b, 34);
        gr.strokeColor = this.tmp;
        gr.lineWidth = 2;
        gr.circle(cx, cy, R);
        gr.stroke();
        const TAIL = 0.75, SEG = 6;
        for (let i = 0; i < n; i++) {
            const a = this.angle + i * TAU / n;
            const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
            // vệt kiếm quang: cung phía sau lưỡi kiếm, mảnh và mờ dần
            for (let s = 0; s < SEG; s++) {
                const a0 = a - TAU * 0.012 - TAIL * s / SEG, a1 = a - TAU * 0.012 - TAIL * (s + 1) / SEG;
                const f = 1 - s / SEG;
                this.tmp.set(this.col2.r, this.col2.g, this.col2.b, 150 * f);
                gr.strokeColor = this.tmp;
                gr.lineWidth = 1 + 6 * f;
                gr.moveTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
                gr.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
                gr.stroke();
            }
            const node = this.nodes[i];
            node.setPosition(x, y);
            // trường kiếm gốc mũi chĩa LÊN (90°) -> xoay để mũi theo hướng bay (tiếp tuyến a + 90°)
            node.angle = a * 180 / Math.PI + (Sprites.ready ? 0 : 90);
            const list = g.enemiesInRadius(x, y, 14);
            for (const e of list) {
                if ((e.hitT['ho'] || 0) > g.time) continue;
                e.hitT['ho'] = g.time + 0.4;
                g.damageEnemy(e, dmg, Math.cos(a) * 90, Math.sin(a) * 90);
                g.fx.spr(SLASH, e.x, e.y + 6, 44, 0.18, { rot: a * 180 / Math.PI + 90, tint: this.col });
                g.fx.burst(e.x, e.y, this.col, 3, 140, 2, 0.25);
            }
        }
    }
    destroy() {
        for (const n of this.nodes) if (n.isValid) n.destroy();
        this.nodes.length = 0;
        if (this.gfx && this.gfx.node.isValid) this.gfx.node.destroy();
        this.gfx = null;
    }
}

interface BigSword { node: Node; sp: Sprite; }

/** Vạn Kiếm Quy Tông — cự kiếm từ trời giáng xuống, cắm xuống đất rồi tan */
class VanKiem extends Skill {
    private pool: BigSword[] = [];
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
        const dmg = 32 + 11 * (lv - 1);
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
            fx.ring(tx, ty, 10, R * 1.15, this.mark, 0.38, 5);
            fx.ring(tx, ty, 4, R * 0.7, this.blade, 0.24, 3);
            fx.burst(tx, ty, this.blade, 10, 260, 3, 0.45);
            fx.burst(tx, ty, this.dirt, 8, 200, 2.5, 0.5);
            fx.spr(ROCK, tx, ty + 10, 128, 0.45);
            fx.spr(CIRCLE, tx, ty, 96, 0.3, { s1: R / 30 });
            fx.spr(SMOKE, tx - 30, ty + 8, 60, 0.55, { vx: -50, vy: 10 });
            fx.spr(SMOKE, tx + 30, ty + 8, 60, 0.55, { vx: 50, vy: 10 });
            g.shake(3);
            Audio.play('impact');
        });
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

/** Thiên Lôi Kiếm Quyết — thiên lôi giáng xuống rồi lan truyền giữa các kẻ địch */
class LoiKiem extends Skill {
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
        const chains = 2 + lv;
        const dmg = 14 + 5 * (lv - 1);
        const range = 170 * g.stats.areaMult;
        const fx = g.fx;
        const hit: { [id: number]: boolean } = {};
        const pts: number[] = [g.px, g.py + 14];
        // tụ lôi trên đầu kiếm
        fx.spr(SPARK, g.px, g.py + 18, 52, 0.22, { tint: this.col });
        // thiên lôi đánh thẳng từ trời xuống mục tiêu đầu tiên
        const fx0 = first.x, fy0 = first.y;
        fx.bolt([fx0 + (Math.random() - 0.5) * 60, fy0 + 480, fx0 + (Math.random() - 0.5) * 40, fy0 + 240, fx0, fy0], this.sky, 0.3, 3);
        fx.spr(THUNDER, fx0, fy0 + 60, 160, 0.35);
        fx.ring(fx0, fy0, 8, 70, this.col, 0.3, 4);
        let cur: Enemy | null = first;
        for (let c = 0; c <= chains && cur; c++) {
            const x = cur.x, y = cur.y;
            hit[cur.id] = true;
            pts.push(x, y);
            g.damageEnemy(cur, dmg);
            fx.flash(x, y + 4, 24, this.col, 0.18);
            fx.burst(x, y, this.col, 5, 150, 2.5, 0.3);
            if (c > 0) fx.spr(THUNDER, x, y + 24, 80, 0.3);
            fx.spr(SPARK, x, y, 64, 0.2, { tint: this.col });
            let best: Enemy | null = null, bd = 1e9;
            for (const e of g.enemiesInRadius(x, y, range)) {
                if (hit[e.id]) continue;
                const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
                if (d < bd) { bd = d; best = e; }
            }
            cur = best;
        }
        // tia sét chính (vàng) + lõi trắng mảnh
        fx.bolt(pts, this.col, 0.28, 3);
        fx.bolt(pts, this.core, 0.16, 1.2);
        g.shake(1.2);
        Audio.play('thunder');
    }
}

/** Kiếm Vực — trường kiếm ý quanh người, gây sát thương liên tục và làm chậm */
class KiemVuc extends Skill {
    private node: Node | null = null;
    private gfx: Graphics | null = null;
    private rune2: Node | null = null;
    private runeSp: Sprite | null = null;
    private swords: Node[] = [];
    private rot = 0;
    private tick = 0;
    private c1 = hex('#7fc8ff');
    private c2 = hex('#dff4ff');
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        if (!this.node) {
            this.node = mkNode('KiemVuc', g.underLayer);
            this.gfx = this.node.addComponent(Graphics);
            if (Sprites.ready) {
                // ấn ký xoay mờ ở giữa (vòng ngoài vẽ mượt bằng Graphics, không dùng vòng tròn pixel)
                const sp2 = Sprites.make(this.node, 'fx_runes_0', 100, 100);
                sp2.color = new Color(170, 220, 255, 70);
                this.rune2 = sp2.node;
                this.runeSp = sp2;
                // 6 thanh kiếm ý lượn vòng trong vực
                if (Sprites.has('proj_sword')) {
                    for (let i = 0; i < 6; i++) {
                        const s = Sprites.make(this.node, 'proj_sword', 48, 48);
                        s.color = new Color(190, 230, 255, 150);
                        this.swords.push(s.node);
                    }
                }
            }
        }
        const lv = this.level;
        const R = (85 + 12 * (lv - 1)) * g.stats.areaMult;
        this.rot += dt * 0.8;
        this.node.setPosition(g.px, g.py);
        const gr = this.gfx!;
        gr.clear();
        const c = this.c1;
        const pulse = 0.5 + 0.5 * Math.sin(g.time * 4);
        this.tmp.set(c.r, c.g, c.b, 28);
        gr.fillColor = this.tmp;
        gr.circle(0, 0, R); gr.fill();
        // viền vực sáng nhấp nháy
        this.tmp.set(c.r, c.g, c.b, 50 + 50 * pulse);
        gr.strokeColor = this.tmp;
        gr.lineWidth = 2;
        gr.circle(0, 0, R); gr.stroke();
        // viền trong mảnh + 12 vạch kiếm ý xoay chậm (thay cho vòng tròn pixel)
        this.tmp.set(c.r, c.g, c.b, 40);
        gr.strokeColor = this.tmp;
        gr.lineWidth = 1;
        gr.circle(0, 0, R * 0.9); gr.stroke();
        this.tmp.set(this.c2.r, this.c2.g, this.c2.b, 70 + 40 * pulse);
        gr.strokeColor = this.tmp;
        gr.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
            const a = -this.rot * 0.5 + i * TAU / 12;
            const ca = Math.cos(a), sa = Math.sin(a);
            gr.moveTo(ca * R * 0.9, sa * R * 0.9);
            gr.lineTo(ca * R * 0.98, sa * R * 0.98);
        }
        gr.stroke();
        if (this.rune2) {
            const sc = R * 2 * 32 / 30 / 100;
            this.rune2.setScale(sc * 0.55, sc * 0.55, 1);
            this.rune2.angle = -this.rot * 40;
            Sprites.set(this.runeSp!, RUNES[Math.floor(this.rot * 4) % RUNES.length]);
            // kiếm ý lượn vòng ngược chiều ấn ký (trường kiếm gốc mũi chĩa LÊN -> mũi theo hướng bay)
            const sn = this.swords.length;
            for (let i = 0; i < sn; i++) {
                const a = this.rot * 1.6 + i * TAU / sn;
                const rr = R * (0.72 + 0.08 * Math.sin(g.time * 2 + i));
                this.swords[i].setPosition(Math.cos(a) * rr, Math.sin(a) * rr);
                this.swords[i].angle = a * 180 / Math.PI;
            }
        }

        this.tick -= dt;
        if (this.tick > 0) return;
        this.tick = 0.5;
        const dmg = 5 + 3 * (lv - 1);
        let cuts = 0;
        for (const e of g.enemiesInRadius(g.px, g.py, R)) {
            e.slowT = 0.6;
            e.slowMul = 0.65 - 0.03 * lv;
            g.damageEnemy(e, dmg);
            // kiếm ý cứa lên người quái
            if (cuts++ < 6) g.fx.spr(SLASH, e.x, e.y + 6, 36, 0.16, { rot: Math.random() * 360, tint: this.c2 });
        }
        // nhịp đập của kiếm vực + mây linh khí lướt qua
        g.fx.ring(g.px, g.py, R * 0.3, R, this.c1, 0.45, 3);
        g.fx.spr(SPIRIT, g.px + (Math.random() - 0.5) * R * 1.2, g.py + (Math.random() - 0.5) * R * 1.2, 64, 0.5);
    }
    destroy() {
        if (this.node && this.node.isValid) this.node.destroy();
        this.node = null;
        this.swords.length = 0;
    }
}

// ======================= DANH SÁCH =======================

const KT = ['kiem_tu'];

export const SKILLS: SkillDef[] = [
    // --- Chủ động: Kiếm Tu ---
    {
        id: 'phi_kiem', name: 'Phi Kiếm', short: 'PK', kind: 'active', maxLevel: 6, color: '#7fc8ff', chars: KT,
        desc: ['Đánh thường. Phóng phi kiếm vào kẻ địch gần nhất.', '+Sát thương, hồi chiêu nhanh hơn.', '+1 phi kiếm.', 'Phi kiếm xuyên thêm 1 mục tiêu.', '+1 phi kiếm.', 'Xuyên thêm 1 mục tiêu, sát thương tăng mạnh.'],
        make: (d) => new PhiKiem(d),
    },
    {
        id: 'kiem_khi', name: 'Kiếm Khí Trảm', short: 'KK', kind: 'active', maxLevel: 6, color: '#dff4ff', chars: KT,
        desc: ['Chém một đường kiếm khí hình bán nguyệt, đẩy lùi kẻ địch.', '+Sát thương, +phạm vi.', '+Sát thương, hồi chiêu nhanh hơn.', 'Chém đồng thời 2 hướng.', '+Sát thương, +phạm vi.', 'Chém đồng thời 3 hướng.'],
        make: (d) => new KiemKhi(d),
    },
    {
        id: 'ho_the', name: 'Hộ Thể Kiếm Trận', short: 'HT', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: KT,
        desc: ['2 thanh kiếm bay vòng quanh thân, chém kẻ địch tiếp cận.', '+1 kiếm, +sát thương.', '+1 kiếm, quay nhanh hơn.', '+1 kiếm, +sát thương.', '+1 kiếm, +bán kính.', '+1 kiếm, sát thương tăng mạnh.'],
        make: (d) => new HoThe(d),
    },
    {
        id: 'van_kiem', name: 'Vạn Kiếm Quy Tông', short: 'VK', kind: 'active', maxLevel: 6, color: '#9fd8ff', chars: KT,
        desc: ['Triệu hồi 3 cự kiếm từ trời giáng xuống, nổ diện rộng.', '+1 cự kiếm, +sát thương.', '+1 cự kiếm, hồi chiêu nhanh hơn.', '+1 cự kiếm, +sát thương.', '+1 cự kiếm, +phạm vi nổ.', '+1 cự kiếm, sát thương tăng mạnh.'],
        make: (d) => new VanKiem(d),
    },
    {
        id: 'loi_kiem', name: 'Thiên Lôi Kiếm Quyết', short: 'LK', kind: 'active', maxLevel: 6, color: '#a8d8ff', chars: KT,
        desc: ['Dẫn thiên lôi vào kiếm, sét lan qua 3 kẻ địch.', '+1 lần lan, +sát thương.', '+1 lần lan, hồi chiêu nhanh hơn.', '+1 lần lan, +sát thương.', '+1 lần lan, +sát thương.', '+1 lần lan, hồi chiêu nhanh hơn.'],
        make: (d) => new LoiKiem(d),
    },
    {
        id: 'kiem_vuc', name: 'Kiếm Vực', short: 'KV', kind: 'active', maxLevel: 6, color: '#7fc8ff', chars: KT,
        desc: ['Mở kiếm vực quanh thân: sát thương liên tục và làm chậm kẻ địch.', '+Phạm vi, +sát thương.', '+Phạm vi, làm chậm mạnh hơn.', '+Phạm vi, +sát thương.', '+Phạm vi, +sát thương.', 'Kiếm vực đại thành: sát thương tăng mạnh.'],
        make: (d) => new KiemVuc(d),
    },
    {
        id: 'phan_kiem', name: 'Phân Kiếm Thuật', short: 'PH', kind: 'passive', maxLevel: 2, color: '#b8e2ff', chars: KT,
        desc: ['+1 phi kiếm / cự kiếm / kiếm hộ thể.', '+1 nữa.'],
        apply: (s, lv) => { s.projBonus += lv; },
    },

    // --- Bị động: dùng chung ---
    {
        id: 'kim_cang', name: 'Kim Cang Bất Hoại Thể', short: 'KC', kind: 'passive', maxLevel: 5, color: '#e0b050',
        desc: ['+15% sinh lực tối đa, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.'],
        apply: (s, lv) => { s.maxHp *= 1 + 0.15 * lv; s.armor += lv; },
    },
    {
        id: 'truy_phong', name: 'Truy Phong Bộ', short: 'TP', kind: 'passive', maxLevel: 5, color: '#8affc8',
        desc: ['+8% tốc độ di chuyển.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.'],
        apply: (s, lv) => { s.speed *= 1 + 0.08 * lv; },
    },
    {
        id: 'kiem_y', name: 'Kiếm Ý Thông Huyền', short: 'KY', kind: 'passive', maxLevel: 5, color: '#ff8a6a',
        desc: ['+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.'],
        apply: (s, lv) => { s.dmgMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'ngo_tinh', name: 'Ngộ Tính', short: 'NT', kind: 'passive', maxLevel: 5, color: '#c9a0ff',
        desc: ['+12% tu vi nhận được.', '+12% tu vi.', '+12% tu vi.', '+12% tu vi.', '+12% tu vi.'],
        apply: (s, lv) => { s.xpMult *= 1 + 0.12 * lv; },
    },
    {
        id: 'thanh_moc', name: 'Thanh Mộc Quyết', short: 'TM', kind: 'passive', maxLevel: 5, color: '#6fe39a',
        desc: ['Hồi 0.5 sinh lực mỗi giây.', '+0.5 hồi máu/giây.', '+0.5 hồi máu/giây.', '+0.5 hồi máu/giây.', '+0.5 hồi máu/giây.'],
        apply: (s, lv) => { s.regen += 0.5 * lv; },
    },
    {
        id: 'than_thuc', name: 'Thần Thức', short: 'TT', kind: 'passive', maxLevel: 5, color: '#9fd8ff',
        desc: ['+25% bán kính thu linh thạch.', '+25% bán kính.', '+25% bán kính.', '+25% bán kính.', '+25% bán kính.'],
        apply: (s, lv) => { s.pickup *= 1 + 0.25 * lv; },
    },
    {
        id: 'tinh_tam', name: 'Tĩnh Tâm Quyết', short: 'TQ', kind: 'passive', maxLevel: 5, color: '#a0e8ff',
        desc: ['-7% thời gian hồi chiêu.', '-7% hồi chiêu.', '-7% hồi chiêu.', '-7% hồi chiêu.', '-7% hồi chiêu.'],
        apply: (s, lv) => { s.cdMult *= 1 - 0.07 * lv; },
    },
    {
        id: 'phap_tuong', name: 'Pháp Tướng Thiên Địa', short: 'PT', kind: 'passive', maxLevel: 5, color: '#ffcf4a',
        desc: ['+10% phạm vi chiêu thức.', '+10% phạm vi.', '+10% phạm vi.', '+10% phạm vi.', '+10% phạm vi.'],
        apply: (s, lv) => { s.areaMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'thien_nhan', name: 'Thiên Nhãn', short: 'TN', kind: 'passive', maxLevel: 5, color: '#ffe066',
        desc: ['+6% tỉ lệ bạo kích (x2 sát thương).', '+6% bạo kích.', '+6% bạo kích.', '+6% bạo kích.', '+6% bạo kích.'],
        apply: (s, lv) => { s.crit += 0.06 * lv; },
    },
];

export function getSkillDef(id: string): SkillDef | null {
    for (const s of SKILLS) if (s.id === id) return s;
    return null;
}
