import { Node, Graphics, Color } from 'cc';
import { TAU, mkNode, rgba } from '../core/UI';
import { Sprites } from '../game/Sprites';

interface Star { x: number; y: number; s: number; ph: number; }
interface Cloud { x: number; y: number; w: number; h: number; v: number; a: number; }
interface Crane { x: number; y: number; v: number; s: number; ph: number; }
interface Streak { x: number; y: number; vx: number; vy: number; t: number; }


/** số ngẫu nhiên cố định theo chỉ số (cảnh nền giống nhau mỗi lần mở) */
function rnd(i: number): number {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}

/**
 * Nền tiên sơn cho màn chọn nhân vật: ưu tiên ảnh pixel art bg_home_land / bg_home_port.
 * Ảnh chưa nạp được thì chỉ là nền tối trơn. Sao, mây, hạc bay và vệt ngự kiếm vẽ đè lên cả hai.
 */
export class SceneryBg {
    node: Node;
    private w: number;
    private h: number;
    private t = 0;
    private skyAnim: Graphics; // sao + mây sau núi
    private frontAnim: Graphics; // mây trước, hạc, vệt ngự kiếm
    private stars: Star[] = [];
    private cloudsBack: Cloud[] = [];
    private cloudsFront: Cloud[] = [];
    private cranes: Crane[] = [];
    private streak: Streak | null = null;
    private streakT = 3;
    private tmp = new Color();
    private imageMode = false;
    private imgNode: Node | null = null;

    constructor(parent: Node, w: number, h: number) {
        this.w = w;
        this.h = h;
        this.node = mkNode('SceneryBg', parent);

        const img = h > w ? 'bg_home_port' : 'bg_home_land';
        if (Sprites.has(img)) {
            // ảnh lớn hơn khung một chút để có thể trôi nhẹ mà không lộ mép
            this.imgNode = Sprites.make(this.node, img, w * 1.05, h * 1.05, 0, 0).node;
            const dim = mkNode('Dim', this.node).addComponent(Graphics);
            dim.fillColor = rgba(3, 5, 12, 55);
            dim.rect(-w / 2, -h / 2, w, h);
            dim.fill();
            this.imageMode = true;
        } else {
            const bg = mkNode('Bg', this.node).addComponent(Graphics);
            bg.fillColor = rgba(10, 12, 28);
            bg.rect(-w / 2, -h / 2, w, h);
            bg.fill();
        }
        this.skyAnim = mkNode('SkyAnim', this.node).addComponent(Graphics);
        this.frontAnim = mkNode('FrontAnim', this.node).addComponent(Graphics);
        this.initMotion();
    }

    /** dữ liệu cho các lớp động */
    private initMotion() {
        const w = this.w, h = this.h;
        for (let i = 0; i < 90; i++) {
            this.stars.push({ x: (rnd(i) - 0.5) * w, y: h * (0.05 + rnd(i + 500) * 0.45), s: 0.6 + rnd(i + 900) * 1.6, ph: rnd(i + 1300) * TAU });
        }
        for (let i = 0; i < 5; i++) {
            this.cloudsBack.push({ x: (rnd(i + 40) - 0.5) * w * 1.4, y: h * (0.12 + rnd(i + 60) * 0.25), w: 160 + rnd(i + 80) * 220, h: 14 + rnd(i + 90) * 12, v: 6 + rnd(i + 70) * 8, a: 20 + rnd(i + 30) * 18 });
        }
        for (let i = 0; i < 4; i++) {
            this.cloudsFront.push({ x: (rnd(i + 140) - 0.5) * w * 1.4, y: -h * (0.18 + rnd(i + 160) * 0.18), w: 260 + rnd(i + 180) * 260, h: 18 + rnd(i + 190) * 14, v: 12 + rnd(i + 170) * 10, a: 18 + rnd(i + 130) * 14 });
        }
        for (let i = 0; i < 5; i++) {
            // rải sẵn trên bầu trời để thấy hạc ngay, không phải chờ bay vào từ mép
            this.cranes.push({
                x: -w / 2 + (i + 0.5) * w / 5 + (rnd(i + 200) - 0.5) * 36,
                y: h * (0.26 + rnd(i + 210) * 0.08),
                v: 34 + rnd(i + 220) * 12,
                s: 0.95 + rnd(i + 230) * 0.3,
                ph: i * 0.9,
            });
        }
    }

    private c(r: number, g: number, b: number, a: number): Color {
        this.tmp.set(r, g, b, Math.max(0, Math.min(255, a)));
        return this.tmp;
    }

    // =====================================================================
    // Lớp động
    // =====================================================================
    update(dt: number) {
        this.t += dt;
        const t = this.t, w = this.w, h = this.h;
        // nền ảnh trôi rất chậm; ảnh đã phóng 5% nên không lộ mép
        if (this.imageMode && this.imgNode) {
            const sc = 1 + 0.005 * Math.sin(t * 0.09);
            this.imgNode.setScale(sc, sc, 1);
            this.imgNode.setPosition(Math.sin(t * 0.07) * w * 0.012, Math.cos(t * 0.05) * h * 0.008);
        }
        // --- sao + mây sau núi ---
        const sg = this.skyAnim;
        sg.clear();
        if (this.imageMode) {
            // quầng trăng nhấp nháy nhẹ, khớp vị trí trăng trong ảnh
            const mx = h > w ? -w * 0.06 : w * 0.21;
            const my = h > w ? h * 0.415 : h * 0.28;
            for (let i = 3; i >= 1; i--) {
                sg.fillColor = this.c(210, 230, 255, 5 + 2 * Math.sin(t * 1.1 + i));
                sg.circle(mx, my, 50 + i * 34);
                sg.fill();
            }
        }
        for (const s of this.stars) {
            sg.fillColor = this.c(220, 230, 255, 110 + 110 * Math.sin(t * 1.8 + s.ph));
            sg.circle(s.x, s.y, s.s);
            sg.fill();
        }
        for (const c of this.cloudsBack) this.cloud(sg, c, dt);

        // --- mây trước, hạc, vệt ngự kiếm ---
        const fg = this.frontAnim;
        fg.clear();
        for (const c of this.cloudsFront) this.cloud(fg, c, dt);
        for (const cr of this.cranes) {
            cr.x += cr.v * dt;
            if (cr.x > w / 2 + 80) cr.x = -w / 2 - 80;
            const flap = Math.sin(t * 5.5 + cr.ph);
            const s = 12 * cr.s;
            const y = cr.y + Math.sin(t * 0.8 + cr.ph) * 5;
            const wy = y + flap * s * 0.9; // đầu cánh lên xuống rõ hơn
            const wing = (outline: boolean) => {
                fg.lineWidth = outline ? 4 : 2;
                fg.strokeColor = outline ? this.c(12, 16, 30, 190) : this.c(235, 240, 250, 235);
                fg.moveTo(cr.x - s, wy);
                fg.quadraticCurveTo(cr.x - s * 0.45, y - s * 0.12, cr.x, y);
                fg.quadraticCurveTo(cr.x + s * 0.45, y - s * 0.12, cr.x + s, wy);
                fg.stroke();
            };
            wing(true);  // viền tối để nổi trên trăng/sương
            wing(false); // cánh trắng
            fg.fillColor = this.c(235, 240, 250, 235);
            fg.ellipse(cr.x, y - 1, s * 0.22, s * 0.11);
            fg.fill();
        }
        this.streakT -= dt;
        if (!this.streak && this.streakT <= 0) {
            const fromLeft = Math.random() < 0.5;
            this.streak = { x: fromLeft ? -w / 2 - 40 : w / 2 + 40, y: h * (0.25 + Math.random() * 0.15), vx: fromLeft ? 520 : -520, vy: -40 - Math.random() * 40, t: 0 };
        }
        const st = this.streak;
        if (st) {
            st.t += dt;
            st.x += st.vx * dt;
            st.y += st.vy * dt;
            const sp = Math.sqrt(st.vx * st.vx + st.vy * st.vy) || 1;
            const bx = -st.vx / sp, by = -st.vy / sp; // hướng đuôi vệt (ngược hướng bay)
            for (let i = 0; i < 10; i++) {
                fg.fillColor = this.c(150, 220, 255, 160 * (1 - i / 10));
                fg.circle(st.x + bx * i * 9, st.y + by * i * 9, 3 - i * 0.22);
                fg.fill();
            }
            fg.fillColor = this.c(255, 255, 255, 255);
            fg.circle(st.x, st.y, 2.5);
            fg.fill();
            if (st.x < -w / 2 - 60 || st.x > w / 2 + 60) { this.streak = null; this.streakT = 5 + Math.random() * 5; }
        }
    }

    private cloud(g: Graphics, c: Cloud, dt: number) {
        c.x += c.v * dt;
        if (c.x - c.w > this.w / 2) c.x = -this.w / 2 - c.w;
        for (let i = 0; i < 4; i++) {
            g.fillColor = this.c(200, 210, 240, c.a * (1 - i * 0.2));
            g.ellipse(c.x + (i - 1.5) * c.w * 0.18, c.y + (i % 2) * c.h * 0.4, c.w * (0.5 - i * 0.06), c.h * (1 - i * 0.12));
            g.fill();
        }
    }
}
