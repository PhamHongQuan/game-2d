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
 * Nếu ảnh chưa nạp được thì vẽ cảnh bằng Graphics như cũ: trời đêm + sao + trăng, núi đá trụ,
 * bảo tháp, đảo bay có thác nước, hạc bay và tu sĩ ngự kiếm.
 */
export class SceneryBg {
    node: Node;
    private w: number;
    private h: number;
    private t = 0;
    private skyAnim: Graphics; // sao + mây sau núi
    private midAnim: Graphics; // thác nước, đèn tháp
    private frontAnim: Graphics; // mây trước, hạc, vệt ngự kiếm
    private stars: Star[] = [];
    private cloudsBack: Cloud[] = [];
    private cloudsFront: Cloud[] = [];
    private cranes: Crane[] = [];
    private streak: Streak | null = null;
    private streakT = 3;
    private tmp = new Color();
    // vị trí các điểm nhấn
    private towerX: number;
    private towerY: number;
    private isleX: number;
    private isleY: number;
    private imageMode = false;
    private imgNode: Node | null = null;

    constructor(parent: Node, w: number, h: number) {
        this.w = w;
        this.h = h;
        this.node = mkNode('SceneryBg', parent);
        this.towerX = -w * 0.4;
        this.towerY = h * 0.02;
        this.isleX = w * 0.4;
        this.isleY = h * 0.08;

        // nền ảnh pixel art mới; chưa nạp được thì vẽ cảnh bằng code như cũ
        const img = h > w ? 'bg_home_port' : 'bg_home_land';
        if (Sprites.has(img)) {
            // ảnh lớn hơn khung một chút để có thể trôi nhẹ mà không lộ mép
            this.imgNode = Sprites.make(this.node, img, w * 1.05, h * 1.05, 0, 0).node;
            const dim = mkNode('Dim', this.node).addComponent(Graphics);
            dim.fillColor = rgba(3, 5, 12, 55);
            dim.rect(-w / 2, -h / 2, w, h);
            dim.fill();
            this.skyAnim = mkNode('SkyAnim', this.node).addComponent(Graphics);
            this.frontAnim = mkNode('FrontAnim', this.node).addComponent(Graphics);
            this.initMotion();
            this.imageMode = true;
            return;
        }

        const sky = mkNode('Sky', this.node).addComponent(Graphics);
        this.drawSky(sky);
        this.skyAnim = mkNode('SkyAnim', this.node).addComponent(Graphics);
        const far = mkNode('Far', this.node).addComponent(Graphics);
        this.drawFar(far);
        const mid = mkNode('Mid', this.node).addComponent(Graphics);
        this.drawMid(mid);
        this.midAnim = mkNode('MidAnim', this.node).addComponent(Graphics);
        const near = mkNode('Near', this.node).addComponent(Graphics);
        this.drawNear(near);
        this.frontAnim = mkNode('FrontAnim', this.node).addComponent(Graphics);
        this.initMotion();
    }

    /** dữ liệu cho các lớp động dùng chung giữa nền ảnh và nền vẽ code */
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
    // Lớp tĩnh
    // =====================================================================
    private drawSky(g: Graphics) {
        const w = this.w, h = this.h;
        // trời: tím sẫm trên đỉnh -> xanh lam đêm -> chân trời hơi sáng
        const bands = 40;
        for (let i = 0; i < bands; i++) {
            const k = i / (bands - 1);
            const r = 12 + 30 * k * k, gg = 10 + 34 * k, b = 34 + 40 * k;
            g.fillColor = rgba(r, gg, b);
            g.rect(-w / 2, h / 2 - (i + 1) * h / bands, w, h / bands + 1);
            g.fill();
        }
        // dải ngân hà mờ chéo trời
        for (let i = 0; i < 26; i++) {
            const k = i / 25;
            g.fillColor = rgba(170, 160, 230, 9);
            g.ellipse(-w * 0.45 + k * w * 0.9, h * 0.42 - k * h * 0.18, 70 + 40 * Math.sin(i * 1.3), 26);
            g.fill();
        }
        // trăng tròn + quầng
        const mx = w * 0.3, my = h * 0.3;
        for (let i = 5; i >= 1; i--) {
            g.fillColor = rgba(255, 236, 200, 10 + i * 2);
            g.circle(mx, my, 50 + i * 22);
            g.fill();
        }
        g.fillColor = rgba(255, 246, 222, 255); // màu riêng: tranh nền
        g.circle(mx, my, 50);
        g.fill();
        // vết trên trăng
        g.fillColor = rgba(230, 216, 190, 255);
        g.circle(mx - 14, my + 10, 10); g.fill();
        g.circle(mx + 16, my - 6, 7); g.fill();
        g.circle(mx + 2, my - 20, 5); g.fill();
    }

    /** núi đá trụ (karst) — dáng trụ cao, đỉnh tròn, hơi nghiêng */
    private pillar(g: Graphics, x: number, base: number, wd: number, ht: number, lean: number) {
        const top = base + ht;
        g.moveTo(x - wd / 2, base);
        g.quadraticCurveTo(x - wd * 0.62 + lean * 0.5, base + ht * 0.55, x - wd * 0.32 + lean, top - wd * 0.15);
        g.quadraticCurveTo(x + lean, top + wd * 0.12, x + wd * 0.34 + lean, top - wd * 0.2);
        g.quadraticCurveTo(x + wd * 0.6 + lean * 0.5, base + ht * 0.5, x + wd / 2, base);
        g.close();
        g.fill();
    }

    private mistBand(g: Graphics, y: number, a: number) {
        const w = this.w;
        for (let i = 0; i < 6; i++) {
            g.fillColor = rgba(190, 200, 235, a);
            g.ellipse(0, y + i * 5, w * (0.75 - i * 0.05), 26 - i * 3);
            g.fill();
        }
    }

    private drawFar(g: Graphics) {
        const w = this.w, h = this.h;
        // dãy núi xa nhất: nhiều trụ nhỏ mờ
        g.fillColor = rgba(52, 58, 100);
        for (let i = 0; i < 22; i++) {
            const x = -w / 2 + (i + rnd(i + 7) * 0.6) * w / 21;
            this.pillar(g, x, -h * 0.05, 40 + rnd(i) * 40, 90 + rnd(i + 3) * 120, (rnd(i + 11) - 0.5) * 16);
        }
        this.mistBand(g, -h * 0.04, 10);
        // trụ đá tầm trung, cao vút
        g.fillColor = rgba(40, 45, 82);
        for (let i = 0; i < 14; i++) {
            const x = -w / 2 + (i + rnd(i + 21) * 0.7) * w / 13;
            this.pillar(g, x, -h * 0.16, 54 + rnd(i + 23) * 50, 120 + rnd(i + 25) * 170, (rnd(i + 27) - 0.5) * 24);
        }
        this.mistBand(g, -h * 0.15, 12);
    }

    /** chuỗi đỉnh có bảo tháp (trái) + đảo bay (phải) */
    private drawMid(g: Graphics) {
        const w = this.w, h = this.h;
        // núi mang bảo tháp
        const tx = this.towerX, ty = this.towerY;
        g.fillColor = rgba(30, 34, 64);
        this.pillar(g, tx, -h * 0.32, 170, ty + h * 0.32 + 10, 6);
        this.pillar(g, tx - 110, -h * 0.32, 110, h * 0.32 + ty - 60, -10);
        this.pillar(g, tx + 120, -h * 0.32, 120, h * 0.32 + ty - 40, 12);
        this.pagoda(g, tx + 6, ty + 6);
        // đảo bay: khối đá hình nón ngược, mặt cỏ, đình nhỏ
        const ix = this.isleX, iy = this.isleY;
        g.fillColor = rgba(44, 46, 80);
        g.moveTo(ix - 110, iy);
        g.quadraticCurveTo(ix - 70, iy - 70, ix - 10, iy - 140);
        g.quadraticCurveTo(ix + 30, iy - 80, ix + 105, iy);
        g.close();
        g.fill();
        g.fillColor = rgba(60, 62, 100);
        g.moveTo(ix - 110, iy); g.lineTo(ix - 50, iy - 40); g.lineTo(ix - 30, iy); g.close(); g.fill();
        // mặt cỏ
        g.fillColor = rgba(40, 78, 74);
        g.ellipse(ix, iy + 2, 112, 14);
        g.fill();
        // đình nhỏ mái cong
        g.fillColor = rgba(22, 24, 44);
        g.rect(ix + 14, iy + 6, 4, 26); g.fill();
        g.rect(ix + 46, iy + 6, 4, 26); g.fill();
        this.roof(g, ix + 32, iy + 32, 64, 14);
        g.fillColor = rgba(255, 200, 110, 200);
        g.rect(ix + 26, iy + 12, 12, 10); g.fill();
        // cây tùng nhỏ trên đảo
        this.pine(g, ix - 60, iy + 2, 0.7, false, rgba(20, 30, 40));
        // núi gần (tầng giữa)
        g.fillColor = rgba(24, 27, 52);
        g.moveTo(-w / 2, -h / 2);
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
            const x = -w / 2 + i * w / steps;
            const n = Math.abs(Math.sin(i * 1.7 + 2.3)) * 0.6 + Math.abs(Math.sin(i * 0.63 + 1)) * 0.4;
            g.lineTo(x, -h * 0.3 + n * 110 * (i % 2 === 0 ? 1 : 0.6));
        }
        g.lineTo(w / 2, -h / 2);
        g.close();
        g.fill();
        this.mistBand(g, -h * 0.3, 14);
    }

    /** mái cong kiểu Á Đông: đáy rộng, hai đầu vểnh lên */
    private roof(g: Graphics, x: number, y: number, wd: number, ht: number) {
        g.moveTo(x - wd / 2 - 6, y + 4);
        g.quadraticCurveTo(x - wd * 0.3, y - 2, x - wd * 0.2, y + ht * 0.5);
        g.lineTo(x, y + ht);
        g.lineTo(x + wd * 0.2, y + ht * 0.5);
        g.quadraticCurveTo(x + wd * 0.3, y - 2, x + wd / 2 + 6, y + 4);
        g.lineTo(x + wd / 2 - 4, y - 2);
        g.lineTo(x - wd / 2 + 4, y - 2);
        g.close();
        g.fill();
    }

    /** bảo tháp 5 tầng mái cong */
    private pagoda(g: Graphics, x: number, y: number) {
        const col = rgba(18, 20, 38);
        let yy = y, wd = 74;
        for (let i = 0; i < 5; i++) {
            const body = 22 - i * 1.5;
            g.fillColor = col;
            g.rect(x - wd * 0.32, yy, wd * 0.64, body);
            g.fill();
            this.roof(g, x, yy + body, wd + 18, 14);
            yy += body + 10;
            wd -= 10;
        }
        // chóp
        g.fillColor = col;
        g.moveTo(x - 4, yy); g.lineTo(x, yy + 30); g.lineTo(x + 4, yy); g.close(); g.fill();
    }

    /** cây tùng kiểu tranh thuỷ mặc: thân cong, tán phẳng nhiều tầng */
    private pine(g: Graphics, x: number, y: number, s: number, flip: boolean, col: Color) {
        const f = flip ? -1 : 1;
        g.fillColor = col;
        g.strokeColor = col;
        g.lineWidth = 7 * s;
        g.moveTo(x, y);
        g.quadraticCurveTo(x + f * 30 * s, y + 60 * s, x + f * 10 * s, y + 120 * s);
        g.stroke();
        const pads = [[f * 10, 120, 70], [f * 40, 96, 60], [f * -20, 84, 56], [f * 30, 60, 44]];
        for (const p of pads) {
            g.ellipse(x + p[0] * s, y + p[1] * s, p[2] * s, 13 * s);
            g.fill();
        }
    }

    private drawNear(g: Graphics) {
        const w = this.w, h = this.h;
        const col = rgba(13, 14, 28);
        g.fillColor = col;
        // vách đá trái
        g.moveTo(-w / 2, -h / 2);
        g.lineTo(-w / 2, -h * 0.02);
        g.quadraticCurveTo(-w / 2 + 60, h * 0.0, -w / 2 + 110, -h * 0.08);
        g.quadraticCurveTo(-w / 2 + 150, -h * 0.25, -w / 2 + 230, -h * 0.5);
        g.close();
        g.fill();
        // vách đá phải
        g.moveTo(w / 2, -h / 2);
        g.lineTo(w / 2, -h * 0.1);
        g.quadraticCurveTo(w / 2 - 70, -h * 0.07, w / 2 - 130, -h * 0.16);
        g.quadraticCurveTo(w / 2 - 170, -h * 0.32, w / 2 - 250, -h * 0.5);
        g.close();
        g.fill();
        this.pine(g, -w / 2 + 92, -h * 0.07, 1.1, false, col);
        this.pine(g, w / 2 - 110, -h * 0.15, 0.9, true, col);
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

        // --- thác nước đảo bay + đèn tháp (chỉ dùng khi vẽ cảnh bằng code) ---
        if (!this.imageMode) {
            const mg = this.midAnim;
            mg.clear();
            const ix = this.isleX + 50, iy = this.isleY - 30;
            for (let i = 0; i < 3; i++) {
                const xx = ix + i * 5;
                mg.lineWidth = 3 - i * 0.6;
                mg.strokeColor = this.c(190, 225, 255, 120 - i * 25);
                mg.moveTo(xx, iy); mg.lineTo(xx + 2, iy - 150);
                mg.stroke();
            }
            // giọt nước chảy xuống + sương ở chân thác
            for (let i = 0; i < 6; i++) {
                const k = ((t * 0.9 + i / 6) % 1);
                mg.fillColor = this.c(225, 240, 255, 200 * (1 - k));
                mg.circle(ix + 4 + Math.sin(i * 2.1) * 3, iy - k * 150, 2);
                mg.fill();
            }
            for (let i = 0; i < 4; i++) {
                mg.fillColor = this.c(200, 220, 255, 20 + 10 * Math.sin(t * 2 + i));
                mg.circle(ix + 5 + (i - 1.5) * 12, iy - 152, 14 + 4 * Math.sin(t * 1.5 + i));
                mg.fill();
            }
            // đèn lồng / cửa sổ bảo tháp lung linh
            const tx = this.towerX + 6, ty = this.towerY + 6;
            let yy = ty + 6, wd = 74;
            for (let i = 0; i < 5; i++) {
                const body = 22 - i * 1.5;
                const fl = 0.75 + 0.25 * Math.sin(t * 5 + i * 1.7);
                mg.fillColor = this.c(255, 196, 100, 60 * fl);
                mg.circle(tx, yy + body * 0.45, 16);
                mg.fill();
                mg.fillColor = this.c(255, 210, 120, 230 * fl);
                mg.rect(tx - 4, yy + 4, 8, body - 9);
                mg.fill();
                // đèn lồng đỏ treo ở đầu mái
                mg.fillColor = this.c(255, 90, 70, 200 * fl);
                mg.circle(tx - (wd + 18) / 2 - 2, yy + body - 4 + Math.sin(t * 2 + i) * 1.5, 3);
                mg.circle(tx + (wd + 18) / 2 + 2, yy + body - 4 + Math.sin(t * 2 + i + 1) * 1.5, 3);
                mg.fill();
                yy += body + 10;
                wd -= 10;
            }
        }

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
