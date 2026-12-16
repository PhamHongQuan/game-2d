import { Node, Graphics, Color, Label, UITransform } from 'cc';
import { mkNode, mkGfx, mkLabel, applyFontSize, mkButton, hex, rgba, panel, setText, fmtTime, lighten, labelHeight, labelWidth, WHITE, PAL, BTN, FS, RAD } from '../core/UI';
import { STAGES, stageOfLevel } from '../data/Realms';
import { Sprites } from './Sprites';
import { Save } from '../core/Save';
import { Skill, skillGlyph } from './Skills';
import { TAU, MAX_ACTIVE, MAX_PASSIVE, MAX_TEXTS } from './GameShared';
import type { FloatText } from './GameShared';
import type { Game } from './Game';

declare module './Game' {
    interface Game {
        buildHud(): void;
        drawRealmBadge(g: Graphics): void;
        drawInfoChips(g: Graphics): void;
        endPress(): void;
        showSkillTip(s: Skill): void;
        refreshSkillBar(): void;
        showBanner(title: string, sub: string, c: Color): void;
        firstTip(id: string, title: string, sub: string): void;
        updateHud(dt: number): void;
        updateCooldowns(): void;
        squareSweep(h: number, k: number): number[];
        updateJoystickGfx(): void;
        floatText(x: number, y: number, s: string, color: Color, size: number): void;
        updateTexts(dt: number): void;
        statCells(): [string, string, boolean][];
        buildStatPanel(parent: Node, x: number, y: number, corner?: boolean): Node;
        toggleStatHud(): void;
        updateStatHud(dt: number): void;
    }
}

/** mép trái cột HUD góc trên trái, mép dưới thanh máu tính từ đỉnh màn hình */
const HUD_X = 16, HP_BOTTOM = 52;
/** bề rộng tối thiểu của thanh máu và các huy hiệu dưới nó */
const hudW = (P: boolean): number => P ? 220 : 260;

/** Game: HUD: huy hiệu cảnh giới, thanh kỹ năng, hồi chiêu, joystick. Gắn vào Game.prototype trong Game.ts */
export const HudMethods = {
    // =====================================================================
    // HUD
    // =====================================================================
    buildHud(this: Game): void {
        const w = this.w, h = this.h, L = -w / 2, T = h / 2;
        this.flashG = mkGfx('Flash', this.hud);
        this.hudG = mkGfx('Bars', this.hud);
        this.joyG = mkGfx('Joystick', this.hud);
        this.lvLabel = mkLabel(this.hud, '', this.fs(14), WHITE, 0, this.portrait ? T - 18 : T - 8, { outline: true, bold: true });
        const hpW = hudW(this.portrait);
        this.hpLabel = mkLabel(this.hud, '', this.fs(15), WHITE, L + HUD_X + hpW / 2, T - HP_BOTTOM + 11, { outline: true, bold: true });
        this.lifeL = mkLabel(this.hud, '', this.fs(14), PAL.soft, L + HUD_X + hpW + 12, T - HP_BOTTOM + 11, { anchorX: 0, outline: true, bold: true }); // mạng phụ
        // màn hình dọc: chữ lớn gấp đôi nên các dòng được xếp cách xa hơn để không đè nhau
        const P = this.portrait;
        // cảnh giới: huy hiệu nền tối, 5 chấm tầng + tên cảnh giới + tên tầng
        const rbPad = P ? 9 : 12, rbR = P ? 3.6 : 4.6, rbStep = P ? 9.5 : 12.5, rbGap = P ? 8 : 10;
        // cột góc trên trái: thanh máu, huy hiệu cảnh giới, huy hiệu hệ tầng; cùng mép trái, cùng bề rộng tối thiểu, cách nhau 6
        const rbH = P ? 24 : 32, rbX = L + HUD_X, rbY = T - HP_BOTTOM - 3 - 6 - rbH / 2;
        const rbNameX = rbX + rbPad + rbR * 2 + rbStep * 4 + rbGap;
        this.realmBox = { x: rbX, y: rbY, w: 0, h: rbH, pad: rbPad, pipR: rbR, pipStep: rbStep, nameX: rbNameX };
        this.realmLabel = mkLabel(this.hud, '', P ? this.fs(14) : this.fs(22), WHITE, rbNameX, rbY + (P ? 2 : 3), { anchorX: 0, outline: true, bold: true });
        this.stageLabel = mkLabel(this.hud, '', P ? this.fs(11) : this.fs(15), PAL.text, rbNameX, rbY + (P ? 1 : 2), { anchorX: 0, outline: true });
        this.char.buildHud(L + HUD_X, rbY - rbH / 2 - 6, hudW(P)); // huy hiệu hệ tầng của nhân vật, ngay dưới huy hiệu cảnh giới
        this.timeLabel = this.portrait
            ? mkLabel(this.hud, '00:00', this.fs(26), WHITE, w / 2 - 14, T - 41, { anchorX: 1, outline: true, bold: true }) // màn dọc: cùng hàng thanh máu, bên phải
            : mkLabel(this.hud, '00:00', this.fs(30), WHITE, 0, T - 46, { outline: true, bold: true });
        // cột phải: chip đầu lâu + số yêu diệt, chip đồng vàng + số vàng
        const chipPad = P ? 8 : 10, chipH = P ? 24 : 26, chipRight = w / 2 - (P ? 18 : 16);
        this.infoBox = { right: chipRight, killY: P ? T - 84 : T - 40, goldY: P ? T - 120 : T - 70, h: chipH, pad: chipPad };
        this.killLabel = mkLabel(this.hud, '', this.fs(18), WHITE, chipRight - chipPad, this.infoBox.killY + (P ? 1 : 2), { anchorX: 1, outline: true });
        this.goldLabel = mkLabel(this.hud, '', this.fs(18), PAL.gold, chipRight - chipPad, this.infoBox.goldY + (P ? 1 : 2), { anchorX: 1, outline: true });
        this.bannerLabel = mkLabel(this.hud, '', FS.title, WHITE, 0, h * 0.24, { outline: true, bold: true, width: P ? w - 40 : 0 });
        this.bannerSub = mkLabel(this.hud, '', FS.body, WHITE, 0, h * 0.24 - (P ? 30 : 40), { outline: true, width: P ? w - 40 : 0 });
        this.skillBar = mkNode('SkillBar', this.hud, L + 16, -h / 2 + (P ? 20 : 16));
        // nút tạm dừng: icon hai vạch
        // màn hình dọc: hai nút cùng cỡ, xếp thành một cột căn giữa theo cùng một trục
        const pauseBtn = P
            ? mkButton(this.hud, '', w / 2 - 58, -h / 2 + 40, 84, 40, BTN.back, () => this.togglePause(), 20)
            : mkButton(this.hud, '', w / 2 - 36, -h / 2 + 36, 50, 50, BTN.back, () => this.togglePause(), 20);
        const pg = mkNode('PauseIcon', pauseBtn).addComponent(Graphics);
        pg.fillColor = WHITE;
        const bw = P ? 8 : 6, bh = P ? 22 : 22, bx = P ? 5 : 3;
        pg.roundRect(-bx - bw, -bh / 2, bw, bh, 2); pg.fill();
        pg.roundRect(bx, -bh / 2, bw, bh, 2); pg.fill();
        // Đồ Giám: tự tạm dừng rồi mở bảng tra cứu vật phẩm / yêu thú
        this.codexBtn = P ? mkButton(this.hud, 'Đồ Giám', w / 2 - 58, -h / 2 + 85, 84, 40, BTN.gold, () => {
            this.codexFromPlay = this.state === 'play';
            if (this.state === 'play') this.togglePause();
            this.openCodex();
        }, 16) : mkButton(this.hud, 'Đồ Giám', w / 2 - 136, -h / 2 + 36, 130, 50, BTN.gold, () => {
            this.codexFromPlay = this.state === 'play';
            if (this.state === 'play') this.togglePause();
            this.openCodex();
        }, 17);
        this.statChip = P ? mkButton(this.hud, 'Chỉ số', w / 2 - 58, -h / 2 + 240, 84, 36, BTN.back, () => this.toggleStatHud(), 14)
            : mkButton(this.hud, 'Chỉ số', w / 2 - 264, -h / 2 + 36, 110, 50, BTN.back, () => this.toggleStatHud(), 17);
    },

    /** các ô chỉ số: [tên, giá trị, đang cao hơn chỉ số gốc] */
    statCells(this: Game): [string, string, boolean][] {
        const s = this.stats, b = this.char.base;
        const dmg = s.dmgMult * this.char.damageMult(), guard = 1 - this.char.hurtMult();
        const pct = (v: number) => Math.round(v * 100) + '%';
        const all: [string, string, boolean][] = [
            ['Sát thương', pct(dmg), dmg > b.dmgMult + 0.001],
            ['Giáp', '' + s.armor, s.armor > b.armor],
            ['Bạo kích', pct(s.crit), s.crit > b.crit + 0.001],
            ['Giảm thương', pct(guard), guard > 0.001],
            ['Hồi chiêu', pct(s.cdMult), s.cdMult < b.cdMult - 0.001],
            ['Tốc độ', '' + Math.round(s.speed), s.speed > b.speed + 0.5],
            ['Phạm vi', pct(s.areaMult), s.areaMult > b.areaMult + 0.001],
            ['Hồi máu', ('' + Math.round(s.regen * 10) / 10).replace('.', ','), s.regen > b.regen + 0.01],
            ['Số đạn', '+' + s.projBonus, s.projBonus > 0],
            ['Hút đồ', '' + Math.round(s.pickup), s.pickup > b.pickup + 0.5],
        ];
        return all;
    },

    /** bảng chỉ số, tâm tại x, y; corner thì x, y là góc dưới phải. Chỉ số cao hơn gốc tô xanh */
    buildStatPanel(this: Game, parent: Node, x: number, y: number, corner = false): Node {
        const P = this.portrait, cells = this.statCells(), rows = Math.ceil(cells.length / 2);
        const rowH = P ? 20 : 24, colW = P ? 112 : 128, pad = P ? 10 : 12, headH = P ? 30 : 36;
        const bw = colW * 2 + pad * 3, bh = headH + rows * rowH + pad;
        const box = mkNode('StatPanel', parent, corner ? x - bw / 2 : x, corner ? y + bh / 2 : y, bw, bh);
        const edge = PAL.gold.clone();
        edge.a = 90;
        panel(mkGfx('Bg', box), -bw / 2, -bh / 2, bw, bh, RAD.small, PAL.panelDeep, edge, 2);
        mkLabel(box, 'CHỈ SỐ', FS.body, PAL.gold, 0, bh / 2 - headH / 2 - 2, { bold: true });
        cells.forEach((c, i) => {
            const col = i % 2, row = Math.floor(i / 2);
            const x0 = -bw / 2 + pad + col * (colW + pad), y = bh / 2 - headH - rowH / 2 - row * rowH;
            mkLabel(box, c[0], FS.note, PAL.textMute, x0, y, { anchorX: 0 });
            mkLabel(box, c[1], FS.note, c[2] ? PAL.jade : WHITE, x0 + colW, y, { anchorX: 1, bold: true });
        });
        return box;
    },

    /** nút Chỉ số hoặc phím Tab: mở, đóng bảng chỉ số ngay trên nút */
    toggleStatHud(this: Game): void {
        if (this.statHud) { this.statHud.destroy(); this.statHud = null; return; }
        const P = this.portrait, w = this.w, h = this.h;
        // PC: bên trái nút Đồ Giám, mép phải thẳng mép phải nút Chỉ số. Màn dọc: trên nút Chỉ số
        this.statHud = P ? this.buildStatPanel(this.hud, w / 2 - 16, -h / 2 + 266, true)
            : this.buildStatPanel(this.hud, w / 2 - 209, -h / 2 + 69, true);
        this.statKey = this.statCells().map((c) => c[1]).join('|');
        this.statT = 0.25;
    },

    /** bảng đang mở: 4 lần mỗi giây so giá trị, đổi thì dựng lại */
    updateStatHud(this: Game, dt: number): void {
        if (!this.statHud) return;
        this.statT -= dt;
        if (this.statT > 0) return;
        this.statT = 0.25;
        const key = this.statCells().map((c) => c[1]).join('|');
        if (key === this.statKey) return;
        this.toggleStatHud();
        this.toggleStatHud();
    },

    /** huy hiệu cảnh giới: khung tối viền màu cảnh giới, 5 chấm tầng, tên cảnh giới + tên tầng */
    drawRealmBadge(this: Game, g: Graphics): void {
        const b = this.realmBox, rc = this.realmCols[this.realm];
        const stage = stageOfLevel(this.level);
        // khung ôm vừa chữ: đo lại khi tên đổi, tránh cắt chữ "Đại Viên Mãn"
        if (this.realmLabel.string !== this.realmNameS) {
            this.realmNameS = this.realmLabel.string;
            this.realmNameW = labelWidth(this.realmLabel);
        }
        if (this.stageLabel.string !== this.stageNameS) {
            this.stageNameS = this.stageLabel.string;
            this.stageNameW = labelWidth(this.stageLabel);
        }
        const stageX = b.nameX + this.realmNameW + (this.portrait ? 4 : 5);
        this.stageLabel.node.setPosition(stageX, this.stageLabel.node.position.y, 0);
        b.w = Math.max(hudW(this.portrait), stageX + this.stageNameW + b.pad - b.x);
        panel(g, b.x, b.y - b.h / 2, b.w, b.h, RAD.small, rgba(8, 10, 18, 210), rgba(rc.r, rc.g, rc.b, 150), 1.5);
        for (let i = 0; i < 5; i++) {
            const cx = b.x + b.pad + b.pipR + i * b.pipStep, past = i < stage, cur = i === stage;
            const r = cur ? b.pipR * (1 + 0.14 * Math.sin(this.time * 6)) : b.pipR;
            const path = () => {
                g.moveTo(cx, b.y + r); g.lineTo(cx + r, b.y); g.lineTo(cx, b.y - r); g.lineTo(cx - r, b.y); g.close();
            };
            path();
            g.fillColor = past ? rgba(rc.r, rc.g, rc.b, 200) : cur ? lighten(rc, 0.35) : rgba(255, 255, 255, 20);
            g.fill();
            if (cur) {
                path();
                g.strokeColor = WHITE;
                g.lineWidth = 1.5;
                g.stroke();
            } else if (!past) {
                path();
                g.strokeColor = rgba(255, 255, 255, 70);
                g.lineWidth = 1.2;
                g.stroke();
            }
        }
    },

    /** chip cột phải: đầu lâu + số yêu diệt, đồng vàng + số vàng */
    drawInfoChips(this: Game, g: Graphics): void {
        const b = this.infoBox, r = b.h * 0.28;
        if (this.killLabel.string !== this.killStr) {
            this.killStr = this.killLabel.string;
            this.killW = labelWidth(this.killLabel);
        }
        if (this.goldLabel.string !== this.goldStr) {
            this.goldStr = this.goldLabel.string;
            this.goldW = labelWidth(this.goldLabel);
        }
        const chipW = (textW: number) => b.pad * 2 + r * 2 + 6 + textW;
        // diệt yêu
        let w = chipW(this.killW), x = b.right - w, cy = b.killY;
        panel(g, x, cy - b.h / 2, w, b.h, RAD.small, PAL.dim, rgba(255, 255, 255, 55), 1.2);
        const ix = x + b.pad + r;
        g.fillColor = rgba(232, 238, 248, 235);
        g.circle(ix, cy + 1, r); g.fill();
        g.fillColor = rgba(10, 12, 20, 255);
        g.circle(ix - r * 0.38, cy + 1.5, r * 0.24); g.fill();
        g.circle(ix + r * 0.38, cy + 1.5, r * 0.24); g.fill();
        g.fillColor = rgba(232, 238, 248, 235);
        g.rect(ix - r * 0.34, cy - r * 1.15, r * 0.68, r * 0.45); g.fill();
        // vàng
        w = chipW(this.goldW); x = b.right - w; cy = b.goldY;
        panel(g, x, cy - b.h / 2, w, b.h, RAD.small, PAL.dim, rgba(255, 211, 77, 120), 1.2);
        const gx = x + b.pad + r;
        g.fillColor = PAL.gold;
        g.circle(gx, cy, r); g.fill();
        g.strokeColor = rgba(150, 105, 20, 255);
        g.lineWidth = 1.5;
        g.circle(gx, cy, r - 2); g.stroke();
    },

    endPress(this: Game): void {
        this.pressSkill = null;
        this.pressT = 0;
        if (this.tipNode) { this.tipNode.destroy(); this.tipNode = null; }
    },

    /** khung chi tiết chiêu: tên, loại, mô tả từng cấp; cấp đang có được tô nổi */
    showSkillTip(this: Game, s: Skill): void {
        const W = this.portrait ? Math.min(380, this.w - 32) : 380, PAD = 16, GAP = 7, TAG = 46;
        const d = s.def, c = hex(d.color), lv = s.level;
        const n = mkNode('SkillTip', this.hud, -this.w / 2 + 16, -this.h / 2 + 110);
        this.tipNode = n;
        const bg = mkGfx('Bg', n); // vẽ trước để nằm dưới chữ
        let cursor = 0, curTop = 0, curBot = 0;
        const add = (text: string, size: number, col: Color, bold: boolean, x: number, w: number) =>
            labelHeight(mkLabel(n, text, size, col, x, -cursor, { anchorX: 0, anchorY: 1, bold, outline: bold, width: w }));
        cursor += add(d.name, 20, c, true, PAD, W - 2 * PAD) + GAP - 2;
        const kind = d.kind === 'active' ? 'Chủ động' : 'Bị động';
        cursor += add(kind + ', đang cấp ' + lv + '/' + d.maxLevel, 13, hex(d.kind === 'active' ? '#9fd8ff' : '#b9e6a0'), true, PAD, W - 2 * PAD) + GAP + 6;
        for (let i = 0; i < d.maxLevel; i++) {
            const k = i + 1, cur = k === lv, col = cur ? WHITE : k < lv ? PAL.text : PAL.textMute;
            add('Cấp ' + k, 13, cur ? c : col, true, PAD + 4, TAG);
            const hgt = Math.max(16, add(d.desc[i] || '', 14, col, cur, PAD + 4 + TAG, W - 2 * PAD - 8 - TAG));
            if (cur) { curTop = cursor - 5; curBot = cursor + hgt + 5; }
            cursor += hgt + GAP;
        }
        const H = cursor + 2 * PAD - GAP;
        // đẩy các dòng chữ xuống để khớp khung (chữ tính từ mép trên)
        for (const ch of n.children) if (ch !== bg.node) ch.setPosition(ch.position.x, ch.position.y + H - PAD);
        panel(bg, 0, 0, W, H, 12, PAL.panelDeep, c, 2);
        if (curBot > curTop) {
            const y = H - PAD - curBot, hh = curBot - curTop;
            bg.fillColor = rgba(c.r, c.g, c.b, 45);
            bg.roundRect(PAD - 4, y, W - 2 * PAD + 8, hh, 6);
            bg.fill();
            bg.fillColor = c;
            bg.roundRect(PAD - 4, y, 3, hh, 1.5);
            bg.fill();
        }
    },

    refreshSkillBar(this: Game): void {
        this.endPress(); // ô bị vẽ lại thì bỏ nhấn giữ đang dở
        this.skillBar.destroyAllChildren();
        this.cdSlots.length = 0;
        // ô trống hiện trước để biết còn chọn được bao nhiêu: chủ động = đánh thường (1) + MAX_ACTIVE, bị động = MAX_PASSIVE
        const activeSlots = Math.max(MAX_ACTIVE + 1, this.actives.length);
        const passiveSlots = Math.max(MAX_PASSIVE, this.passives.length);
        // màn hình dọc: mỗi nhóm một hàng ngang, co ô lại nếu màn hình hẹp
        const size = this.portrait ? Math.min(48, Math.floor((this.w - (this.portrait ? 124 : 32) + 6) / Math.max(activeSlots, passiveSlots)) - 6) : 48, step = size + 6;
        // tính vị trí tâm từng ô (gốc toạ độ là góc dưới trái của thanh)
        const cells: { s: Skill | null; cx: number; cy: number }[] = [];
        const caps: { text: string; color: string; x: number; y: number }[] = [];
        let divX = -999;
        const skillAt = (i: number) => i < activeSlots ? (this.actives[i] || null) : (this.passives[i - activeSlots] || null);
        if (!this.portrait) {
            // màn hình ngang: một hàng, chủ động bên trái, bị động bên phải
            let x = 0, passiveX = 0;
            for (let i = 0; i < activeSlots + passiveSlots; i++) {
                if (i === activeSlots) { x += 14; passiveX = x; }
                cells.push({ s: skillAt(i), cx: x + size / 2, cy: size / 2 });
                x += step;
            }
            caps.push({ text: 'CHỦ ĐỘNG', color: '#9fd8ff', x: 0, y: size + 12 });
            caps.push({ text: 'BỊ ĐỘNG', color: '#b9e6a0', x: passiveX, y: size + 12 });
            divX = passiveX - 7;
        } else {
            // màn hình dọc: mỗi nhóm một khối nhiều hàng, bị động ở dưới, chủ động ở trên
            const perRow = Math.max(activeSlots, passiveSlots); // mỗi nhóm một hàng ngang
            let cursor = 0;
            const block = (from: number, count: number, text: string, color: string) => {
                const rows = Math.ceil(count / perRow);
                for (let k = 0; k < count; k++) {
                    const r = Math.floor(k / perRow), c = k % perRow;
                    cells.push({ s: skillAt(from + k), cx: c * step + size / 2, cy: cursor + r * step + size / 2 });
                }
                caps.push({ text, color, x: 0, y: cursor + rows * step + 10 });
                cursor += rows * step + 22;
            };
            block(activeSlots, passiveSlots, 'BỊ ĐỘNG', '#b9e6a0');
            block(0, activeSlots, 'CHỦ ĐỘNG', '#9fd8ff');
        }
        for (const c of cells) {
            const s = c.s;
            if (!s) {
                const e = mkNode('EmptySlot', this.skillBar, c.cx, c.cy, size, size);
                const eg = e.addComponent(Graphics);
                panel(eg, -size / 2, -size / 2, size, size, RAD.small, rgba(15, 20, 32, 120), rgba(255, 255, 255, 60), 1);
                continue;
            }
            const n = mkNode('Slot', this.skillBar, c.cx, c.cy, size, size);
            const col = hex(s.def.color);
            const icon = 'icon_' + s.def.id;
            if (Sprites.has(icon)) {
                Sprites.make(n, icon, size, size); // 24px gốc x2
            } else {
                const g = n.addComponent(Graphics);
                panel(g, -size / 2, -size / 2, size, size, RAD.small, rgba(15, 20, 32, 220), col, 2);
                if (this.portrait) skillGlyph(n, s.def.id, col, size * 0.36);
                else mkLabel(n, s.def.short, 17, lighten(col, 0.4), 0, 5, { bold: true });
            }
            // nhấn giữ để xem chi tiết chiêu
            n.on(Node.EventType.TOUCH_START, () => { this.pressSkill = s; this.pressT = 0; }, this);
            n.on(Node.EventType.TOUCH_END, () => this.endPress(), this);
            n.on(Node.EventType.TOUCH_CANCEL, () => this.endPress(), this);
            // cấp ở góc dưới phải
            const max = s.level >= s.def.maxLevel;
            // vòng hồi chiêu (chỉ chiêu chủ động; chiêu duy trì liên tục có cd = 0 thì không hiện)
            if (s.def.kind === 'active') this.cdSlots.push({ g: mkGfx('Cooldown', n), s, size });
            mkLabel(n, max ? 'MAX' : '' + s.level, max ? this.fs(11) : this.fs(14), max ? PAL.gold : WHITE, size / 2 - 3, -size / 2 + 8, { bold: true, outline: true, anchorX: 1 });
        }
        // nhãn nhóm
        for (const c of caps) mkLabel(this.skillBar, c.text, this.fs(13), hex(c.color), c.x, c.y, { anchorX: 0, bold: true, outline: true });
        // vạch ngăn giữa chủ động và bị động (màn hình ngang)
        if (divX > -999) {
            const div = mkNode('Divider', this.skillBar, divX, size / 2).addComponent(Graphics);
            div.strokeColor = rgba(255, 255, 255, 70);
            div.lineWidth = 2;
            div.moveTo(0, -size / 2 - 4); div.lineTo(0, size / 2 + 4); div.stroke();
        }
    },

    showBanner(this: Game, title: string, sub: string, c: Color): void {
        this.bannerLabel.string = title;
        this.bannerSub.string = sub;
        this.bannerColor.set(c);
        this.bannerT = 2.6;
    },

    firstTip(this: Game, id: string, title: string, sub: string): void {
        if (!Save.firstTip(id)) return;
        this.showBanner(title, sub, PAL.gold);
    },

    updateHud(this: Game, dt: number): void {
        const w = this.w, h = this.h, L = -w / 2, T = h / 2;
        const g = this.hudG;
        g.clear();
        const rc = this.realmCols[this.realm];
        // thanh tu vi
        const xpH = this.portrait ? 8 : 16; // màn dọc: thanh tu vi mỏng hơn để bớt khoảng đen trên đầu
        g.fillColor = rgba(10, 12, 20, 210);
        g.rect(L, T - xpH, w, xpH);
        g.fill();
        g.fillColor = rc;
        g.rect(L, T - xpH, w * Math.min(1, this.xp / this.xpNeed), xpH);
        g.fill();
        // thanh máu
        const bx = L + HUD_X, by = T - HP_BOTTOM, bw = hudW(this.portrait), bh = 22;
        panel(g, bx - 3, by - 3, bw + 6, bh + 6, 7, rgba(10, 12, 20, 220), rgba(255, 255, 255, 60), 1);
        const ratio = Math.max(0, this.hp / this.stats.maxHp);
        g.fillColor = ratio > 0.3 ? PAL.hp : PAL.hot;
        g.rect(bx, by, bw * ratio, bh);
        g.fill();
        g.fillColor = rgba(255, 255, 255, 40);
        g.rect(bx, by + bh * 0.55, bw * ratio, bh * 0.45);
        g.fill();

        setText(this.lvLabel, 'Tu vi cấp ' + this.level);
        setText(this.hpLabel, Math.ceil(this.hp) + ' / ' + Math.round(this.stats.maxHp));
        setText(this.lifeL, this.extraLife > 0 ? '+1 mạng' : '');
        setText(this.realmLabel, this.realms[this.realm].name);
        setText(this.stageLabel, STAGES[stageOfLevel(this.level)]);
        this.realmLabel.color = rc;
        this.char.updateHud();
        setText(this.timeLabel, fmtTime(this.time));
        setText(this.killLabel, '' + this.kills);
        setText(this.goldLabel, '' + this.goldRun);
        this.drawRealmBadge(g);
        this.drawInfoChips(g);

        // banner
        if (this.bannerT > 0) {
            this.bannerT -= dt;
            const a = 255 * Math.min(1, this.bannerT / 0.6) * Math.min(1, (2.6 - this.bannerT) / 0.2);
            const bc = this.bannerColor;
            this.tmpC.set(bc.r, bc.g, bc.b, a);
            this.bannerLabel.color = this.tmpC;
            this.tmpC.set(255, 255, 255, a);
            this.bannerSub.color = this.tmpC;
        } else if (this.bannerLabel.string !== '') {
            this.bannerLabel.string = '';
            this.bannerSub.string = '';
        }
        // chớp sáng khi đột phá
        const fg = this.flashG;
        fg.clear();
        if (this.flashT > 0) {
            this.flashT -= dt;
            const fc = this.flashColor;
            this.tmpC.set(fc.r, fc.g, fc.b, 170 * Math.max(0, Math.min(1.4, this.flashT / 0.6)));
            fg.fillColor = this.tmpC;
            fg.rect(-w / 2, -h / 2, w, h);
            fg.fill();
        }
        this.updateCooldowns();
        this.updateStatHud(dt);
        this.updateJoystickGfx();
        this.char.drawUltButton(dt);
    },

    /**
     * Hồi chiêu dạng khung vuông theo icon: phủ tối phần icon chưa hồi xong (quét như kim đồng hồ từ đỉnh)
     * + viền xám chạy dọc mép icon, ngắn dần đến khi hồi xong.
     */
    updateCooldowns(this: Game): void {
        for (const c of this.cdSlots) {
            const g = c.g;
            g.clear();
            const s = c.s;
            if (s.cd <= 0 || s.timer <= 0.05) continue;
            const k = Math.min(1, s.timer / s.cd);
            const half = c.size / 2;
            const pts = this.squareSweep(half, k);
            // phủ tối
            g.fillColor = rgba(0, 0, 0, 130);
            g.moveTo(0, 0);
            for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
            g.close();
            g.fill();
            // viền xám dọc mép icon
            g.lineWidth = 3;
            g.strokeColor = rgba(200, 200, 210, 240);
            g.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
            g.stroke();
        }
    },

    /** các điểm trên mép hình vuông (nửa cạnh h) từ đỉnh giữa, đi theo chiều kim đồng hồ hết phần k của một vòng */
    squareSweep(this: Game, h: number, k: number): number[] {
        const a0 = Math.PI / 2, a1 = a0 - k * TAU;
        const angles = [a0];
        // góc vuông nằm giữa đường quét
        for (let c = Math.PI / 4; c > a1; c -= Math.PI / 2) if (c < a0) angles.push(c);
        angles.push(a1);
        const out: number[] = [];
        for (const a of angles) {
            const ca = Math.cos(a), sa = Math.sin(a);
            const t = h / Math.max(Math.abs(ca), Math.abs(sa));
            out.push(ca * t, sa * t);
        }
        return out;
    },

    updateJoystickGfx(this: Game): void {
        const g = this.joyG;
        g.clear();
        if (!this.joyActive || this.state !== 'play') return;
        const ox = this.joyOX - this.w / 2, oy = this.joyOY - this.h / 2;
        g.fillColor = rgba(255, 255, 255, 30);
        g.circle(ox, oy, 60); g.fill();
        g.lineWidth = 2;
        g.strokeColor = rgba(255, 255, 255, 90);
        g.circle(ox, oy, 60); g.stroke();
        g.fillColor = rgba(255, 255, 255, 120);
        g.circle(ox + this.joyX * 60, oy + this.joyY * 60, 24); g.fill();
    },

    // =====================================================================
    // Chữ nổi (sát thương)
    // =====================================================================
    floatText(this: Game, x: number, y: number, s: string, color: Color, size: number): void {
        let t: FloatText;
        if (this.texts.length >= MAX_TEXTS) {
            t = this.texts.shift()!;
        } else if (this.textPool.length > 0) {
            t = this.textPool.pop()!;
        } else {
            const l = mkLabel(this.textLayer, '', size, WHITE, 0, 0, { bold: true });
            l.cacheMode = Label.CacheMode.CHAR;
            t = { node: l.node, label: l, color: new Color(), life: 0, x: 0, y: 0 };
        }
        t.label.string = s;
        applyFontSize(t.label, size);
        t.color.set(color);
        t.label.color = t.color;
        t.life = 0.65;
        t.x = x + (Math.random() - 0.5) * 16;
        t.y = y;
        t.node.active = true;
        t.node.setPosition(t.x, t.y);
        this.texts.push(t);
    },

    updateTexts(this: Game, dt: number): void {
        const arr = this.texts;
        for (let i = arr.length - 1; i >= 0; i--) {
            const t = arr[i];
            t.life -= dt;
            if (t.life <= 0) {
                t.node.active = false;
                arr.splice(i, 1);
                this.textPool.push(t);
                continue;
            }
            t.y += 45 * dt;
            t.node.setPosition(t.x, t.y);
            this.tmpC.set(t.color.r, t.color.g, t.color.b, 255 * Math.min(1, t.life / 0.3));
            t.label.color = this.tmpC;
        }
    },
};
