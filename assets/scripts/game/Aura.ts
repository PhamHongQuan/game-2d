import { Graphics, Color, Node } from 'cc';
import { mkNode, hex } from '../core/UI';
import { REALMS } from '../data/Realms';

interface Mote { x: number; y: number; vy: number; vx: number; life: number; max: number; size: number; alt: boolean; flame: boolean; }
interface Ripple { t: number; }
interface Petal { x: number; y: number; vx: number; vy: number; rot: number; spin: number; life: number; max: number; }
interface Bolt { pts: number[]; life: number; max: number; big: boolean; }

const TAU = Math.PI * 2;
const FOOT = -20; // cao độ mặt đất dưới chân (so với tâm nhân vật)

/**
 * Aura theo cảnh giới — mỗi cảnh giới một biểu hiện riêng, KHÔNG cộng dồn
 * (chung cho mọi cảnh giới chỉ có quầng sáng dưới chân theo màu cảnh giới):
 *  0 Luyện Khí : linh khí lấm tấm bốc lên dày
 *  1 Trúc Cơ   : trận văn 2 vòng xoay ngược nhau dưới chân
 *  2 Kết Đan   : 3 kim đan bay quanh người kéo vệt sáng
 *  3 Nguyên Anh: nguyên anh tiểu nhân sau vai (Avatar)
 *  4 Hoá Thần  : vòng linh hoả cháy quanh chân + hạt lửa
 *  5 Luyện Hư  : bát quái + gợn sóng không gian (tàn ảnh: Avatar)
 *  6 Hợp Thể   : pháp tướng khổng lồ sau lưng (Avatar)
 *  7 Đại Thừa  : toà sen, hào quang mặt trời sau đầu, cánh hoa rơi
 *  8 Độ Kiếp   : mây kiếp giáng sét, lôi quấn thân (quạt kiếm nhiễm lôi: Avatar)
 * Lớp dưới nhân vật là `node`; lớp đè lên nhân vật (mây kiếp, sét, hoa rơi...) là `front`.
 */
export class Aura {
    node: Node;
    /** lớp phía trước nhân vật — Game/Preview tự đặt vào layer phía trên nhân vật nếu muốn (mặc định cùng cha) */
    front: Node;
    /** thu gọn (thẻ chọn nhân vật): mây kiếp thấp hơn, không có cánh hoa bay xa */
    compact = false;
    private g: Graphics;
    private fg: Graphics;
    private motes: Mote[] = [];
    private acc = 0;
    private tmp = new Color();
    private cols1: Color[] = [];
    private cols2: Color[] = [];
    private bolts: Bolt[] = [];
    private boltT = 0;
    private strikeT = 1;
    private flashT = 0;
    private ripples: Ripple[] = [];
    private rippleT = 0;
    private petals: Petal[] = [];
    private petalT = 0;
    private trail: number[] = []; // vệt kim đan: [x, y, ...] theo thời gian

    constructor(parent: Node) {
        this.node = mkNode('Aura', parent);
        this.g = this.node.addComponent(Graphics);
        this.front = mkNode('AuraFront', parent);
        this.fg = this.front.addComponent(Graphics);
        for (const r of REALMS) {
            this.cols1.push(hex(r.c1));
            this.cols2.push(hex(r.c2));
        }
    }

    /** đặt vị trí cả 2 lớp */
    setPosition(x: number, y: number) {
        this.node.setPosition(x, y);
        this.front.setPosition(x, y);
    }

    private c(c: Color, a: number): Color {
        this.tmp.set(c.r, c.g, c.b, Math.max(0, Math.min(255, a)));
        return this.tmp;
    }

    update(dt: number, realm: number, t: number) {
        const g = this.g, fg = this.fg;
        const c1 = this.cols1[realm], c2 = this.cols2[realm];
        const pulse = 0.5 + 0.5 * Math.sin(t * 3);
        g.clear();
        fg.clear();
        // front luôn nằm ngay trên node (cùng cha) để đè lên nhân vật khi cha cho phép
        if (this.front.parent === this.node.parent) this.front.setPosition(this.node.position);

        // ---- quầng sáng dưới chân + quanh thân: như nhau ở mọi cảnh giới, chỉ khác màu ----
        for (let i = 3; i >= 1; i--) {
            const rr = 22 + i * 8;
            g.fillColor = this.c(c1, 24 * (0.8 + pulse * 0.4));
            g.ellipse(0, FOOT, rr, rr * 0.42);
            g.fill();
        }
        for (let i = 1; i <= 3; i++) {
            g.fillColor = this.c(c1, 15 * (0.8 + pulse * 0.3));
            g.circle(0, 4, 26 + i * 7);
            g.fill();
        }

        // ---- mỗi cảnh giới một biểu hiện riêng (không cộng dồn) ----
        switch (realm) {
            case 1: // Trúc Cơ: trận văn xoay dưới chân
                this.dashedRing(g, 42, t * 1.2, c1, 190, 10);
                this.dashedRing(g, 30, -t * 0.8, c2, 120, 6);
                break;
            case 2: // Kết Đan: kim đan bay quanh kéo vệt sáng
                this.goldenCores(g, fg, t, c1, c2);
                break;
            case 4: // Hoá Thần: vòng linh hoả
                this.flameWreath(g, t, realm, c1, c2, true);
                break;
            case 5: // Luyện Hư: bát quái + gợn sóng không gian (tàn ảnh: Avatar)
                this.bagua(g, t, realm, c1, c2);
                this.updateRipples(g, dt, realm, c1, c2);
                break;
            case 7: // Đại Thừa: toà sen + hào quang mặt trời
                this.lotus(g, t, c1, c2);
                this.sunHalo(g, t, realm, c1, c2);
                break;
        }
        if (realm !== 2) this.trail.length = 0;
        if (realm !== 5) this.ripples.length = 0;

        // ---- hạt bốc lên: linh khí (Luyện Khí dày nhất) / lửa (Hoá Thần) ----
        this.updateMotes(g, dt, realm, c1, c2);

        // ---- lớp trước nhân vật ----
        if (realm === 4) this.flameWreath(fg, t, realm, c1, c2, false);
        if (realm === 7) this.updatePetals(fg, dt, c2);
        else this.petals.length = 0;
        if (realm === 8) this.storm(fg, dt, t, c1, c2);
        else { this.bolts.length = 0; this.flashT = 0; }
    }

    // =====================================================================
    private dashedRing(g: Graphics, R: number, rot: number, c: Color, alpha: number, segs: number) {
        g.lineWidth = 2;
        g.strokeColor = this.c(c, alpha);
        for (let s = 0; s < segs; s++) {
            const a0 = rot + s * TAU / segs;
            for (let j = 0; j <= 4; j++) {
                const a = a0 + j * (TAU / segs) * 0.12;
                const x = Math.cos(a) * R, y = FOOT + Math.sin(a) * R * 0.42;
                if (j === 0) g.moveTo(x, y); else g.lineTo(x, y);
            }
        }
        g.stroke();
    }

    private bagua(g: Graphics, t: number, realm: number, c1: Color, c2: Color) {
        const R = 50 + realm * 2;
        g.lineWidth = 2;
        g.strokeColor = this.c(c1, 160);
        for (let i = 0; i <= 8; i++) {
            const a = t * 0.5 + i * TAU / 8;
            const x = Math.cos(a) * R, y = FOOT + Math.sin(a) * R * 0.42;
            if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
        // 8 quẻ: 3 vạch mỗi cạnh
        g.lineWidth = 2;
        g.strokeColor = this.c(c2, 200);
        for (let i = 0; i < 8; i++) {
            const a = t * 0.5 + (i + 0.5) * TAU / 8;
            const tx = -Math.sin(a) * 6, ty = Math.cos(a) * 6 * 0.42;
            for (let l = 0; l < 3; l++) {
                const rr = R * (0.86 - l * 0.08);
                const mx = Math.cos(a) * rr, my = FOOT + Math.sin(a) * rr * 0.42;
                const broken = ((i >> l) & 1) === 1; // hào đứt / liền
                if (broken) {
                    g.moveTo(mx - tx, my - ty); g.lineTo(mx - tx * 0.25, my - ty * 0.25);
                    g.moveTo(mx + tx * 0.25, my + ty * 0.25); g.lineTo(mx + tx, my + ty);
                } else {
                    g.moveTo(mx - tx, my - ty); g.lineTo(mx + tx, my + ty);
                }
            }
        }
        g.stroke();
        // âm dương ở tâm
        g.fillColor = this.c(c2, 60);
        g.ellipse(0, FOOT, 16, 16 * 0.42);
        g.fill();
    }

    private updateRipples(g: Graphics, dt: number, realm: number, c1: Color, c2: Color) {
        this.rippleT -= dt;
        if (this.rippleT <= 0) {
            this.rippleT = realm >= 8 ? 0.6 : 0.95;
            this.ripples.push({ t: 0 });
        }
        const LIFE = 1.3;
        for (let i = this.ripples.length - 1; i >= 0; i--) {
            const r = this.ripples[i];
            r.t += dt;
            if (r.t >= LIFE) { this.ripples.splice(i, 1); continue; }
            const k = r.t / LIFE;
            const R = 24 + k * (90 + realm * 4);
            g.lineWidth = 3 * (1 - k) + 1;
            g.strokeColor = this.c(k < 0.5 ? c2 : c1, 170 * (1 - k));
            g.ellipse(0, FOOT, R, R * 0.42);
            g.stroke();
        }
    }

    /** vòng lửa: các lưỡi lửa nhấp nháy quanh chân. back = nửa sau (vẽ dưới người), còn lại = nửa trước */
    private flameWreath(g: Graphics, t: number, realm: number, c1: Color, c2: Color, back: boolean) {
        const n = 14, R = 34 + realm * 2;
        for (let i = 0; i < n; i++) {
            const a = i * TAU / n + t * 0.6;
            const sy = Math.sin(a);
            if ((sy > 0) !== back) continue; // sin > 0: phía sau (xa người xem)
            const x = Math.cos(a) * R, y = FOOT + sy * R * 0.42;
            const fl = 0.6 + 0.4 * Math.sin(t * 11 + i * 2.1) * Math.sin(t * 7 + i);
            const h = (14 + realm * 2.2) * (0.7 + 0.5 * fl);
            const w = 5 + realm * 0.4;
            g.fillColor = this.c(c1, 150);
            g.moveTo(x - w, y); g.lineTo(x + w * 0.3 * Math.sin(t * 9 + i), y + h); g.lineTo(x + w, y); g.close();
            g.fill();
            g.fillColor = this.c(c2, 210);
            g.moveTo(x - w * 0.45, y); g.lineTo(x, y + h * 0.6); g.lineTo(x + w * 0.45, y); g.close();
            g.fill();
        }
    }

    private sunHalo(g: Graphics, t: number, realm: number, c1: Color, c2: Color) {
        const hx = 0, hy = 30, big = realm >= 8 ? 1.2 : 1;
        // quầng
        for (let i = 3; i >= 1; i--) {
            g.fillColor = this.c(c2, 22 * i);
            g.circle(hx, hy, (16 + i * 7) * big);
            g.fill();
        }
        // tia dài / ngắn xen kẽ xoay chậm
        g.lineWidth = 2.5;
        g.strokeColor = this.c(c2, 220);
        for (let i = 0; i < 16; i++) {
            const a = i * TAU / 16 + t * 0.35;
            const r0 = 20 * big, r1 = (i % 2 ? 30 : 42) * big * (0.95 + 0.05 * Math.sin(t * 3 + i));
            g.moveTo(hx + Math.cos(a) * r0, hy + Math.sin(a) * r0);
            g.lineTo(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1);
        }
        g.stroke();
        g.lineWidth = 3;
        g.strokeColor = this.c(c1, 230);
        g.circle(hx, hy, 18 * big);
        g.stroke();
    }

    /** toà sen 2 tầng cánh nở dưới chân */
    private lotus(g: Graphics, t: number, c1: Color, c2: Color) {
        const breathe = 1 + 0.04 * Math.sin(t * 2);
        const layers = [{ n: 10, R: 46, len: 22, col: c1, a: 170, rot: t * 0.15 }, { n: 8, R: 30, len: 18, col: c2, a: 220, rot: -t * 0.2 }];
        for (const L of layers) {
            for (let i = 0; i < L.n; i++) {
                const a = L.rot + i * TAU / L.n;
                const ux = Math.cos(a), uy = Math.sin(a) * 0.42;
                const bx = ux * L.R * 0.55 * breathe, by = FOOT + uy * L.R * 0.55 * breathe;
                const tx = ux * (L.R + L.len) * breathe, ty = FOOT + uy * (L.R + L.len) * breathe + 6; // mũi cánh hơi vểnh lên
                const px = -uy / 0.42 * 9, py = ux * 0.42 * 9;
                g.fillColor = this.c(L.col, L.a);
                g.moveTo(bx, by);
                g.quadraticCurveTo(bx + (tx - bx) * 0.5 + px, by + (ty - by) * 0.5 + py, tx, ty);
                g.quadraticCurveTo(bx + (tx - bx) * 0.5 - px, by + (ty - by) * 0.5 - py, bx, by);
                g.fill();
            }
        }
        g.fillColor = this.c(c2, 140);
        g.ellipse(0, FOOT, 22, 22 * 0.42);
        g.fill();
    }

    private updateMotes(g: Graphics, dt: number, realm: number, c1: Color, c2: Color) {
        // Luyện Khí: linh khí là biểu hiện chính nên dày; Hoá Thần: hạt lửa; còn lại thưa nhẹ
        const rate = realm === 0 ? 34 : realm === 4 ? 40 : 8;
        const flame = realm === 4;
        this.acc += dt * rate;
        while (this.acc >= 1) {
            this.acc -= 1;
            const life = 0.8 + Math.random() * 0.7;
            this.motes.push({
                x: (Math.random() - 0.5) * (realm === 0 ? 56 : 40), y: -22 + Math.random() * 30,
                vx: (Math.random() - 0.5) * 8,
                vy: 20 + Math.random() * 30 + (flame ? 25 : 0),
                life, max: life,
                size: 1.2 + Math.random() * 1.4 + (flame ? 1.2 : 0),
                alt: Math.random() < 0.4, flame,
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
            if (m.flame) {
                const s = m.size * (0.5 + k * 0.7);
                g.moveTo(m.x - s, m.y); g.lineTo(m.x, m.y + s * 2.4); g.lineTo(m.x + s, m.y); g.close();
                g.fill();
                g.circle(m.x, m.y, s);
            } else {
                g.circle(m.x, m.y, m.size * (0.5 + 0.5 * k));
            }
            g.fill();
        }
    }

    /** kim đan: viên lớn có vệt sáng; nửa vòng phía trước vẽ đè lên người */
    private goldenCores(g: Graphics, fg: Graphics, t: number, c1: Color, c2: Color) {
        const n = 3, size = 1.15;
        // vệt sáng của viên đầu tiên
        const a0 = t * 2.2;
        this.trail.unshift(Math.cos(a0) * 32, 8 + Math.sin(a0) * 13);
        if (this.trail.length > 28) this.trail.length = 28;
        for (let i = 0; i < n; i++) {
            const a = a0 + i * TAU / n;
            const x = Math.cos(a) * 32, y = 8 + Math.sin(a) * 13;
            const gr = Math.sin(a) < 0 ? fg : g; // nửa dưới quỹ đạo = trước người
            if (i === 0) {
                for (let j = 2; j < this.trail.length; j += 2) {
                    const k = 1 - j / this.trail.length;
                    g.fillColor = this.c(c1, 120 * k);
                    g.circle(this.trail[j], this.trail[j + 1], 4.5 * k * size);
                    g.fill();
                }
            }
            gr.fillColor = this.c(c1, 80);
            gr.circle(x, y, 9 * size); gr.fill();
            gr.fillColor = this.c(c1, 220);
            gr.circle(x, y, 5 * size); gr.fill();
            gr.fillColor = this.c(c2, 255);
            gr.circle(x - 1.2, y + 1.2, 2.2 * size); gr.fill();
        }
    }

    private updatePetals(fg: Graphics, dt: number, c2: Color) {
        this.petalT -= dt;
        if (this.petalT <= 0) {
            this.petalT = 0.18;
            const life = 1.6 + Math.random() * 0.8;
            const top = this.compact ? 50 : 80;
            this.petals.push({ x: (Math.random() - 0.5) * 120, y: top + Math.random() * 30, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 20, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 4, life, max: life });
        }
        for (let i = this.petals.length - 1; i >= 0; i--) {
            const p = this.petals[i];
            p.life -= dt;
            if (p.life <= 0) { this.petals.splice(i, 1); continue; }
            p.x += (p.vx + Math.sin(p.life * 3) * 15) * dt;
            p.y += p.vy * dt;
            p.rot += p.spin * dt;
            const k = p.life / p.max;
            const ux = Math.cos(p.rot) * 4, uy = Math.sin(p.rot) * 4;
            fg.fillColor = this.c(c2, 220 * Math.min(1, k * 2));
            fg.moveTo(p.x - ux, p.y - uy);
            fg.quadraticCurveTo(p.x - uy * 0.6, p.y + ux * 0.6, p.x + ux, p.y + uy);
            fg.quadraticCurveTo(p.x + uy * 0.6, p.y - ux * 0.6, p.x - ux, p.y - uy);
            fg.fill();
        }
    }

    /** mây kiếp xoáy trên đầu, chốc chốc giáng sét thẳng xuống người; lôi điện quấn thân */
    private storm(fg: Graphics, dt: number, t: number, c1: Color, c2: Color) {
        const cy = this.compact ? 72 : 112;
        // mây kiếp: nhiều cụm xám tối xoay quanh, loé sáng khi có sét
        const flash = this.flashT > 0 ? this.flashT / 0.25 : 0;
        for (let i = 0; i < 9; i++) {
            const a = t * 0.4 + i * TAU / 9;
            const x = Math.cos(a) * 44, y = cy + Math.sin(a) * 9;
            const r = 20 + 6 * Math.sin(t * 1.3 + i * 1.7);
            this.tmp.set(40 + 150 * flash, 42 + 150 * flash, 60 + 140 * flash, 175);
            fg.fillColor = this.tmp;
            fg.circle(x, y, r);
            fg.fill();
        }
        this.tmp.set(25, 25, 40, 200);
        fg.fillColor = this.tmp;
        fg.ellipse(0, cy - 4, 40, 14);
        fg.fill();
        // tia chớp nhỏ trong mây
        if (Math.random() < dt * 6) this.addBolt(-30 + Math.random() * 60, cy, -30 + Math.random() * 60, cy - 6, 3, false);
        // sét giáng xuống người
        this.strikeT -= dt;
        if (this.strikeT <= 0) {
            this.strikeT = 1.4 + Math.random() * 1.2;
            this.addBolt((Math.random() - 0.5) * 30, cy - 10, 0, 18, 7, true);
            this.flashT = 0.25;
        }
        if (this.flashT > 0) {
            this.flashT -= dt;
            const k = Math.max(0, this.flashT / 0.25);
            fg.fillColor = this.c(c2, 120 * k);
            fg.circle(0, 6, 34 + (1 - k) * 30);
            fg.fill();
            fg.lineWidth = 3;
            fg.strokeColor = this.c(c2, 220 * k);
            fg.ellipse(0, FOOT, 30 + (1 - k) * 70, (30 + (1 - k) * 70) * 0.42);
            fg.stroke();
        }
        // lôi quấn thân
        this.boltT -= dt;
        if (this.boltT <= 0) {
            this.boltT = 0.1 + Math.random() * 0.12;
            const a = Math.random() * TAU;
            this.addBolt(Math.cos(a) * 12, 4 + Math.sin(a) * 12, Math.cos(a) * 40, 4 + Math.sin(a) * 34, 4, false);
        }
        for (let i = this.bolts.length - 1; i >= 0; i--) {
            const b = this.bolts[i];
            b.life -= dt;
            if (b.life <= 0) { this.bolts.splice(i, 1); continue; }
            const k = b.life / b.max;
            fg.lineWidth = b.big ? 5 : 2;
            fg.strokeColor = this.c(b.big ? c1 : c2, 255 * k);
            fg.moveTo(b.pts[0], b.pts[1]);
            for (let j = 2; j < b.pts.length; j += 2) fg.lineTo(b.pts[j], b.pts[j + 1]);
            fg.stroke();
            if (b.big) {
                fg.lineWidth = 2;
                fg.strokeColor = this.c(c2, 255 * k);
                fg.moveTo(b.pts[0], b.pts[1]);
                for (let j = 2; j < b.pts.length; j += 2) fg.lineTo(b.pts[j], b.pts[j + 1]);
                fg.stroke();
            }
        }
    }

    private addBolt(x0: number, y0: number, x1: number, y1: number, segs: number, big: boolean) {
        const pts: number[] = [x0, y0];
        const len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
        for (let i = 1; i < segs; i++) {
            const k = i / segs;
            pts.push(x0 + (x1 - x0) * k + (Math.random() - 0.5) * len * 0.25, y0 + (y1 - y0) * k + (Math.random() - 0.5) * len * 0.08);
        }
        pts.push(x1, y1);
        const life = big ? 0.22 : 0.13;
        this.bolts.push({ pts, life, max: life, big });
    }

    clear() {
        this.motes.length = 0;
        this.bolts.length = 0;
        this.ripples.length = 0;
        this.petals.length = 0;
        this.trail.length = 0;
        this.g.clear();
        this.fg.clear();
    }
}
