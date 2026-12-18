import { Graphics, _decorator } from 'cc';

/** cạnh 1 pixel của hình UI vẽ bằng code: đường cong, đường chéo thành bậc thang cho khớp sprite pixel */
export const UI_PX = 3;
const TAU = Math.PI * 2;
const snap = (v: number) => Math.round(v / UI_PX) * UI_PX;

/** lệnh vẽ ghi lại khi nét dày: M moveTo, L lineTo, C close, E elip, A cung, R khung bo góc */
type Op = { k: 'M', x: number, y: number } | { k: 'L', x: number, y: number } | { k: 'C' }
    | { k: 'E', cx: number, cy: number, rx: number, ry: number }
    | { k: 'A', cx: number, cy: number, r: number, a0: number, da: number }
    | { k: 'R', x: number, y: number, w: number, h: number, r: number };

/** điểm trên cung elip, cách nhau khoảng 1 ô */
function arcPts(cx: number, cy: number, rx: number, ry: number, a0: number, da: number): number[] {
    const n = Math.max(2, Math.ceil(Math.abs(da) * Math.max(rx, ry) / UI_PX)), out: number[] = [];
    for (let i = 0; i <= n; i++) {
        const a = a0 + da * i / n;
        out.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    }
    return out;
}

function rrPts(x: number, y: number, w: number, h: number, r: number): number[] {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    const Q = Math.PI / 2;
    return [
        ...arcPts(x + w - r, y + r, r, r, -Q, Q), ...arcPts(x + w - r, y + h - r, r, r, 0, Q),
        ...arcPts(x + r, y + h - r, r, r, Q, Q), ...arcPts(x + r, y + r, r, r, Math.PI, Q),
    ];
}

/** đảo thứ tự cặp điểm */
function rev(p: number[]): number[] {
    const out: number[] = [];
    for (let i = p.length - 2; i >= 0; i -= 2) out.push(p[i], p[i + 1]);
    return out;
}

/**
 * Graphics cho UI: mọi đường cong, đường chéo vẽ thành bậc thang theo lưới UI_PX.
 * Nét dày hơn 2 ô không giao cho engine (góc vuông của bậc thang thành gai nhọn): ghi lệnh lại,
 * tới stroke thì dựng thành dải tô kín có mép bậc thang. Thế giới không dùng, đã có game/Pixel.ts.
 */
@_decorator.ccclass('PxGraphics')
export class PxGraphics extends Graphics {
    private lx = 0;
    private ly = 0;
    private open = false;
    private ops: Op[] = [];
    /** nhóm lệnh hiện tại đã tô / đã vẽ nét: lệnh mới thì mở nhóm mới */
    private filled = false;
    private stroked = false;

    private thick(): boolean {
        return this.lineWidth > UI_PX * 2;
    }

    /** lệnh vẽ thường mở nhóm mới: bỏ các lệnh nét dày đã ghi, kẻo lần tô sau vẽ lại chúng */
    private drop() {
        this.ops.length = 0;
        this.filled = this.stroked = false;
    }

    private rec(op: Op) {
        if (this.filled || this.stroked) { this.ops.length = 0; this.filled = this.stroked = false; }
        this.ops.push(op);
    }

    private step(x: number, y: number) {
        x = snap(x);
        y = snap(y);
        if (!this.open) {
            super.moveTo(x, y);
            this.open = true;
        } else {
            if (x === this.lx && y === this.ly) return;
            if (x !== this.lx && y !== this.ly) super.lineTo(x, this.ly);
            super.lineTo(x, y);
        }
        this.lx = x;
        this.ly = y;
    }

    /** đa giác kín, mỗi cạnh chia nhỏ theo ô rồi đi bậc thang */
    private poly(p: number[]) {
        this.open = false;
        const n = p.length / 2;
        for (let i = 0; i < n; i++) {
            const x0 = p[2 * i], y0 = p[2 * i + 1], j = (i + 1) % n, x1 = p[2 * j], y1 = p[2 * j + 1];
            const m = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / UI_PX));
            for (let s = 0; s < m; s++) this.step(x0 + (x1 - x0) * s / m, y0 + (y1 - y0) * s / m);
        }
        super.close();
    }

    /**
     * Vành elip tô theo từng hàng pixel: mỗi hàng 1 hoặc 2 hình chữ nhật, không cần chia tam giác,
     * nên vành phủ cả màn như lớp tối Tuyệt Kỹ vẫn nhẹ. Bán kính trong 0 là elip đặc.
     */
    private spanE(cx: number, cy: number, rxo: number, ryo: number, rxi: number, ryi: number) {
        if (rxo <= 0 || ryo <= 0) return;
        const y1 = snap(cy + ryo);
        for (let y = snap(cy - ryo); y < y1; y += UI_PX) {
            const yc = y + UI_PX / 2 - cy, to = 1 - yc * yc / (ryo * ryo);
            if (to <= 0) continue;
            const xo = rxo * Math.sqrt(to), L = snap(cx - xo), R = snap(cx + xo);
            if (R <= L) continue;
            const ti = rxi > 0 && ryi > 0 ? 1 - yc * yc / (ryi * ryi) : -1;
            if (ti > 0) {
                const xi = rxi * Math.sqrt(ti), il = snap(cx - xi), ir = snap(cx + xi);
                if (il > L) super.rect(L, y, il - L, UI_PX);
                if (R > ir) super.rect(ir, y, R - ir, UI_PX);
            } else super.rect(L, y, R - L, UI_PX);
        }
    }

    /** vành giữa đường ngoài và đường trong: nối thành một đa giác có khe hở bằng 0 */
    private band(outer: number[], inner: number[]) {
        this.poly(inner.length ? [...outer, ...rev(inner)] : outer);
    }

    clear() {
        super.clear();
        this.open = false;
        this.ops.length = 0;
        this.filled = this.stroked = false;
    }

    moveTo(x: number, y: number) {
        if (this.thick()) { this.rec({ k: 'M', x, y }); this.lx = x; this.ly = y; return; }
        this.drop();
        super.moveTo(x, y);
        this.lx = x;
        this.ly = y;
        this.open = true;
    }

    lineTo(x: number, y: number) {
        if (this.thick()) { this.rec({ k: 'L', x, y }); this.lx = x; this.ly = y; return; }
        if (!this.open) { this.moveTo(x, y); return; }
        this.drop();
        const x0 = this.lx, y0 = this.ly;
        if (x !== x0 && y !== y0) {
            const n = Math.ceil(Math.max(Math.abs(x - x0), Math.abs(y - y0)) / UI_PX);
            for (let i = 1; i < n; i++) this.corner(snap(x0 + (x - x0) * i / n), snap(y0 + (y - y0) * i / n));
        }
        this.corner(x, y);
    }

    close() {
        if (this.thick()) { this.rec({ k: 'C' }); return; }
        super.close();
    }

    bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number) {
        const x0 = this.lx, y0 = this.ly;
        const n = Math.max(2, Math.ceil((Math.abs(x - x0) + Math.abs(y - y0) + Math.abs(c1x - x0) + Math.abs(c2y - y)) / UI_PX));
        for (let i = 1; i <= n; i++) {
            const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
            this.lineTo(a * x0 + b * c1x + c * c2x + d * x, a * y0 + b * c1y + c * c2y + d * y);
        }
    }

    quadraticCurveTo(cx: number, cy: number, x: number, y: number) {
        const x0 = this.lx, y0 = this.ly;
        this.bezierCurveTo(x0 + (cx - x0) * 2 / 3, y0 + (cy - y0) * 2 / 3, x + (cx - x) * 2 / 3, y + (cy - y) * 2 / 3, x, y);
    }

    /** bước ngang rồi dọc tới (x, y) */
    private corner(x: number, y: number) {
        const px = this.lx, py = this.ly;
        if (x === px && y === py) return;
        if (x !== px && y !== py) super.lineTo(x, py);
        super.lineTo(x, y);
        this.lx = x;
        this.ly = y;
    }

    ellipse(cx: number, cy: number, rx: number, ry: number) {
        if (this.thick()) { this.rec({ k: 'E', cx, cy, rx, ry }); return; }
        this.drop();
        // nhỏ hơn 1 ô: bậc thang co về một điểm, vẽ thành 1 ô vuông
        if (rx < UI_PX && ry < UI_PX) { super.rect(snap(cx) - UI_PX / 2, snap(cy) - UI_PX / 2, UI_PX, UI_PX); return; }
        this.poly(arcPts(cx, cy, rx, ry, 0, TAU));
    }

    circle(cx: number, cy: number, r: number) {
        this.ellipse(cx, cy, r, r);
    }

    /** chiều quét giống engine: counterclockwise thì góc tăng, không thì góc giảm */
    arc(cx: number, cy: number, r: number, a0: number, a1: number, counterclockwise: boolean) {
        let da = a1 - a0;
        if (counterclockwise) {
            if (Math.abs(da) >= TAU) da = TAU;
            else while (da < 0) da += TAU;
        } else if (Math.abs(da) >= TAU) da = -TAU;
        else while (da > 0) da -= TAU;
        if (this.thick()) { this.rec({ k: 'A', cx, cy, r, a0, da }); return; }
        this.drop();
        // cung hở: đi bậc thang, không đóng
        this.open = false;
        const p = arcPts(cx, cy, r, r, a0, da);
        for (let i = 0; i < p.length; i += 2) this.step(p[i], p[i + 1]);
    }

    roundRect(x: number, y: number, w: number, h: number, r: number) {
        if (this.thick()) { this.rec({ k: 'R', x, y, w, h, r }); return; }
        this.drop();
        r = Math.min(Math.abs(r), Math.abs(w) / 2, Math.abs(h) / 2);
        if (r < UI_PX) { super.rect(x, y, w, h); return; }
        this.poly(rrPts(x, y, w, h, r));
    }

    /** chữ nhật vốn thẳng hàng: nét dày engine vẽ góc vuông đúng, không cần ghi */
    rect(x: number, y: number, w: number, h: number) {
        this.drop();
        super.rect(x, y, w, h);
    }

    /** tô: lệnh nét dày đã ghi thì vẽ thành hình thường rồi tô */
    fill() {
        if (this.ops.length && !this.filled) {
            const lw = this.lineWidth, ops = this.ops;
            this.ops = []; // phát lại bằng lệnh thường, các lệnh đó gọi drop()
            this.lineWidth = 1;
            for (const o of ops) {
                if (o.k === 'M') this.moveTo(o.x, o.y);
                else if (o.k === 'L') this.lineTo(o.x, o.y);
                else if (o.k === 'C') super.close();
                else if (o.k === 'E') this.ellipse(o.cx, o.cy, o.rx, o.ry);
                else if (o.k === 'A') this.arc(o.cx, o.cy, o.r, o.a0, o.a0 + o.da, o.da > 0);
                else this.roundRect(o.x, o.y, o.w, o.h, o.r);
            }
            this.lineWidth = lw;
            this.ops = ops;
        }
        super.fill();
        this.filled = true;
    }

    /** nét: lệnh nét dày đã ghi thì dựng thành dải tô kín bằng màu nét */
    stroke() {
        if (!this.ops.length || this.stroked) { super.stroke(); this.stroked = true; return; }
        const hw = this.lineWidth / 2;
        let sx = 0, sy = 0, px = 0, py = 0, has = false;
        const seg = (x0: number, y0: number, x1: number, y1: number) => {
            const d = Math.hypot(x1 - x0, y1 - y0);
            if (d < 0.001) return;
            const nx = -(y1 - y0) / d * hw, ny = (x1 - x0) / d * hw;
            this.poly([x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny]);
        };
        for (const o of this.ops) {
            if (o.k === 'M') { sx = px = o.x; sy = py = o.y; has = true; }
            else if (o.k === 'L') { if (has) seg(px, py, o.x, o.y); else { sx = o.x; sy = o.y; } px = o.x; py = o.y; has = true; }
            else if (o.k === 'C') { if (has) seg(px, py, sx, sy); px = sx; py = sy; }
            else if (o.k === 'E') this.spanE(o.cx, o.cy, o.rx + hw, o.ry + hw, o.rx - hw, o.ry - hw);
            else if (o.k === 'A') this.band(arcPts(o.cx, o.cy, o.r + hw, o.r + hw, o.a0, o.da),
                arcPts(o.cx, o.cy, Math.max(0, o.r - hw), Math.max(0, o.r - hw), o.a0, o.da));
            else this.band(rrPts(o.x - hw, o.y - hw, o.w + 2 * hw, o.h + 2 * hw, o.r + hw),
                o.w > 2 * hw && o.h > 2 * hw ? rrPts(o.x + hw, o.y + hw, o.w - 2 * hw, o.h - 2 * hw, Math.max(0, o.r - hw)) : []);
        }
        const fc = this.fillColor.clone();
        this.fillColor = this.strokeColor;
        super.fill();
        this.fillColor = fc;
        this.stroked = true;
    }
}
