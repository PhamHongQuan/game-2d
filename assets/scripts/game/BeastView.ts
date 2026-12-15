import { Node, Graphics, Sprite, Color } from 'cc';
import { mkNode, mkGfx, hex } from '../core/UI';
import { Sprites } from './Sprites';
import type { BeastDef } from '../data/Beasts';

/**
 * hình linh thú chuyển động theo thời gian: thẻ trang chủ, màn chen hình Tuyệt Kỹ.
 * long: quấn quanh nhân vật, đặt node trùng tâm nhân vật. front: lớp thân đi phía trước người,
 * người gọi chuyển nó lên trên hình nhân vật; nó tự chép vị trí và cỡ của node mỗi khung.
 */
export interface BeastView {
    node: Node; front: Node | null; long: boolean; setTime(t: number): void;
    /** Tuyệt Kỹ: chọn ngẫu nhiên một đường bay qua màn hình w×h, bay hết trong dur giây; node đặt ở tâm màn hình */
    fly?(w: number, h: number, dur: number): void;
}

/**
 * dải khung `beast_<id>_0..n`, 12 khung mỗi giây. Tuyệt Kỹ: lao vào, đứng gầm chậm như slow motion, rồi vồ ra.
 * Dải 12 khung vẽ theo nhịp 0..3 đi rình, 4..8 chồm lên gầm, 9..11 hạ xuống, xem art/BEASTS.md
 */
class StripView implements BeastView {
    long = false;
    front: Node | null = null;
    node: Node;
    private sp: Sprite;
    /** Tuyệt Kỹ: nửa bề ngang, nửa bề cao màn hình, thời lượng; null là đứng lặp tại chỗ */
    private scr: number[] | null = null;
    constructor(parent: Node, private frames: string[], size: number) {
        this.node = mkNode('Beast', parent);
        this.sp = Sprites.make(this.node, frames[0], size, size, 0, 0);
    }
    fly(w: number, h: number, dur: number) { this.scr = [w / 2, h / 2, dur]; }
    setTime(t: number) {
        const F = this.frames, n = F.length;
        if (!this.scr) { Sprites.set(this.sp, F[Math.floor(t * 12) % n]); return; }
        const [W, H, dur] = this.scr, tau = Math.min(1, t / dur), node = this.sp.node;
        let x: number, y: number, f: number, s = 1.4;
        if (tau < 0.3) {
            // lao vào từ góc dưới trái, phanh dần, chạy vòng khung đi rình
            const e = 1 - Math.pow(1 - tau / 0.3, 3);
            x = -1.5 * W + 1.05 * W * e; y = -0.45 * H + 0.4 * H * e;
            f = Math.floor(t * 14) % 4;
        } else if (tau < 0.75) {
            // gầm: lên tới khung gầm nhanh rồi giữ lâu, nhích tới chậm, phình nhẹ lúc gầm
            const p = (tau - 0.3) / 0.45, e = 1 - Math.pow(1 - p, 3);
            x = -0.45 * W + 0.06 * W * p; y = -0.05 * H;
            f = 4 + Math.min(4, Math.floor(e * 5));
            s *= 1 + 0.08 * Math.sin(Math.PI * Math.min(1, p * 1.4));
        } else {
            // vồ ra: bật chéo lên phải, nhanh dần
            const p = (tau - 0.75) / 0.25, e = p * p;
            x = -0.39 * W + 1.9 * W * e; y = -0.05 * H + 0.9 * H * e;
            f = 9 + Math.min(2, Math.floor(p * 3));
        }
        node.setPosition(x, y);
        node.setScale(s, s, 1);
        Sprites.set(this.sp, F[Math.min(n - 1, f)]);
    }
}

const SEGS = 40, GAP = 0.2, SPEED = 1.3, LEGS = [8, 24];
const INK = hex('#1a1423'), BELLY = hex('#f2cc62'), HORN = hex('#e8c060'), EYE = hex('#fff4c2');
const DIM_TINT = new Color(170, 170, 185, 255);

/**
 * Đường bay Tuyệt Kỹ: điểm mốc x, y theo nửa màn hình, -1 mép trái hoặc dưới, 1 mép phải hoặc trên; z độ sâu, âm là xa, dương là sát mặt.
 * Điểm đầu và cuối nằm ngoài màn hình. Thêm kiểu bay chỉ cần thêm một dòng.
 */
const ROUTES: number[][][] = [
    // vút chữ S qua màn hình, lúc xa lúc gần
    [[-1.5, -0.9, 0], [-0.6, 0.55, -0.7], [0, -0.1, 0.6], [0.55, -0.55, 0.9], [0.9, 0.4, -0.2], [1.6, 0.9, -0.6]],
    // vào từ trái, lộn một vòng lớn giữa màn hình rồi phóng sang phải
    [[-1.6, -0.3, 0], [-0.5, -0.45, 0.6], [0.3, -0.2, 0.8], [0.45, 0.45, 0], [-0.15, 0.7, -0.8], [-0.5, 0.1, -0.5], [0, -0.5, 0.7], [1.6, -0.2, 0.3]],
    // từ xa góc trên phải lượn vòng rồi lao thẳng vào mặt
    [[1.3, 0.9, -1], [0.5, 0.65, -0.9], [-0.45, 0.35, -0.5], [-0.35, -0.2, 0.4], [0.15, -0.45, 1.6], [0.6, -1.4, 2.4]],
    // trồi lên từ đáy, uốn lượn vút lên trời
    [[-0.2, -1.6, 0], [0.5, -0.7, 0.8], [-0.45, -0.1, -0.7], [0.4, 0.4, 0.8], [-0.2, 0.9, -0.4], [0.1, 1.7, 0.2]],
];

/**
 * Thanh Long ghép đốt quấn quanh người: các đốt nằm trên một vòng nằm nghiêng quanh nhân vật, lệch pha nên thân bám theo đầu.
 * Thân dài hơn một vòng, lên xuống chậm theo hình xoắn. Đốt ở nửa trước vòng, z > 0, nằm ở lớp front và che nhân vật;
 * nửa sau nằm ở node, dưới nhân vật, nhỏ và tối hơn cho có chiều sâu.
 * Có ảnh `dragon_head/body/tail/claw` thì ghép ảnh, thiếu thì vẽ bằng code.
 */
class SegDragon implements BeastView {
    long = true;
    node: Node;
    front: Node;
    private A: number; private E: number; private V: number; private th: number;
    private px: number[] = []; private py: number[] = []; private pz: number[] = [];
    /** hướng từng đốt về phía đầu, trên màn hình */
    private dx: number[] = []; private dy: number[] = [];
    /** 1: bụng phía dưới khi bay sang phải, -1: bay sang trái, giữa chừng là đang xoắn */
    private roll: number[] = new Array(SEGS).fill(1);
    /** phần chiều ngang của hướng về đầu trong không gian: 1 bay sang phải, -1 sang trái, 0 đang lao vào hoặc ra theo chiều sâu */
    private fore: number[] = [];
    /** góc xoay và hệ số cỡ ngang, dọc của từng đốt ảnh, chưa nhân chiều sâu; sx âm là quay sang trái */
    private ang: number[] = []; private sx: number[] = []; private sy: number[] = [];
    /** Tuyệt Kỹ: mẫu dày đặc trên đường bay, mỗi mẫu x, y, z, quãng đường từ đầu; null là bay vòng quanh người */
    private route: number[][] | null = null;
    private flyDur = 1; private flySp = 1; private zPx = 1;
    /** hệ số cỡ: Tuyệt Kỹ phóng to cho rồng chiếm màn hình */
    private big = 1;
    private segs: Sprite[] = [];
    private legs: Sprite[] = [];
    /** khớp tròn giữa hai đốt, lấp chỗ hở khi đốt co ngắn; ảnh `dragon_joint`, chưa có thì vẽ tròn vào jb/jf */
    private joints: Sprite[] = [];
    private jb: Graphics | null = null;
    private jf: Graphics | null = null;
    private gb: Graphics | null = null;
    private gf: Graphics | null = null;
    private dark: Color;
    private dim: Color;

    constructor(parent: Node, size: number, private col: Color) {
        this.node = mkNode('Dragon', parent);
        this.front = mkNode('DragonFront', parent);
        this.A = size * 0.46; this.E = size * 0.12; this.V = size * 0.22; this.th = size * 0.055;
        this.dark = new Color(col.r * 0.45, col.g * 0.45, col.b * 0.45, 255);
        this.dim = new Color(col.r * 0.7, col.g * 0.7, col.b * 0.7, 255);
        if (Sprites.has('dragon_head') && Sprites.has('dragon_body')) {
            const tail = Sprites.has('dragon_tail') ? 'dragon_tail' : 'dragon_body', claw = Sprites.has('dragon_claw');
            // khớp dựng trước nên nằm dưới đốt thân
            if (Sprites.has('dragon_joint')) for (let i = 0; i < SEGS - 1; i++) this.joints.push(Sprites.make(this.node, 'dragon_joint', 1, 1));
            else { this.jb = mkGfx('JointBack', this.node); this.jf = mkGfx('JointFront', this.front); }
            for (let i = SEGS - 1; i >= 0; i--) {
                if (claw && LEGS.indexOf(i) >= 0) this.legs.unshift(Sprites.make(this.node, 'dragon_claw', this.th * 2.4, this.th * 2.4));
                const k = this.taper(i), name = i === 0 ? 'dragon_head' : i === SEGS - 1 ? tail : 'dragon_body';
                // ảnh thân là thanh ngang mảnh giữa ô vuông: phóng to cho dày bằng cổ của ảnh đầu
                const s = i === 0 ? this.th * 5 : i === SEGS - 1 ? this.th * 8 * k : this.th * 5 * k;
                this.segs[i] = Sprites.make(this.node, name, s, s);
            }
        } else {
            this.gb = mkGfx('DragonBack', this.node);
            this.gf = mkGfx('DragonFrontG', this.front);
        }
    }

    private taper(i: number): number { return 1 - 0.6 * i / (SEGS - 1); }
    /** gần thì to, xa thì nhỏ */
    private depth(i: number): number { return (1 + 0.22 * this.pz[i]) * this.big; }

    fly(w: number, h: number, dur: number) {
        const K = ROUTES[Math.floor(Math.random() * ROUTES.length)].map(p => [p[0] * w / 2, p[1] * h / 2, p[2]]);
        // Catmull-Rom qua các điểm mốc, lấy mẫu dày rồi tính quãng đường để thân bám đều theo vệt đầu
        const out: number[][] = [], at = (i: number) => K[Math.max(0, Math.min(K.length - 1, i))];
        this.zPx = w * 0.12;
        for (let k = 0; k < K.length - 1; k++) {
            const p0 = at(k - 1), p1 = at(k), p2 = at(k + 1), p3 = at(k + 2);
            for (let j = 0; j < 24; j++) {
                const u = j / 24, u2 = u * u, u3 = u2 * u;
                out.push([0, 1, 2].map(c => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * u
                    + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * u3)));
            }
        }
        out.push(K[K.length - 1].slice());
        let d = 0;
        out.forEach((p, i) => {
            if (i) { const q = out[i - 1]; d += Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] - q[2]) * this.zPx); }
            p.push(d);
        });
        this.route = out; this.flyDur = dur; this.flySp = w * 0.85 / SEGS; this.big = 1.6;
    }

    setTime(t: number) {
        if (this.route) this.flyPath(t);
        else this.loopPath(t);
        for (let i = 0; i < SEGS; i++) this.roll[i] = Math.max(-1, Math.min(1, this.dx[i] * 2.5));
        this.front.setPosition(this.node.position);
        this.front.setScale(this.node.scale);
        if (this.gb) this.draw(t);
        else this.place(t);
    }

    /**
     * Tuyệt Kỹ: đầu chạy dọc đường bay đều tốc, mỗi đốt ở lùi sau một quãng cố định nên thân bám đúng vệt đầu.
     * Ảnh xoay theo hướng trên màn hình, co ngắn khi lao vào hoặc ra theo chiều sâu.
     */
    private flyPath(t: number) {
        const R = this.route!, n = R.length, len = R[n - 1][3], sp = this.flySp;
        // slow motion: vào nhanh, giữa cảnh chậm còn khoảng 1/5, rồi vụt đi; tốc độ là 1 + 0,82·cos 2πτ.
        // Chỉ đi 3/4 đường, phần còn lại màn chen hình đã mờ đi
        const tau = Math.min(1, t / this.flyDur), p = tau + 0.13 * Math.sin(2 * Math.PI * tau);
        const s0 = sp * SEGS * 0.15 + p * len * 0.75;
        let k = 1;
        for (let i = 0; i < SEGS; i++) {
            const d = s0 - i * sp;
            // ngoài hai đầu đường bay thì kéo thẳng theo hướng ở mép
            const lo = d <= 0 ? 0 : d >= len ? n - 2 : -1;
            if (lo < 0) { while (k < n - 1 && R[k][3] < d) k++; while (k > 1 && R[k - 1][3] > d) k--; }
            const a = lo < 0 ? R[k - 1] : R[lo], b = lo < 0 ? R[k] : R[lo + 1], seg = (b[3] - a[3]) || 1, f = (d - a[3]) / seg;
            this.px[i] = a[0] + (b[0] - a[0]) * f;
            this.py[i] = a[1] + (b[1] - a[1]) * f;
            this.pz[i] = a[2] + (b[2] - a[2]) * f;
            const tx = b[0] - a[0], ty = b[1] - a[1], tz = (b[2] - a[2]) * this.zPx, l = Math.hypot(tx, ty) || 1;
            this.dx[i] = tx / l; this.dy[i] = ty / l;
            this.ang[i] = Math.atan2(ty, tx) * 57.3;
            this.sx[i] = Math.max(0.3, l / Math.hypot(l, tz));
            const r = Math.max(-1, Math.min(1, this.dx[i] * 2.5));
            this.sy[i] = r >= 0 ? Math.max(0.3, r) : Math.min(-0.3, r);
        }
    }

    /** bay vòng quanh người: thẻ trang chủ */
    private loopPath(t: number) {
        const A = this.A, E = this.E, V = this.V, th = this.th, P = this.px, Q = this.py, Z = this.pz;
        for (let i = 0; i < SEGS; i++) {
            const s = t * SPEED - i * GAP;
            Z[i] = Math.sin(s);
            const k = 0.4 * V * Math.cos(0.4 * s) / A;
            this.fore[i] = -Math.sin(s) / Math.sqrt(1 + k * k);
            // tiếp tuyến trên màn hình, để gợn sóng vuông góc với thân
            let tx = -A * Math.sin(s), ty = -E * Math.cos(s) + 0.4 * V * Math.cos(0.4 * s);
            const l = Math.hypot(tx, ty) || 1;
            tx /= l; ty /= l;
            const rip = th * 0.8 * Math.sin(i * 0.5 - t * 6) * Math.min(1, i / 8);
            // vòng nghiêng: nửa trước thấp hơn nửa sau, cộng nhấp nhô chậm dọc thân thành hình xoắn
            P[i] = A * Math.cos(s) - ty * rip;
            Q[i] = -E * Z[i] + V * Math.sin(0.4 * s) + tx * rip;
            if (i === 0) {
                // đầu: hướng theo đường bay, gật nhẹ, không theo đốt kế bên nên không giật
                const nod = 0.18 * Math.sin(t * 2.4), c = Math.cos(nod), sn = Math.sin(nod);
                this.dx[0] = tx * c - ty * sn; this.dy[0] = tx * sn + ty * c;
            }
        }
        for (let i = 1; i < SEGS; i++) {
            const a = i - 1, b = Math.min(SEGS - 1, i + 1);
            const ddx = P[a] - P[b], ddy = Q[a] - Q[b], l = Math.hypot(ddx, ddy) || 1;
            this.dx[i] = ddx / l; this.dy[i] = ddy / l;
        }
        // ảnh: luôn nằm ngang, bụng dưới; đi vào chiều sâu thì co ngắn rồi lật mặt, không xoay theo hướng trên màn hình
        // vì ở hai bên vòng hướng đó gần như thẳng đứng làm thân quay như chong chóng. Chỉ nghiêng theo độ lên xuống thật của thân
        const arc = A * GAP;
        for (let i = 0; i < SEGS; i++) {
            const f = this.fore[i], sg = f >= 0 ? 1 : -1, a = Math.max(0, i - 1), b = Math.min(SEGS - 1, i + 1);
            const ry = Q[a] + E * Z[a] - Q[b] - E * Z[b];
            this.ang[i] = Math.atan2(ry * sg, arc * (b - a)) * 57.3 + (i === 0 ? 10 * Math.sin(t * 2.4) : 0);
            // co ngắn tối đa còn 0,3 để lúc quay đầu vẫn thấy hình
            this.sx[i] = sg * Math.max(0.3, Math.abs(f));
            this.sy[i] = 1;
        }
    }

    /** ghép ảnh: đốt chuyển giữa lớp sau và lớp trước theo z, góc và cỡ lấy từ đường bay */
    private place(t: number) {
        let moved = false;
        const put = (n: Node, i: number) => {
            const lay = this.pz[i] > 0 ? this.front : this.node;
            if (n.parent !== lay) { n.setParent(lay); moved = true; }
        };
        for (let i = 0; i < SEGS; i++) {
            const n = this.segs[i].node, d = this.depth(i), sx = this.sx[i] * d;
            put(n, i);
            n.setPosition(this.px[i], this.py[i]);
            n.angle = this.ang[i];
            // ảnh đuôi vẽ chóp quay sang phải, lật ngang để chóp chĩa ra xa đầu
            n.setScale(i === SEGS - 1 ? -sx : sx, this.sy[i] * d, 1);
            this.segs[i].color = this.pz[i] > 0 ? Color.WHITE : DIM_TINT;
        }
        this.legs.forEach((sp, k) => {
            const i = LEGS[k], d = this.depth(i), sg = this.sx[i] >= 0 ? 1 : -1;
            // treo phía bụng: xoay (0, -1) theo góc đốt
            const o = this.th * 0.9 * d * this.sy[i], a = this.ang[i] / 57.3;
            put(sp.node, i);
            sp.node.setPosition(this.px[i] + o * Math.sin(a), this.py[i] - o * Math.cos(a));
            sp.node.angle = this.ang[i] + 20 * sg * Math.sin(t * 8 + i);
            sp.node.setScale(this.sx[i] * d, this.sy[i] * d, 1);
        });
        this.placeJoints(put);
        // đổi lớp thì xếp lại: chân dưới cùng, rồi khớp, rồi thân từ đuôi lên, đầu trên cùng
        if (moved) {
            for (const sp of this.legs) sp.node.setSiblingIndex(sp.node.parent!.children.length - 1);
            for (const sp of this.joints) sp.node.setSiblingIndex(sp.node.parent!.children.length - 1);
            for (let i = SEGS - 1; i >= 0; i--) { const n = this.segs[i].node; n.setSiblingIndex(n.parent!.children.length - 1); }
        }
    }

    /** khớp ở giữa hai đốt liền nhau, cỡ bằng bề dày thân; không xoay vì nhìn từ góc nào khớp cũng tròn */
    private placeJoints(put: (n: Node, i: number) => void) {
        const jg = [this.jb, this.jf];
        for (const g of jg) if (g) g.clear();
        for (let i = 0; i < SEGS - 1; i++) {
            const x = (this.px[i] + this.px[i + 1]) / 2, y = (this.py[i] + this.py[i + 1]) / 2;
            const D = this.th * 1.9 * this.taper(i) * this.depth(i), fr = this.pz[i] + this.pz[i + 1] > 0;
            const sp = this.joints[i];
            if (sp) {
                put(sp.node, i);
                sp.node.setPosition(x, y);
                sp.node.setScale(D, D, 1);
                sp.color = fr ? Color.WHITE : DIM_TINT;
                continue;
            }
            const g = fr ? this.jf! : this.jb!, R = D / 2;
            g.fillColor = INK;
            g.circle(x, y, R + 1.5); g.fill();
            g.fillColor = fr ? this.dark : this.dim;
            g.circle(x, y, R); g.fill();
            g.fillColor = BELLY;
            g.circle(x, y - R * 0.45, R * 0.45); g.fill();
        }
    }

    /** chưa có ảnh: mỗi lớp vẽ phần thân của nó */
    private draw(t: number) {
        for (const g of [this.gb!, this.gf!]) {
            g.clear();
            g.lineCap = Graphics.LineCap.ROUND;
            g.lineJoin = Graphics.LineJoin.ROUND;
        }
        this.drawLayer(this.gb!, false, t);
        this.drawLayer(this.gf!, true, t);
    }

    /** ống liền viền mực, sọc bụng, vây lưng, chân, đầu; chỉ những phần thuộc lớp này */
    private drawLayer(g: Graphics, front: boolean, t: number) {
        const th = this.th, P = this.px, Q = this.py, Z = this.pz, R0 = this.roll;
        const on = (i: number) => (Z[i] > 0) === front;
        const segOn = (i: number) => (Z[i] + Z[i + 1] > 0) === front;
        const r = (i: number) => th * this.taper(i) * this.depth(i);
        // phía bụng của đốt i: pháp tuyến nhân roll
        const bx = (i: number) => this.dy[i] * R0[i], by = (i: number) => -this.dx[i] * R0[i];
        const body = front ? this.col : this.dim;
        const tube = (X: number[], Y: number[], w: (i: number) => number, col: Color, from = 0) => {
            g.strokeColor = col;
            for (let i = from; i < SEGS - 1; i++) {
                if (!segOn(i)) continue;
                g.lineWidth = w(i);
                g.moveTo(X[i], Y[i]); g.lineTo(X[i + 1], Y[i + 1]);
                g.stroke();
            }
        };
        // vây lưng vẽ trước để thân che gốc
        g.fillColor = HORN;
        for (let i = 2; i < SEGS - 2; i += 2) {
            if (!on(i)) continue;
            const k = r(i), ux = this.dx[i], uy = this.dy[i];
            g.moveTo(P[i] - bx(i) * k * 0.7 + ux * k * 0.5, Q[i] - by(i) * k * 0.7 + uy * k * 0.5);
            g.lineTo(P[i] - bx(i) * k * 1.8 - ux * k * 0.9, Q[i] - by(i) * k * 1.8 - uy * k * 0.9);
            g.lineTo(P[i] - bx(i) * k * 0.7 - ux * k * 0.9, Q[i] - by(i) * k * 0.7 - uy * k * 0.9);
            g.close(); g.fill();
        }
        // chân: vạch xuống phía bụng, ba móng
        g.lineWidth = Math.max(2, th * 0.35);
        g.strokeColor = this.dark;
        for (const i of LEGS) {
            if (!on(i)) continue;
            const sw = Math.sin(t * 8 + i) * 0.5, ex = bx(i) + this.dx[i] * sw, ey = by(i) + this.dy[i] * sw;
            const fx = P[i] + ex * th * 1.9, fy = Q[i] + ey * th * 1.9;
            g.moveTo(P[i], Q[i]); g.lineTo(fx, fy);
            for (const c of [-0.6, 0, 0.6]) { g.moveTo(fx, fy); g.lineTo(fx + (this.dx[i] + bx(i) * c) * th * 0.6, fy + (this.dy[i] + by(i) * c) * th * 0.6); }
            g.stroke();
        }
        tube(P, Q, i => r(i) * 2 + 4, INK);
        tube(P, Q, i => r(i) * 2, body);
        const BX: number[] = [], BY: number[] = [];
        for (let i = 0; i < SEGS; i++) { BX[i] = P[i] + bx(i) * r(i) * 0.5; BY[i] = Q[i] + by(i) * r(i) * 0.5; }
        tube(BX, BY, i => r(i) * 0.7 * Math.abs(R0[i]), BELLY, 1);
        if (on(0)) this.drawHead(g, t, body);
    }

    /** đầu: sọ to phía sau, mõm thon ra trước, hàm dưới lệch về phía bụng, sừng và râu */
    private drawHead(g: Graphics, t: number, body: Color) {
        const th = this.th, hx = this.px[0], hy = this.py[0], ux = this.dx[0], uy = this.dy[0], rl = this.roll[0];
        const vx = -uy * rl, vy = ux * rl, R = th * 1.5 * this.depth(0);
        g.lineWidth = Math.max(2, th * 0.3);
        g.strokeColor = HORN;
        for (const k of [0.5, 0.9]) {
            g.moveTo(hx + vx * R * 0.5, hy + vy * R * 0.5);
            g.lineTo(hx - ux * R * 1.6 + vx * R * (1.2 + k), hy - uy * R * 1.6 + vy * R * (1.2 + k));
        }
        g.stroke();
        const seg = (x0: number, y0: number, x1: number, y1: number, w: number, c: Color) => {
            g.lineWidth = w; g.strokeColor = c; g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        };
        const sx = hx - ux * R * 0.5, sy = hy - uy * R * 0.5, nx = hx + ux * R * 1.5, ny = hy + uy * R * 1.5;
        const jx = hx + ux * R * 1.1 - vx * R * 0.45, jy = hy + uy * R * 1.1 - vy * R * 0.45;
        for (const [o, c] of [[4, INK], [0, body]] as [number, Color][]) {
            seg(sx, sy, hx, hy, R * 2 + o, c);
            seg(hx, hy, nx, ny, R * 1.1 + o, c);
            seg(hx, hy, jx, jy, R * 0.7 + o, o ? INK : this.dark);
        }
        g.fillColor = EYE;
        g.circle(hx + ux * R * 0.15 + vx * R * 0.45, hy + uy * R * 0.15 + vy * R * 0.45, R * 0.24); g.fill();
        g.fillColor = INK;
        g.circle(hx + ux * R * 0.22 + vx * R * 0.45, hy + uy * R * 0.22 + vy * R * 0.45, R * 0.1); g.fill();
        g.lineWidth = Math.max(1.5, th * 0.15);
        g.strokeColor = EYE;
        for (const sd of [-1, 1]) {
            const mx = hx + ux * R * 1.6, my = hy + uy * R * 1.6;
            g.moveTo(mx, my);
            for (let k = 1; k <= 4; k++) {
                const w = Math.sin(t * 6 + k + sd) * R * 0.3;
                g.lineTo(mx - ux * R * 0.8 * k + vx * (sd * R * 0.3 + w), my - uy * R * 0.8 * k + vy * (sd * R * 0.3 + w));
            }
        }
        g.stroke();
    }
}

/** hình linh thú cỡ size; null nếu chưa có hình nào để hiện (người gọi tự vẽ tạm) */
export function beastView(parent: Node, B: BeastDef, size: number): BeastView | null {
    if (B.id === 'thanh_long') return new SegDragon(parent, size, hex(B.color));
    const fr = Sprites.strip('beast_' + B.id);
    return fr ? new StripView(parent, fr, size) : null;
}

/** khung tĩnh làm icon cửa hàng, null nếu chưa có */
export function beastIcon(B: BeastDef): string | null {
    if (B.id === 'thanh_long' && Sprites.has('dragon_head')) return 'dragon_head';
    const fr = Sprites.strip('beast_' + B.id);
    if (fr) return fr[0];
    return Sprites.has('beast_' + B.id) ? 'beast_' + B.id : null;
}
