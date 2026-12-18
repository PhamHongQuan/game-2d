import { Node, Graphics, Color, Label, Sprite, UITransform } from 'cc';
import { mkNode, mkClose, mkOverlay, mkGfx, mkLabel, mkButton, hex, rgba, panel, fmtTime, setText, labelHeight, labelWidth, mkVolumeRow, WHITE, PAL, BTN, FS, RAD } from '../core/UI';
import { Save, tierOf, weekIndex, TIER_HP, ascendPct } from '../core/Save';
import { CHARACTERS } from '../data/Characters';
import type { Character } from '../data/Characters';
import { REALMS, STAGES, stageOfLevel, LEVELS_PER_REALM, auraStyleOf, maxLevelOf } from '../data/Realms';
import { BALANCE, TONG_MON, tongMonCost } from '../data/Balance';
import { BEASTS, beastOf, ownsBeast } from '../data/Beasts';
import { beastView, beastIcon } from '../game/BeastView';
import type { BeastView } from '../game/BeastView';
import { Art, makePalette } from '../game/Art';
import { Aura } from '../game/Aura';
import { Sprites } from '../game/Sprites';
import { Audio } from '../core/Audio';
import { PreviewScreen } from './PreviewScreen';
import { SceneryBg } from './SceneryBg';
import { getCharacter, isCharacterUnlocked } from '../data/Characters';
import { DEV_MODE } from '../data/Dev';
import { DexScreen } from './DexScreen';
import { Net } from '../core/Net';
import { showAccount, showBoard, showConflict, showSocial, showFeedback } from './OnlineScreen';
import { CoopLobby, showWeeklyMode } from './CoopScreen';
import { today, questDesc, claim, claimable, secsToReset } from '../data/Daily';
import type { Quest } from '../data/Daily';

interface Mote { x: number; y: number; vy: number; s: number; ph: number; }

/** icon ô: vẽ tại (cx, cy) trong ô cha, cỡ size */
type IconFn = (parent: Node, cx: number, cy: number, size: number) => void;

/** hình pixel có sẵn trong atlas, dùng tạm khi icon riêng của từng tính năng chưa có */
const ICON_FALLBACK: { [k: string]: string } = {
    icon_week: 'poi_banner_r',
    icon_board: 'icon_phap_tuong',
    icon_tong_mon: 'poi_torii',
    icon_book: 'icon_ngo_tinh',
    icon_quest: 'proj_phu_la',
    icon_medal: 'icon_kim_cang',
};

/** icon pixel: ưu tiên ảnh riêng, thiếu thì lấy hình atlas tạm */
const iconPic = (name: string): IconFn => (p, cx, cy, s) => {
    const alt = ICON_FALLBACK[name];
    if (Sprites.has(name)) Sprites.make(p, name, s, s, cx, cy);
    else if (alt && Sprites.has(alt)) Sprites.make(p, alt, s, s, cx, cy);
};

/** Đạo Hữu: thiếu ảnh riêng thì hai nhân vật đứng cạnh nhau */
const iconFriends: IconFn = (p, cx, cy, s) => {
    if (Sprites.has('icon_friends')) { Sprites.make(p, 'icon_friends', s, s, cx, cy); return; }
    const c = Math.round(s * 0.9);
    if (Sprites.has('char_phu_tu_d0')) Sprites.make(p, 'char_phu_tu_d0', c, c, cx + s * 0.2, cy + 2);
    if (Sprites.has('char_kiem_tu_d0')) Sprites.make(p, 'char_kiem_tu_d0', c, c, cx - s * 0.2, cy);
};

/** Màn hình chọn nhân vật / sơn môn */
export class SelectScreen {
    root: Node;
    private w: number;
    private h: number;
    private t = 0;
    private auras: Aura[] = [];
    private realmIdx = 0;
    private realmCount = REALMS.length;
    private realmTimer = 0;
    private bg: SceneryBg;
    private motesG: Graphics;
    private motes: Mote[] = [];
    private tmp = new Color();
    private previews: { sp: Sprite; frames: string[][] }[] = [];
    /** linh thú đang mang, chuyển động sau lưng nhân vật trên thẻ */
    private beastAnim: BeastView | null = null;
    private preview: PreviewScreen | null = null;
    private lobby: CoopLobby | null = null;
    private charIdx = 0;
    private card: Node | null = null;
    private cardX = 0;
    private portrait = false;
    private cardS = 1; // màn hình dọc: thu thẻ nhân vật vừa khung
    private cardY = 0;
    private idxLabel: Label = null!;
    private goldLabel: Label = null!;
    /** ô nhiệm vụ ngày: gắn chấm số khi có thưởng chờ nhận */
    private dailyTile: Node | null = null;
    private netOff: (() => void)[] = [];

    constructor(parent: Node, w: number, h: number, onStart: (id: string) => void) {
        this.w = w;
        this.h = h;
        this.portrait = h > w;
        this.root = mkNode('SelectScreen', parent, 0, 0, w, h);
        Net.idle();
        this.bg = new SceneryBg(this.root, w, h);
        this.motesG = mkGfx('Motes', this.root);
        // nạp sẵn cho thẻ nhân vật, Vạn Thú Các, Luyện Công Trường và Tuyệt Kỹ trong ván; dải của nhân vật đang xem nạp xong thì dựng lại thẻ
        Sprites.loadBeasts(BEASTS.map(b => 'beast_' + b.id), (name) => {
            const B = beastOf(CHARACTERS[this.charIdx].id);
            if (this.root.isValid && B && name === 'beast_' + B.id) this.showChar(this.charIdx, onStart);
        });
        // dữ liệu vừa tải từ máy chủ thì dựng lại màn hình cho đúng vàng, nhân vật đã mở
        this.netOff.push(Net.on('load', () => onStart('__refresh__')));
        this.netOff.push(Net.on('conflict', () => showConflict(this.root, w, h, () => { })));
        if (Net.conflict) showConflict(this.root, w, h, () => { });
        for (let i = 0; i < 50; i++) {
            this.motes.push({ x: (Math.random() - 0.5) * w, y: (Math.random() - 0.5) * h, vy: 10 + Math.random() * 25, s: 1 + Math.random() * 2, ph: Math.random() * 6 });
        }

        // màn hình dọc (điện thoại): bố cục riêng, xếp từ trên xuống; màn hình ngang giữ nguyên
        if (this.portrait) {
            this.buildPortrait(onStart);
            const run = Save.loadRun();
            if (run) this.showResume(run, onStart);
            return;
        }
        mkLabel(this.root, 'TU TIÊN: VẠN YÊU SINH TỒN', 46, PAL.gold, 0, h / 2 - 62, { bold: true, outline: true });
        // nút cài đặt góc trên trái: nhạc và âm thanh nằm trong đó
        mkButton(this.root, 'CÀI ĐẶT', -w / 2 + 95, h / 2 - 34, 150, 40, BTN.back, () => this.showSettings(), 16);
        if (DEV_MODE) mkButton(this.root, 'DEV', -w / 2 + 95 + 166, h / 2 - 34, 90, 40, BTN.gold, () => this.showDevPanel(onStart), 16);
        this.goldLabel = mkLabel(this.root, 'Kho vàng: ' + Save.data.gold, 22, PAL.gold, w / 2 - 28, h / 2 - 30, { anchorX: 1, bold: true, outline: true });
        // ---- cột trái: từng nhân vật, < > để chuyển ----
        this.cardX = -w / 2 + 260;
        this.idxLabel = mkLabel(this.root, '', 16, PAL.textDim, this.cardX, 238, { bold: true });
        mkButton(this.root, '<', this.cardX - 235, -30, 44, 80, BTN.back, () => this.showChar(this.charIdx - 1, onStart), 22);
        mkButton(this.root, '>', this.cardX + 235, -30, 44, 80, BTN.back, () => this.showChar(this.charIdx + 1, onStart), 22);
        this.showChar(0, onStart);

        // ---- cột phải: các tính năng (chưa làm thì bấm sẽ báo đang phát triển) ----
        const wk = weekIndex();
        const wkBest = Save.data.weekly.week === wk ? fmtTime(Save.data.weekly.time) : '';
        // khối tính năng giữa vùng trống bên phải thẻ nhân vật: ô lớn Thí Luyện Tuần, dưới là lưới 3 cột x 2 hàng
        const gp = 12, tw = 150, th = 150, heroH = 130, colW = 3 * tw + 2 * gp;
        const cardR = this.cardX + 200 + 60, cx = (cardR + w / 2) / 2 + 100;
        const top = -30 + (heroH + gp + 2 * th + gp) / 2;
        this.heroTile(cx, top - heroH / 2, colW, heroH, wkBest, onStart);
        this.navGrid(cx, top - heroH - gp, 3, tw, th, gp, 17);

        // có ván đang chơi dở (đóng trình duyệt giữa chừng) -> hỏi chơi tiếp
        const run = Save.loadRun();
        if (run) this.showResume(run, onStart);
    }

    /** bố cục màn hình dọc: tiêu đề, thẻ nhân vật ở giữa (thu vừa khung), các ô tính năng xếp hàng ở dưới */
    private buildPortrait(onStart: (id: string) => void) {
        const w = this.w, h = this.h;
        // kho vàng góc trên bên trái, cùng hàng với nút cài đặt (bên phải)
        this.goldLabel = mkLabel(this.root, 'Kho vàng: ' + Save.data.gold, 18, PAL.gold, -w / 2 + 16, h / 2 - 34, { anchorX: 0, bold: true, outline: true });
        mkLabel(this.root, 'TU TIÊN: VẠN YÊU SINH TỒN', 24, PAL.gold, 0, h / 2 - 86, { bold: true, outline: true, width: w - 40 });
        mkButton(this.root, 'CÀI ĐẶT', w / 2 - 95, h / 2 - 34, 150, 40, BTN.back, () => this.showSettings(), 16);
        if (DEV_MODE) mkButton(this.root, 'DEV', w / 2 - 210, h / 2 - 34, 64, 40, BTN.gold, () => this.showDevPanel(onStart), 14); // dev: cùng hàng trên, ngay bên trái Cài đặt

        // thẻ nhân vật: vùng giữa, từ dưới phần tiêu đề đến trên hàng ô tính năng
        const top = h / 2 - 118, bottom = -h / 2 + 300; // đáy thẻ nằm trên khối ô tính năng dưới cùng
        this.cardY = (top + bottom) / 2;
        this.cardS = Math.min(1, (top - bottom) / 560, (w - 120) / 400);
        const cardHalfW = 200 * this.cardS;
        this.idxLabel = mkLabel(this.root, '', 16, PAL.textDim, 0, this.cardY - 280 * this.cardS - 16, { bold: true });
        mkButton(this.root, '<', -cardHalfW - 30, this.cardY, 40, 80, BTN.back, () => this.showChar(this.charIdx - 1, onStart), 22);
        mkButton(this.root, '>', cardHalfW + 30, this.cardY, 40, 80, BTN.back, () => this.showChar(this.charIdx + 1, onStart), 22);
        this.showChar(0, onStart);

        // đáy màn hình: ô Thí Luyện Tuần, dưới là lưới 3 cột x 2 hàng
        const gp = 8, rowW = w - 32, sw = (rowW - 2 * gp) / 3, sh = 84, heroH = 72;
        const gridTop = -h / 2 + 14 + 2 * sh + gp;
        const wk = weekIndex();
        const wkBest = Save.data.weekly.week === wk ? fmtTime(Save.data.weekly.time) : '';
        this.heroTile(0, gridTop + gp + heroH / 2, rowW, heroH, wkBest, onStart);
        this.navGrid(0, gridTop, 3, sw, sh, gp, 13);
    }

    /** ô lớn Thí Luyện Tuần: huy hiệu icon bên trái, tên và kỷ lục bên phải */
    private heroTile(x: number, y: number, w: number, h: number, best: string, onStart: (id: string) => void) {
        const b = mkButton(this.root, '', x, y, w, h, '#4a2f5e', () => this.startWeekly(onStart), 16); // màu riêng
        const P = this.portrait, pad = P ? 12 : 16;
        const r = Math.min(P ? 26 : 44, h / 2 - pad + 2);
        const bx = -w / 2 + pad + r;
        this.badge(b, bx, 0, r, iconPic('icon_week'));
        const left = bx + r + (P ? 12 : 18), tw = w / 2 - pad - left - (P ? 20 : 30);
        const title = mkLabel(b, 'THÍ LUYỆN TUẦN', P ? 20 : 30, PAL.cream, left, P ? 0 : 6, { anchorX: 0, anchorY: 0, bold: true, outline: true, width: tw });
        const sub = mkLabel(b, '', FS.body, PAL.gold, left, P ? -4 : -2, { anchorX: 0, anchorY: 1, width: tw });
        if (P) {
            // màn dọc hẹp: chữ xuống dòng sẽ tràn khỏi ô, giữ mỗi dòng một hàng và tự thu nhỏ cho vừa
            for (const [l, lh] of [[title, 26], [sub, 22]] as [Label, number][]) {
                l.overflow = Label.Overflow.SHRINK;
                l.node.getComponent(UITransform)!.setContentSize(tw, lh);
            }
        }
        const upd = () => { if (sub.isValid) setText(sub, !Net.user ? 'Đăng nhập để chơi' : best ? 'Kỷ lục ' + best : 'Chưa có kỷ lục'); };
        upd();
        this.netOff.push(Net.on('auth', upd));
        if (!P) mkLabel(b, 'Bản đồ cố định cả tuần', 15, PAL.textDim, left, -26, { anchorX: 0, anchorY: 1, width: tw });
        mkLabel(b, '>', P ? 24 : 32, PAL.goldLight, w / 2 - pad - (P ? 6 : 10), 2, { bold: true });
    }

    /** lưới ô tính năng, hàng đầu có mép trên tại top; mọi ô cùng kiểu: huy hiệu icon căn giữa, tên ở dải dưới */
    private navGrid(cx: number, top: number, cols: number, tw: number, th: number, gp: number, fs: number) {
        const items: [string, string, IconFn, () => void][] = [
            ['THIÊN BẢNG', '#2c4566', iconPic('icon_board'), () => showBoard(this.root, this.w, this.h)], // màu riêng
            ['TÔNG MÔN', '#6b4e22', iconPic('icon_tong_mon'), () => this.showTongMon()], // màu riêng
            ['TÀNG KINH CÁC', '#2f5a48', iconPic('icon_book'), () => this.showDex()], // màu riêng
            ['ĐẠO HỮU', '#2a5662', iconFriends, () => showSocial(this.root, this.w, this.h)], // màu riêng
            ['NHIỆM VỤ', '#6a3440', iconPic('icon_quest'), () => this.showDaily(() => this.dailyBadge())], // màu riêng
            ['THÀNH TÍCH', '#463a72', iconPic('icon_medal'), () => this.showRecords()], // màu riêng
        ];
        const x0 = cx - (cols * tw + (cols - 1) * gp) / 2 + tw / 2;
        items.forEach(([name, col, icon, fn], i) => {
            const x = x0 + (i % cols) * (tw + gp), y = top - th / 2 - Math.floor(i / cols) * (th + gp);
            const b = this.navTile(x, y, tw, th, name, col, icon, fn, fs);
            if (name === 'ĐẠO HỮU') this.onlineBadge(b, tw, th);
            if (name === 'NHIỆM VỤ') { this.dailyTile = b; this.dailyBadge(); }
        });
    }

    private navTile(x: number, y: number, w: number, h: number, title: string, col: string, icon: IconFn, fn: () => void, fs: number): Node {
        const b = mkButton(this.root, '', x, y, w, h, col, fn, 16);
        const g = mkGfx('Face', b);
        // dải tối dưới đáy giữ tên, mép trên vuông
        const band = fs + 14;
        g.fillColor = rgba(0, 0, 0, 70);
        g.roundRect(-w / 2 + 2, -h / 2 + 2, w - 4, band, 8); g.fill();
        g.rect(-w / 2 + 2, -h / 2 + band - 6, w - 4, 8); g.fill();
        mkLabel(b, title, fs, PAL.cream, 0, -h / 2 + 2 + band / 2 + Math.round(fs * 0.15), { bold: true, outline: true });
        const areaBot = -h / 2 + band + 2, areaTop = h / 2 - 6;
        const r = Math.min(40, (areaTop - areaBot) / 2 - 2, w / 2 - 10);
        this.badge(b, 0, (areaTop + areaBot) / 2, r, icon);
        return b;
    }

    /** huy hiệu tròn: nền tối, viền vàng mờ, icon nằm giữa */
    private badge(parent: Node, x: number, y: number, r: number, icon: IconFn) {
        const g = mkGfx('Badge', parent);
        panel(g, x - r, y - r, 2 * r, 2 * r, r, rgba(0, 0, 0, 80), rgba(255, 215, 106, 140), 2);
        icon(parent, x, y, Math.round(r * 1.45));
    }

    /** chấm số nhỏ ở góc trên phải ô */
    private pip(parent: Node, w: number, h: number, text: string, col: Color): Node {
        const pw = Math.max(24, text.length * 9 + 12);
        const n = mkNode('Pip', parent, w / 2 - 6 - pw / 2, h / 2 - 18);
        panel(n.addComponent(Graphics), -pw / 2, -12, pw, 24, 12, col, rgba(10, 10, 18, 255), 2);
        mkLabel(n, text, 16, WHITE, 0, 1, { bold: true, outline: true });
        return n;
    }

    /** Đạo Hữu: số người online, ẩn khi chưa kết nối */
    private onlineBadge(b: Node, w: number, h: number) {
        let pip: Node | null = null;
        const upd = () => {
            if (!b.isValid) return;
            if (pip) pip.destroy();
            pip = Net.online > 0 ? this.pip(b, w, h, '' + Net.online, PAL.jade) : null;
        };
        upd();
        this.netOff.push(Net.on('online', upd));
    }

    /** Nhiệm Vụ: số nhiệm vụ xong chưa nhận */
    private dailyBadge() {
        const b = this.dailyTile;
        if (!b || !b.isValid) return;
        const old = b.getChildByName('Pip');
        if (old) old.destroy();
        const n = claimable(), ui = b.getComponent(UITransform)!;
        if (n > 0) this.pip(b, ui.width, ui.height, '' + n, PAL.hp);
    }

    /** nhiệm vụ hằng ngày: 3 dòng, mỗi dòng mô tả, thanh tiến độ và nút nhận vàng */
    private showDaily(onChange: () => void) {
        const w = this.w, h = this.h, P = this.portrait;
        const ov = mkOverlay('Daily', this.root, w, h);
        const qs = today(), d = Save.data.daily;
        const rowH = P ? 96 : 86, pw = P ? Math.min(520, w - 24) : 640, ph = 130 + qs.length * rowH + 20;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
        mkLabel(ov, 'NHIỆM VỤ HẰNG NGÀY', FS.section, PAL.gold, 0, ph / 2 - 38, { bold: true, outline: true });
        mkClose(ov, pw, ph, () => ov.destroy());
        const left = secsToReset();
        mkLabel(ov, 'Làm mới sau ' + Math.floor(left / 3600) + ' giờ ' + Math.floor(left % 3600 / 60) + ' phút · Kho vàng: ' + Save.data.gold,
            P ? 13 : 16, PAL.gold, 0, ph / 2 - 72, { width: pw - 32, align: 'center' });
        const bw = P ? 112 : 150, x0 = -pw / 2 + 24, tw = pw - 48 - bw - 16, fs = P ? 14 : 17;
        qs.forEach((q, i) => {
            const y = ph / 2 - 110 - rowH / 2 - i * rowH, p = d.prog[i], done = p >= q.target;
            mkLabel(ov, questDesc(q), fs, done ? PAL.gold : WHITE, x0, y + 18, { anchorX: 0, width: tw, bold: true });
            const g = mkGfx('Bar', ov);
            const bh = 10, by = y - 10, fill = Math.min(1, p / q.target);
            panel(g, x0, by - bh / 2, tw, bh, 5, rgba(40, 46, 64));
            if (fill > 0) panel(g, x0, by - bh / 2, Math.max(bh, tw * fill), bh, 5, done ? PAL.gold : hex('#6fb4ff'));
            const prog = this.questProgress(q, p);
            if (prog) mkLabel(ov, prog, FS.note, PAL.textMute, x0, by - 18, { anchorX: 0 });
            const bx = pw / 2 - 24 - bw / 2;
            if (d.claimed[i]) mkButton(ov, 'ĐÃ NHẬN', bx, y, bw, 42, '#444', () => { }, P ? 13 : 15, false);
            else mkButton(ov, (done ? 'Nhận ' : '') + q.reward + ' vàng', bx, y, bw, 42, done ? BTN.gold : '#444', () => {
                if (!claim(i)) return;
                Audio.play('gold');
                setText(this.goldLabel, 'Kho vàng: ' + Save.data.gold);
                onChange();
                ov.destroy();
                this.showDaily(onChange);
            }, P ? 13 : 15, done);
        });
    }

    private questProgress(q: Quest, p: number): string {
        if (q.kind === 'survive') return fmtTime(p) + ' / ' + fmtTime(q.target);
        if (q.kind === 'realm') return p >= q.target ? 'Đã đạt' : 'Cao nhất hôm nay: ' + REALMS[p].name;
        if (q.kind === 'char' || q.kind === 'weekly') return p >= q.target ? 'Đã xong' : '';
        return p + ' / ' + q.target;
    }

    /** bảng thành tích + luân hồi, mở từ nút ở trang chủ */
    private showRecords(idx = this.charIdx) {
        const w = this.w, h = this.h, P = this.portrait;
        const n = CHARACTERS.length;
        idx = ((idx % n) + n) % n;
        const ch = CHARACTERS[idx];
        const ov = mkOverlay('Records', this.root, w, h, rgba(5, 8, 15, 205));
        const pw = Math.min(560, w - 32), x0 = -pw / 2 + 24, iw = pw - 48;
        const tier = tierOf(ch.id);
        // hàng chọn nhân vật: chật thì chia hai hàng
        const perRow = iw / n >= 96 ? n : Math.ceil(n / 2), chipRows = Math.ceil(n / perRow), chipH = P ? 32 : 34;
        const chipsH = chipRows * chipH + (chipRows - 1) * 8, heroH = P ? 64 : 72, statH = P ? 84 : 92;
        const ph = Math.min(h - 40, 70 + chipsH + 12 + heroH + 12 + statH + 20 + (tier > 0 ? 100 : 92) + 12);
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, RAD.big, PAL.panel, PAL.gold, 2);
        mkLabel(ov, 'THÀNH TÍCH', FS.section, PAL.gold, 0, ph / 2 - 42, { bold: true, outline: true });
        mkClose(ov, pw, ph, () => ov.destroy());
        const chipTop = ph / 2 - 70, cw = (iw - (perRow - 1) * 8) / perRow;
        CHARACTERS.forEach((c, i) => {
            const r = Math.floor(i / perRow), k = i % perRow, inRow = Math.min(perRow, n - r * perRow);
            const x = -((inRow - 1) * (cw + 8)) / 2 + k * (cw + 8), y = chipTop - chipH / 2 - r * (chipH + 8);
            mkButton(ov, c.title.split(' ').slice(0, 2).join(' '), x, y, cw, chipH, i === idx ? BTN.gold : BTN.tabOff, () => {
                if (i === idx) return;
                ov.destroy();
                this.showRecords(i);
            }, FS.note);
        });

        // thẻ nhân vật: hình bên trái, tên và trường phái bên phải
        const unlocked = isCharacterUnlocked(ch);
        const heroTop = chipTop - chipsH - 12, hy = heroTop - heroH / 2;
        const edge = PAL.gold.clone();
        edge.a = 70;
        panel(mkGfx('Hero', ov), x0, heroTop - heroH, iw, heroH, RAD.small, PAL.panelDeep, edge, 2);
        const sx = x0 + 16 + heroH / 2 - 8, sz = heroH - 12;
        if (Sprites.has('char_' + ch.id)) {
            const sp = Sprites.make(ov, 'char_' + ch.id, sz, sz, sx, hy - 2);
            if (!unlocked) sp.color = new Color(45, 45, 55, 255);
        } else {
            const art = mkNode('Art', ov, sx, hy - 8);
            const pal = unlocked
                ? makePalette(ch.robe, ch.robe2, ch.hair, ch.accent, ch.weapon)
                : makePalette('#3a3a44', '#2a2a33', '#1a1a20', '#4a4a55', ch.weapon);
            Art.cultivator(art.addComponent(Graphics), pal);
        }
        const tx = sx + sz / 2 + 12;
        mkLabel(ov, ch.name, FS.body, unlocked ? WHITE : PAL.textMute, tx, hy + 11, { anchorX: 0, bold: true });
        mkLabel(ov, ch.title, FS.note, PAL.textMute, tx, hy - 12, { anchorX: 0, width: x0 + iw - tx - 12 });
        if (!unlocked) mkLabel(ov, 'Chưa mở', FS.note, PAL.textMute, x0 + iw - 14, hy + 11, { anchorX: 1 });

        // ba ô chỉ số
        const cb = Save.data.bestBy[ch.id], has = !!cb && cb.runs > 0;
        let maxRuns = 1;
        for (const c of CHARACTERS) { const b = Save.data.bestBy[c.id]; if (b && b.runs > maxRuns) maxRuns = b.runs; }
        // thanh đầy = chạm Thiên Kiếp / đỉnh cảnh giới / nhân vật tu nhiều ván nhất
        const stats: [string, string, number, Color][] = [
            ['Sống lâu nhất', has ? fmtTime(cb.time) : '—', has ? cb.time / BALANCE.tribulationAt : 0, PAL.sky],
            ['Cảnh giới cao nhất', has ? cb.realmName : '—', has ? cb.level / maxLevelOf(ch.realms) : 0, PAL.gold],
            ['Số ván đã tu', '' + (cb ? cb.runs : 0), cb ? cb.runs / maxRuns : 0, PAL.violet],
        ];
        const statTop = heroTop - heroH - 12, sw = (iw - 16) / 3;
        const sg = mkGfx('Stats', ov);
        const bars = mkGfx('Bars', ov), bh = P ? 8 : 10;
        stats.forEach(([cap, val, frac, col], i) => {
            const cx = x0 + sw / 2 + i * (sw + 8), bx = cx - sw / 2 + 12, bw = sw - 24, by = statTop - statH + 12;
            panel(sg, cx - sw / 2, statTop - statH, sw, statH, RAD.small, PAL.panelDeep, edge, 2);
            mkLabel(ov, cap, FS.note, PAL.textMute, cx, statTop - 18, { width: sw - 12, align: 'center' });
            mkLabel(ov, val, FS.body, has ? col : PAL.textMute, cx, by + bh + (P ? 20 : 24), { bold: true, width: sw - 12, align: 'center' });
            const track = WHITE.clone();
            track.a = 18;
            bars.fillColor = track;
            bars.roundRect(bx, by, bw, bh, bh / 2);
            bars.fill();
            const f = Math.max(0, Math.min(1, frac));
            if (f > 0) {
                bars.fillColor = col;
                bars.roundRect(bx, by, Math.max(bh, bw * f), bh, bh / 2);
                bars.fill();
            }
            if (i === 1) {
                // vạch chia giữa các đại cảnh giới
                bars.fillColor = PAL.panelDeep;
                for (let k = 1; k < ch.realms.length; k++) bars.rect(bx + bw * k / ch.realms.length - 1, by, 2, bh);
                bars.fill();
            }
        });

        const dy = statTop - statH - 20;
        const dg = mkGfx('Divider', ov);
        dg.strokeColor = rgba(255, 215, 106, 70);
        dg.lineWidth = 1;
        dg.moveTo(-pw / 2 + 30, dy); dg.lineTo(pw / 2 - 30, dy);
        dg.stroke();

        if (tier > 0) {
            mkLabel(ov, 'LUÂN HỒI BẬC ' + tier, FS.body, PAL.gold, 0, dy - 26, { bold: true });
            const pct = ascendPct(tier);
            const cols: [string, string][] = [
                ['MÁU QUÁI', '+' + Math.round(TIER_HP * tier * 100) + '%'],
                ['MÁU BẢN THÂN', '+' + pct + '%'],
                ['SÁT THƯƠNG', '+' + pct + '%'],
            ];
            const cw = (pw - 60) / 3;
            cols.forEach(([cap, val], i) => {
                const cxx = -pw / 2 + 30 + cw * (i + 0.5);
                mkLabel(ov, cap, P ? 10 : 12, PAL.textMute, cxx, dy - 52, { bold: true });
                mkLabel(ov, val, FS.body, PAL.gold, cxx, dy - 76, { bold: true });
            });
        } else {
            mkLabel(ov, 'LUÂN HỒI', FS.body, PAL.gold, 0, dy - 26, { bold: true });
            mkLabel(ov, 'Phi thăng để mở', FS.note, PAL.textDim, 0, dy - 52, { width: pw - 60 });
            mkLabel(ov, 'Mỗi lần +5% máu, sát thương · tối đa 10 lần', FS.note, PAL.textMute, 0, dy - 74, { width: pw - 60 });
        }
    }

    /** Yêu Quái Đồ Giám: tất cả yêu quái, con đã gặp và chỉ số */
    private showDex() {
        const dex = new DexScreen(this.root, this.w, this.h, () => dex.root.destroy());
    }

    /** hộp cài đặt: thanh trượt âm lượng nhạc nền và hiệu ứng */
    private showSettings() {
        const w = this.w, h = this.h;
        const ov = mkOverlay('Settings', this.root, w, h);
        const pw = Math.min(460, w - 40), ph = 376;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
        mkLabel(ov, 'CÀI ĐẶT', 30, PAL.gold, 0, ph / 2 - 42, { bold: true, outline: true });
        mkClose(ov, pw, ph, () => ov.destroy());
        const ww = Math.min(340, pw - 60);
        mkVolumeRow(ov, ph / 2 - 110, ww, 'Nhạc nền', Save.data.musicVol, (v) => Audio.setMusicVol(v));
        mkVolumeRow(ov, ph / 2 - 190, ww, 'Hiệu ứng', Save.data.sfxVol, (v) => Audio.setSfxVol(v));
        mkButton(ov, Net.user ? 'Tài khoản: ' + Net.user.name : 'Đăng nhập · Đăng ký', 0, -ph / 2 + 100, Math.min(300, pw - 40), 44, BTN.ok, () => showAccount(this.root, w, h), 16);
        mkButton(ov, 'Góp ý', 0, -ph / 2 + 44, Math.min(300, pw - 40), 44, BTN.normal, () => Net.user ? showFeedback(this.root, w, h) : showAccount(this.root, w, h), 16);
    }

    /** chế độ dev: chọn cảnh giới và tầng bắt đầu cho nhân vật đang xem (kể cả chưa mở khoá) */
    private showDevPanel(onStart: (id: string) => void) {
        const w = this.w, h = this.h;
        const ov = mkOverlay('Dev', this.root, w, h);
        const P = this.portrait;
        const realms = CHARACTERS[this.charIdx].realms;
        // mỗi cảnh giới một nút, luôn vào ở giai đoạn Sơ Kỳ; xếp lưới 3 cột (màn dọc 2 cột)
        const cols = P ? 2 : 3, rows = Math.ceil(realms.length / cols);
        const pw = P ? Math.min(520, w - 24) : 640, rowH = 58, gap = 12;
        const ph = 170 + rows * rowH; // thêm chỗ cho nút thiên kiếp / vượt Độ Kiếp
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
        const charId = CHARACTERS[this.charIdx].id;
        mkLabel(ov, 'CHẾ ĐỘ DEV: CHỌN CẢNH GIỚI', P ? 20 : 26, PAL.gold, 0, ph / 2 - 40, P ? { bold: true, outline: true, width: pw - 24, align: 'center' } : { bold: true, outline: true });
        mkClose(ov, pw, ph, () => ov.destroy());
        mkLabel(ov, 'Nhân vật: ' + CHARACTERS[this.charIdx].name + '. Vào ở Sơ Kỳ, bất tử, chiêu ngẫu nhiên, không ghi kỷ lục.', FS.note, PAL.textDim, 0, ph / 2 - 74, { width: pw - 32, align: 'center' });
        const bw = (pw - 40 - (cols - 1) * gap) / cols;
        realms.forEach((r, ri) => {
            const c = ri % cols, rr = Math.floor(ri / cols);
            const lv = ri * LEVELS_PER_REALM + 1; // Sơ Kỳ của cảnh giới này
            const bx = -pw / 2 + 20 + bw / 2 + c * (bw + gap), by = ph / 2 - 124 - rr * rowH;
            mkButton(ov, r.name, bx, by, bw, 46, BTN.back, () => {
                ov.destroy();
                onStart('dev:' + lv + ':' + charId);
            }, P ? 16 : 18);
        });
        // vượt Độ Kiếp: vào thẳng cảnh giới cuối Đại Viên Mãn rồi phi thăng luôn
        const lvFinal = CHARACTERS[this.charIdx].maxLevel;
        // hai nút cạnh nhau: vào thẳng thiên kiếp (sét đánh) hoặc bỏ qua thiên kiếp để vào màn Tâm Ma
        const kw = Math.min(300, pw - 40) / 2 - 5;
        mkButton(ov, 'DEV · THIÊN KIẾP', -(kw / 2 + 5), -ph / 2 + 36, kw, 44, BTN.purple, () => {
            ov.destroy();
            onStart('dev:' + lvFinal + ':' + charId + ':loi');
        }, 14);
        mkButton(ov, 'DEV · VƯỢT ĐỘ KIẾP', kw / 2 + 5, -ph / 2 + 36, kw, 44, BTN.purple, () => {
            ov.destroy();
            onStart('dev:' + lvFinal + ':' + charId + ':skip');
        }, 14);
    }

    /** Tông Môn: dùng vàng nâng chỉ số vĩnh viễn cho mọi nhân vật; mua xong vẽ lại cả bảng */
    private showTongMon() {
        const w = this.w, h = this.h, P = this.portrait;
        const ov = mkOverlay('TongMon', this.root, w, h);
        const lvs = Save.data.tongMon;
        const rowH = Math.max(44, Math.min(P ? 66 : 56, (h - 40 - 206) / TONG_MON.length)); // cửa sổ thấp thì co dòng cho vừa
        const pw = P ? Math.min(520, w - 24) : 640, ph = 130 + TONG_MON.length * rowH + 76;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
        mkLabel(ov, 'TÔNG MÔN', FS.section, PAL.gold, 0, ph / 2 - 38, { bold: true, outline: true });
        mkClose(ov, pw, ph, () => ov.destroy());
        mkLabel(ov, 'Kho vàng: ' + Save.data.gold, FS.note, PAL.gold, 0, ph / 2 - 72, { width: pw - 32, align: 'center' });
        const reopen = () => {
            Save.save();
            setText(this.goldLabel, 'Kho vàng: ' + Save.data.gold);
            ov.destroy();
            this.showTongMon();
        };
        const bw = P ? 112 : 140, isz = 40;
        TONG_MON.forEach((t, i) => {
            const lv = lvs[t.id] || 0;
            const y = ph / 2 - 110 - rowH / 2 - i * rowH;
            const x0 = -pw / 2 + 24;
            if (Sprites.has(t.icon)) Sprites.make(ov, t.icon, isz, isz, x0 + isz / 2, y);
            const tx = x0 + isz + 12, tw = pw - 48 - isz - 12 - bw - 12;
            mkLabel(ov, t.name + '  ' + lv + '/' + t.max, FS.body, lv >= t.max ? PAL.gold : WHITE, tx, y + 11, { anchorX: 0, bold: true });
            mkLabel(ov, t.desc + ' mỗi cấp', FS.note, PAL.textMute, tx, y - 12, { anchorX: 0, width: tw });
            const bx = pw / 2 - 24 - bw / 2;
            if (lv >= t.max) {
                mkButton(ov, 'TỐI ĐA', bx, y, bw, 40, '#444', () => { }, P ? 14 : 16, false);
                return;
            }
            const cost = tongMonCost(t, lv);
            const can = Save.data.gold >= cost;
            mkButton(ov, cost + ' vàng', bx, y, bw, 40, can ? BTN.gold : '#444', () => {
                if (Save.data.gold < cost) return;
                Save.data.gold -= cost;
                lvs[t.id] = lv + 1;
                Audio.play('gold');
                reopen();
            }, P ? 14 : 16, can);
        });
        // tẩy điểm: hoàn đủ vàng đã tiêu để thử cách nâng khác
        let spent = 0;
        for (const t of TONG_MON) for (let l = 0; l < (lvs[t.id] || 0); l++) spent += tongMonCost(t, l);
        const by = -ph / 2 + 40;
        mkButton(ov, spent > 0 ? 'Tẩy điểm · hoàn ' + spent : 'Tẩy điểm', 0, by, 200, 46, spent > 0 ? BTN.danger : '#444', () => {
            if (spent <= 0) return;
            Save.data.gold += spent;
            Save.data.tongMon = {};
            reopen();
        }, P ? 13 : 15, spent > 0);
    }

    private showResume(run: any, onStart: (id: string) => void) {
        const w = this.w, h = this.h;
        const ov = mkOverlay('Resume', this.root, w, h);
        const pw = Math.min(560, w - 40), ph = 300, P = this.portrait;
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
        mkLabel(ov, 'VÁN TU LUYỆN ĐANG DỞ', FS.section, PAL.gold, 0, ph / 2 - 44, { bold: true, outline: true });
        const c = getCharacter(run.char);
        const lv = run.level || 1, rk = Math.min(c.realms.length - 1, run.realm || 0);
        mkLabel(ov, c.name, 22, WHITE, 0, ph / 2 - 84, { bold: true });
        const info = c.realms[rk].name + ' ' + STAGES[stageOfLevel(lv)] + ' · cấp ' + lv + ', đã sống ' + fmtTime(run.time || 0) + ', diệt ' + (run.kills || 0) + ' yêu thú';
        mkLabel(ov, info, FS.body, hex(c.realms[rk].c1), 0, ph / 2 - 120, { width: pw - 30 });
        mkButton(ov, 'Tiếp tục tu luyện', 0, -24, Math.min(320, pw - 40), 56, BTN.ok, () => onStart('__continue__'), P ? 16 : 21);
        mkButton(ov, 'Bỏ ván này, không nhận vàng', 0, -96, Math.min(320, pw - 40), 46, BTN.danger, () => {
            Save.clearRun();
            ov.destroy();
        }, 16);
    }



    /** Vạn Thú Các: mua linh thú bằng vàng, mang hoặc tháo cho nhân vật c */
    private showBeasts(c: Character, onChange: () => void) {
        const w = this.w, h = this.h, P = this.portrait;
        const ov = mkOverlay('Beasts', this.root, w, h);
        const rowH = Math.max(48, Math.min(P ? 70 : 62, (h - 40 - 206) / BEASTS.length));
        const pw = P ? Math.min(520, w - 24) : 640, ph = 130 + BEASTS.length * rowH + 40;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, PAL.panel, PAL.gold, 3);
        mkLabel(ov, 'VẠN THÚ CÁC', FS.section, PAL.gold, 0, ph / 2 - 38, { bold: true, outline: true });
        mkClose(ov, pw, ph, () => ov.destroy());
        mkLabel(ov, 'Kho vàng: ' + Save.data.gold, FS.note, PAL.gold, 0, ph / 2 - 72, { width: pw - 32, align: 'center' });
        const reopen = () => {
            Save.save();
            setText(this.goldLabel, 'Kho vàng: ' + Save.data.gold);
            ov.destroy();
            onChange();
            this.showBeasts(c, onChange);
        };
        const cur = beastOf(c.id);
        const bw = P ? 112 : 140, isz = 44;
        BEASTS.forEach((B, i) => {
            const y = ph / 2 - 110 - rowH / 2 - i * rowH, x0 = -pw / 2 + 24, col = hex(B.color);
            const pic = beastIcon(B);
            if (pic) Sprites.make(ov, pic, isz, isz, x0 + isz / 2, y);
            else {
                const g = mkGfx('Dot', ov, x0 + isz / 2, y);
                g.fillColor = col;
                g.circle(0, 0, isz * 0.32);
                g.fill();
            }
            const tx = x0 + isz + 12, tw = pw - 48 - isz - 12 - bw - 12;
            mkLabel(ov, B.name, FS.body, col, tx, y + 11, { anchorX: 0, bold: true });
            mkLabel(ov, B.desc, FS.note, PAL.textMute, tx, y - 12, { anchorX: 0, width: tw });
            const bx = pw / 2 - 24 - bw / 2;
            if (!ownsBeast(B.id)) {
                const can = Save.data.gold >= B.price;
                mkButton(ov, B.price > 0 ? B.price + ' vàng' : 'Nhận', bx, y, bw, 40, can ? BTN.gold : '#444', () => {
                    if (Save.data.gold < B.price) return;
                    Save.data.gold -= B.price;
                    Save.data.beasts.push(B.id);
                    Save.data.beastBy[c.id] = B.id; // vừa mua thì mang luôn cho nhân vật đang xem
                    Audio.play('gold');
                    Audio.play('beast_' + B.id);
                    reopen();
                }, P ? 14 : 16, can);
            } else if (cur === B) {
                mkButton(ov, 'Tháo', bx, y, bw, 40, BTN.danger, () => { delete Save.data.beastBy[c.id]; reopen(); }, P ? 14 : 16);
            } else {
                mkButton(ov, 'Mang', bx, y, bw, 40, BTN.ok, () => { Save.data.beastBy[c.id] = B.id; Audio.play('beast_' + B.id); reopen(); }, P ? 14 : 16);
            }
        });
        mkLabel(ov, 'Đang chọn cho ' + c.name, FS.note, PAL.textDim, 0, -ph / 2 + 30);
    }

    private buildCard(c: Character, x: number, y: number, cw: number, ch: number, onStart: (id: string) => void): Node {
        const unlocked = isCharacterUnlocked(c);
        const card = mkNode('Card_' + c.id, this.root, x, y, cw, ch);
        const g = card.addComponent(Graphics);
        const border = unlocked ? hex(c.robe2) : rgba(90, 90, 100);
        panel(g, -cw / 2, -ch / 2, cw, ch, 16, rgba(18, 22, 36, 235), border, 3);
        g.fillColor = rgba(255, 255, 255, 10);
        g.roundRect(-cw / 2 + 8, ch / 2 - 178, cw - 16, 170, 12);
        g.fill();

        // xem trước nhân vật + aura
        const prev = mkNode('Preview', card, 0, ch / 2 - 104);
        if (unlocked) {
            const aura = new Aura(prev, c.realms, auraStyleOf(c.id));
            aura.compact = true;
            aura.showRealmBack = true; // thẻ chọn nhân vật: nguyên anh / pháp tướng phía sau như trong trận
            aura.node.setScale(1.9, 1.9, 1);
            aura.front.setScale(1.9, 1.9, 1);
            this.auras.push(aura);
        }
        // linh thú đang mang: trên hào quang, ngay sau lưng nhân vật vì dựng sau Aura, trước hình nhân vật.
        // tranh quay mặt sang phải nên lệch trái
        const B = unlocked ? beastOf(c.id) : null;
        this.beastAnim = B ? beastView(prev, B, 176) : null;
        if (this.beastAnim) this.beastAnim.node.setPosition(-78, 14);
        if (Sprites.has('char_' + c.id)) {
            const sp = Sprites.make(prev, 'char_' + c.id, 128, 128, 0, 14);
            if (!unlocked) sp.color = new Color(45, 45, 55, 255);
            const anim = Sprites.dirAnim('char_' + c.id);
            if (anim) this.previews.push({ sp, frames: anim });
        } else {
            const art = mkNode('Art', prev);
            art.setScale(1.9, 1.9, 1);
            const pal = unlocked
                ? makePalette(c.robe, c.robe2, c.hair, c.accent, c.weapon)
                : makePalette('#3a3a44', '#2a2a33', '#1a1a20', '#4a4a55', c.weapon);
            Art.cultivator(art.addComponent(Graphics), pal);
        }
        // ô linh thú góc trên phải khung xem trước: tên con đang mang, bấm để mở Vạn Thú Các
        if (unlocked) {
            const B = beastOf(c.id);
            const bb = mkButton(card, B ? B.name : '+ Linh thú', cw / 2 - 72, ch / 2 - 28, 120, 30, BTN.back, () => this.showBeasts(c, () => this.showChar(this.charIdx, onStart)), 14);
            if (B) bb.getComponentInChildren(Label)!.color = hex(B.color);
        }
        // lớp trước của aura (mây kiếp, sét...) phải đè lên hình nhân vật
        for (const au of this.auras) if (au.front.parent === prev) au.front.setSiblingIndex(prev.children.length - 1);
        if (!unlocked) {
            const lg = mkGfx('Lock', prev, 0, 10);
            lg.lineWidth = 5;
            lg.strokeColor = hex('#c9a24a');
            lg.moveTo(-12, 0); lg.lineTo(-12, 12);
            lg.moveTo(12, 0); lg.lineTo(12, 12);
            lg.stroke();
            lg.circle(0, 12, 12);
            lg.stroke();
            lg.fillColor = hex('#e0b850');
            lg.roundRect(-18, -22, 36, 26, 4);
            lg.fill();
        }
        // bố cục từ trên xuống, đo chiều cao thật của mô tả để chỉ số không bị đè / bị nút che
        let yy = ch / 2 - 202;
        mkLabel(card, c.name, 28, unlocked ? WHITE : PAL.textMute, 0, yy, { bold: true, outline: true });
        yy -= 30;
        mkLabel(card, c.title, 16, unlocked ? PAL.sky : rgba(140, 140, 150), 0, yy);
        yy -= 16;
        const dl = mkLabel(card, c.desc, 15, PAL.textDim, 0, yy, { width: cw - 40, anchorY: 1 });
        yy -= labelHeight(dl) + 18;

        // chỉ số
        const names = ['Sinh lực', 'Tốc độ', 'Công kích', 'Phòng ngự'];
        const cols = ['#e05a5a', '#6fe39a', '#ffb050', '#7fb0ff'];
        const sg = mkGfx('Stats', card);
        for (let i = 0; i < 4; i++) {
            const sy = yy - i * 20;
            mkLabel(card, names[i], 14, PAL.textDim, -cw / 2 + 30, sy, { anchorX: 0 });
            sg.fillColor = rgba(255, 255, 255, 25);
            sg.rect(-cw / 2 + 120, sy - 5, 240, 10);
            sg.fill();
            sg.fillColor = unlocked ? hex(cols[i]) : rgba(110, 110, 120);
            sg.rect(-cw / 2 + 120, sy - 5, 240 * c.bars[i], 10);
            sg.fill();
        }
        yy -= 3 * 20 + 26;
        mkLabel(card, 'Đánh thường: ' + c.basicName, 14, PAL.gold, 0, yy);

        const by = -ch / 2 + 36;
        if (unlocked) {
            const start = () => onStart(c.id);
            const pw = 140, sw = cw - 60 - pw - 12;
            mkButton(card, 'XEM TRƯỚC', -(cw - 60) / 2 + pw / 2, by, pw, 52, BTN.normal, () => this.openPreview(c), 18);
            mkButton(card, 'BẮT ĐẦU TU LUYỆN', (cw - 60) / 2 - sw / 2, by, sw, 52, BTN.ok, start, 20);
        } else if (!c.available) {
            mkButton(card, 'SẮP RA MẮT · ' + c.price + ' vàng', 0, by, cw - 60, 52, '#444', () => { }, 18, false);
        } else {
            const canBuy = Save.data.gold >= c.price;
            mkButton(card, 'MỞ KHOÁ · ' + c.price + ' vàng', 0, by, cw - 60, 52, BTN.gold, () => {
                if (Save.data.gold < c.price) return;
                Save.data.gold -= c.price;
                Save.data.unlocked.push(c.id);
                Save.save();
                onStart('__refresh__');
            }, 19, canBuy);
        }
        // chỉ nút BẮT ĐẦU TU LUYỆN mới vào ván (bấm vào thẻ không làm gì)
        return card;
    }

    /** hiện thẻ nhân vật thứ i ở cột trái (thay thẻ cũ) */
    private showChar(i: number, onStart: (id: string) => void) {
        const n = CHARACTERS.length;
        this.charIdx = (i + n) % n;
        // dựng lại thẻ khi popup đang mở, ví dụ dải linh thú nạp xong muộn: giữ đúng lớp cũ để không đè lên popup
        const at = this.card && this.card.isValid ? this.card.getSiblingIndex() : -1;
        if (this.card) this.card.destroy();
        this.auras.length = 0;
        this.previews.length = 0;
        this.beastAnim = null;
        this.realmIdx = 0;
        this.realmCount = CHARACTERS[this.charIdx].realms.length;
        if (this.portrait) {
            this.card = this.buildCard(CHARACTERS[this.charIdx], 0, this.cardY, 400, 560, onStart);
            this.card.setScale(this.cardS, this.cardS, 1);
        } else {
            this.card = this.buildCard(CHARACTERS[this.charIdx], this.cardX, -30, 400, 500, onStart);
        }
        if (at >= 0) this.card.setSiblingIndex(at);
        setText(this.idxLabel, (this.charIdx + 1) + ' / ' + n);
    }

    /** thử thách tuần: dùng nhân vật đang xem nếu đã mở, không thì nhân vật mở đầu tiên */
    private startWeekly(onStart: (id: string) => void) {
        if (!Net.user) { showAccount(this.root, this.w, this.h); return; }
        const cur = CHARACTERS[this.charIdx];
        const ok = isCharacterUnlocked(cur);
        const id = ok ? cur.id : (CHARACTERS.find(c => isCharacterUnlocked(c)) || CHARACTERS[0]).id;
        showWeeklyMode(this.root, this.w, this.h, () => onStart('weekly:' + id), () => this.openCoop('', onStart));
    }

    /** sảnh Đấu Đội; code khác rỗng là vào thẳng phòng đó, ví dụ nhận lời mời */
    openCoop(code: string, onStart: (id: string) => void) {
        if (!Net.user) { showAccount(this.root, this.w, this.h); return; }
        if (this.lobby) this.lobby.destroy();
        const cur = CHARACTERS[this.charIdx];
        const id = isCharacterUnlocked(cur) ? cur.id : (CHARACTERS.find(c => isCharacterUnlocked(c)) || CHARACTERS[0]).id;
        this.lobby = new CoopLobby(this.root, this.w, this.h, id, code, () => { this.lobby = null; onStart('coop:' + id); }, () => { this.lobby = null; });
    }

    /** Luyện Công Trường: xem trước kỹ năng + aura / ngoại hình theo cảnh giới */
    private openPreview(c: Character) {
        if (this.preview) return;
        this.preview = new PreviewScreen(this.root, this.w, this.h, c, () => {
            if (this.preview) this.preview.destroy();
            this.preview = null;
        });
    }

    update(dt: number) {
        if (this.preview) { this.preview.update(dt); return; }
        this.t += dt;
        this.bg.update(dt);
        this.realmTimer -= dt;
        if (this.realmTimer <= 0) {
            this.realmTimer = 2.2;
            this.realmIdx = (this.realmIdx + 1) % this.realmCount; // aura đổi lần lượt qua các cảnh giới của nhân vật
        }
        for (const a of this.auras) a.update(dt, this.realmIdx, this.t);
        for (const p of this.previews) {
            const dir = Math.floor(this.t * 0.7) % 4;
            const frame = Math.floor(this.t * 6) % 4;
            Sprites.set(p.sp, p.frames[dir][frame]);
        }
        const ba = this.beastAnim;
        if (ba && ba.node.isValid) {
            ba.setTime(this.t);
            ba.node.setPosition(-78, 14 + Math.sin(this.t * 1.6) * 4); // lơ lửng nhẹ
        }

        const g = this.motesG;
        g.clear();
        const w = this.w, h = this.h;
        for (const m of this.motes) {
            m.y += m.vy * dt;
            if (m.y > h / 2) { m.y = -h / 2; m.x = (Math.random() - 0.5) * w; }
            const a = 90 + 80 * Math.sin(this.t * 2 + m.ph);
            this.tmp.set(180, 230, 255, a);
            g.fillColor = this.tmp;
            g.circle(m.x + Math.sin(this.t + m.ph) * 8, m.y, m.s);
            g.fill();
        }
    }

    destroy() {
        if (this.lobby) this.lobby.destroy();
        this.lobby = null;
        for (const off of this.netOff) off();
        this.netOff = [];
        if (this.preview) this.preview.destroy();
        this.preview = null;
        if (this.root.isValid) this.root.destroy();
    }
}
