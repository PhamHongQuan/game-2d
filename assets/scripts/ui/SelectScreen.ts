import { Node, Graphics, Color, Label, Sprite, EventTouch } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, fmtTime, setText, labelHeight, mkVolumeRow, WHITE } from '../core/UI';
import { Save, tierOf, weekIndex, TIER_HP, ascendPct } from '../core/Save';
import { CHARACTERS } from '../data/Characters';
import type { Character } from '../data/Characters';
import { REALMS, STAGES, stageOfLevel, LEVELS_PER_REALM, auraStyleOf, maxLevelOf } from '../data/Realms';
import { BALANCE, TONG_MON, tongMonCost } from '../data/Balance';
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
import { showAccount, showBoard, showConflict, showSocial } from './OnlineScreen';
import { today, questDesc, claim, claimable, secsToReset } from '../data/Daily';
import type { Quest } from '../data/Daily';

interface Mote { x: number; y: number; vy: number; s: number; ph: number; }

/** icon ô: vẽ tại (cx, cy) trong ô cha, cỡ size */
type IconFn = (parent: Node, cx: number, cy: number, size: number) => void;
const iconDrawn = (draw: (g: Graphics, s: number) => void): IconFn => (p, cx, cy, s) => {
    draw(mkNode('Icon', p, cx, cy).addComponent(Graphics), s);
};

/** icon atlas dùng tạm khi ảnh icon mới chưa import xong */
const ICON_FALLBACK: { [k: string]: string } = {
    icon_board: 'icon_phap_tuong',
    icon_book: 'icon_ngo_tinh',
};

/** icon lấy từ ảnh pixel; thiếu ảnh thì dùng icon atlas tạm rồi mới vẽ bằng code */
const iconPic = (name: string, fallback: (g: Graphics, s: number) => void): IconFn => (p, cx, cy, s) => {
    const alt = ICON_FALLBACK[name];
    if (Sprites.has(name)) Sprites.make(p, name, s, s, cx, cy);
    else if (alt && Sprites.has(alt)) Sprites.make(p, alt, s, s, cx, cy);
    else iconDrawn(fallback)(p, cx, cy, s);
};


/** lịch có ô ngày: thử thách tuần */
const drawCalendar = (g: Graphics, s: number) => {
    const k = s / 48;
    g.fillColor = hex('#f4ecd8');
    g.roundRect(-18 * k, -16 * k, 36 * k, 32 * k, 3 * k); g.fill();
    g.fillColor = hex('#c24a4a');
    g.rect(-18 * k, 8 * k, 36 * k, 8 * k); g.fill();
    g.fillColor = hex('#8a6a3a');
    g.rect(-11 * k, 13 * k, 3 * k, 7 * k); g.fill();
    g.rect(8 * k, 13 * k, 3 * k, 7 * k); g.fill();
    g.fillColor = hex('#4a3a2a');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        g.rect((-12 + c * 7) * k, (-1 - r * 8) * k, 4 * k, 4 * k); g.fill();
    }
};
/** cổng sơn môn: hai cột đỏ, mái ngói cong hai tầng, biển vàng ở giữa */
const drawSect = (g: Graphics, s: number) => {
    const k = s / 48;
    g.fillColor = hex('#b83a32');
    g.rect(-15 * k, -18 * k, 5 * k, 26 * k); g.fill();
    g.rect(10 * k, -18 * k, 5 * k, 26 * k); g.fill();
    g.rect(-17 * k, 2 * k, 34 * k, 3 * k); g.fill();
    g.fillColor = hex('#ffd76a');
    g.rect(-6 * k, -2 * k, 12 * k, 7 * k); g.fill();
    g.fillColor = hex('#3a4a5e');
    poly2(g, [-23 * k, 12 * k, -18 * k, 8 * k, 18 * k, 8 * k, 23 * k, 12 * k, 15 * k, 13 * k, -15 * k, 13 * k]); g.fill();
    poly2(g, [-16 * k, 18 * k, -12 * k, 14 * k, 12 * k, 14 * k, 16 * k, 18 * k, 9 * k, 19 * k, -9 * k, 19 * k]); g.fill();
    g.fillColor = hex('#ffd76a');
    g.rect(-1 * k, 19 * k, 2 * k, 3 * k); g.fill();
};
/** sách mở có dải đánh dấu: bách khoa (yêu quái chỉ là một tab bên trong) */
const drawEncyclopedia = (g: Graphics, s: number) => {
    const k = s / 48;
    g.fillColor = hex('#8a5a2a');
    g.roundRect(-20 * k, -14 * k, 40 * k, 26 * k, 3 * k); g.fill();
    g.fillColor = hex('#f4ecd8');
    poly2(g, [-18 * k, 10 * k, -2 * k, 8 * k, -2 * k, -12 * k, -18 * k, -10 * k]); g.fill();
    poly2(g, [18 * k, 10 * k, 2 * k, 8 * k, 2 * k, -12 * k, 18 * k, -10 * k]); g.fill();
    g.strokeColor = hex('#b8a27a');
    g.lineWidth = 1.5 * k;
    for (let r = 0; r < 3; r++) {
        g.moveTo(-15 * k, (5 - r * 6) * k); g.lineTo(-5 * k, (4 - r * 6) * k);
        g.moveTo(15 * k, (5 - r * 6) * k); g.lineTo(5 * k, (4 - r * 6) * k);
    }
    g.stroke();
    g.fillColor = hex('#c24a4a');
    g.rect(2 * k, -16 * k, 4 * k, 12 * k); g.fill();
};
const poly2 = (g: Graphics, pts: number[]) => {
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.close();
};
/** bục 1-2-3: bảng xếp hạng */
const drawPodium = (g: Graphics, s: number) => {
    const k = s / 48;
    g.fillColor = hex('#c9d2dc');
    g.rect(-16 * k, -16 * k, 10 * k, 12 * k); g.fill();
    g.fillColor = hex('#ffd76a');
    g.rect(-5 * k, -16 * k, 10 * k, 24 * k); g.fill();
    g.fillColor = hex('#c8864a');
    g.rect(6 * k, -16 * k, 10 * k, 8 * k); g.fill();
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
    private preview: PreviewScreen | null = null;
    private charIdx = 0;
    private card: Node | null = null;
    private cardX = 0;
    private portrait = false;
    private cardS = 1; // màn hình dọc: thu thẻ nhân vật vừa khung
    private cardY = 0;
    private idxLabel: Label = null!;
    private goldLabel: Label = null!;
    /** nút nhiệm vụ ngày: dựng lại khi nhận thưởng để đổi màu */
    private dailyBtn: Node | null = null;
    private netOff: (() => void)[] = [];

    constructor(parent: Node, w: number, h: number, onStart: (id: string) => void) {
        this.w = w;
        this.h = h;
        this.portrait = h > w;
        this.root = mkNode('SelectScreen', parent, 0, 0, w, h);
        Net.idle();
        this.bg = new SceneryBg(this.root, w, h);
        this.motesG = mkGfx('Motes', this.root);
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
        mkLabel(this.root, 'TU TIÊN: VẠN YÊU SINH TỒN', 46, hex('#ffd76a'), 0, h / 2 - 62, { bold: true, outline: true });
        mkLabel(this.root, 'Chọn đệ tử bước lên con đường nghịch thiên tu tiên', 19, rgba(210, 220, 240), 0, h / 2 - 104);
        // nút cài đặt góc trên trái: nhạc và âm thanh nằm trong đó
        mkButton(this.root, 'CÀI ĐẶT', -w / 2 + 95, h / 2 - 34, 150, 40, '#2a3448', () => this.showSettings(), 16);
        if (DEV_MODE) mkButton(this.root, 'DEV', -w / 2 + 95 + 166, h / 2 - 34, 90, 40, '#5a3a1a', () => this.showDevPanel(onStart), 16);
        mkButton(this.root, 'THÀNH TÍCH', w / 2 - 88, h / 2 - 78, 120, 34, '#3a4466', () => this.showRecords(), 14);
        this.goldLabel = mkLabel(this.root, 'Kho vàng: ' + Save.data.gold, 22, hex('#ffd34d'), w / 2 - 28, h / 2 - 30, { anchorX: 1, bold: true, outline: true });
        // ---- cột trái: từng nhân vật, < > để chuyển ----
        this.cardX = -w / 2 + 260;
        this.idxLabel = mkLabel(this.root, '', 16, rgba(200, 210, 230), this.cardX, 238, { bold: true });
        mkButton(this.root, '<', this.cardX - 235, -30, 44, 80, '#2a3448', () => this.showChar(this.charIdx - 1, onStart), 22);
        mkButton(this.root, '>', this.cardX + 235, -30, 44, 80, '#2a3448', () => this.showChar(this.charIdx + 1, onStart), 22);
        this.showChar(0, onStart);

        // ---- cột phải: các tính năng (chưa làm thì bấm sẽ báo đang phát triển) ----
        const wk = weekIndex();
        const wkBest = Save.data.weekly.week === wk ? fmtTime(Save.data.weekly.time) : '';
        // lưới ô kiểu Windows Phone (cột phải): 1 ô vuông lớn, 1 ô ngang, 2 ô vuông nhỏ
        const cx = w / 2 - 137, top = 200, u = 112, gp = 10, big = 2 * u + gp;
        this.tile(cx, top - big / 2, big, big, 'THÍ LUYỆN TUẦN',
            (wkBest ? 'Kỷ lục ' + wkBest : 'Chưa có kỷ lục') + '\nBản đồ cố định cả tuần',
            '#4a2f5e', () => this.startWeekly(onStart), iconPic('icon_week', drawCalendar), 120, 26);
        this.tileP(cx, top - big - gp - u / 2, big, u, 'THIÊN BẢNG', '', '#2c4566', () => showBoard(this.root, this.w, this.h), iconPic('icon_board', drawPodium), 52, 15, false);
        const yRow = top - big - gp - u - gp - u / 2;
        this.tileP(cx - (u + gp) / 2, yRow, u, u, 'TÔNG MÔN', '', '#6b4e22', () => this.showTongMon(), iconPic('icon_tong_mon', drawSect), 52, 15, false);
        this.tileP(cx + (u + gp) / 2, yRow, u, u, 'TÀNG KINH CÁC', '', '#2f5a48', () => this.showDex(), iconPic('icon_book', drawEncyclopedia), 52, 15, false);
        const yBot = yRow - u / 2 - gp - 22;
        this.socialButton(cx - (u + gp) / 2, yBot, u, 44, 14);
        this.dailyButton(cx + (u + gp) / 2, yBot, u, 44, 14);

        // có ván đang chơi dở (đóng trình duyệt giữa chừng) -> hỏi chơi tiếp
        const run = Save.loadRun();
        if (run) this.showResume(run, onStart);
    }

    /** bố cục màn hình dọc: tiêu đề, thẻ nhân vật ở giữa (thu vừa khung), các ô tính năng xếp hàng ở dưới */
    private buildPortrait(onStart: (id: string) => void) {
        const w = this.w, h = this.h;
        // kho vàng góc trên bên trái, cùng hàng với nút cài đặt (bên phải)
        this.goldLabel = mkLabel(this.root, 'Kho vàng: ' + Save.data.gold, 18, hex('#ffd34d'), -w / 2 + 16, h / 2 - 34, { anchorX: 0, bold: true, outline: true });
        mkLabel(this.root, 'TU TIÊN: VẠN YÊU SINH TỒN', 24, hex('#ffd76a'), 0, h / 2 - 86, { bold: true, outline: true, width: w - 40 });
        mkButton(this.root, 'CÀI ĐẶT', w / 2 - 95, h / 2 - 34, 150, 40, '#2a3448', () => this.showSettings(), 16);
        if (DEV_MODE) mkButton(this.root, 'DEV', w / 2 - 210, h / 2 - 34, 64, 40, '#5a3a1a', () => this.showDevPanel(onStart), 14); // dev: cùng hàng trên, ngay bên trái Cài đặt

        // thẻ nhân vật: vùng giữa, từ dưới phần tiêu đề đến trên hàng ô tính năng
        const top = h / 2 - 190, bottom = -h / 2 + 240; // đáy thẻ nằm trên khối ô tính năng dưới cùng
        this.cardY = (top + bottom) / 2;
        this.cardS = Math.min(1, (top - bottom) / 560, (w - 120) / 400);
        const cardHalfW = 200 * this.cardS;
        this.idxLabel = mkLabel(this.root, '', 16, rgba(200, 210, 230), 0, this.cardY - 280 * this.cardS - 16, { bold: true });
        mkButton(this.root, '<', -cardHalfW - 30, this.cardY, 40, 80, '#2a3448', () => this.showChar(this.charIdx - 1, onStart), 22);
        mkButton(this.root, '>', cardHalfW + 30, this.cardY, 40, 80, '#2a3448', () => this.showChar(this.charIdx + 1, onStart), 22);
        this.showChar(0, onStart);
        // nút mở bảng thành tích, nằm giữa tiêu đề và thẻ nhân vật
        mkButton(this.root, 'THÀNH TÍCH', -120, h / 2 - 150, 112, 34, '#3a4466', () => this.showRecords(), 13);
        this.socialButton(0, h / 2 - 150, 112, 34, 13);
        this.dailyButton(120, h / 2 - 150, 112, 34, 13);

        // các ô tính năng: thử thách tuần một hàng lớn, ba ô nhỏ bên dưới
        // ô nằm sát đáy màn hình: hàng nhỏ (bxh, shop, tàng kinh) ở dưới cùng, thử thách tuần ngay trên
        const gp = 8, rowW = w - 32, sw = (rowW - 2 * gp) / 3;
        const sh = 100; // ô nhỏ cao hơn để tên 2 dòng vẫn còn chỗ cho icon
        const y2 = -h / 2 + 14 + sh / 2, yW = y2 + sh / 2 + gp + 40;
        this.tileP(0, yW, rowW, 80, 'THÍ LUYỆN TUẦN', '', '#4a2f5e', () => this.startWeekly(onStart), iconPic('icon_week', drawCalendar), 56, 22, true);
        this.tileP(-(sw + gp), y2, sw, sh, 'THIÊN BẢNG', '', '#2c4566', () => showBoard(this.root, this.w, this.h), iconPic('icon_board', drawPodium), 52, 14, false);
        this.tileP(0, y2, sw, sh, 'TÔNG MÔN', '', '#6b4e22', () => this.showTongMon(), iconPic('icon_tong_mon', drawSect), 52, 14, false);
        this.tileP(sw + gp, y2, sw, sh, 'TÀNG KINH CÁC', '', '#2f5a48', () => this.showDex(), iconPic('icon_book', drawEncyclopedia), 52, 14, false);
    }

    /** nút mở chat và danh sách online, kèm số người đang online */
    private socialButton(x: number, y: number, w: number, h: number, fs: number) {
        const b = mkButton(this.root, 'ĐẠO HỮU', x, y, w, h, '#2f4a5e', () => showSocial(this.root, this.w, this.h), fs);
        const l = b.getComponentInChildren(Label);
        const upd = () => { if (l && l.isValid) setText(l, Net.online > 0 ? 'ĐẠO HỮU · ' + Net.online : 'ĐẠO HỮU'); };
        upd();
        this.netOff.push(Net.on('online', upd));
    }

    /** nút nhiệm vụ ngày; có nhiệm vụ xong chưa nhận thì đổi màu vàng và chữ nhận thưởng */
    private dailyButton(x: number, y: number, w: number, h: number, fs: number) {
        if (this.dailyBtn) this.dailyBtn.destroy();
        const n = claimable();
        this.dailyBtn = mkButton(this.root, n > 0 ? 'NHẬN THƯỞNG' : 'NHIỆM VỤ', x, y, w, h, n > 0 ? '#8a6a20' : '#4a3a5e',
            () => this.showDaily(() => this.dailyButton(x, y, w, h, fs)), fs);
    }

    /** nhiệm vụ hằng ngày: 3 dòng, mỗi dòng mô tả, thanh tiến độ và nút nhận vàng */
    private showDaily(onChange: () => void) {
        const w = this.w, h = this.h, P = this.portrait;
        const ov = mkNode('Daily', this.root, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const qs = today(), d = Save.data.daily;
        const rowH = P ? 96 : 86, pw = P ? Math.min(520, w - 24) : 640, ph = 130 + qs.length * rowH + 76;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(ov, 'NHIỆM VỤ HẰNG NGÀY', P ? 22 : 30, hex('#ffd76a'), 0, ph / 2 - 38, { bold: true, outline: true });
        const left = secsToReset();
        mkLabel(ov, 'Làm mới sau ' + Math.floor(left / 3600) + ' giờ ' + Math.floor(left % 3600 / 60) + ' phút · Kho vàng: ' + Save.data.gold,
            P ? 13 : 16, hex('#ffd34d'), 0, ph / 2 - 72, { width: pw - 32, align: 'center' });
        const bw = P ? 112 : 150, x0 = -pw / 2 + 24, tw = pw - 48 - bw - 16, fs = P ? 14 : 17;
        qs.forEach((q, i) => {
            const y = ph / 2 - 110 - rowH / 2 - i * rowH, p = d.prog[i], done = p >= q.target;
            mkLabel(ov, questDesc(q), fs, done ? hex('#ffd76a') : WHITE, x0, y + 18, { anchorX: 0, width: tw, bold: true });
            const g = mkGfx('Bar', ov);
            const bh = 10, by = y - 10, fill = Math.min(1, p / q.target);
            panel(g, x0, by - bh / 2, tw, bh, 5, rgba(40, 46, 64));
            if (fill > 0) panel(g, x0, by - bh / 2, Math.max(bh, tw * fill), bh, 5, done ? hex('#ffd76a') : hex('#6fb4ff'));
            mkLabel(ov, this.questProgress(q, p), P ? 12 : 14, rgba(170, 182, 206), x0, by - 18, { anchorX: 0 });
            const bx = pw / 2 - 24 - bw / 2;
            if (d.claimed[i]) mkButton(ov, 'ĐÃ NHẬN', bx, y, bw, 42, '#444', () => { }, P ? 13 : 15, false);
            else mkButton(ov, (done ? 'Nhận ' : '') + q.reward + ' vàng', bx, y, bw, 42, done ? '#8a6a20' : '#444', () => {
                if (!claim(i)) return;
                Audio.play('gold');
                setText(this.goldLabel, 'Kho vàng: ' + Save.data.gold);
                onChange();
                ov.destroy();
                this.showDaily(onChange);
            }, P ? 13 : 15, done);
        });
        mkButton(ov, 'Đóng', 0, -ph / 2 + 40, 160, 46, '#3a4466', () => ov.destroy(), P ? 16 : 18);
    }

    private questProgress(q: Quest, p: number): string {
        if (q.kind === 'survive') return fmtTime(p) + ' / ' + fmtTime(q.target);
        if (q.kind === 'realm') return p >= q.target ? 'Đã đạt' : 'Cao nhất hôm nay: ' + REALMS[p].name;
        if (q.kind === 'char' || q.kind === 'weekly') return p >= q.target ? 'Đã xong' : 'Chưa xong';
        return p + ' / ' + q.target;
    }

    /** ô kiểu Windows Phone: màu đặc, icon góc trên trái, tiêu đề (và dòng phụ) góc dưới trái */
    private tile(x: number, y: number, w: number, h: number, title: string, sub: string, col: string, fn: () => void, icon: IconFn, isz: number, tsz: number) {
        const b = mkButton(this.root, '', x, y, w, h, col, fn, 16);
        const pad = 12, gap = 6;
        // viền vàng mờ để các ô hợp với khung vàng cổ của giao diện
        const bg = mkGfx('Border', b);
        bg.lineWidth = 2;
        bg.strokeColor = rgba(255, 215, 106, 110);
        bg.roundRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 4);
        bg.stroke();
        // chữ đặt từ dưới lên trước, đo chiều cao thật để biết còn bao nhiêu chỗ cho icon
        const bottom = -h / 2 + pad;
        const tl = mkLabel(b, title, tsz, hex('#f4ecd8'), -w / 2 + pad, bottom, { anchorX: 0, anchorY: 0, bold: true, outline: true, width: w - 2 * pad });
        let top = bottom + labelHeight(tl) + gap;
        if (sub) {
            const sl = mkLabel(b, sub, 13, rgba(222, 214, 190), -w / 2 + pad, top, { anchorX: 0, anchorY: 0, width: w - 2 * pad });
            top += labelHeight(sl) + gap;
        }
        // icon nằm trong khoảng trống từ mép trên đến phía trên chữ, không bao giờ chồng lên chữ
        const regionTop = h / 2 - pad, regionBot = top;
        const size = Math.max(24, Math.min(isz, regionTop - regionBot));
        icon(b, -w / 2 + pad + size / 2, (regionTop + regionBot) / 2, size);
    }

    /**
     * ô màn dọc, nội dung căn kín ô: ô ngang (thử thách tuần) để icon bên trái và khối chữ căn giữa theo chiều dọc;
     * ô vuông nhỏ xếp icon ở trên, chữ căn giữa ở dưới. Icon và chữ đo theo chiều cao thật, không để trống.
     */
    private tileP(x: number, y: number, w: number, h: number, title: string, sub: string, col: string, fn: () => void, icon: IconFn, isz: number, tsz: number, wide: boolean) {
        const b = mkButton(this.root, '', x, y, w, h, col, fn, 16);
        const pad = 12, gap = 6;
        const bg = mkGfx('Border', b);
        bg.lineWidth = 2;
        bg.strokeColor = rgba(255, 215, 106, 110);
        bg.roundRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 4);
        bg.stroke();
        if (wide) {
            const isize = Math.min(isz, h - 2 * pad);
            const left = -w / 2 + pad + isize + 14, tw = w / 2 - pad - left;
            // khối chữ căn quanh tâm ô: tên ở trên, dòng phụ ở dưới (toạ độ cố định, không đo)
            // không có dòng phụ thì tên căn đúng giữa theo chiều dọc (anchor 0.5 ở tâm ô)
            mkLabel(b, title, tsz, hex('#f4ecd8'), left, sub ? 4 : 0, { anchorX: 0, anchorY: sub ? 0 : 0.5, bold: true, outline: true, width: tw });
            if (sub) mkLabel(b, sub, 13, rgba(222, 214, 190), left, -20, { anchorX: 0, anchorY: 0, width: tw });
            icon(b, -w / 2 + pad + isize / 2, 0, isize);
        } else {
            const tl = mkLabel(b, title, tsz, hex('#f4ecd8'), 0, -h / 2 + pad, { anchorX: 0.5, anchorY: 0, bold: true, outline: true, width: w - 2 * pad, align: 'center' });
            const regionTop = h / 2 - pad + 2, regionBot = -h / 2 + pad + labelHeight(tl) + gap;
            const size = Math.min(isz, regionTop - regionBot);
            icon(b, 0, (regionTop + regionBot) / 2, size);
        }
    }

    /** bảng thành tích + luân hồi, mở từ nút ở trang chủ */
    private showRecords(idx = this.charIdx) {
        const w = this.w, h = this.h, P = this.portrait;
        const n = CHARACTERS.length;
        idx = ((idx % n) + n) % n;
        const ch = CHARACTERS[idx];
        const ov = mkNode('Records', this.root, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 205);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const pw = Math.min(560, w - 32), ph = Math.min(450, h - 40);
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(ov, 'THÀNH TÍCH', P ? 24 : 32, hex('#ffd76a'), 0, ph / 2 - 42, { bold: true, outline: true });
        const ny = ph / 2 - (P ? 82 : 88);
        const unlocked = isCharacterUnlocked(ch);
        if (Sprites.has('char_' + ch.id)) {
            Sprites.make(ov, 'fx_shadow', 40, 40, 0, ny - 32).color = new Color(0, 0, 0, 110);
            const sp = Sprites.make(ov, 'char_' + ch.id, 68, 68, 0, ny - 6);
            if (!unlocked) sp.color = new Color(45, 45, 55, 255);
        } else {
            const art = mkNode('Art', ov, 0, ny - 10);
            const pal = unlocked
                ? makePalette(ch.robe, ch.robe2, ch.hair, ch.accent, ch.weapon)
                : makePalette('#3a3a44', '#2a2a33', '#1a1a20', '#4a4a55', ch.weapon);
            Art.cultivator(art.addComponent(Graphics), pal);
        }
        const swap = (d: number) => { ov.destroy(); this.showRecords(idx + d); };
        mkButton(ov, '<', -pw / 2 + 50, ny, 44, 36, '#2a3448', () => swap(-1), 18);
        mkButton(ov, '>', pw / 2 - 50, ny, 44, 36, '#2a3448', () => swap(1), 18);

        const cb = Save.data.bestBy[ch.id], has = !!cb && cb.runs > 0;
        const maxLv = maxLevelOf(ch.realms);
        let maxRuns = 1;
        for (const c of CHARACTERS) { const b = Save.data.bestBy[c.id]; if (b && b.runs > maxRuns) maxRuns = b.runs; }
        // thanh đầy = chạm Thiên Kiếp / đỉnh cảnh giới / nhân vật tu nhiều ván nhất
        const rows: [string, string, number, string][] = [
            ['Sống lâu nhất', has ? fmtTime(cb.time) : '—', has ? cb.time / BALANCE.tribulationAt : 0, '#7fc8ff'],
            ['Cảnh giới cao nhất', has ? cb.realmName : '—', has ? cb.level / maxLv : 0, '#ffd76a'],
            ['Số ván đã tu', '' + (cb ? cb.runs : 0), cb ? cb.runs / maxRuns : 0, '#ff9ad5'],
        ];
        const rowH = P ? 48 : 52;
        let y = ph / 2 - (P ? 132 : 140);
        const colW = (pw - 60) * 0.58, bx = -pw / 2 + 30, bw = pw - 60, bh = P ? 8 : 10;
        const bars = mkGfx('Bars', ov);
        rows.forEach(([name, val, frac, col], ri) => {
            mkLabel(ov, name, P ? 14 : 18, rgba(200, 205, 220), bx, y, { anchorX: 0, width: colW });
            mkLabel(ov, val, P ? 15 : 19, WHITE, pw / 2 - 30, y, { anchorX: 1, width: (pw - 60) * 0.4, align: 'right' });
            const by = y - (P ? 20 : 22) - bh / 2;
            bars.fillColor = rgba(255, 255, 255, 18);
            bars.roundRect(bx, by, bw, bh, bh / 2);
            bars.fill();
            const f = Math.max(0, Math.min(1, frac));
            if (f > 0) {
                bars.fillColor = hex(col);
                bars.roundRect(bx, by, Math.max(bh, bw * f), bh, bh / 2);
                bars.fill();
            }
            if (ri === 1) {
                // vạch chia giữa các đại cảnh giới
                bars.fillColor = rgba(20, 24, 38, 255);
                for (let k = 1; k < ch.realms.length; k++) bars.rect(bx + bw * k / ch.realms.length - 1, by, 2, bh);
                bars.fill();
            }
            y -= rowH;
        });

        const dy = y + rowH - (P ? 40 : 44);
        const dg = mkGfx('Divider', ov);
        dg.strokeColor = rgba(255, 215, 106, 70);
        dg.lineWidth = 1;
        dg.moveTo(-pw / 2 + 30, dy); dg.lineTo(pw / 2 - 30, dy);
        dg.stroke();

        const tier = tierOf(ch.id);
        if (tier > 0) {
            mkLabel(ov, 'LUÂN HỒI BẬC ' + tier, P ? 14 : 17, hex('#ff9ad5'), 0, dy - 26, { bold: true });
            const pct = ascendPct(tier);
            const cols: [string, string][] = [
                ['MÁU QUÁI', '+' + Math.round(TIER_HP * tier * 100) + '%'],
                ['MÁU BẢN THÂN', '+' + pct + '%'],
                ['SÁT THƯƠNG', '+' + pct + '%'],
            ];
            const cw = (pw - 60) / 3;
            cols.forEach(([cap, val], i) => {
                const cxx = -pw / 2 + 30 + cw * (i + 0.5);
                mkLabel(ov, cap, P ? 10 : 12, rgba(152, 164, 188), cxx, dy - 52, { bold: true });
                mkLabel(ov, val, P ? 16 : 20, hex('#ffd76a'), cxx, dy - 76, { bold: true });
            });
        } else {
            mkLabel(ov, 'LUÂN HỒI', P ? 14 : 17, hex('#ff9ad5'), 0, dy - 26, { bold: true });
            mkLabel(ov, 'Chưa mở khoá · Phi thăng để mở', P ? 12 : 15, rgba(200, 210, 230), 0, dy - 52, { width: pw - 60 });
            mkLabel(ov, 'Mỗi lần +5% máu, sát thương · tối đa 10 lần', P ? 11 : 14, rgba(160, 172, 196), 0, dy - 74, { width: pw - 60 });
        }
        mkButton(ov, 'Đóng', 0, -ph / 2 + 38, 160, 46, '#3a4466', () => ov.destroy(), P ? 16 : 18);
    }

    /** Yêu Quái Đồ Giám: tất cả yêu quái, con đã gặp và chỉ số */
    private showDex() {
        const dex = new DexScreen(this.root, this.w, this.h, () => dex.root.destroy());
    }

    /** hộp cài đặt: thanh trượt âm lượng nhạc nền và hiệu ứng */
    private showSettings() {
        const w = this.w, h = this.h;
        const ov = mkNode('Settings', this.root, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const pw = Math.min(460, w - 40), ph = 370;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(ov, 'CÀI ĐẶT', 30, hex('#ffd76a'), 0, ph / 2 - 42, { bold: true, outline: true });
        const ww = Math.min(340, pw - 60);
        mkVolumeRow(ov, 75, ww, 'Nhạc nền', Save.data.musicVol, (v) => Audio.setMusicVol(v));
        mkVolumeRow(ov, -5, ww, 'Hiệu ứng', Save.data.sfxVol, (v) => Audio.setSfxVol(v));
        mkButton(ov, Net.user ? 'Tài khoản: ' + Net.user.name : 'Đăng nhập · Đăng ký', 0, -ph / 2 + 100, Math.min(300, pw - 40), 44, '#2f5a48', () => showAccount(this.root, w, h), 16);
        mkButton(ov, 'Đóng', 0, -ph / 2 + 38, 160, 46, '#3a4466', () => ov.destroy(), 18);
    }

    /** chế độ dev: chọn cảnh giới và tầng bắt đầu cho nhân vật đang xem (kể cả chưa mở khoá) */
    private showDevPanel(onStart: (id: string) => void) {
        const w = this.w, h = this.h;
        const ov = mkNode('Dev', this.root, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const P = this.portrait;
        const realms = CHARACTERS[this.charIdx].realms;
        // mỗi cảnh giới một nút, luôn vào ở giai đoạn Sơ Kỳ; xếp lưới 3 cột (màn dọc 2 cột)
        const cols = P ? 2 : 3, rows = Math.ceil(realms.length / cols);
        const pw = P ? Math.min(520, w - 24) : 640, rowH = 58, gap = 12;
        const ph = 170 + rows * rowH + 56; // thêm chỗ cho nút thiên kiếp / vượt Độ Kiếp
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        const charId = CHARACTERS[this.charIdx].id;
        mkLabel(ov, 'CHẾ ĐỘ DEV: CHỌN CẢNH GIỚI', P ? 20 : 26, hex('#ffd76a'), 0, ph / 2 - 40, P ? { bold: true, outline: true, width: pw - 24, align: 'center' } : { bold: true, outline: true });
        mkLabel(ov, 'Nhân vật: ' + CHARACTERS[this.charIdx].name + '. Vào ở Sơ Kỳ, bất tử, chiêu ngẫu nhiên, không ghi kỷ lục.', P ? 13 : 15, rgba(200, 210, 230), 0, ph / 2 - 74, { width: pw - 32, align: 'center' });
        const bw = (pw - 40 - (cols - 1) * gap) / cols;
        realms.forEach((r, ri) => {
            const c = ri % cols, rr = Math.floor(ri / cols);
            const lv = ri * LEVELS_PER_REALM + 1; // Sơ Kỳ của cảnh giới này
            const bx = -pw / 2 + 20 + bw / 2 + c * (bw + gap), by = ph / 2 - 124 - rr * rowH;
            mkButton(ov, r.name, bx, by, bw, 46, '#2a3448', () => {
                ov.destroy();
                onStart('dev:' + lv + ':' + charId);
            }, P ? 16 : 18);
        });
        // vượt Độ Kiếp: vào thẳng cảnh giới cuối Đại Viên Mãn rồi phi thăng luôn
        const lvFinal = CHARACTERS[this.charIdx].maxLevel;
        // hai nút cạnh nhau: vào thẳng thiên kiếp (sét đánh) hoặc bỏ qua thiên kiếp để vào màn Tâm Ma
        const kw = Math.min(300, pw - 40) / 2 - 5;
        mkButton(ov, 'DEV · THIÊN KIẾP', -(kw / 2 + 5), -ph / 2 + 92, kw, 44, '#5a3a6a', () => {
            ov.destroy();
            onStart('dev:' + lvFinal + ':' + charId + ':loi');
        }, 14);
        mkButton(ov, 'DEV · VƯỢT ĐỘ KIẾP', kw / 2 + 5, -ph / 2 + 92, kw, 44, '#5a3a6a', () => {
            ov.destroy();
            onStart('dev:' + lvFinal + ':' + charId + ':skip');
        }, 14);
        mkButton(ov, 'Đóng', 0, -ph / 2 + 36, 160, 44, '#3a4466', () => ov.destroy(), 18);
    }

    /** Tông Môn: dùng vàng nâng chỉ số vĩnh viễn cho mọi nhân vật; mua xong vẽ lại cả bảng */
    private showTongMon() {
        const w = this.w, h = this.h, P = this.portrait;
        const ov = mkNode('TongMon', this.root, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const lvs = Save.data.tongMon;
        const rowH = Math.max(44, Math.min(P ? 66 : 56, (h - 40 - 206) / TONG_MON.length)); // cửa sổ thấp thì co dòng cho vừa
        const pw = P ? Math.min(520, w - 24) : 640, ph = 130 + TONG_MON.length * rowH + 76;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(ov, 'TÔNG MÔN', P ? 24 : 30, hex('#ffd76a'), 0, ph / 2 - 38, { bold: true, outline: true });
        mkLabel(ov, 'Tu luyện vĩnh viễn, mọi đệ tử đều được hưởng · Kho vàng: ' + Save.data.gold, P ? 13 : 16, hex('#ffd34d'), 0, ph / 2 - 72, { width: pw - 32, align: 'center' });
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
            mkLabel(ov, t.name + '  ' + lv + '/' + t.max, P ? 15 : 18, lv >= t.max ? hex('#ffd76a') : WHITE, tx, y + 11, { anchorX: 0, bold: true });
            mkLabel(ov, t.desc + ' mỗi cấp', P ? 11 : 14, rgba(170, 182, 206), tx, y - 12, { anchorX: 0, width: tw });
            const bx = pw / 2 - 24 - bw / 2;
            if (lv >= t.max) {
                mkButton(ov, 'TỐI ĐA', bx, y, bw, 40, '#444', () => { }, P ? 14 : 16, false);
                return;
            }
            const cost = tongMonCost(t, lv);
            const can = Save.data.gold >= cost;
            mkButton(ov, cost + ' vàng', bx, y, bw, 40, can ? '#8a6a20' : '#444', () => {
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
        mkButton(ov, spent > 0 ? 'Tẩy điểm · hoàn ' + spent : 'Tẩy điểm', -90, by, 170, 46, spent > 0 ? '#6a2f2f' : '#444', () => {
            if (spent <= 0) return;
            Save.data.gold += spent;
            Save.data.tongMon = {};
            reopen();
        }, P ? 13 : 15, spent > 0);
        mkButton(ov, 'Đóng', 90, by, 160, 46, '#3a4466', () => ov.destroy(), P ? 16 : 18);
    }

    /** hộp thông báo cho tính năng chưa làm xong */
    private showComingSoon(title: string) {
        const ov = mkNode('ComingSoon', this.root, 0, 0, this.w, this.h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-this.w / 2, -this.h / 2, this.w, this.h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const pw = Math.min(460, this.w - 40), ph = 200;
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(ov, title, 26, hex('#ffd76a'), 0, 50, { bold: true, outline: true });
        mkLabel(ov, 'Tính năng đang phát triển', 20, WHITE, 0, 0);
        mkButton(ov, 'Đóng', 0, -62, 160, 46, '#3a4466', () => ov.destroy(), 18);
    }

    private showResume(run: any, onStart: (id: string) => void) {
        const w = this.w, h = this.h;
        const ov = mkNode('Resume', this.root, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const pw = Math.min(560, w - 40), ph = 300, P = this.portrait;
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(ov, 'VÁN TU LUYỆN ĐANG DỞ', P ? 22 : 32, hex('#ffd76a'), 0, ph / 2 - 44, { bold: true, outline: true });
        const c = getCharacter(run.char);
        const lv = run.level || 1, rk = Math.min(c.realms.length - 1, run.realm || 0);
        mkLabel(ov, c.name, 22, WHITE, 0, ph / 2 - 84, { bold: true });
        const info = c.realms[rk].name + ' ' + STAGES[stageOfLevel(lv)] + ' (cấp ' + lv + '), đã sống ' + fmtTime(run.time || 0) + ', diệt ' + (run.kills || 0) + ' yêu thú';
        mkLabel(ov, info, P ? 13 : 18, hex(c.realms[rk].c1), 0, ph / 2 - 120, { width: pw - 30 });
        mkButton(ov, 'Tiếp tục tu luyện', 0, -24, Math.min(320, pw - 40), 56, '#2f6b4a', () => onStart('__continue__'), P ? 16 : 21);
        mkButton(ov, 'Bỏ ván này, không nhận vàng', 0, -96, Math.min(320, pw - 40), 46, '#6a2f2f', () => {
            Save.clearRun();
            ov.destroy();
        }, 16);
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
        if (Sprites.has('char_' + c.id)) {
            Sprites.make(prev, 'fx_shadow', 96, 96, 0, -50).color = new Color(0, 0, 0, 110);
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
        mkLabel(card, c.name, 28, unlocked ? WHITE : rgba(170, 170, 180), 0, yy, { bold: true, outline: true });
        yy -= 30;
        mkLabel(card, c.title, 16, unlocked ? hex('#9fd8ff') : rgba(140, 140, 150), 0, yy);
        yy -= 16;
        const dl = mkLabel(card, c.desc, 15, rgba(205, 210, 225), 0, yy, { width: cw - 40, anchorY: 1 });
        yy -= labelHeight(dl) + 18;

        // chỉ số
        const names = ['Sinh lực', 'Tốc độ', 'Công kích', 'Phòng ngự'];
        const cols = ['#e05a5a', '#6fe39a', '#ffb050', '#7fb0ff'];
        const sg = mkGfx('Stats', card);
        for (let i = 0; i < 4; i++) {
            const sy = yy - i * 20;
            mkLabel(card, names[i], 14, rgba(190, 195, 210), -cw / 2 + 30, sy, { anchorX: 0 });
            sg.fillColor = rgba(255, 255, 255, 25);
            sg.rect(-cw / 2 + 120, sy - 5, 240, 10);
            sg.fill();
            sg.fillColor = unlocked ? hex(cols[i]) : rgba(110, 110, 120);
            sg.rect(-cw / 2 + 120, sy - 5, 240 * c.bars[i], 10);
            sg.fill();
        }
        yy -= 3 * 20 + 26;
        mkLabel(card, 'Đánh thường: ' + c.basicName, 14, hex('#ffd76a'), 0, yy);

        const by = -ch / 2 + 36;
        if (unlocked) {
            const start = () => onStart(c.id);
            const pw = 140, sw = cw - 60 - pw - 12;
            mkButton(card, 'XEM TRƯỚC', -(cw - 60) / 2 + pw / 2, by, pw, 52, '#3a4a78', () => this.openPreview(c), 18);
            mkButton(card, 'BẮT ĐẦU TU LUYỆN', (cw - 60) / 2 - sw / 2, by, sw, 52, '#2f6b4a', start, 20);
        } else if (!c.available) {
            mkButton(card, 'SẮP RA MẮT · ' + c.price + ' vàng', 0, by, cw - 60, 52, '#444', () => { }, 18, false);
        } else {
            const canBuy = Save.data.gold >= c.price;
            mkButton(card, 'MỞ KHOÁ · ' + c.price + ' vàng', 0, by, cw - 60, 52, '#8a6a20', () => {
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
        if (this.card) this.card.destroy();
        this.auras.length = 0;
        this.previews.length = 0;
        this.realmIdx = 0;
        this.realmCount = CHARACTERS[this.charIdx].realms.length;
        if (this.portrait) {
            this.card = this.buildCard(CHARACTERS[this.charIdx], 0, this.cardY, 400, 560, onStart);
            this.card.setScale(this.cardS, this.cardS, 1);
        } else {
            this.card = this.buildCard(CHARACTERS[this.charIdx], this.cardX, -30, 400, 500, onStart);
        }
        setText(this.idxLabel, (this.charIdx + 1) + ' / ' + n);
    }

    /** thử thách tuần: dùng nhân vật đang xem nếu đã mở, không thì nhân vật mở đầu tiên */
    private startWeekly(onStart: (id: string) => void) {
        const cur = CHARACTERS[this.charIdx];
        const ok = isCharacterUnlocked(cur);
        const id = ok ? cur.id : (CHARACTERS.find(c => isCharacterUnlocked(c)) || CHARACTERS[0]).id;
        onStart('weekly:' + id);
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
        for (const off of this.netOff) off();
        this.netOff = [];
        if (this.preview) this.preview.destroy();
        this.preview = null;
        if (this.root.isValid) this.root.destroy();
    }
}
