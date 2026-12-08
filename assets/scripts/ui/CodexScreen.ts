import { Node, Graphics, Color, Label, EventTouch, EventMouse, Mask } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, lighten, labelHeight, WHITE } from '../core/UI';
import { ENEMIES, REALM_BOSSES, FINAL_BOSS, BOSS_SKILLS, BOSS_SKILL_NAME, realmBossIndex } from '../data/Enemies';
import type { EnemyDef } from '../data/Enemies';
import { REALMS } from '../data/Realms';
import type { Realm } from '../data/Realms';
import { Sprites } from '../game/Sprites';
import { Art } from '../game/Art';

interface Entry {
    icon: string;
    shape?: string; // hình vẽ bằng code (khi không có sprite)
    c2?: string;
    name: string;
    tag: string; // loại (vật phẩm rơi / đan dược / yêu thú ...)
    color: string;
    desc: string;
    info: string[]; // các dòng chỉ số
    stats?: { label: string; frac: number; color: string }[]; // chỉ số dạng thanh bar
    tint?: string;
    flip?: boolean;
}

/** vật phẩm rơi trên đất */
const DROPS: Entry[] = [
    { icon: 'item_xp1', name: 'Linh Thạch Hạ Phẩm', tag: 'Vật phẩm rơi', color: '#6fb6ff', desc: 'Yêu thú thường chết rơi ra. Nhặt để tăng tu vi. Đầy thanh thì lên cấp và được chọn công pháp.', info: ['Tu vi: ít'] },
    { icon: 'item_xp2', name: 'Linh Thạch Trung Phẩm', tag: 'Vật phẩm rơi', color: '#6fe39a', desc: 'Rơi từ yêu thú mạnh hơn hoặc quái về sau. Tăng nhiều tu vi hơn.', info: ['Tu vi: vừa'] },
    { icon: 'item_xp3', name: 'Linh Thạch Thượng Phẩm', tag: 'Vật phẩm rơi', color: '#c9a0ff', desc: 'Rơi từ yêu thú tinh anh và Yêu Vương. Một viên bằng cả chục viên thường.', info: ['Tu vi: nhiều'] },
    { icon: 'item_gold', name: 'Kim Tệ', tag: 'Vật phẩm rơi', color: '#ffd34d', desc: 'Thỉnh thoảng rơi từ yêu thú, rơi nhiều từ tinh anh và Yêu Vương. Cuối ván cộng vào kho vàng để mở khoá nhân vật mới.', info: ['Về sau mỗi đồng giá trị hơn'] },
    { icon: 'item_heal', name: 'Bình Hồi Huyết', tag: 'Vật phẩm rơi', color: '#ff7a7a', desc: 'Bình máu. Nhặt được hồi ngay 30% sinh lực tối đa. Hiếm khi rơi từ quái thường, hay rơi từ tinh anh, Yêu Vương luôn rơi 1 bình.', info: ['Hồi 30% sinh lực'] },
    { icon: 'item_magnet', name: 'Tụ Linh Phù', tag: 'Vật phẩm rơi', color: '#ffe066', desc: 'Lá bùa tụ linh. Nhặt được thì toàn bộ linh thạch trên bản đồ tự bay về phía người chơi.', info: ['Hút mọi linh thạch'] },
    { icon: 'icon_item_heal', name: 'Hồi Nguyên Đan', tag: 'Phần thưởng lên cấp', color: '#ff7a5a', desc: 'Xuất hiện ở thẻ thưởng thứ 3 sau khi đã đầy ô công pháp. Hồi 40% sinh lực.', info: ['Hồi 40% sinh lực'] },
    { icon: 'icon_item_gold', name: 'Túi Linh Thạch', tag: 'Phần thưởng lên cấp', color: '#ffd34d', desc: 'Xuất hiện ở thẻ thưởng thứ 3 sau khi đã đầy ô công pháp. Cộng thẳng 15 vàng.', info: ['+15 vàng'] },
    { icon: 'icon_item_hp', name: 'Tụ Linh Đan', tag: 'Phần thưởng lên cấp', color: '#6fe39a', desc: 'Xuất hiện ở thẻ thưởng thứ 3 sau khi đã đầy ô công pháp. Tăng vĩnh viễn 10 điểm sinh lực gốc, máu nhận thêm nhân theo cảnh giới.', info: ['+10 sinh lực gốc, nhân theo cảnh giới'] },
];

function mmss(sec: number): string {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
}

/** mốc lớn nhất của từng chỉ số để vẽ thanh bar tương đối */
const ALL_MON = [...ENEMIES, ...REALM_BOSSES, FINAL_BOSS];
const MON_MAX = {
    hp: Math.max(...ALL_MON.map(d => d.hp)),
    dmg: Math.max(...ALL_MON.map(d => d.dmg)),
    speed: Math.max(...ALL_MON.map(d => d.speed)),
    xp: Math.max(...ALL_MON.map(d => d.xp)),
};

/** 0..1 cho thanh bar: máu và tu vi dùng thang log vì chênh nhiều bậc */
function monStat(v: number, max: number, log = false): number {
    const f = log ? Math.log(1 + Math.max(0, v)) / Math.log(1 + Math.max(1, max)) : Math.max(0, v) / Math.max(1, max);
    return Math.max(0, Math.min(1, f));
}

function monsterStats(d: EnemyDef): { label: string; frac: number; color: string }[] {
    return [
        { label: 'Sinh lực', frac: monStat(d.hp, MON_MAX.hp, true), color: '#e05a5a' },
        { label: 'Sát thương', frac: monStat(d.dmg, MON_MAX.dmg), color: '#ffb050' },
        { label: 'Tốc độ', frac: monStat(d.speed, MON_MAX.speed), color: '#6fe39a' },
        { label: 'Tu vi', frac: monStat(d.xp, MON_MAX.xp, true), color: '#7fb0ff' },
    ];
}

function monsterEntry(d: EnemyDef, boss: boolean): Entry {
    const info: string[] = [];
    let tag = 'Yêu thú';
    if (boss) {
        tag = d.bossKind === 'heart' ? 'Tâm Ma' : 'Yêu Vương';
        if (d.bossKind === 'heart') {
            info.push('Xuất hiện: sau Cửu Trọng Thiên Kiếp');
        } else {
            if (d.realm !== undefined) tag += ' · ' + REALMS[d.realm].name;
            const sk = BOSS_SKILLS[d.id];
            if (sk) info.push('Chiêu: ' + sk.map(k => BOSS_SKILL_NAME[k]).join(', '));
        }
    } else {
        info.push('Xuất hiện: từ phút ' + mmss(d.minTime) + (d.maxTime !== undefined ? ' đến ' + mmss(d.maxTime) : ' trở đi'));
        const tags: string[] = [];
        if (d.flying) tags.push('bay qua cây / sông');
        if (d.ranged) tags.push('bắn từ xa');
        tags.push('có thể thành tinh anh');
        info.push('Đặc tính: ' + tags.join(', '));
    }
    return {
        icon: d.sprite || '', shape: d.shape, c2: d.c2, name: d.name, tag, color: d.c1,
        desc: d.desc || '', info, stats: monsterStats(d), tint: d.tint,
    };
}

/** Đồ Giám: tra cứu vật phẩm, yêu thú, Yêu Vương. Bấm vào ô để xem chi tiết. */
export class CodexScreen {
    root: Node;
    private tabs: Entry[][];
    private tabBtns: Node[] = [];
    private tab = 0;
    private sel = 0;
    private grid: Node;
    private detail: Node;
    private detailWrap: Node = null as any;
    private detailH = 0;
    private detailScroll = 0;
    private dragY = 0;
    private dragging = false;
    private selG: Graphics;
    private cells: Node[] = [];
    private gw: number;
    private gh: number;
    private dw: number;
    private dh: number;
    // màn hình dọc: lưới 4 cột ở trên, chi tiết ở dưới
    private P = false;
    private cols = 3;
    private bossSel = 0;
    private pad = 14;
    private cellH = 132;
    private cellW = 0;

    constructor(parent: Node, w: number, h: number, realm: number, realms: Realm[], prevBossAlive: boolean, onClose: () => void) {
        this.root = mkNode('CodexScreen', parent, 0, 0, w, h);
        this.root.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const bg = mkGfx('Bg', this.root);
        bg.fillColor = rgba(8, 10, 20, 240);
        bg.rect(-w / 2, -h / 2, w, h);
        bg.fill();
        const P = h > w;
        this.P = P;

        const mons = ENEMIES.slice().sort((a, b) => a.minTime - b.minTime).map(d => monsterEntry(d, false));
        // Yêu Vương của cảnh giới hiện tại; nếu Yêu Vương cảnh trước chưa bị diệt thì hiện thêm con đó
        const bosses: Entry[] = [];
        if (realm > 0 && prevBossAlive) bosses.push(monsterEntry(REALM_BOSSES[realmBossIndex(realms.length, realm - 1)], true));
        // cảnh cuối vẫn có Yêu Vương canh cửa thiên kiếp; Tâm Ma chỉ xuất hiện sau Cửu Trọng Thiên Kiếp nên đứng sau
        this.bossSel = bosses.length;
        bosses.push(monsterEntry(REALM_BOSSES[realmBossIndex(realms.length, realm)], true));
        if (realm >= realms.length - 1) bosses.push(monsterEntry(FINAL_BOSS, true));
        this.tabs = [DROPS, mons, bosses];

        if (P) {
            // màn hình dọc: tiêu đề, tab, lưới 4 cột, chi tiết bên dưới, nút quay lại ở đáy
            mkLabel(this.root, 'ĐỒ GIÁM', 26, hex('#ffd76a'), 0, h / 2 - 44, { bold: true, outline: true, width: w - 40 });
            const names = ['Vật phẩm', 'Yêu thú', 'Yêu Vương'];
            const tw = (w - 40) / 3 - 6;
            for (let i = 0; i < names.length; i++) {
                this.tabBtns.push(mkButton(this.root, names[i], -(w - 40) / 2 + tw / 2 + i * (tw + 6), h / 2 - 84, tw, 38, '#2a3448', () => this.selectTab(i), 14));
            }
            // máy thấp (ví dụ 667px): ô thấp, chi tiết vẫn có đủ chỗ cho mô tả và chỉ số
            this.cols = 4; this.pad = 6; this.cellH = 76;
            this.gw = w - 24;
            this.cellW = (this.gw - this.pad * (this.cols + 1)) / this.cols;
            const top = h / 2 - 108;
            this.gh = 3 * this.cellH + 4 * this.pad;
            const gx = -w / 2 + 12;
            const gp = mkGfx('GridPanel', this.root);
            panel(gp, gx, top - this.gh, this.gw, this.gh, 14, rgba(18, 22, 36, 240), rgba(255, 255, 255, 40), 2);
            const dTop = top - this.gh - 12, dBottom = -h / 2 + 60;
            this.dw = this.gw;
            this.dh = dTop - dBottom;
            const dp = mkGfx('DetailPanel', this.root);
            panel(dp, gx, dBottom, this.dw, this.dh, 14, rgba(18, 22, 36, 240), rgba(255, 255, 255, 40), 2);
            this.grid = mkNode('Grid', this.root, gx, top);
            this.selG = mkGfx('Sel', this.root, gx, top);
            this.detail = mkNode('Detail', this.root, gx + this.dw / 2, dTop - this.dh / 2, this.dw, this.dh);
            mkButton(this.root, '← Quay lại', 0, -h / 2 + 28, w - 40, 40, '#5a3030', () => onClose(), 17);
        } else {
        mkLabel(this.root, 'ĐỒ GIÁM', 40, hex('#ffd76a'), 0, h / 2 - 44, { bold: true, outline: true });
        const names = ['Vật phẩm', 'Yêu thú', 'Yêu Vương'];
        for (let i = 0; i < names.length; i++) {
            this.tabBtns.push(mkButton(this.root, names[i], (i - 1) * 190, h / 2 - 100, 170, 44, '#2a3448', () => this.selectTab(i), 18));
        }
        mkButton(this.root, '← Quay lại', w / 2 - 110, h / 2 - 44, 180, 46, '#5a3030', () => onClose(), 18);

        // lưới ô bên trái, chi tiết bên phải
        const top = h / 2 - 136, bottom = -h / 2 + 24;
        this.gh = top - bottom;
        this.gw = Math.min(620, w * 0.48);
        this.dw = w - 72 - this.gw;
        this.dh = this.gh;
        const gx = -w / 2 + 24, dx = gx + this.gw + 24;
        const gp = mkGfx('GridPanel', this.root);
        panel(gp, gx, bottom, this.gw, this.gh, 14, rgba(18, 22, 36, 240), rgba(255, 255, 255, 40), 2);
        const dp = mkGfx('DetailPanel', this.root);
        panel(dp, dx, bottom, this.dw, this.dh, 14, rgba(18, 22, 36, 240), rgba(255, 255, 255, 40), 2);
        this.grid = mkNode('Grid', this.root, gx, top);
        this.selG = mkGfx('Sel', this.root, gx, top);
        this.detail = mkNode('Detail', this.root, dx + this.dw / 2, top - this.dh / 2, this.dw, this.dh);
        this.cellW = (this.gw - this.pad * (this.cols + 1)) / this.cols;
        }
        // chi tiết cuộn được: nội dung Yêu Vương dài không tràn khỏi khung
        this.detail.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT;
        this.detailWrap = mkNode('DetailContent', this.detail, 0, this.dh / 2, this.dw, this.dh);
        this.detail.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            e.propagationStopped = true;
            this.dragging = false;
            this.dragY = e.getUILocation().y;
        }, this);
        this.detail.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            e.propagationStopped = true;
            const y = e.getUILocation().y;
            if (!this.dragging) {
                if (Math.abs(y - this.dragY) < 6) return;
                this.dragging = true;
            }
            this.detailScroll -= y - this.dragY;
            this.dragY = y;
            this.applyDetailScroll();
        }, this);
        const endDrag = () => { this.dragging = false; };
        this.detail.on(Node.EventType.TOUCH_END, endDrag, this);
        this.detail.on(Node.EventType.TOUCH_CANCEL, endDrag, this);
        this.detail.on(Node.EventType.MOUSE_WHEEL, (e: EventMouse) => {
            this.detailScroll -= e.getScrollY();
            this.applyDetailScroll();
        }, this);
        this.selectTab(0);
    }

    private applyDetailScroll() {
        const max = Math.max(0, this.detailH - this.dh + 8);
        this.detailScroll = Math.max(0, Math.min(max, this.detailScroll));
        this.detailWrap.setPosition(0, this.dh / 2 + this.detailScroll);
    }

    private selectTab(i: number) {
        this.tab = i;
        this.sel = i === 2 ? this.bossSel : 0;
        this.buildGrid();
        this.showDetail();
        for (let k = 0; k < this.tabBtns.length; k++) {
            const l = this.tabBtns[k].getComponentInChildren(Label)!;
            l.color = k === i ? hex('#ffd76a') : WHITE;
        }
    }

    private buildGrid() {
        this.grid.destroyAllChildren();
        this.cells.length = 0;
        const list = this.tabs[this.tab];
        const cols = this.cols, pad = this.pad, P = this.P;
        const cw = this.cellW, ch = this.cellH;
        for (let i = 0; i < list.length; i++) {
            const e = list[i];
            const cx = pad + cw / 2 + (i % cols) * (cw + pad);
            const cy = -pad - ch / 2 - Math.floor(i / cols) * (ch + pad);
            const cell = mkNode('Cell', this.grid, cx, cy, cw, ch);
            const g = cell.addComponent(Graphics);
            const col = hex(e.color);
            panel(g, -cw / 2, -ch / 2, cw, ch, 10, rgba(28, 34, 52, 245), new Color(col.r, col.g, col.b, 160), 2);
            if (P) {
                this.icon(cell, e, 34, 0, ch / 2 - 20);
                mkLabel(cell, e.name, 11, lighten(col, 0.3), 0, -ch / 2 + 4, { bold: true, width: cw - 6, anchorY: 0 });
            } else {
                this.icon(cell, e, 72, 0, 16);
                mkLabel(cell, e.name, 14, lighten(col, 0.3), 0, -ch / 2 + 20, { bold: true, width: cw - 12 });
            }
            cell.on(Node.EventType.TOUCH_END, (ev: EventTouch) => {
                ev.propagationStopped = true;
                this.sel = i;
                this.showDetail();
            }, this);
            this.cells.push(cell);
        }
    }

    private icon(parent: Node, e: Entry, size: number, x: number, y: number) {
        if (e.icon && Sprites.has(e.icon)) {
            const sp = Sprites.make(parent, e.icon, size, size, x, y);
            if (e.tint) sp.color = hex(e.tint);
        } else if (e.shape) {
            // hình vẽ bằng code: thu về vừa ô (thân chiếm khoảng ±1.8r)
            const n = mkNode('Shape', parent, x, y);
            Art.enemy(n.addComponent(Graphics), e.shape, hex(e.color), hex(e.c2 || e.color), size * 0.26);
        }
    }

    private showDetail() {
        const d = this.detailWrap;
        d.destroyAllChildren();
        this.detailScroll = 0;
        const e = this.tabs[this.tab][this.sel];
        // viền vàng quanh ô đang xem
        const g = this.selG;
        g.clear();
        const cell = this.cells[this.sel];
        if (cell) {
            const p = cell.position;
            const cw = this.cellW, ch = this.cellH;
            g.lineWidth = 3;
            g.strokeColor = hex('#ffd76a');
            g.roundRect(p.x - cw / 2 - 3, p.y - ch / 2 - 3, cw + 6, ch + 6, 12);
            g.stroke();
        }
        if (!e) return;
        const col = hex(e.color);
        const P = this.P;
        // màn dọc: icon bên trái, tên và loại nằm cạnh icon, mô tả và chỉ số ở dưới (khớp khung thấp)
        const iS = P ? 60 : 160;
        const ix = P ? -this.dw / 2 + 46 : 0, iy = P ? -44 : -110;
        const glow = mkGfx('Glow', d, ix, iy);
        glow.fillColor = new Color(col.r, col.g, col.b, 40);
        glow.circle(0, 0, iS * 0.5);
        glow.fill();
        this.icon(d, e, iS, ix, iy);
        if (P) {
            const tx = -this.dw / 2 + 92;
            mkLabel(d, e.name, 18, lighten(col, 0.3), tx, -24, { bold: true, outline: true, anchorX: 0, width: this.dw - 110 });
            mkLabel(d, e.tag.toUpperCase(), 11, rgba(170, 180, 205), tx, -50, { bold: true, anchorX: 0 });
        } else {
            mkLabel(d, e.name, 28, lighten(col, 0.3), 0, -222, { bold: true, outline: true, width: this.dw - 20 });
            mkLabel(d, e.tag.toUpperCase(), 14, rgba(170, 180, 205), 0, -252, { bold: true });
        }
        let y = P ? -80 : -278;
        const tw = this.dw - (P ? 36 : 60);
        const desc = mkLabel(d, e.desc, P ? 13 : 17, rgba(225, 230, 245), 0, y, { width: tw, anchorY: 1 });
        y -= Math.max(P ? 17 : 24, labelHeight(desc)) + (P ? 8 : 12);
        if (e.stats) {
            y -= P ? 6 : 8;
            y = this.statBars(e.stats, y, tw, P);
            y -= P ? 4 : 8;
        }
        for (const line of e.info) {
            const l = mkLabel(d, line, P ? 12 : 15, hex('#ffd76a'), 0, y, { width: tw, anchorY: 1 });
            y -= Math.max(P ? 15 : 20, labelHeight(l)) + (P ? 3 : 6);
        }
        this.detailH = Math.max(0, -y + 8);
        this.applyDetailScroll();
    }

    /** 4 thanh bar chỉ số xếp 2x2 cho gọn, tránh tràn khung khi thông tin Yêu Vương dài */
    private statBars(stats: { label: string; frac: number; color: string }[], y: number, tw: number, P: boolean): number {
        const rowH = 22, gapX = 12;
        const cw = (tw - gapX) / 2;
        for (let k = 0; k < stats.length; k++) {
            this.statBar(-tw / 2 + (k % 2) * (cw + gapX), y - Math.floor(k / 2) * rowH, cw, stats[k], P);
        }
        return y - 2 * rowH;
    }

    private statBar(x: number, y: number, w: number, s: { label: string; frac: number; color: string }, P: boolean) {
        const lw = P ? 64 : 82;
        mkLabel(this.detailWrap, s.label, P ? 10 : 12, rgba(190, 195, 210), x, y, { anchorX: 0 });
        const bw = Math.max(20, w - lw);
        const g = mkGfx('Stat', this.detailWrap, x + lw, y);
        g.fillColor = rgba(255, 255, 255, 25);
        g.roundRect(0, -4, bw, 8, 4); g.fill();
        if (s.frac > 0.005) {
            g.fillColor = hex(s.color);
            g.roundRect(0, -4, Math.max(4, bw * s.frac), 8, 4); g.fill();
        }
    }

    update(_dt: number) { }

    destroy() {
        if (this.root.isValid) this.root.destroy();
    }
}
