import { Node, Graphics, EventTouch } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, labelHeight, WHITE } from '../core/UI';
import { ENEMIES, REALM_BOSSES, FINAL_BOSS } from '../data/Enemies';
import type { EnemyDef } from '../data/Enemies';
import { REALMS } from '../data/Realms';
import { Save } from '../core/Save';
import { Sprites } from '../game/Sprites';

/** tất cả yêu quái trong Yêu Quái Đồ Giám: yêu thú, Yêu Vương từng cảnh giới, Tâm Ma */
export const DEX_LIST: EnemyDef[] = [...ENEMIES, ...REALM_BOSSES, FINAL_BOSS];

/** mốc lớn nhất của từng chỉ số, dùng để vẽ thanh bar tương đối */
const MAX_STAT = {
    hp: Math.max(...DEX_LIST.map(d => d.hp)),
    dmg: Math.max(...DEX_LIST.map(d => d.dmg)),
    speed: Math.max(...DEX_LIST.map(d => d.speed)),
    xp: Math.max(...DEX_LIST.map(d => d.xp)),
};

/** 0..1 cho thanh bar: chỉ số chênh nhiều bậc (máu, tu vi) dùng thang log để yêu thú nhỏ vẫn thấy */
function statFrac(v: number, max: number, log = false): number {
    const f = log ? Math.log(1 + Math.max(0, v)) / Math.log(1 + Math.max(1, max)) : Math.max(0, v) / Math.max(1, max);
    return Math.max(0, Math.min(1, f));
}

export function dexSeenCount(): number {
    return DEX_LIST.filter(d => Save.data.dex[d.id] && Save.data.dex[d.id].seen).length;
}

function mmss(sec: number): string {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
}

function tagOf(d: EnemyDef): string {
    if (d.bossKind === 'heart') return 'Tâm Ma';
    if (d.bossKind) return 'Yêu Vương';
    return 'Yêu thú';
}

function appearOf(d: EnemyDef): string {
    if (d.bossKind === 'heart') return 'sau Cửu Trọng Thiên Kiếp';
    if (d.realm !== undefined) return 'Yêu Vương cảnh ' + REALMS[d.realm].name;
    return 'từ phút ' + mmss(d.minTime) + (d.maxTime !== undefined ? ' đến phút ' + mmss(d.maxTime) : ' trở đi');
}

/** Yêu Quái Đồ Giám (trang chủ): con đã gặp hiện màu, chưa gặp là bóng đen. Bấm để xem chỉ số. */
export class DexScreen {
    root: Node;
    private w = 0;
    private h = 0;
    private detail: Node = null as any;
    private ring: Graphics = null as any;
    private cellPos: { x: number; y: number }[] = [];
    private dw = 0;
    private dh = 0;
    private gx0 = 0;
    private gy0 = 0;
    private cell = 104;
    private gap = 8;
    private cols = 4;
    private P = false; // màn hình dọc

    constructor(parent: Node, w: number, h: number, onClose: () => void) {
        this.root = mkNode('Dex', parent, 0, 0, w, h);
        this.w = w;
        this.h = h;
        this.root.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const dim = mkGfx('Dim', this.root);
        dim.fillColor = rgba(5, 8, 15, 220);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        // màn hình dọc: panel gần full chiều ngang, lưới 4 cột ở trên, chi tiết ở dưới
        const P = h > w;
        this.P = P;
        const pw = P ? w - 24 : Math.min(w - 60, 900), ph = P ? h - 40 : Math.min(h - 40, 640);
        panel(mkGfx('Panel', this.root), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(this.root, 'TÀNG KINH CÁC', P ? 26 : 30, hex('#ffd76a'), 0, ph / 2 - 36, { bold: true, outline: true, width: P ? pw - 20 : undefined });
        // thanh tab: Yêu Quái (đang mở) và Kỹ Năng (đang phát triển)
        const tabW = P ? (pw - 30) / 2 : 180, tabX = P ? tabW / 2 + 5 : 100;
        mkButton(this.root, 'Yêu Quái', -tabX, ph / 2 - 86, tabW, 40, '#4a5a8a', () => { }, P ? 16 : 18);
        mkButton(this.root, 'Kỹ Năng', tabX, ph / 2 - 86, tabW, 40, '#2a3448', () => this.showSoon(), P ? 16 : 18);
        const seen = dexSeenCount();
        const kills = DEX_LIST.reduce((n, d) => n + (Save.data.dex[d.id] ? Save.data.dex[d.id].kills : 0), 0);
        mkLabel(this.root, 'Đã gặp ' + seen + '/' + DEX_LIST.length + ' loài, tổng cộng đã diệt ' + kills + ' con', P ? 14 : 17, rgba(200, 210, 230), 0, ph / 2 - 128);

        // lưới bên trái, chi tiết bên phải (dọc: lưới trên, chi tiết dưới)
        // ô co theo chiều cao màn hình: chừa phía trên cho tiêu đề, tab, tiến độ và phía dưới cho nút Đóng
        this.gx0 = P ? -pw / 2 + 12 : -pw / 2 + 30;
        this.gy0 = ph / 2 - 155;
        if (P) {
            // dọc: chừa chỗ tối thiểu cho khung chi tiết (tên + chỉ số + mô tả vài dòng), phần còn lại cho lưới.
            // Màn thấp (tỉ lệ 2:3, 3:4...) thì ô nhỏ lại và thêm cột; chọn số cột cho ô to nhất, lưới căn giữa.
            const MIN_DETAIL = 240;
            const gridAvailH = this.gy0 - (-ph / 2 + 60) - 14 - MIN_DETAIL;
            let best = 0, bestCols = 4;
            for (let c = 4; c <= 6; c++) {
                const r = Math.ceil(DEX_LIST.length / c);
                const byW = Math.floor((pw - 24 - (c - 1) * this.gap) / c);
                const byH = Math.floor((gridAvailH + this.gap) / r) - this.gap;
                const sz = Math.min(byW, byH);
                if (sz > best) { best = sz; bestCols = c; }
            }
            this.cols = bestCols;
            this.cell = best;
            this.gx0 = -(bestCols * (best + this.gap) - this.gap) / 2;
        }
        const rows = Math.ceil(DEX_LIST.length / this.cols);
        const avail = ph - 240;
        if (!P) this.cell = Math.min(104, Math.floor((avail + this.gap) / rows) - this.gap);
        const step = this.cell + this.gap;
        const gridH = rows * step - this.gap;
        if (P) {
            this.dw = pw - 24;
            this.dh = (this.gy0 - gridH - 14) - (-ph / 2 + 60);
        } else {
            this.dw = pw / 2 - 30 - (this.gx0 + this.cols * step + 6);
            this.dh = gridH;
        }
        this.ring = mkGfx('Ring', this.root);
        DEX_LIST.forEach((d, i) => {
            const col = i % this.cols, row = Math.floor(i / this.cols);
            const cx = this.gx0 + col * step + this.cell / 2, cy = this.gy0 - row * step - this.cell / 2;
            this.cellPos.push({ x: cx, y: cy });
            const known = !!(Save.data.dex[d.id] && Save.data.dex[d.id].seen);
            const b = mkButton(this.root, '', cx, cy, this.cell, this.cell, '#1d2438', () => this.select(i), 14);
            if (d.sprite && Sprites.has(d.sprite)) {
                // Yêu Vương to hơn yêu thú thường và giữ màu nhuộm như trong trận
                const sz = Math.round(this.cell * (d.bossKind ? 0.9 : 0.67));
                const sp = Sprites.make(b, d.sprite, sz, sz, 0, this.cell * 0.1);
                if (d.tint) sp.color = hex(d.tint);
                if (!known) sp.color = rgba(0, 0, 0, 255); // bóng đen
            }
            mkLabel(b, known ? d.name : '???', 12, known ? WHITE : rgba(120, 128, 150), 0, -this.cell / 2 + 14, { width: this.cell - 8, align: 'center' });
            if (known && Save.data.dex[d.id].kills > 0) {
                mkLabel(b, 'x' + Save.data.dex[d.id].kills, 12, hex('#ffd76a'), this.cell / 2 - 6, this.cell / 2 - 6, { anchorX: 1, anchorY: 1, bold: true });
            }
        });
        this.detail = P
            ? mkNode('Detail', this.root, -this.dw / 2, this.gy0 - gridH - 14)
            : mkNode('Detail', this.root, this.gx0 + this.cols * step + 6, this.gy0);
        const bg = mkGfx('DetailBg', this.detail);
        panel(bg, 0, -this.dh, this.dw, this.dh, 12, rgba(15, 20, 32, 240), rgba(255, 255, 255, 60), 2);

        mkButton(this.root, 'Đóng', 0, -ph / 2 + 28, 160, 40, '#3a4466', () => onClose(), 18);
        const first = DEX_LIST.findIndex(d => Save.data.dex[d.id] && Save.data.dex[d.id].seen);
        this.select(first >= 0 ? first : 0);
    }

    /** tab Kỹ Năng: chưa làm xong */
    private showSoon() {
        const ov = mkNode('Soon', this.root, 0, 0, this.w, this.h);
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const dim = mkGfx('Dim', ov);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-this.w / 2, -this.h / 2, this.w, this.h);
        dim.fill();
        const pw = Math.min(420, this.w - 40), ph = 170;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(ov, 'Kỹ Năng', 26, hex('#ffd76a'), 0, 40, { bold: true, outline: true });
        mkLabel(ov, 'Tính năng đang phát triển', 20, WHITE, 0, 0);
        mkButton(ov, 'Đóng', 0, -62, 160, 44, '#3a4466', () => ov.destroy(), 18);
    }

    /** chọn một ô: vẽ viền vàng và cập nhật khung chi tiết */
    private select(i: number) {
        const d = DEX_LIST[i];
        const p = this.cellPos[i];
        this.ring.clear();
        this.ring.strokeColor = hex('#ffd76a');
        this.ring.lineWidth = 3;
        this.ring.roundRect(p.x - this.cell / 2 + 2, p.y - this.cell / 2 + 2, this.cell - 4, this.cell - 4, 10);
        this.ring.stroke();

        this.detail.destroyAllChildren();
        const bg = mkGfx('DetailBg', this.detail);
        panel(bg, 0, -this.dh, this.dw, this.dh, 12, rgba(15, 20, 32, 240), rgba(255, 255, 255, 60), 2);
        const known = !!(Save.data.dex[d.id] && Save.data.dex[d.id].seen);
        const PAD = 14, GAP = 8;
        let cursor = 0;
        const put = (text: string, size: number, col: ReturnType<typeof hex>, bold = false) => {
            const l = mkLabel(this.detail, text, size, col, PAD, -PAD - cursor, { anchorX: 0, anchorY: 1, bold, outline: bold, width: this.dw - 2 * PAD });
            cursor += (this.P && bold ? Math.round(size * 1.4) : labelHeight(l)) + GAP;
        };
        if (!known) {
            put('???', 22, rgba(120, 128, 150), true);
            put('Chưa gặp. Hãy tu luyện để gặp nó.', 15, rgba(170, 180, 200));
            return;
        }
        const rec = Save.data.dex[d.id];
        put(d.name, 22, hex(d.c1), true);
        put(this.P ? tagOf(d) + ' · đã diệt ' + rec.kills + ' con' : tagOf(d), this.P ? 14 : 13,
            this.P ? hex('#ffd76a') : rgba(170, 180, 200));
        // chỉ số dạng thanh bar thay cho các dòng chữ
        const stats = this.statRows(d);
        if (this.P) {
            const gapX = 14;
            const cw = (this.dw - 2 * PAD - gapX) / 2;
            for (let k = 0; k < stats.length; k++) {
                this.statRow(PAD + (k % 2) * (cw + gapX), -PAD - cursor - Math.floor(k / 2) * 26, cw, stats[k]);
            }
            cursor += 2 * 26;
        } else {
            for (const s of stats) {
                this.statRow(PAD, -PAD - cursor, this.dw - 2 * PAD, s);
                cursor += 22;
            }
        }
        put('Xuất hiện: ' + appearOf(d), 14, WHITE);
        if (!this.P) put('Đã diệt: ' + rec.kills + ' con', 15, hex('#ffd76a'));
        if (d.desc) put(d.desc, 14, rgba(210, 220, 240));
    }

    /** các chỉ số hiển thị bằng thanh bar: máu và tu vi dùng thang log vì chênh nhiều bậc */
    private statRows(d: EnemyDef): { label: string; frac: number; color: string }[] {
        return [
            { label: 'Sinh lực', frac: statFrac(d.hp, MAX_STAT.hp, true), color: '#e05a5a' },
            { label: 'Sát thương', frac: statFrac(d.dmg, MAX_STAT.dmg), color: '#ffb050' },
            { label: 'Tốc độ', frac: statFrac(d.speed, MAX_STAT.speed), color: '#6fe39a' },
            { label: 'Tu vi', frac: statFrac(d.xp, MAX_STAT.xp, true), color: '#7fb0ff' },
        ];
    }

    /** một dòng chỉ số: tên bên trái, thanh bar bên phải */
    private statRow(x: number, y: number, w: number, s: { label: string; frac: number; color: string }) {
        const lw = this.P ? 78 : 90;
        mkLabel(this.detail, s.label, this.P ? 11 : 13, rgba(190, 195, 210), x, y, { anchorX: 0 });
        const bw = Math.max(24, w - lw);
        const g = mkGfx('Bar', this.detail, x + lw, y);
        g.fillColor = rgba(255, 255, 255, 25);
        g.roundRect(0, -4, bw, 8, 4); g.fill();
        if (s.frac > 0.005) {
            g.fillColor = hex(s.color);
            g.roundRect(0, -4, Math.max(4, bw * s.frac), 8, 4); g.fill();
        }
    }
}
