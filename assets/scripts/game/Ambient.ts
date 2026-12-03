import { Node, Color, Graphics } from 'cc';
import { mkNode, mkGfx } from '../core/UI';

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

    constructor(parent: Node, w: number, h: number) {
        this.w = w;
        this.h = h;
        this.node = mkNode('Ambient', parent);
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

    destroy() {
        if (this.node.isValid) this.node.destroy();
    }
}
