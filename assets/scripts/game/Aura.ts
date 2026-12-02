import { Graphics, Color, Node } from 'cc';
import { mkNode, hex } from '../core/UI';
import { REALMS } from '../data/Realms';

interface Mote { x: number; y: number; vy: number; vx: number; life: number; max: number; size: number; alt: boolean; }

const TAU = Math.PI * 2;

/**
 * Aura theo cảnh giới. Mỗi cảnh giới cộng dồn thêm 1 lớp hiệu ứng:
 *  0 Luyện Khí : quầng sáng nhẹ + linh khí bốc lên
 *  1 Trúc Cơ   : vòng trận xoay dưới chân
 *  2 Kết Đan   : kim đan bay quanh người
 *  3 Nguyên Anh: nguyên anh (tiểu nhân) lơ lửng sau vai
 *  4 Hoá Thần  : linh hoả bốc mạnh
 *  5 Luyện Hư  : bát quái trận dưới chân
 *  6 Hợp Thể   : vòng trận thứ hai quay ngược
 *  7 Đại Thừa  : hào quang sau đầu
 *  8 Độ Kiếp   : lôi điện quấn thân
 */
export class Aura {
    node: Node;
    private g: Graphics;
    private motes: Mote[] = [];
    private acc = 0;
    private tmp = new Color();
    private cols1: Color[] = [];
    private cols2: Color[] = [];
    private bolts: { pts: number[]; life: number }[] = [];
    private boltT = 0;

    constructor(parent: Node) {
        this.node = mkNode('Aura', parent);
        this.g = this.node.addComponent(Graphics);
        for (const r of REALMS) {
            this.cols1.push(hex(r.c1));
            this.cols2.push(hex(r.c2));
        }
    }

    private c(c: Color, a: number): Color {
        this.tmp.set(c.r, c.g, c.b, Math.max(0, Math.min(255, a)));
        return this.tmp;
    }

    update(dt: number, realm: number, t: number) {
        const g = this.g;
        const c1 = this.cols1[realm], c2 = this.cols2[realm];
        const pulse = 0.5 + 0.5 * Math.sin(t * 3);
        g.clear();

        // quầng sáng dưới chân
        for (let i = 3; i >= 1; i--) {
            const rr = 18 + i * 8 + realm * 2.5;
            g.fillColor = this.c(c1, (14 + realm * 3) * (0.8 + pulse * 0.4));
            g.ellipse(0, -20, rr, rr * 0.42);
            g.fill();
        }
        // quầng sáng quanh thân
        for (let i = 1; i <= 3; i++) {
            g.fillColor = this.c(c1, (8 + realm * 2.2) * (0.8 + pulse * 0.3));
            g.circle(0, 4, 20 + i * 7 + realm * 1.5);
            g.fill();
        }

        // 1+: vòng trận xoay
        if (realm >= 1) this.dashedRing(g, 40 + realm * 3, t * 1.2, c1, 170, 10);
        // 6+: vòng thứ hai quay ngược
        if (realm >= 6) this.dashedRing(g, 58 + realm * 2, -t * 0.9, c2, 140, 16);

        // 5+: bát quái
        if (realm >= 5) {
            const R = 50 + realm * 2;
            g.lineWidth = 2;
            g.strokeColor = this.c(c1, 150);
            for (let i = 0; i <= 8; i++) {
                const a = t * 0.5 + i * TAU / 8;
                const x = Math.cos(a) * R, y = -20 + Math.sin(a) * R * 0.42;
                if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
            }
            g.stroke();
            g.lineWidth = 2.5;
            g.strokeColor = this.c(c2, 190);
            for (let i = 0; i < 8; i++) {
                const a = t * 0.5 + (i + 0.5) * TAU / 8;
                const mx = Math.cos(a) * R * 0.82, my = -20 + Math.sin(a) * R * 0.82 * 0.42;
                const tx = -Math.sin(a) * 6, ty = Math.cos(a) * 6 * 0.42;
                g.moveTo(mx - tx, my - ty); g.lineTo(mx + tx, my + ty);
            }
            g.stroke();
        }

        // 7+: hào quang sau đầu
        if (realm >= 7) {
            g.lineWidth = 2;
            g.strokeColor = this.c(c2, 200);
            g.circle(-2, 22, 15 + pulse * 1.5);
            g.stroke();
            g.lineWidth = 1.5;
            for (let i = 0; i < 12; i++) {
                const a = i * TAU / 12 + t * 0.3;
                g.moveTo(-2 + Math.cos(a) * 17, 22 + Math.sin(a) * 17);
                g.lineTo(-2 + Math.cos(a) * 22, 22 + Math.sin(a) * 22);
            }
            g.stroke();
        }

        // 3+: nguyên anh lơ lửng sau vai
        if (realm >= 3) {
            const fx = -24, fy = 30 + Math.sin(t * 2) * 3;
            g.fillColor = this.c(c1, 60);
            g.circle(fx, fy, 11);
            g.fill();
            g.fillColor = this.c(c2, 170);
            g.circle(fx, fy + 5, 4.2);
            g.fill();
            g.moveTo(fx - 5.5, fy - 6); g.lineTo(fx + 5.5, fy - 6); g.lineTo(fx + 2, fy + 1.5); g.lineTo(fx - 2, fy + 1.5); g.close();
            g.fill();
        }

        // hạt linh khí bốc lên
        const rate = 6 + realm * 5;
        this.acc += dt * rate;
        while (this.acc >= 1) {
            this.acc -= 1;
            const life = 0.8 + Math.random() * 0.7;
            this.motes.push({
                x: (Math.random() - 0.5) * 36, y: -22 + Math.random() * 30,
                vx: (Math.random() - 0.5) * 8,
                vy: 20 + Math.random() * 30 + (realm >= 4 ? 25 : 0),
                life, max: life,
                size: 1.2 + Math.random() * 1.4 + (realm >= 4 ? 1.2 : 0),
                alt: Math.random() < 0.4,
            });
        }
        for (let i = this.motes.length - 1; i >= 0; i--) {
            const m = this.motes[i];
            m.life -= dt;
            if (m.life <= 0) { this.motes[i] = this.motes[this.motes.length - 1]; this.motes.pop(); continue; }
            m.x += m.vx * dt; m.y += m.vy * dt;
            const k = m.life / m.max;
            const a = 230 * Math.min(1, (1 - k) * 5) * k;
            g.fillColor = this.c(m.alt ? c2 : c1, a);
            if (realm >= 4) {
                // đốm lửa dạng giọt
                const s = m.size * (0.5 + k * 0.7);
                g.moveTo(m.x - s, m.y); g.lineTo(m.x, m.y + s * 2.4); g.lineTo(m.x + s, m.y); g.close();
                g.fill();
                g.circle(m.x, m.y, s);
            } else {
                g.circle(m.x, m.y, m.size * (0.5 + 0.5 * k));
            }
            g.fill();
        }

        // 2+: kim đan bay quanh
        if (realm >= 2) {
            const n = Math.min(realm - 1, 5);
            for (let i = 0; i < n; i++) {
                const a = t * 2 + i * TAU / n;
                const x = Math.cos(a) * 30, y = 6 + Math.sin(a) * 12;
                g.fillColor = this.c(c1, 90);
                g.circle(x, y, 6.5); g.fill();
                g.fillColor = this.c(c2, 255);
                g.circle(x, y, 3); g.fill();
            }
        }

        // 8: lôi điện
        if (realm >= 8) {
            this.boltT -= dt;
            if (this.boltT <= 0) {
                this.boltT = 0.12 + Math.random() * 0.15;
                const a = Math.random() * TAU;
                const pts: number[] = [];
                let r = 14;
                for (let i = 0; i < 5; i++) {
                    const aa = a + (Math.random() - 0.5) * 0.6;
                    pts.push(Math.cos(aa) * r, 4 + Math.sin(aa) * r);
                    r += 9;
                }
                this.bolts.push({ pts, life: 0.15 });
            }
            for (let i = this.bolts.length - 1; i >= 0; i--) {
                const b = this.bolts[i];
                b.life -= dt;
                if (b.life <= 0) { this.bolts.splice(i, 1); continue; }
                g.lineWidth = 2;
                g.strokeColor = this.c(c2, 255 * b.life / 0.15);
                g.moveTo(b.pts[0], b.pts[1]);
                for (let j = 2; j < b.pts.length; j += 2) g.lineTo(b.pts[j], b.pts[j + 1]);
                g.stroke();
            }
        }
    }

    private dashedRing(g: Graphics, R: number, rot: number, c: Color, alpha: number, segs: number) {
        g.lineWidth = 2;
        g.strokeColor = this.c(c, alpha);
        for (let s = 0; s < segs; s++) {
            const a0 = rot + s * TAU / segs;
            for (let j = 0; j <= 4; j++) {
                const a = a0 + j * (TAU / segs) * 0.12;
                const x = Math.cos(a) * R, y = -20 + Math.sin(a) * R * 0.42;
                if (j === 0) g.moveTo(x, y); else g.lineTo(x, y);
            }
        }
        g.stroke();
    }

    clear() {
        this.motes.length = 0;
        this.bolts.length = 0;
        this.g.clear();
    }
}
