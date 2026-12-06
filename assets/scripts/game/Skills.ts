import { Node, Graphics, Color, Sprite } from 'cc';
import { mkNode, mkGfx, hex, rgba, arcPath } from '../core/UI';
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
const CSLASH = ['fx_cslash_0', 'fx_cslash_1', 'fx_cslash_2', 'fx_cslash_3'];
const SMOKE = ['fx_smoke_0', 'fx_smoke_1', 'fx_smoke_2', 'fx_smoke_3', 'fx_smoke_4', 'fx_smoke_5'];
const RUNEBURST = ['fx_runeburst_0', 'fx_runeburst_1', 'fx_runeburst_2', 'fx_runeburst_3', 'fx_runeburst_4', 'fx_runeburst_5'];
const SHIELD = ['fx_shield_0', 'fx_shield_1', 'fx_shield_2', 'fx_shield_3', 'fx_shield_4', 'fx_shield_5'];
const RUNES = ['fx_runes_0', 'fx_runes_1', 'fx_runes_2', 'fx_runes_3', 'fx_runes_4'];
const AURA = ['fx_aura_0', 'fx_aura_1', 'fx_aura_2', 'fx_aura_3'];
// hình riêng của từng công pháp (art/CONG_PHAP.md); chưa có trong atlas thì chiêu dùng hình chung / vẽ bằng code như cũ
const LOI_TIA = ['skill_loi_tia_0', 'skill_loi_tia_1', 'skill_loi_tia_2'];
const KIEM_HA = ['skill_kiem_ha_0', 'skill_kiem_ha_1', 'skill_kiem_ha_2', 'skill_kiem_ha_3'];
const HUYET_AN = ['skill_huyet_an_0', 'skill_huyet_an_1', 'skill_huyet_an_2', 'skill_huyet_an_3'];
const HUYET_GIOT = 'skill_huyet_giot';

/** tia sét bằng hình: mỗi đoạn giữa 2 điểm lát các ô sét ngang (dải LOI_TIA) xoay theo hướng đoạn */
function boltSprites(g: GameApi, pts: number[], life: number, w: number) {
    for (let i = 2; i < pts.length; i += 2) {
        const x0 = pts[i - 2], y0 = pts[i - 1], dx = pts[i] - x0, dy = pts[i + 1] - y0;
        const len = Math.hypot(dx, dy);
        if (len < 4) continue;
        const n = Math.max(1, Math.round(len / w)), step = len / n, rot = Math.atan2(dy, dx) * 180 / Math.PI;
        for (let j = 0; j < n; j++) {
            const k = (j + 0.5) / n;
            g.fx.spr(LOI_TIA, x0 + dx * k, y0 + dy * k, step * 1.2, life, { rot, loop: true, fps: 24 });
        }
    }
}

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

/** biểu tượng vẽ bằng Graphics cho chiêu chưa có icon trong atlas */
export function skillGlyph(parent: Node, id: string, col: Color, r: number, y = 0) {
    const g = mkGfx('Glyph', parent, 0, y);
    const k = r / 32;
    g.fillColor = new Color(col.r, col.g, col.b, 70);
    g.circle(0, 0, r); g.fill();
    g.fillColor = new Color(col.r, col.g, col.b, 255);
    g.strokeColor = new Color(col.r, col.g, col.b, 255);
    g.lineWidth = Math.max(2, 3 * k);
    if (id === 'kiem_ha') { // Kiếm Hà: ba ngọn lửa trên mũi kiếm
        for (const x of [-10, 0, 10]) {
            const hh = (x === 0 ? 22 : 16) * k;
            g.moveTo((x - 6) * k, -4 * k); g.lineTo(x * k, -4 * k + hh); g.lineTo((x + 6) * k, -4 * k); g.close(); g.fill();
        }
        g.rect(-12 * k, -10 * k, 24 * k, 4 * k); g.fill();
    } else if (id === 'huyet_kiem') { // Huyết Kiếm: giọt máu
        g.moveTo(0, 20 * k); g.lineTo(-9 * k, 2 * k); g.lineTo(9 * k, 2 * k); g.close(); g.fill();
        g.circle(0, 3 * k, 9 * k); g.fill();
    } else if (id === 'doan_hon') { // Đoạn Hồn: vòng xoắn linh hồn
        g.arc(0, 0, 12 * k, 0, Math.PI * 1.7, false); g.stroke();
        g.arc(0, 0, 6 * k, Math.PI, Math.PI * 2.7, false); g.stroke();
    } else if (id === 'thoi_khong') { // Thời Không: đồng hồ
        g.circle(0, 0, 15 * k); g.stroke();
        g.moveTo(0, 0); g.lineTo(0, 9 * k); g.stroke();
        g.moveTo(0, 0); g.lineTo(7 * k, -4 * k); g.stroke();
    } else {
        g.circle(0, 0, 8 * k); g.fill();
    }
}

/** icon chiêu cỡ size tại (x, y): sprite trong atlas nếu có, không thì hình vẽ bằng Graphics theo màu chiêu */
export function skillIcon(parent: Node, def: SkillDef, size: number, x = 0, y = 0): Node {
    const icon = 'icon_' + def.id;
    if (Sprites.has(icon)) return Sprites.make(parent, icon, size, size, x, y).node;
    const n = mkNode('SkillIcon', parent, x, y, size, size);
    skillGlyph(n, def.id, hex(def.color), size / 2);
    return n;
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
        const t = g.nearestEnemy(g.px, g.py, 480);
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
        // phạm vi chỉ ăn 40% phần tăng diện rộng (cảnh giới / Pháp Tướng), tránh lưỡi chém to bằng màn hình
        const R = (82 + 6 * (lv - 1)) * (1 + (g.stats.areaMult - 1) * 0.4);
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
            fx.spr(SLASH, cx, cy, size, 0.42, { rot: deg - 14, s1: 1.06, tint: this.col2 });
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
            const rr = R * (0.95 + 0.25 * k);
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
        const heads = lv >= 6 ? 3 : lv >= 4 ? 2 : 1;
        const hops = 1 + lv; // số lần lan sau mục tiêu đầu (cấp 1: trúng 3 kẻ địch)
        const dmg = 14 + 5 * (lv - 1);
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
        Audio.play('thunder');
    }

    private chain(g: GameApi, first: Enemy, hops: number, dmg: number, range: number, hit: { [id: number]: boolean }) {
        const fx = g.fx;
        const pts: number[] = [g.px, g.py + 14];
        // thiên lôi đánh thẳng từ trời xuống mục tiêu đầu tiên
        const fx0 = first.x, fy0 = first.y;
        const own = Sprites.has(LOI_TIA[0]);
        if (!own) fx.bolt([fx0 + (Math.random() - 0.5) * 60, fy0 + 480, fx0 + (Math.random() - 0.5) * 40, fy0 + 240, fx0, fy0], this.sky, 0.3, 3);
        fx.spr(THUNDER, fx0, fy0 + 60, 160, 0.35);
        fx.ring(fx0, fy0, 8, 70, this.col, 0.3, 4);
        let cur: Enemy | null = first;
        for (let c = 0; c <= hops && cur; c++) {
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
class KiemVuc extends Skill {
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
            this.tmp.set(255, 255, 255, 150 + 30 * Math.sin(g.time * 3));
            this.dom.color = this.tmp;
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
            // kiếm khí cứa lên người quái
            if (cuts++ < 6) g.fx.spr(SLASH, e.x, e.y + 6, 36, 0.16, { rot: Math.random() * 360, tint: this.c2 });
        }
        // gió kiếm cuốn bụi linh khí theo vòng xoáy
        for (let i = 0; i < 6; i++) {
            const a = Math.random() * TAU, d = R * (0.3 + Math.random() * 0.6);
            const sp = 60 + Math.random() * 60;
            g.fx.particle(g.px + Math.cos(a) * d, g.py + Math.sin(a) * d, -Math.sin(a) * sp, Math.cos(a) * sp, 0.5, 1.6, this.c2, 3);
        }
    }

    /** vệt chém cong: quét ra trong 35% đầu đời rồi mờ dần, dày ở giữa nhọn hai đầu */
    private updateSlashes(dt: number, R: number, gr: Graphics, g: GameApi) {
        this.spawnT -= dt;
        const every = 0.085 - 0.007 * this.level; // cấp cao chém dày hơn
        const pixel = Sprites.has(SLASH[0]);
        while (this.spawnT <= 0) {
            this.spawnT += every;
            const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * R * 0.8;
            if (pixel) {
                // cùng vệt chém pixel với Kiếm Khí Trảm: loé ở chỗ ngẫu nhiên, góc ngẫu nhiên, xanh / trắng xen kẽ
                const size = Math.round((64 + Math.random() * 40) / 8) * 8;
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
class KiemHa extends Skill {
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
        const a = Math.atan2(t.y - g.py, t.x - g.px);
        const ux = Math.cos(a), uy = Math.sin(a);
        const dmg = 26 + 9 * (lv - 1) + (lv >= 6 ? 14 : 0);
        for (const e of g.enemiesInRadius(g.px, g.py, len + 40)) {
            const vx = e.x - g.px, vy = e.y - g.py;
            const along = vx * ux + vy * uy;
            const across = Math.abs(-vx * uy + vy * ux);
            if (along < 0 || along > len + e.radius || across > half + e.radius) continue;
            g.damageEnemy(e, dmg, ux * 240, uy * 240);
        }
        // vệt chém pixel dọc theo dải kiếm, mỗi đoạn lệch nhẹ để trông như lửa cuộn
        const n = Math.ceil(len / 64), own = Sprites.has(KIEM_HA[0]);
        for (let i = 0; i <= n; i++) {
            const d = len * i / n;
            // hình riêng: đoạn dải kiếm lửa (cháy lặp khung); chưa có: vệt chém nhuộm cam
            if (own) g.fx.spr(KIEM_HA, g.px + ux * d, g.py + uy * d, 72 + 4 * lv, 0.4, { rot: a * 180 / Math.PI, loop: true, fps: 14 });
            else g.fx.spr(SLASH, g.px + ux * d, g.py + uy * d, 70 + 4 * lv, 0.3, { rot: a * 180 / Math.PI, tint: this.col });
        }
        g.shake(4);
        Audio.play('shoot');
    }
}

/** Huyết Kiếm Ấn: đánh dấu một kẻ địch, mỗi 0,5 giây gây sát thương và hút máu về người chơi */
class HuyetKiem extends Skill {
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
                g.damageEnemy(e, 8 + 3 * (this.level - 1));
                g.heal(1 + 0.5 * this.level);
                Audio.play('heal', 0.3); // nhịp hút máu, nhỏ vì lặp lại
                // giọt máu bay từ quái về người chơi
                for (let i = 0; i < 6; i++) {
                    const sx = e.x + (Math.random() - 0.5) * e.radius * 2, sy = e.y + (Math.random() - 0.5) * e.radius * 2;
                    if (Sprites.has(HUYET_GIOT)) g.fx.spr(HUYET_GIOT, sx, sy, 16, 0.5, { vx: (g.px - sx) * 1.6, vy: (g.py + 6 - sy) * 1.6 });
                    else g.fx.particle(sx, sy, (g.px - sx) * 1.6, (g.py + 6 - sy) * 1.6, 0.5, 5, this.col, 0);
                }
                g.fx.spr(CIRCLE, g.px, g.py, 64, 0.3, { tint: hex('#ff8fa0') });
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
        Audio.play('pick', 0.7); // ấn máu hiện ra
    }
}

/** Đoạn Hồn Kiếm: sau 1,2 giây chém kẻ địch có sinh lực cao nhất trong tầm, sát thương theo % sinh lực tối đa cộng hằng số; Yêu Vương bị giới hạn 18% sinh lực mỗi đòn */
class DoanHon extends Skill {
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
            const pct = 0.12 + 0.035 * (lv - 1), flat = 30 + 20 * (lv - 1);
            const mult = e.boss ? (lv >= 6 ? 0.7 : 0.45) : 1;
            g.damageEnemy(e, (e.maxHp * pct + flat) * mult, 0, 0, e.boss ? 0.18 : e.elite ? 0.4 : 0);
            Audio.play('impact', 2); // tiếng nổ mạnh khi chém
            Audio.play('slash');
            // vệt chém lớn ngang quái
            g.fx.spr(CSLASH, e.x, e.y, 150, 0.35, { rot: Math.random() * 360, tint: this.col });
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
        Audio.play('magnet', 0.6); // bắt đầu tụ lực
        // ký hiệu tụ lực dưới chân quái, kéo dài suốt thời gian chờ
        g.fx.spr(RUNEBURST, t.x, t.y, 110, this.total, { tint: this.col });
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
class ThoiKhong extends Skill {
    private col = hex('#8fd3ff');
    private frozen: { e: Enemy; life: number; sfx: number }[] = [];
    update(dt: number, g: GameApi) {
        this.frozen = this.frozen.filter(f => (f.life -= dt) > 0 && f.e.alive);
        // lớp băng dưới chân từng quái bị đóng băng, làm mới mỗi 0,3 giây
        for (const f of this.frozen) {
            f.sfx -= dt;
            if (f.sfx <= 0) {
                f.sfx = 0.3;
                g.fx.spr(SHIELD, f.e.x, f.e.y - f.e.radius * 0.5, f.e.radius * 3, 0.35, { tint: this.col });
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
            g.damageEnemy(e, 6 + 2 * (lv - 1));
            g.fx.particle(e.x, e.y, (Math.random() - 0.5) * 160, (Math.random() - 0.5) * 160, 0.4, 3, this.col, 2);
        }
        // phát chiêu: sóng thời gian nở từ người chơi
        // phát chiêu: đám sương lạnh toả ra từ người chơi
        g.fx.spr(SMOKE, g.px, g.py, R * 2, 0.9, { tint: new Color(160, 220, 255, 170) });
        g.shake(5);
        Audio.play('magnet', 0.9); // Spirit — tiếng linh khí rít, hợp với thời không đình trệ
    }
}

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
        desc: ['Dẫn thiên lôi vào kiếm, sét lan qua 3 kẻ địch.', '+1 lần lan, lan xa hơn, +sát thương.', '+1 lần lan, hồi chiêu nhanh hơn.', 'Thiên lôi giáng 2 đạo cùng lúc.', '+1 lần lan, +sát thương.', 'Thiên lôi giáng 3 đạo cùng lúc.'],
        make: (d) => new LoiKiem(d),
    },
    {
        id: 'kiem_vuc', name: 'Kiếm Vực', short: 'KV', kind: 'active', maxLevel: 6, color: '#7fc8ff', chars: KT,
        desc: ['Mở kiếm vực quanh thân: sát thương liên tục và làm chậm kẻ địch.', '+Phạm vi, +sát thương.', '+Phạm vi, làm chậm mạnh hơn.', '+Phạm vi, +sát thương.', '+Phạm vi, +sát thương.', 'Kiếm vực đại thành: sát thương tăng mạnh.'],
        make: (d) => new KiemVuc(d),
    },
    {
        id: 'kiem_ha', name: 'Kiếm Hà Liệt Diễm', short: 'KH', kind: 'active', maxLevel: 6, color: '#ff9a5a', chars: KT,
        desc: ['Phóng dải kiếm hoả thẳng về phía kẻ địch gần nhất, xuyên qua mọi thứ trên đường.', '+Sát thương, dải kiếm dài hơn.', 'Hồi chiêu nhanh hơn.', '+Sát thương, dải kiếm rộng hơn.', 'Hồi chiêu nhanh hơn, dải kiếm dài hơn.', 'Kiếm hà đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new KiemHa(d),
    },
    {
        id: 'huyet_kiem', name: 'Huyết Kiếm Ấn', short: 'HK', kind: 'active', maxLevel: 6, color: '#e0506a', chars: KT,
        desc: ['Đánh dấu kẻ địch gần nhất: liên tục chịu sát thương và hút máu về người chơi.', '+Sát thương, +hồi máu.', 'Hồi chiêu nhanh hơn.', '+Sát thương, +hồi máu.', 'Thời gian hút máu dài hơn.', 'Huyết kiếm đại thành: hồi máu tăng mạnh.'],
        make: (d) => new HuyetKiem(d),
    },
    {
        id: 'doan_hon', name: 'Đoạn Hồn Kiếm', short: 'DH', kind: 'active', maxLevel: 6, color: '#c9a0ff', chars: KT,
        desc: ['Sau 1,2 giây chém kẻ địch có sinh lực cao nhất trong tầm, gây sát thương lớn theo % sinh lực tối đa của nó cộng thêm một lượng cố định. Yêu Vương không chịu quá 18% sinh lực mỗi lần chém.', '+% sát thương.', '+tầm định vị.', '+% sát thương.', 'Hồi chiêu nhanh hơn.', 'Đoạn hồn đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new DoanHon(d),
    },
    {
        id: 'thoi_khong', name: 'Thời Không Đình Trệ', short: 'TK', kind: 'active', maxLevel: 6, color: '#8fd3ff', chars: KT,
        desc: ['Khi có từ 3 kẻ địch trở lên quanh người, đóng băng chúng trong thời gian ngắn. Yêu Vương không bị ảnh hưởng.', '+Phạm vi, đóng băng lâu hơn.', 'Hồi chiêu nhanh hơn.', '+Phạm vi, +sát thương.', 'Đóng băng lâu hơn.', 'Thời không đại thành: hồi chiêu nhanh hơn nhiều.'],
        make: (d) => new ThoiKhong(d),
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
        // ponytail: passive nhân chung mọi chiêu, nên để nhỏ (4%/cấp) để nâng cấp phạm vi của từng chiêu vẫn đáng chọn
        desc: ['+4% phạm vi chiêu thức.', '+4% phạm vi.', '+4% phạm vi.', '+4% phạm vi.', '+4% phạm vi.'],
        apply: (s, lv) => { s.areaMult *= 1 + 0.04 * lv; },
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
