import { Node, Graphics, Color, Label } from 'cc';
import { mkNode, mkGfx, mkLabel, hex, rgba, setText } from '../core/UI';
import { Sprites } from '../game/Sprites';

interface Mote { x: number; y: number; vy: number; s: number; ph: number; }

const TIPS = [
    'Đang ngưng tụ linh khí...',
    'Đang khắc trận pháp hộ sơn...',
    'Đang mài phi kiếm...',
    'Đang triệu hồi vạn yêu...',
    'Đang luyện đan dược...',
    'Đang mở sơn môn...',
];

const BAR_W = 560, BAR_H = 22;
const C_LEFT = hex('#5ad1ff'); // đầu thanh: linh khí xanh
const C_RIGHT = hex('#ffd76a'); // cuối thanh: kim quang

/**
 * Màn nạp tài nguyên: trời đêm + núi, tên game, thanh tiến trình linh khí chạy theo tiến độ tải thật.
 * Chỉ dùng Graphics + Label (atlas chưa nạp xong nên không có sprite).
 */
export class LoadingScreen {
    root: Node;
    private w: number;
    private h: number;
    private t = 0;
    private target = 0;
    private shown = 0;
    private done: (() => void) | null = null;
    private doneT = 0;
    private barG: Graphics;
    private barW = BAR_W; // màn hình dọc: thanh co theo chiều rộng màn hình
    private motesG: Graphics;
    private titleL: Label;
    private pctL: Label;
    private tipL: Label;
    private tipI = 0;
    private tipT = 0;
    private motes: Mote[] = [];
    private tmp = new Color();
    private bgNode: Node | null = null;
    private bgImage = false;

    constructor(parent: Node, w: number, h: number) {
        this.w = w;
        this.h = h;
        this.root = mkNode('LoadingScreen', parent, 0, 0, w, h);
        this.drawBackground();
        this.motesG = mkGfx('Motes', this.root);
        for (let i = 0; i < 60; i++) {
            this.motes.push({ x: (Math.random() - 0.5) * w, y: (Math.random() - 0.5) * h, vy: 12 + Math.random() * 30, s: 1 + Math.random() * 2, ph: Math.random() * 6 });
        }
        const P = h > w; // màn hình dọc: chữ và thanh nhỏ lại vừa chiều rộng
        this.barW = P ? Math.min(BAR_W, w - 60) : BAR_W;
        this.titleL = mkLabel(this.root, 'TU TIÊN', P ? 40 : 64, hex('#ffd76a'), 0, h * 0.14, { bold: true, outline: true, width: w - 40 });
        mkLabel(this.root, 'VẠN YÊU SINH TỒN', P ? 18 : 30, rgba(220, 230, 250), 0, h * 0.14 - (P ? 36 : 58), { bold: true, outline: true, width: w - 40 });
        const by = -h * 0.2;
        this.barG = mkGfx('Bar', this.root, 0, by);
        this.pctL = mkLabel(this.root, '0%', 18, hex('#ffe9a8'), this.barW / 2, by + 26, { anchorX: 1, bold: true, outline: true });
        mkLabel(this.root, 'LINH KHÍ', 18, rgba(170, 210, 240), -this.barW / 2, by + 26, { anchorX: 0, bold: true, outline: true });
        this.tipL = mkLabel(this.root, TIPS[0], P ? 14 : 17, rgba(170, 180, 205), 0, by - 34, { width: w - 40 });
        this.drawBar();
    }

    /** ảnh nền nạp xong sau khi màn loading đã hiện: thay nền vẽ code bằng ảnh */
    useImageBg() {
        if (this.bgImage) return;
        const img = this.h > this.w ? 'bg_home_port' : 'bg_home_land';
        if (!Sprites.frames[img]) return;
        const sp = Sprites.make(this.root, img, this.w, this.h, 0, 0);
        sp.node.setSiblingIndex(0);
        if (this.bgNode) { this.bgNode.active = false; this.bgNode = null; }
        const dim = mkGfx('Dim', this.root);
        dim.fillColor = rgba(3, 5, 12, 90);
        dim.rect(-this.w / 2, -this.h / 2, this.w, this.h);
        dim.fill();
        dim.node.setSiblingIndex(1);
        this.bgImage = true;
    }

    /** k: 0..1 (thanh không bao giờ chạy lùi) */
    setProgress(k: number) {
        this.target = Math.max(this.target, Math.min(1, k));
    }

    /** tải xong: chạy nốt thanh đến 100% rồi gọi cb */
    finish(cb: () => void) {
        this.target = 1;
        this.done = cb;
    }

    private drawBackground() {
        const w = this.w, h = this.h;
        // dùng cùng ảnh nền với trang chủ; chưa có ảnh thì vẽ trời đêm bằng code
        const img = h > w ? 'bg_home_port' : 'bg_home_land';
        if (Sprites.frames[img]) {
            Sprites.make(this.root, img, w, h, 0, 0);
            const dim = mkGfx('Dim', this.root);
            dim.fillColor = rgba(3, 5, 12, 90);
            dim.rect(-w / 2, -h / 2, w, h);
            dim.fill();
            this.bgImage = true;
            return;
        }
        const g = mkGfx('Bg', this.root);
        this.bgNode = g.node;
        const bands = 24;
        for (let i = 0; i < bands; i++) {
            const k = i / (bands - 1);
            g.fillColor = rgba(10 + 18 * k, 12 + 20 * k, 28 + 28 * k);
            g.rect(-w / 2, h / 2 - (i + 1) * h / bands, w, h / bands + 1);
            g.fill();
        }
        // trăng
        g.fillColor = rgba(255, 240, 200, 20);
        g.circle(w * 0.28, h * 0.26, 120); g.fill();
        g.fillColor = rgba(255, 240, 200, 40);
        g.circle(w * 0.28, h * 0.26, 80); g.fill();
        g.fillColor = rgba(255, 245, 220, 255);
        g.circle(w * 0.28, h * 0.26, 46); g.fill();
        // núi xa
        const layers = [
            { c: rgba(34, 40, 66), base: -h * 0.12, amp: 150, seed: 5 },
            { c: rgba(22, 27, 46), base: -h * 0.3, amp: 110, seed: 7 },
        ];
        for (const L of layers) {
            g.fillColor = L.c;
            g.moveTo(-w / 2, -h / 2);
            const steps = 14;
            for (let i = 0; i <= steps; i++) {
                const x = -w / 2 + i * w / steps;
                const n = Math.sin(i * 1.9 + L.seed * 2.3) * 0.5 + Math.sin(i * 0.7 + L.seed) * 0.5;
                g.lineTo(x, L.base + Math.abs(n) * L.amp * (i % 2 === 0 ? 1 : 0.55));
            }
            g.lineTo(w / 2, -h / 2);
            g.close();
            g.fill();
        }
    }

    private drawBar() {
        const g = this.barG;
        g.clear();
        const x0 = -this.barW / 2, y0 = -BAR_H / 2;
        // khung
        g.fillColor = rgba(8, 10, 20, 230);
        g.roundRect(x0 - 5, y0 - 5, this.barW + 10, BAR_H + 10, 8);
        g.fill();
        g.lineWidth = 2;
        g.strokeColor = rgba(255, 215, 106, 200);
        g.roundRect(x0 - 5, y0 - 5, this.barW + 10, BAR_H + 10, 8);
        g.stroke();
        // ruột: chuyển màu xanh linh khí -> kim quang theo chiều dài (vẽ từng khúc)
        const fw = this.barW * this.shown;
        const seg = 8;
        for (let x = 0; x < fw; x += seg) {
            const k = (x + seg / 2) / this.barW;
            this.tmp.set(
                C_LEFT.r + (C_RIGHT.r - C_LEFT.r) * k,
                C_LEFT.g + (C_RIGHT.g - C_LEFT.g) * k,
                C_LEFT.b + (C_RIGHT.b - C_LEFT.b) * k, 255);
            g.fillColor = this.tmp;
            g.rect(x0 + x, y0, Math.min(seg, fw - x), BAR_H);
            g.fill();
        }
        if (fw > 2) {
            // bóng sáng nửa trên
            g.fillColor = rgba(255, 255, 255, 50);
            g.rect(x0, y0 + BAR_H * 0.55, fw, BAR_H * 0.45);
            g.fill();
            // vệt sáng chạy dọc thanh
            const sx = ((this.t * 220) % (this.barW + 120)) - 60;
            if (sx > 0 && sx < fw) {
                g.fillColor = rgba(255, 255, 255, 70);
                g.rect(x0 + Math.max(0, sx - 18), y0, Math.min(36, fw - Math.max(0, sx - 18)), BAR_H);
                g.fill();
            }
            // đốm sáng ở đầu thanh
            const pulse = 0.6 + 0.4 * Math.sin(this.t * 8);
            g.fillColor = rgba(255, 245, 210, 60 * pulse);
            g.circle(x0 + fw, 0, 20);
            g.fill();
            g.fillColor = rgba(255, 255, 240, 220);
            g.circle(x0 + fw, 0, 5 + 2 * pulse);
            g.fill();
        }
        // vạch chia 10%
        g.strokeColor = rgba(0, 0, 0, 70);
        g.lineWidth = 1;
        for (let i = 1; i < 10; i++) {
            g.moveTo(x0 + this.barW * i / 10, y0);
            g.lineTo(x0 + this.barW * i / 10, y0 + BAR_H);
        }
        g.stroke();
    }

    update(dt: number) {
        this.t += dt;
        // thanh chạy mượt về tiến độ thật; trong lúc chờ vẫn nhích chậm để không có cảm giác treo
        const goal = Math.max(this.target, Math.min(0.9, this.shown + dt * 0.02));
        this.shown += (goal - this.shown) * Math.min(1, dt * (this.done ? 10 : 5));
        if (this.done && this.shown > 0.995) {
            this.shown = 1;
            this.doneT += dt;
            if (this.doneT > 0.3) {
                const cb = this.done;
                this.done = null;
                cb();
                return;
            }
        }
        this.drawBar();
        setText(this.pctL, Math.floor(this.shown * 100) + '%');
        this.tipT += dt;
        if (this.tipT > 1.4) {
            this.tipT = 0;
            this.tipI = (this.tipI + 1) % TIPS.length;
            setText(this.tipL, TIPS[this.tipI]);
        }
        // tên game sáng lên nhẹ nhàng
        const p = 0.85 + 0.15 * Math.sin(this.t * 2.2);
        this.tmp.set(255, 215 * p + 40 * (1 - p), 106 * p, 255);
        this.titleL.color = this.tmp;

        const g = this.motesG;
        g.clear();
        const w = this.w, h = this.h;
        for (const m of this.motes) {
            m.y += m.vy * dt;
            if (m.y > h / 2) { m.y = -h / 2; m.x = (Math.random() - 0.5) * w; }
            this.tmp.set(180, 230, 255, 80 + 80 * Math.sin(this.t * 2 + m.ph));
            g.fillColor = this.tmp;
            g.circle(m.x + Math.sin(this.t + m.ph) * 8, m.y, m.s);
            g.fill();
        }
    }

    destroy() {
        if (this.root.isValid) this.root.destroy();
    }
}
