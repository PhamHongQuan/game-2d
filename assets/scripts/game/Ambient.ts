import { Node, Color, Graphics, Sprite } from 'cc';
import { mkNode, mkGfx } from '../core/UI';
import { Sprites } from './Sprites';

interface Mote { sp: Sprite; x: number; y: number; vy: number; ph: number; rate: number; }

/** dưới ngưỡng này (tỉ lệ máu) thì rìa màn hình bắt đầu ửng đỏ — mức thường gặp ở các game hành động (~30–35%) */
export const LOW_HP_START = 0.35;
/** dưới ngưỡng này viền đỏ đập theo nhịp tim */
export const LOW_HP_PULSE = 0.2;

/**
 * Lớp phủ màn hình (nằm trên thế giới, dưới HUD): viền tối mờ quanh màn hình để mắt tập trung vào giữa,
 * và viền đỏ cảnh báo khi sắp hết máu (càng ít máu càng đỏ đậm, càng lan sâu vào giữa).
 */
export class Ambient {
    node: Node;
    private w: number;
    private h: number;
    private tmp = new Color();
    private red: Graphics;
    private redLevel = 0;
    private beat = 0;
    private motes: Mote[] = [];
    private camX = NaN;
    private camY = NaN;
    private t = 0;

    constructor(parent: Node, w: number, h: number) {
        this.w = w;
        this.h = h;
        this.node = mkNode('Ambient', parent);
        this.makeMotes();
        this.drawVignette(mkGfx('Vignette', this.node));
        this.red = mkGfx('LowHp', this.node);
    }

    /** gọi mỗi khung hình: frac = máu hiện tại / máu tối đa */
    setLowHp(frac: number, dt: number) {
        let k = 0;
        if (frac < LOW_HP_START) {
            k = Math.min(1, (LOW_HP_START - Math.max(0, frac)) / (LOW_HP_START - 0.05)); // 35% -> nhạt, <=5% -> đậm nhất
            k = 0.18 + 0.82 * k;
            if (frac < LOW_HP_PULSE) {
                // nhịp tim nhanh dần khi máu càng thấp (~1.1 -> 2 nhịp/giây)
                const rate = 1.1 + (LOW_HP_PULSE - Math.max(0, frac)) / LOW_HP_PULSE * 0.9;
                this.beat = (this.beat + dt * rate) % 1;
                const b = this.beat < 0.18 ? Math.sin(this.beat / 0.18 * Math.PI) : 0;
                k = Math.min(1, k * (0.8 + 0.35 * b));
            }
        } else {
            this.beat = 0;
        }
        const q = Math.round(k * 48); // lượng tử hoá để không vẽ lại liên tục
        if (q === this.redLevel) return;
        this.redLevel = q;
        this.drawRed(q / 48);
    }

    private drawRed(k: number) {
        const g = this.red;
        g.clear();
        if (k <= 0) return;
        const w = this.w, h = this.h;
        const steps = 24;
        // máu càng thấp viền càng lan sâu; màn dọc: viền mỏng lại (đầy máu thấp khoảng 60px thay vì 240px)
        const band = (4 + 6 * k) * (h > w ? 0.25 : 1);
        this.tmp.set(190, 0, 10, 4 + 13 * k);
        g.fillColor = this.tmp;
        for (let i = 0; i < steps; i++) {
            const t = band * (i + 1);
            g.rect(-w / 2, h / 2 - t, w, t);
            g.rect(-w / 2, -h / 2, w, t);
            g.rect(-w / 2, -h / 2 + t, t, h - 2 * t);
            g.rect(w / 2 - t, -h / 2 + t, t, h - 2 * t);
            g.fill();
        }
    }

    private drawVignette(g: Graphics) {
        const w = this.w, h = this.h;
        const steps = 28, band = h > w ? 1 : 5; // màn dọc: viền tối khoảng 30px // màn dọc: viền tối mỏng hơn, không ăn vào màn chơi
        for (let i = 0; i < steps; i++) {
            const a = 3 + i * 0.22;
            this.tmp.set(8, 12, 20, a);
            g.fillColor = this.tmp;
            const t = band * (i + 1); // dải ngoài cùng được phủ nhiều lớp nhất -> tối nhất
            g.rect(-w / 2, h / 2 - t, w, t); // trên
            g.rect(-w / 2, -h / 2, w, t); // dưới
            g.rect(-w / 2, -h / 2 + t, t, h - 2 * t); // trái
            g.rect(w / 2 - t, -h / 2 + t, t, h - 2 * t); // phải
            g.fill();
        }
    }

    /** hạt linh khí li ti lơ lửng: sprite chung atlas nên chỉ tốn một lượt vẽ */
    private makeMotes() {
        if (!Sprites.has('fx_spark_0')) return;
        const layer = mkNode('Motes', this.node);
        const n = this.h > this.w ? 16 : 28;
        for (let i = 0; i < n; i++) {
            const s = 8 + Math.random() * 10;
            const sp = Sprites.make(layer, 'fx_spark_0', s, s);
            this.motes.push({
                sp, x: (Math.random() - 0.5) * this.w, y: (Math.random() - 0.5) * this.h,
                vy: 6 + Math.random() * 14, ph: Math.random() * 6.3, rate: 0.6 + Math.random() * 1.2,
            });
        }
    }

    /** gọi mỗi khung hình với vị trí camera: hạt trôi theo thế giới, nhanh hơn một chút để có chiều sâu */
    updateMotes(dt: number, cx: number, cy: number, z: number) {
        if (!this.motes.length) return;
        this.t += dt;
        const dx = isNaN(this.camX) ? 0 : (cx - this.camX) * z * 1.2;
        const dy = isNaN(this.camY) ? 0 : (cy - this.camY) * z * 1.2;
        this.camX = cx; this.camY = cy;
        const W = this.w + 40, H = this.h + 40;
        for (const m of this.motes) {
            m.x = ((m.x - dx + Math.sin(this.t * 0.7 + m.ph) * 8 * dt + W / 2) % W + W) % W - W / 2;
            m.y = ((m.y - dy + m.vy * dt + H / 2) % H + H) % H - H / 2;
            m.sp.node.setPosition(m.x, m.y);
            const tw = Math.max(0, Math.sin(this.t * m.rate + m.ph));
            this.tmp.set(255, 255, 230, 30 + 170 * tw * tw);
            m.sp.color = this.tmp;
        }
    }

    destroy() {
        if (this.node.isValid) this.node.destroy();
    }
}
