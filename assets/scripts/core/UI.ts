import { Node, UITransform, Graphics, Label, Color, Layers, EventTouch, TTFFont, Vec3, _decorator, view } from 'cc';
import { Audio } from './Audio';

export const TAU = Math.PI * 2;

const UI_LAYER = Layers.Enum.UI_2D;
export const WHITE = new Color(255, 255, 255, 255);

/** '#rrggbb' hoặc '#rrggbbaa' -> Color */
export function hex(s: string, a?: number): Color {
    let h = s.charAt(0) === '#' ? s.substring(1) : s;
    if (h.length === 3 || h.length === 4) {
        // dạng viết tắt #rgb / #rgba
        let full = '';
        for (let i = 0; i < h.length; i++) full += h.charAt(i) + h.charAt(i);
        h = full;
    }
    const r = parseInt(h.substring(0, 2), 16);
    const g = parseInt(h.substring(2, 4), 16);
    const b = parseInt(h.substring(4, 6), 16);
    let al = h.length >= 8 ? parseInt(h.substring(6, 8), 16) : 255;
    if (a !== undefined) al = a;
    return new Color(r, g, b, al);
}

export function rgba(r: number, g: number, b: number, a = 255): Color {
    return new Color(r, g, b, a);
}

/**
 * Màu UI dùng chung, luật ở art/STYLE.md mục UI. Mỗi lần đọc trả Color mới như hex(),
 * nên chỗ nào sửa màu nhận được cũng không làm lệch chỗ khác.
 */
export const PAL = {
    /** tiêu đề, điểm nhấn, vàng tiền */
    get gold() { return hex('#ffd76a'); },
    get goldLight() { return hex('#ffe9a8'); },
    /** thông tin, linh khí */
    get sky() { return hex('#8fd0ff'); },
    /** thanh máu */
    get hp() { return hex('#d63a3a'); },
    /** máu thấp, cảnh báo gắt */
    get hot() { return hex('#ff3b3b'); },
    /** lỗi, thiếu điều kiện */
    get soft() { return hex('#ff8a7a'); },
    /** hồi máu, thành công */
    get jade() { return hex('#6fe39a'); },
    get violet() { return hex('#c8a0f0'); },
    /** huy hiệu hạng 3 trên Thiên Bảng */
    get bronze() { return hex('#c0703c'); },
    /** chữ trên nền giấy, cốt truyện */
    get cream() { return hex('#f4ecd8'); },
    /** chữ nội dung trên khung tối */
    get text() { return rgba(225, 230, 245); },
    /** chữ phụ */
    get textDim() { return rgba(200, 210, 230); },
    /** chú thích, chữ tắt */
    get textMute() { return rgba(170, 180, 200); },
    /** nền khung */
    get panel() { return rgba(20, 24, 38, 250); },
    get panelDeep() { return rgba(18, 22, 36, 240); },
    /** lớp tối phủ màn hình sau bảng */
    get dim() { return rgba(5, 8, 15, 200); },
};

/** màu nền nút, truyền vào mkButton */
export const BTN = {
    normal: '#3a4466',
    back: '#2a3448',
    ok: '#2f6b4a',
    danger: '#6a2f2f',
    gold: '#8a6a20',
    purple: '#5a3a6a',
    /** tab đang chọn / tab khác */
    tab: '#5a6fa8',
    tabOff: '#161c2c',
    /** Đạo Hữu, Thiên Bảng: tính năng online */
    social: '#2f4a5e',
};

export function lighten(c: Color, f: number): Color {
    return new Color(
        Math.min(255, c.r + (255 - c.r) * f),
        Math.min(255, c.g + (255 - c.g) * f),
        Math.min(255, c.b + (255 - c.b) * f),
        c.a,
    );
}

export function mkNode(name: string, parent: Node | null, x = 0, y = 0, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = UI_LAYER;
    const t = n.addComponent(UITransform);
    t.setContentSize(w, h);
    if (parent) parent.addChild(n);
    n.setPosition(x, y, 0);
    return n;
}

export function mkGfx(name: string, parent: Node, x = 0, y = 0): Graphics {
    return addGfx(mkNode(name, parent, x, y));
}

/** gốc nhánh -> lớp cho Graphics bên trong, 0 là giữ UI_2D. game/Pixel.ts đăng ký để hiệu ứng ra nét pixel */
export const GFX_BAND = new Map<Node, number>();

export function gfxLayer(n: Node): number {
    for (let p: Node | null = n; p; p = p.parent) {
        const b = GFX_BAND.get(p);
        if (b !== undefined) return b || UI_LAYER;
    }
    return UI_LAYER;
}

/** cạnh 1 pixel của hình UI vẽ bằng code: đường cong thành bậc thang cho khớp sprite pixel */
export const UI_PX = 3;
const pxSnap = (v: number) => Math.round(v / UI_PX) * UI_PX;

/** Graphics cho UI: tròn, elip, cung, góc bo vẽ thành bậc thang theo lưới UI_PX. Thế giới không dùng, đã có game/Pixel.ts */
@_decorator.ccclass('PxGraphics')
export class PxGraphics extends Graphics {
    private lx = 0;
    private ly = 0;
    private open = false;

    private step(x: number, y: number) {
        x = pxSnap(x);
        y = pxSnap(y);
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

    private curve(cx: number, cy: number, rx: number, ry: number, a0: number, da: number) {
        const n = Math.max(2, Math.ceil(Math.abs(da) * Math.max(rx, ry) / UI_PX));
        for (let i = 0; i <= n; i++) {
            const a = a0 + da * i / n;
            this.step(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
        }
    }

    clear() {
        super.clear();
        this.open = false;
    }

    moveTo(x: number, y: number) {
        super.moveTo(x, y);
        this.lx = x;
        this.ly = y;
        this.open = true;
    }

    /** đường ngang dọc giữ nguyên, đường chéo thành bậc thang; điểm đầu cuối giữ đúng toạ độ */
    lineTo(x: number, y: number) {
        if (!this.open) { this.moveTo(x, y); return; }
        const x0 = this.lx, y0 = this.ly;
        if (x !== x0 && y !== y0) {
            const n = Math.ceil(Math.max(Math.abs(x - x0), Math.abs(y - y0)) / UI_PX);
            for (let i = 1; i < n; i++) this.corner(pxSnap(x0 + (x - x0) * i / n), pxSnap(y0 + (y - y0) * i / n));
            this.corner(x, y);
        } else this.corner(x, y);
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
        // nhỏ hơn 1 ô: bậc thang co về một điểm, vẽ thành 1 ô vuông
        if (rx < UI_PX && ry < UI_PX) { super.rect(pxSnap(cx) - UI_PX / 2, pxSnap(cy) - UI_PX / 2, UI_PX, UI_PX); return; }
        this.open = false;
        this.curve(cx, cy, rx, ry, 0, TAU);
        super.close();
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
        this.open = false;
        this.curve(cx, cy, r, r, a0, da);
    }

    roundRect(x: number, y: number, w: number, h: number, r: number) {
        r = Math.min(Math.abs(r), Math.abs(w) / 2, Math.abs(h) / 2);
        if (r < UI_PX) { super.rect(x, y, w, h); return; }
        const Q = Math.PI / 2;
        this.open = false;
        this.curve(x + w - r, y + r, r, r, -Q, Q);
        this.curve(x + w - r, y + h - r, r, r, 0, Q);
        this.curve(x + r, y + h - r, r, r, Q, Q);
        this.curve(x + r, y + r, r, r, Math.PI, Q);
        super.close();
    }
}

/** thêm Graphics vào node đã có cha: trong thế giới thì vào lớp pixel, ngoài thì dùng PxGraphics */
export function addGfx(n: Node): Graphics {
    n.layer = gfxLayer(n);
    return n.layer === UI_LAYER ? n.addComponent(PxGraphics) : n.addComponent(Graphics);
}

/** lớp phủ toàn màn: nền tối, nuốt chạm để không lọt xuống dưới */
export function mkOverlay(name: string, parent: Node, w: number, h: number, fill: Color = PAL.dim): Node {
    const ov = mkNode(name, parent, 0, 0, w, h);
    const dim = addGfx(ov);
    dim.fillColor = fill;
    dim.rect(-w / 2, -h / 2, w, h);
    dim.fill();
    ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; });
    return ov;
}

interface LabelOpts {
    anchorX?: number;
    anchorY?: number; // 1 = mép trên cố định (chữ xuống dòng sẽ mọc xuống dưới thay vì lan cả lên trên)
    width?: number;
    bold?: boolean;
    outline?: boolean;
    align?: 'left' | 'center' | 'right';
}

/** font pixel dùng chung (VT323 — hỗ trợ đầy đủ tiếng Việt). null = font hệ thống */
let UI_FONT: TTFFont | null = null;
/** VT323 hiển thị nhỏ hơn font thường ở cùng cỡ chữ -> phóng to */
const PIXEL_FONT_SCALE = 1.3;
/** lệch cỡ chữ tối đa khi làm tròn theo lưới pixel font */
const FONT_SNAP = 0.2;

export function setUiFont(f: TTFFont | null) {
    UI_FONT = f;
}
export function uiFont(): TTFFont | null {
    return UI_FONT;
}

/** khoảng cách dòng theo cỡ chữ (font pixel): màn hình dọc cỡ chữ lớn nên giãn dòng hơn để không đè nhau */
let UI_LINE = 1.05;
let UI_PORTRAIT = false;
export function setUiPortrait(p: boolean) {
    UI_LINE = p ? 1.3 : 1.05;
    UI_PORTRAIT = p;
}

/** cỡ chữ UI theo bậc, tự đổi theo màn dọc. Bảng ở art/STYLE.md mục UI, chữ mới dùng FS thay số tay */
export const FS = {
    /** tiêu đề màn hình */
    get title() { return UI_PORTRAIT ? 26 : 40; },
    /** tiêu đề mục, tên bảng */
    get section() { return UI_PORTRAIT ? 24 : 30; },
    /** chữ nội dung */
    get body() { return UI_PORTRAIT ? 14 : 18; },
    /** chú thích, chữ phụ */
    get note() { return UI_PORTRAIT ? 12 : 15; },
    /** chữ trên nút thường */
    get button() { return UI_PORTRAIT ? 16 : 18; },
};

/** bo góc khung: bảng lớn, ô nhỏ */
export const RAD = { big: 14, small: 8 };

/** cỡ chữ thực tế sau khi tính hệ số font */
export function fontPx(size: number): number {
    if (!UI_FONT) return size;
    const px = Math.round(size * PIXEL_FONT_SCALE);
    // VT323 vẽ trên lưới 1/25 em, chữ được vẽ ở độ phân giải màn hình: làm tròn cỡ để 1 pixel font
    // bằng số nguyên pixel màn hình thì nét sắc. Chỉ làm nhỏ đi để chữ không tràn nút, nhỏ quá 20% thì giữ cỡ cũ
    const k = view.getScaleX() / 25, n = Math.floor(px * k);
    return n >= 1 && px - n / k <= px * FONT_SNAP ? n / k : px;
}

export function applyFontSize(l: Label, size: number) {
    const px = fontPx(size);
    l.fontSize = px;
    l.lineHeight = Math.round(px * (UI_FONT ? UI_LINE : 1.25));
}

export function mkLabel(parent: Node, text: string, size: number, color: Color, x = 0, y = 0, opts: LabelOpts = {}): Label {
    const n = mkNode('Label', parent, x, y);
    const ui = n.getComponent(UITransform)!;
    const l = n.addComponent(Label);
    if (UI_FONT) {
        l.useSystemFont = false;
        l.font = UI_FONT;
    }
    l.string = text;
    applyFontSize(l, size);
    l.color = color;
    // font pixel không dùng đậm giả (làm nhoè nét pixel)
    if (opts.bold && !UI_FONT) l.isBold = true;
    const ax = opts.anchorX !== undefined ? opts.anchorX : 0.5;
    const ay = opts.anchorY !== undefined ? opts.anchorY : 0.5;
    ui.setAnchorPoint(ax, ay);
    const align = opts.align || (ax === 0 ? 'left' : ax === 1 ? 'right' : 'center');
    l.horizontalAlign = align === 'left' ? Label.HorizontalAlign.LEFT : align === 'right' ? Label.HorizontalAlign.RIGHT : Label.HorizontalAlign.CENTER;
    l.verticalAlign = ay === 1 ? Label.VerticalAlign.TOP : Label.VerticalAlign.CENTER;
    if (opts.width) {
        l.enableWrapText = true;
        l.overflow = Label.Overflow.RESIZE_HEIGHT;
        ui.width = opts.width;
    }
    if (opts.outline) {
        const la = l as any;
        if ('enableOutline' in la) {
            la.enableOutline = true;
            la.outlineColor = new Color(10, 10, 18, 255);
            la.outlineWidth = Math.max(1, Math.round(2 * view.getScaleX())) / view.getScaleX(); // viền tròn pixel màn hình
        }
    }
    return l;
}

/** chiều cao thật của nhãn sau khi xuống dòng (ép Label tính lại ngay, nếu không sẽ ra 0 ở khung hình đầu) */
export function labelHeight(l: Label): number {
    l.updateRenderData(true);
    return l.node.getComponent(UITransform)!.height;
}

/** chiều rộng thật của nhãn một dòng, dùng để ôm khung vừa khít chữ */
export function labelWidth(l: Label): number {
    l.updateRenderData(true);
    return l.node.getComponent(UITransform)!.width;
}

export function setText(l: Label, s: string) {
    if (l.string !== s) l.string = s;
}

export function panel(g: Graphics, x: number, y: number, w: number, h: number, r: number, fill: Color, stroke?: Color, lw = 2) {
    g.fillColor = fill;
    g.roundRect(x, y, w, h, r);
    g.fill();
    if (stroke) {
        g.lineWidth = lw;
        g.strokeColor = stroke;
        g.roundRect(x, y, w, h, r);
        g.stroke();
    }
}

/** Nút bấm vẽ bằng Graphics, hỗ trợ chuột + cảm ứng */
/** khi đang kéo cuộn (màn xem trước dọc) thì nút không nhận lệnh bấm */
export const dragGuard = { active: false };

export function mkButton(parent: Node, text: string, x: number, y: number, w: number, h: number,
    bgHex: string, onClick: () => void, fontSize = 22, enabled = true): Node {
    const n = mkNode('Button', parent, x, y, w, h);
    const g = addGfx(n);
    const base = hex(bgHex);
    const draw = (hover: boolean) => {
        g.clear();
        const c = enabled ? (hover ? lighten(base, 0.18) : base) : rgba(70, 70, 78, 255);
        panel(g, -w / 2, -h / 2, w, h, 10, c, hover && enabled ? hex('#ffe9a8') : rgba(255, 255, 255, 70), 2);
    };
    draw(false);
    // font pixel có khoảng đệm dưới lớn nên chữ tụt xuống; nâng nhẹ theo cỡ chữ để căn giữa thị giác
    mkLabel(n, text, fontSize, enabled ? WHITE : rgba(170, 170, 180), 0, Math.round(fontSize * 0.15), { bold: true });
    n.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        e.propagationStopped = true;
        if (dragGuard.active) return; // đang kéo cuộn thì thả tay không tính là bấm nút
        Audio.play(enabled ? 'click' : 'locked');
        if (enabled) onClick();
    }, n);
    n.on(Node.EventType.MOUSE_ENTER, () => draw(true), n);
    n.on(Node.EventType.MOUSE_LEAVE, () => draw(false), n);
    return n;
}

/** nút X đóng bảng pw x ph, nằm ở góc trên phải, cách mép trên và mép phải bằng nhau */
export function mkClose(parent: Node, pw: number, ph: number, onClick: () => void): Node {
    const sz = UI_PORTRAIT ? 36 : 40, m = 14, a = sz * 0.2;
    const n = mkButton(parent, '', pw / 2 - m - sz / 2, ph / 2 - m - sz / 2, sz, sz, BTN.back, onClick, FS.button);
    const g = mkGfx('X', n);
    g.strokeColor = WHITE;
    g.lineWidth = 3;
    g.moveTo(-a, -a); g.lineTo(a, a);
    g.moveTo(-a, a); g.lineTo(a, -a);
    g.stroke();
    return n;
}

/** thanh trượt 0..1: kéo ngón tay hoặc bấm vào vị trí bất kỳ trên thanh */
function mkSlider(parent: Node, x: number, y: number, w: number, value: number,
    onChange: (v: number) => void, opts: { fill?: string; track?: string; knob?: string } = {}): Node {
    const n = mkNode('Slider', parent, x, y, w, 34);
    const g = addGfx(n);
    const knob = mkNode('Knob', n);
    const kg = addGfx(knob);
    const ui = n.getComponent(UITransform)!;
    const pad = 12, inner = Math.max(1, w - pad * 2), trackH = 10;
    let val = Math.max(0, Math.min(1, value));
    let dragging = false;
    const draw = () => {
        g.clear();
        g.fillColor = hex(opts.track || '#141926');
        g.roundRect(-w / 2, -trackH / 2, w, trackH, trackH / 2); g.fill();
        if (val > 0.001) {
            g.fillColor = hex(opts.fill || '#ffd76a');
            const fw = Math.max(trackH, inner * val);
            g.roundRect(-w / 2 + pad, -trackH / 2, fw, trackH, trackH / 2); g.fill();
        }
        knob.setPosition(-w / 2 + pad + inner * val, 0);
        kg.clear();
        kg.fillColor = hex('#120d08');
        kg.circle(0, 0, 12); kg.fill();
        kg.fillColor = hex(opts.knob || '#ffe9b0');
        kg.circle(0, 0, 9); kg.fill();
        kg.strokeColor = hex('#8a6a2a');
        kg.lineWidth = 2;
        kg.circle(0, 0, 9); kg.stroke();
    };
    draw();
    const apply = (e: EventTouch) => {
        const p = e.getUILocation();
        const lx = ui.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0)).x;
        val = Math.max(0, Math.min(1, (lx + w / 2 - pad) / inner));
        draw();
        onChange(val);
    };
    n.on(Node.EventType.TOUCH_START, (e: EventTouch) => { e.propagationStopped = true; dragging = true; apply(e); }, n);
    n.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => { if (!dragging) return; e.propagationStopped = true; apply(e); }, n);
    const end = () => { dragging = false; };
    n.on(Node.EventType.TOUCH_END, end, n);
    n.on(Node.EventType.TOUCH_CANCEL, end, n);
    return n;
}

/** hàng âm lượng: tên bên trái, phần trăm bên phải, thanh trượt bên dưới */
export function mkVolumeRow(parent: Node, y: number, w: number, title: string, value: number, onChange: (v: number) => void): Node {
    mkLabel(parent, title, 18, rgba(222, 226, 240), -w / 2, y + 24, { anchorX: 0, bold: true });
    const pct = mkLabel(parent, Math.round(value * 100) + '%', 18, hex('#ffd76a'), w / 2, y + 24, { anchorX: 1, bold: true });
    return mkSlider(parent, 0, y - 8, w, value, (v) => {
        setText(pct, Math.round(v * 100) + '%');
        onChange(v);
    });
}

/** đường cong (cung tròn) dạng polyline, tránh phụ thuộc chiều quay của Graphics.arc */
/** thanh chỉ số nằm ngang: nền mờ, phần đầy theo frac */
export function statBar(g: Graphics, w: number, frac: number, color: string) {
    g.fillColor = rgba(255, 255, 255, 25);
    g.roundRect(0, -4, w, 8, 4); g.fill();
    if (frac > 0.005) {
        g.fillColor = hex(color);
        g.roundRect(0, -4, Math.max(4, w * frac), 8, 4); g.fill();
    }
}

export function arcPath(g: Graphics, cx: number, cy: number, r: number, a0: number, a1: number, steps: number, move = true) {
    for (let i = 0; i <= steps; i++) {
        const a = a0 + (a1 - a0) * i / steps;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i === 0 && move) g.moveTo(x, y); else g.lineTo(x, y);
    }
}

export function fmtTime(sec: number): string {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}
