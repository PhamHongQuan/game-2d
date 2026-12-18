import { Graphics, Color, Node, Sprite, UITransform, gfx } from 'cc';
import { mkGfx, mkNode, gfxLayer } from '../core/UI';
import { Sprites } from './Sprites';

/** tuỳ chọn cho hiệu ứng sprite pixel */
export interface SprOpts {
    rot?: number; // góc (độ)
    alpha?: number; // độ đục tối đa 0..1, mặc định 1
    flip?: boolean; // lật ngang: hình vẽ nhìn sang phải mà bắn sang trái thì không bị lộn ngược
    spin?: number; // độ / giây
    s1?: number; // hệ số phóng cuối đời (mặc định 1)
    vx?: number; vy?: number;
    tint?: Color;
    fadeIn?: number; // phần đời dùng để hiện dần (0..1)
    fadeOut?: number; // phần cuối đời dùng để mờ dần (mặc định 0,4)
    loop?: boolean; // lặp khung hình thay vì chạy 1 lượt
    fps?: number;
    ground?: boolean; // nằm phẳng trên mặt đất (lớp `ground`, nén phối cảnh), xoay trong mặt phẳng đất
}

/** chuỗi khung hình hiệu ứng pixel dùng chung giữa Game và các nhân vật */
export const FX_ROCK = ['fx_rock_8', 'fx_rock_9', 'fx_rock_10', 'fx_rock_11', 'fx_rock_12', 'fx_rock_13'];
export const FX_RUNEBURST = ['fx_runeburst_0', 'fx_runeburst_1', 'fx_runeburst_2', 'fx_runeburst_3', 'fx_runeburst_4', 'fx_runeburst_5'];
export const FX_CIRCLE = ['fx_circle_0', 'fx_circle_1', 'fx_circle_2', 'fx_circle_3'];
export const FX_SMOKE = ['fx_smoke_0', 'fx_smoke_1', 'fx_smoke_2', 'fx_smoke_3', 'fx_smoke_4', 'fx_smoke_5'];
export const FX_SPARK = ['fx_spark_0', 'fx_spark_1', 'fx_spark_2', 'fx_spark_3', 'fx_spark_4'];

/** nén dọc của mặt đất phối cảnh (như Aura) */
export const FLAT = 0.42;

interface SprFx {
    ground: boolean;
    sp: Sprite; frames: string[]; x: number; y: number; size: number;
    t: number; life: number; rot: number; spin: number; s1: number; fx: number; al: number;
    vx: number; vy: number; r: number; g: number; b: number;
    fadeIn: number; fadeOut: number; loop: boolean; fps: number; fi: number; dim: number;
}

interface FxEffect {
    t: number;
    life: number;
    dim?: number;
    draw: (g: Graphics, k: number, e: FxEffect) => void;
    onEnd?: () => void;
}

interface Particle {
    x: number; y: number; vx: number; vy: number;
    life: number; max: number; size: number;
    r: number; g: number; b: number;
    drag: number; grav: number; a: number;
}

const MAX_PARTICLES = 900;
const PART_LIFE_MAX = 0.45;
const MAX_SPR = 260; // Tuyệt Kỹ mưa kiếm cần nhiều sprite cùng lúc

/** chế độ máy yếu: Game tự bật khi FPS thấp kéo dài, bớt hạt và sprite hiệu ứng */
export const Perf = { low: false, hz: 60 };

/** đo tần số quét màn hình bằng requestAnimationFrame, lấy khoảng nhanh nhất để lúc đang nạp không làm sai số */
export function measureHz() {
    if (typeof requestAnimationFrame === 'undefined') return;
    const d: number[] = [];
    let last = 0;
    const step = (t: number) => {
        if (last) d.push(t - last);
        last = t;
        if (d.length < 40) { requestAnimationFrame(step); return; }
        d.sort((a, b) => a - b);
        const ms = d[Math.floor(d.length * 0.25)];
        if (ms > 0) Perf.hz = Math.round(1000 / ms);
    };
    requestAnimationFrame(step);
}
function partMax() { return Perf.low ? 300 : MAX_PARTICLES; }
function sprMax() { return Perf.low ? 130 : MAX_SPR; }

function easeOut(k: number) { return 1 - (1 - k) * (1 - k); }

/** màu lõi: kéo về trắng, lõi trắng viền màu là thứ làm hiệu ứng pixel trông sáng */
function core(c: Color, t = 0.75): Color {
    return new Color(c.r + (255 - c.r) * t, c.g + (255 - c.g) * t, c.b + (255 - c.b) * t, 255);
}

/** sáng lên rồi tắt: 0..1, hiện nhanh trong `rise` đầu, mờ dần trong `fall` cuối */
function life01(k: number, rise: number, fall: number): number {
    if (k < rise) return k / rise;
    return k > 1 - fall ? (1 - k) / fall : 1;
}

const QI_TMP = new Color();
/** số giả ngẫu nhiên 0..1 ổn định theo khoá, để mỗi làn khí có điểm xuất phát riêng */
function qiHash(n: number) {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
}

/**
 * Ma khí bốc lên khắp bản đồ rồi uốn lượn hội tụ về thân nhân vật.
 * cx/cy: tâm thân; halfW/halfH: nửa bề rộng, nửa bề cao vùng phủ;
 * T: giây từ lúc bắt đầu; fade: độ đậm 0..1; count: số làn khí, càng cao cấp càng dày.
 */
export function drawQiGather(g: Graphics, cx: number, cy: number, T: number, fade: number, scale: number, c: Color, light: Color, halfW: number, halfH: number, count = 20) {
    if (fade <= 0.01) return;
    const N = Math.max(4, Math.round(count)), TAU2 = Math.PI * 2, s = Math.max(0.4, scale);
    const hw = Math.max(80, halfW), hh = Math.max(80, halfH);
    for (let i = 0; i < N; i++) {
        const h1 = ((i * 7) % 13) / 13;
        const h2 = ((i * 5) % 11) / 11;
        const cycle = 0.9 + 0.5 * h1;
        const ct = T / cycle + i / N;
        const u = ct % 1;
        const round = Math.floor(ct);
        // mỗi vòng xuất phát từ một điểm khác, trải khắp màn hình
        const ang = qiHash(i * 37 + round * 17 + 3) * TAU2;
        const f = Math.sqrt(0.12 + 0.88 * qiHash(i * 53 + round * 29 + 11));
        const dx = Math.cos(ang), dy = Math.sin(ang);
        const sx = cx + dx * hw * f;
        const sy = cy + dy * hh * f;
        const alpha = Math.sin(Math.PI * u) * fade;
        if (alpha <= 0.02) continue;
        const tx = cx + (h1 - 0.5) * 12 * s;
        const ty = cy + (h2 - 0.5) * 6 * s;
        // lệch vuông góc để làn khí uốn lượn thay vì bay thẳng
        const dist = Math.hypot(tx - sx, ty - sy) || 1;
        const ux = (tx - sx) / dist, uy = (ty - sy) / dist;
        const bend = (h2 - 0.5) * dist * 0.32;
        const mx = (sx + tx) * 0.5 - uy * bend;
        const my = (sy + ty) * 0.5 + ux * bend + dist * 0.08;
        const u0 = 0, segs = 12;
        let qx = sx, qy = sy, hx = sx, hy = sy;
        for (let j = 0; j <= segs; j++) {
            const t = u0 + (u - u0) * (j / segs);
            const it = 1 - t;
            const bx = it * it * sx + 2 * it * t * mx + t * t * tx;
            const by = it * it * sy + 2 * it * t * my + t * t * ty;
            if (j === 0) g.moveTo(bx, by);
            else g.lineTo(bx, by);
            if (j === segs - 1) { qx = bx; qy = by; }
            hx = bx; hy = by;
        }
        QI_TMP.set(c.r, c.g, c.b, 145 * alpha);
        g.strokeColor = QI_TMP;
        g.lineWidth = 2.2 * s;
        g.stroke();
        if (u - u0 > 0.03) {
            QI_TMP.set(light.r, light.g, light.b, 235 * alpha);
            g.strokeColor = QI_TMP;
            g.lineWidth = 1.6 * s;
            g.moveTo(qx, qy);
            g.lineTo(hx + (hx - qx) * 0.9, hy + (hy - qy) * 0.9);
            g.stroke();
        }
    }
}

/** Hệ thống hiệu ứng: 1 Graphics vẽ lại mỗi khung hình (hạt, sóng xung kích, tia sét, kiếm khí...) */
export class Fx {
    g: Graphics;
    /** lớp cộng sáng: vẽ lõi trắng và quầng sáng vào đây để chỗ chồng nhau sáng lên */
    glow: Graphics;
    effects: FxEffect[] = [];
    parts: Particle[] = [];
    private tmp = new Color();
    /** hệ số độ đậm cho hiệu ứng tạo ra lúc này: đòn thường đặt < 1 để nhạt hơn chiêu chính */
    dim = 1;
    private curDim = 1;
    private sprLayer: Node;
    /** mặt đất phối cảnh cho hiệu ứng `ground` — Game đặt vào lớp dưới nhân vật nếu muốn (mặc định cùng cha) */
    ground: Node;
    private sprs: SprFx[] = [];
    private sprPool: Sprite[] = [];
    private sprCount = 0;

    constructor(parent: Node) {
        this.g = mkGfx('Fx', parent);
        this.glow = mkGfx('FxGlow', parent);
        // engine không public setter blend trong d.ts
        (this.glow as unknown as { _dstBlendFactor: number })._dstBlendFactor = gfx.BlendFactor.ONE;
        if (this.glow.getRenderMaterial(0)) this.glow._updateBlendFunc();
        this.sprLayer = mkNode('FxSprites', parent);
        this.ground = mkNode('FxGround', parent);
        this.ground.setScale(1, FLAT, 1);
    }

    /**
     * Hiệu ứng pixel từ atlas (DCSS effect). frames = 1 tên hoặc danh sách khung hình.
     * Tự mờ dần cuối đời; trả false nếu đã đầy (bỏ qua cho nhẹ máy).
     */
    spr(frames: string | string[], x: number, y: number, size: number, life: number, o?: SprOpts): boolean {
        if (!Sprites.ready || this.sprCount >= sprMax()) return false;
        const fr = typeof frames === 'string' ? [frames] : frames;
        const ground = !!(o && o.ground);
        const layer = ground ? this.ground : this.sprLayer;
        let sp = this.sprPool.pop();
        if (!sp) sp = Sprites.make(layer, fr[0], size, size);
        else {
            sp.node.active = true;
            Sprites.set(sp, fr[0]);
            sp.node.getComponent(UITransform)!.setContentSize(size, size);
        }
        if (sp.node.parent !== layer) sp.node.setParent(layer);
        sp.node.layer = gfxLayer(sp.node); // ảnh hiệu ứng cũng ra lưới pixel như hình vẽ code
        const c = o && o.tint;
        this.sprs.push({
            ground, sp, frames: fr, x, y, size, t: 0, life,
            rot: o && o.rot || 0, spin: o && o.spin || 0, s1: o && o.s1 !== undefined ? o.s1 : 1, fx: o && o.flip ? -1 : 1, al: o && o.alpha !== undefined ? o.alpha : 1,
            vx: o && o.vx || 0, vy: o && o.vy || 0,
            r: c ? c.r : 255, g: c ? c.g : 255, b: c ? c.b : 255,
            fadeIn: o && o.fadeIn || 0, fadeOut: o && o.fadeOut || 0.4, loop: !!(o && o.loop), fps: o && o.fps || 12, fi: -1, dim: this.dim,
        });
        this.sprCount++;
        this.applySpr(this.sprs[this.sprs.length - 1]);
        return true;
    }

    private applySpr(f: SprFx) {
        const k = f.t / f.life;
        const n = f.frames.length;
        const fi = n === 1 ? 0 : f.loop ? Math.floor(f.t * f.fps) % n : Math.min(n - 1, Math.floor(k * n));
        if (fi !== f.fi) { f.fi = fi; Sprites.set(f.sp, f.frames[fi]); }
        const sc = 1 + (f.s1 - 1) * k;
        const node = f.sp.node;
        node.setPosition(f.x, f.ground ? f.y / FLAT : f.y); // lớp đất bị nén dọc: bù lại để đứng đúng toạ độ thế giới
        node.setScale(sc * f.fx, sc, 1);
        node.angle = f.rot + f.spin * f.t;
        let a = k > 1 - f.fadeOut ? (1 - k) / f.fadeOut : 1;
        if (f.fadeIn > 0 && k < f.fadeIn) a = Math.min(a, k / f.fadeIn);
        this.tmp.set(f.r, f.g, f.b, 255 * f.dim * f.al * Math.max(0, Math.min(1, a)));
        f.sp.color = this.tmp;
    }

    private updateSprs(dt: number) {
        const arr = this.sprs;
        for (let i = arr.length - 1; i >= 0; i--) {
            const f = arr[i];
            f.t += dt;
            if (f.t >= f.life) {
                f.sp.node.active = false;
                this.sprPool.push(f.sp);
                arr[i] = arr[arr.length - 1];
                arr.pop();
                this.sprCount--;
                continue;
            }
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            this.applySpr(f);
        }
    }

    /** màn hình đang nhiều hiệu ứng: bỏ qua hiệu ứng phụ */
    busy(): boolean {
        return this.parts.length > partMax() * 0.5 || this.sprCount > sprMax() * 0.5;
    }

    add(life: number, draw: (g: Graphics, k: number, e: FxEffect) => void, onEnd?: () => void): FxEffect {
        const e: FxEffect = { t: 0, life, draw, onEnd, dim: this.dim };
        this.effects.push(e);
        return e;
    }

    /** màu tạm với alpha (đừng giữ tham chiếu) */
    col(c: Color, a: number): Color {
        this.tmp.set(c.r, c.g, c.b, Math.max(0, Math.min(255, a * this.curDim)));
        return this.tmp;
    }

    particle(x: number, y: number, vx: number, vy: number, life: number, size: number, c: Color, drag = 2, grav = 0) {
        const n = this.parts.length, max = partMax(), soft = max * 0.5;
        if (n >= max) return;
        // đông hạt thì bỏ bớt dần, tránh màn hình bị phủ kín
        if (n > soft && Math.random() < (n - soft) / (max - soft)) return;
        life = Math.min(life, PART_LIFE_MAX);
        this.parts.push({ x, y, vx, vy, life, max: life, size, r: c.r, g: c.g, b: c.b, drag, grav, a: this.dim });
    }

    burst(x: number, y: number, c: Color, n: number, speed: number, size: number, life: number) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = speed * (0.3 + Math.random() * 0.7);
            this.particle(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.6 + Math.random() * 0.4), size * (0.6 + Math.random() * 0.6), c, 3);
        }
    }

    /** flat: vòng nằm trên mặt đất, vẽ thành elip */
    ring(x: number, y: number, r0: number, r1: number, c: Color, life: number, width = 4, flat = false) {
        const cc = c.clone(), wc = core(c), ry = flat ? FLAT : 1;
        this.add(life, (g, k) => {
            const r = r0 + (r1 - r0) * easeOut(k), w = width * (1 - k) + 1;
            g.lineWidth = w;
            g.strokeColor = this.col(cc, 255 * (1 - k));
            g.ellipse(x, y, r, r * ry);
            g.stroke();
            const gl = this.glow;
            gl.lineWidth = Math.max(1, w * 0.4);
            gl.strokeColor = this.col(wc, 200 * (1 - k));
            gl.ellipse(x, y, r, r * ry);
            gl.stroke();
        });
    }

    /** vệt sáng thẳng mờ dần (đuôi kiếm, vết chém) */
    streak(x0: number, y0: number, x1: number, y1: number, c: Color, life: number, width = 3) {
        const cc = c.clone(), wc = core(c);
        this.add(life, (g, k) => {
            const a = 255 * (1 - k);
            g.lineWidth = width * 2.6 * (1 - k * 0.5);
            g.strokeColor = this.col(cc, a * 0.3);
            g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
            g.lineWidth = width * (1 - k * 0.6);
            g.strokeColor = this.col(cc, a);
            g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
            const gl = this.glow;
            gl.lineWidth = Math.max(1, width * 0.4 * (1 - k * 0.6));
            gl.strokeColor = this.col(wc, a * 0.8);
            gl.moveTo(x0, y0); gl.lineTo(x1, y1); gl.stroke();
        });
    }

    /** chớp sáng tròn (nổ, sét đánh) */
    flash(x: number, y: number, r: number, c: Color, life: number) {
        const cc = c.clone(), wc = core(c, 0.85);
        this.add(life, (g, k) => {
            g.fillColor = this.col(cc, 150 * (1 - k));
            g.circle(x, y, r * (0.7 + 0.5 * k));
            g.fill();
            const gl = this.glow;
            gl.fillColor = this.col(wc, 230 * (1 - k) * (1 - k));
            gl.circle(x, y, r * 0.4 * (1 - k * 0.5));
            gl.fill();
        });
    }

    /** tia sét răng cưa qua chuỗi điểm [x0,y0,x1,y1,...] */
    bolt(points: number[], c: Color, life: number, width = 3) {
        const jag: number[] = [];
        for (let i = 0; i + 3 < points.length; i += 2) {
            const x0 = points[i], y0 = points[i + 1], x1 = points[i + 2], y1 = points[i + 3];
            const dx = x1 - x0, dy = y1 - y0;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const nx = -dy / len, ny = dx / len;
            const segs = Math.max(3, Math.floor(len / 18));
            for (let s = 0; s < segs; s++) {
                const t = s / segs;
                const off = s === 0 ? 0 : (Math.random() - 0.5) * Math.min(26, len * 0.25);
                jag.push(x0 + dx * t + nx * off, y0 + dy * t + ny * off);
            }
        }
        jag.push(points[points.length - 2], points[points.length - 1]);
        const cc = c.clone(), wc = core(c, 0.85);
        this.add(life, (g, k) => {
            const a = 255 * (1 - k);
            g.lineWidth = width * 3;
            g.strokeColor = this.col(cc, a * 0.35);
            this.poly(g, jag);
            g.stroke();
            g.lineWidth = width;
            g.strokeColor = this.col(cc, a);
            this.poly(g, jag);
            g.stroke();
            const gl = this.glow;
            gl.lineWidth = Math.max(1, width * 0.45);
            gl.strokeColor = this.col(wc, a);
            this.poly(gl, jag);
            gl.stroke();
        });
    }

    /**
     * Vết chém lưỡi liềm: quét theo cung rồi mờ dần, dày ở giữa, nhọn hai đầu.
     * ang: hướng giữa cung (radian), arc: độ mở (radian), r: bán kính mép ngoài, width: độ dày giữa cung.
     */
    slash(x: number, y: number, ang: number, r: number, arc: number, width: number, c: Color, life: number, flat = false) {
        const cc = c.clone(), wc = core(c, 0.8), ry = flat ? FLAT : 1, SEG = 16;
        this.add(life, (g, k) => {
            const sweep = easeOut(Math.min(1, k / 0.3));
            const a = 255 * (k < 0.3 ? 1 : (1 - k) / 0.7);
            const th = width * (k < 0.3 ? 1 : 0.4 + 0.6 * (1 - k) / 0.7);
            const a0 = ang - arc / 2, span = arc * sweep;
            const band = (gr: Graphics, rOut: number, thick: number) => {
                for (let j = 0; j <= SEG; j++) {
                    const t = a0 + span * j / SEG;
                    const px = x + Math.cos(t) * rOut, py = y + Math.sin(t) * rOut * ry;
                    if (j === 0) gr.moveTo(px, py); else gr.lineTo(px, py);
                }
                for (let j = SEG; j >= 0; j--) {
                    const u = j / SEG, t = a0 + span * u;
                    // đầu cung nhọn, đuôi thon dài hơn
                    const rr = rOut - thick * Math.pow(Math.sin(Math.PI * u), 0.8) * (0.35 + 0.65 * u);
                    gr.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr * ry);
                }
                gr.close();
                gr.fill();
            };
            g.fillColor = this.col(cc, a * 0.85);
            band(g, r, th);
            this.glow.fillColor = this.col(wc, a);
            band(this.glow, r - th * 0.12, th * 0.4);
        });
    }

    /** cột sáng dọc từ mặt đất lên: lôi kiếp, thần quang, phù trận khai mở */
    pillar(x: number, y: number, h: number, w: number, c: Color, life: number) {
        const cc = c.clone(), wc = core(c, 0.85);
        this.add(life, (g, k) => {
            const grow = easeOut(Math.min(1, k / 0.12)), a = 255 * life01(k, 0.05, 0.6);
            const top = y + h * grow, ww = w * (k < 0.12 ? 1 : 1 - 0.7 * (k - 0.12) / 0.88);
            g.fillColor = this.col(cc, a * 0.35);
            g.ellipse(x, y, ww * 2.2, ww * 2.2 * FLAT);
            g.fill();
            g.fillColor = this.col(cc, a * 0.6);
            this.beam(g, x, y, top, ww);
            const gl = this.glow;
            gl.fillColor = this.col(wc, a);
            this.beam(gl, x, y, top, ww * 0.35);
            gl.ellipse(x, y, ww * 1.1, ww * 1.1 * FLAT);
            gl.fill();
        });
    }

    private beam(g: Graphics, x: number, y0: number, y1: number, w: number) {
        g.moveTo(x - w / 2, y0);
        g.lineTo(x + w / 2, y0);
        g.lineTo(x + w * 0.2, y1);
        g.lineTo(x - w * 0.2, y1);
        g.close();
        g.fill();
    }

    /**
     * Lốc xoáy trên mặt đất: nhiều vòng elip xoay ngược chiều nhau, vòng ngoài cao dần như phễu,
     * hạt sáng bay xoắn lên. r: bán kính vòng ngoài.
     */
    vortex(x: number, y: number, r: number, c: Color, life: number, rings = 4) {
        const cc = c.clone(), wc = core(c, 0.8), SEG = 20, SPAN = Math.PI * 1.4;
        this.add(life, (g, k, e) => {
            const a = 255 * life01(k, 0.15, 0.35), grow = 0.55 + 0.45 * easeOut(Math.min(1, k / 0.25));
            const gl = this.glow;
            for (let i = 0; i < rings; i++) {
                const f = rings > 1 ? i / (rings - 1) : 1;
                const rr = r * (0.3 + 0.7 * f) * grow, cy = y + r * 0.22 * f * grow;
                const rot = e.t * (4.5 - 2 * f) * (i % 2 ? -1 : 1) + i * 1.7;
                for (let pass = 0; pass < 2; pass++) {
                    const gr = pass ? gl : g;
                    for (let j = 0; j <= SEG; j++) {
                        const t = rot + SPAN * j / SEG;
                        const px = x + Math.cos(t) * rr, py = cy + Math.sin(t) * rr * FLAT;
                        if (j === 0) gr.moveTo(px, py); else gr.lineTo(px, py);
                    }
                    gr.lineWidth = pass ? 1.5 : 3 + 2 * f;
                    gr.strokeColor = pass ? this.col(wc, a * 0.9) : this.col(cc, a * 0.75);
                    gr.stroke();
                }
            }
            if (k < 0.75 && !Perf.low && Math.random() < 0.6) {
                const t = Math.random() * Math.PI * 2, rr = r * (0.3 + 0.7 * Math.random()) * grow;
                this.particle(x + Math.cos(t) * rr, y + Math.sin(t) * rr * FLAT, -Math.sin(t) * 90, 70 + Math.random() * 60, 0.45, 2.2, wc, 1);
            }
        });
    }

    private poly(g: Graphics, pts: number[]) {
        g.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    }

    update(dt: number) {
        this.updateSprs(dt);
        const g = this.g;
        g.clear();
        this.glow.clear();
        const ps = this.parts, low = Perf.low;
        for (let i = ps.length - 1; i >= 0; i--) {
            const p = ps[i];
            p.life -= dt;
            if (p.life <= 0) {
                ps[i] = ps[ps.length - 1];
                ps.pop();
                continue;
            }
            const d = Math.max(0, 1 - p.drag * dt);
            p.vx *= d;
            p.vy = p.vy * d + p.grav * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            const k = p.life / p.max;
            this.tmp.set(p.r, p.g, p.b, 255 * k * k * p.a);
            g.fillColor = this.tmp;
            const r = p.size * (0.4 + 0.6 * k);
            // máy yếu: hạt vuông 4 đỉnh thay cho hình tròn nhiều đỉnh
            if (low) g.rect(p.x - r, p.y - r, r * 2, r * 2);
            else g.circle(p.x, p.y, r);
            g.fill();
        }
        const es = this.effects;
        for (let i = es.length - 1; i >= 0; i--) {
            const e = es[i];
            e.t += dt;
            if (e.t >= e.life) {
                es.splice(i, 1);
                if (e.onEnd) e.onEnd();
                continue;
            }
            this.curDim = e.dim ?? 1;
            e.draw(g, e.t / e.life, e);
            this.curDim = 1;
        }
    }

    clearAll() {
        for (const f of this.sprs) { f.sp.node.active = false; this.sprPool.push(f.sp); }
        this.sprs.length = 0;
        this.sprCount = 0;
        this.effects.length = 0;
        this.parts.length = 0;
        this.g.clear();
        this.glow.clear();
    }
}
