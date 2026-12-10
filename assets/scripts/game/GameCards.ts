import { Node, Graphics, Color, Label, UITransform, tween, Vec3 } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, lighten, labelHeight, WHITE } from '../core/UI';
import { Sprites } from './Sprites';
import { Audio } from '../core/Audio';
import { Save } from '../core/Save';
import { SKILLS, Skill, SkillDef, getSkillDef, skillGlyph } from './Skills';
import { MAX_ACTIVE, MAX_PASSIVE, Choice, NEW_TAG, SWAP_TAG, CARD_BADGE } from './GameShared';
import type { Game } from './Game';

declare module './Game' {
    interface Game {
        choiceFromKey(key: string): Choice | null;
        itemChoice(i: number): Choice | null;
        rollChoices(): Choice[];
        bonusChoice(swaps: Choice[]): Choice;
        shuffleChoices(a: Choice[]): void;
        openLevelUp(keys?: string[]): void;
        openStartPick(keys?: string[]): void;
        renderCards(): void;
        cardBadge(card: Node, cw: number, ch: number, i: number, [text, fill, glow]: [string, string, Color]): void;
        skipLevelUp(): void;
        swapBack(): void;
        listKeys(): string[];
        choose(i: number): void;
        swapChoice(def: SkillDef): Choice;
        replaceOptions(def: SkillDef): Choice[];
        replaceSkill(old: Skill, newId: string): void;
        chosenActives(): Skill[];
    }
}

/** Game: thẻ công pháp khi lên cấp, đổi chiêu. Gắn vào Game.prototype trong Game.ts */
export const CardMethods = {
    // =====================================================================
    // Lên cấp: chọn 1 trong 3
    // =====================================================================
    /** dựng lại 1 lựa chọn từ key (dùng khi tải ván đang chọn công pháp dở) */
    choiceFromKey(this: Game, key: string): Choice | null {
        const i = key.indexOf(':');
        const type = key.substring(0, i), id = key.substring(i + 1);
        if (type === 'item') return this.itemChoice(parseInt(id, 10));
        const def = getSkillDef(id);
        if (!def) return null;
        if (type === 'start') return { key: 'start:' + id, title: def.name, tag: 'CHIÊU KHỞI ĐẦU', desc: def.desc[0], color: def.color, kind: def.kind, icon: 'icon_' + def.id, apply: () => this.addSkill(def.id) };
        if (type === 'swap') return this.swapChoice(def);
        const owned = this.findSkill(id);
        if (owned) {
            if (owned.level >= def.maxLevel) return null;
            const nl = owned.level + 1;
            return {
                key: 'up:' + id, title: def.name, tag: 'Cấp ' + owned.level + ' > ' + nl, desc: def.desc[nl - 1] || '', color: def.color, kind: def.kind, icon: 'icon_' + def.id,
                apply: () => this.levelSkill(owned),
            };
        }
        const full = def.kind === 'active' ? this.chosenActives().length >= MAX_ACTIVE : this.passives.length >= MAX_PASSIVE;
        if (full) return def.kind === 'active' ? this.swapChoice(def) : null;
        return {
            key: 'new:' + id, title: def.name, tag: NEW_TAG, desc: def.desc[0], color: def.color, kind: def.kind, icon: 'icon_' + def.id,
            apply: () => this.addSkill(def.id),
        };
    },

    itemChoice(this: Game, i: number): Choice | null {
        // Tụ Linh Đan: 10 sinh lực gốc được nhân theo cảnh giới và bị động, nên hiện đúng lượng máu tăng thêm
        const hpAdd = Math.max(1, Math.round(10 * this.stats.maxHp / (this.char.base.maxHp + this.bonusHp)));
        const items: Choice[] = [
            { key: 'item:0', title: 'Hồi Nguyên Đan', tag: 'Đan dược', desc: 'Hồi 40% sinh lực.', color: '#ff7a5a', kind: 'item', icon: 'icon_item_heal', apply: () => { this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.4); } },
            { key: 'item:1', title: 'Túi Linh Thạch', tag: 'Tài nguyên', desc: '+15 vàng.', color: '#ffd34d', kind: 'item', icon: 'icon_item_gold', apply: () => { this.goldRun += 15; } },
            { key: 'item:2', title: 'Tụ Linh Đan', tag: 'Đan dược', desc: '+' + hpAdd + ' sinh lực tối đa đến hết ván.', color: '#6fe39a', kind: 'item', icon: 'icon_item_hp', apply: () => { this.bonusHp += 10; this.recalcStats(); } },
        ];
        return items[i] || null;
    },

    rollChoices(this: Game): Choice[] {
        const grow: Choice[] = [];
        const swaps: Choice[] = [];
        for (const def of SKILLS) {
            if (def.chars && def.chars.indexOf(this.char.id) < 0) continue;
            const c = this.choiceFromKey('x:' + def.id);
            if (!c) continue;
            if (c.tag === SWAP_TAG) swaps.push(c);
            else grow.push(c);
        }
        this.shuffleChoices(grow);
        this.shuffleChoices(swaps);

        // đã đầy ô công pháp: 2 thẻ nâng cấp + 1 thẻ thưởng ngẫu nhiên (đổi chiêu hoặc vật phẩm)
        if (this.chosenActives().length >= MAX_ACTIVE && this.passives.length >= MAX_PASSIVE) {
            const res = grow.slice(0, 2);
            const used = res.map(o => o.key);
            let guard = 0;
            while (res.length < 3 && guard++ < 8) {
                const c = this.bonusChoice(swaps);
                if (used.indexOf(c.key) >= 0) continue;
                used.push(c.key);
                res.push(c);
            }
            let fi = 0;
            while (res.length < 3 && fi < 3) res.push(this.itemChoice(fi++)!);
            this.shuffleChoices(res);
            return res;
        }

        const opts = grow.concat(swaps);
        this.shuffleChoices(opts);
        // 4 cấp đầu luôn có ít nhất 1 chiêu chủ động mới (để mở khoá skill sớm)
        if (this.level <= 5) {
            const idx = opts.findIndex(o => o.kind === 'active' && o.tag === NEW_TAG);
            if (idx > 2) { const t = opts[0]; opts[0] = opts[idx]; opts[idx] = t; }
        }
        const res = opts.slice(0, 3);
        let fi = 0;
        while (res.length < 3 && fi < 3) res.push(this.itemChoice(fi++)!);
        this.shuffleChoices(res);
        return res;
    },

    /** 40% ĐỔI CHIÊU, còn lại chia đều 3 vật phẩm — dùng cho thẻ thưởng khi đã đầy ô công pháp */
    bonusChoice(this: Game, swaps: Choice[]): Choice {
        if (swaps.length > 0 && Math.random() < 0.4) return swaps.splice(Math.floor(Math.random() * swaps.length), 1)[0];
        return this.itemChoice(Math.floor(Math.random() * 3))!;
    },

    shuffleChoices(this: Game, a: Choice[]): void {
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = a[i]; a[i] = a[j]; a[j] = t;
        }
    },

    /** keys: lựa chọn đã lưu (tải ván) -> không cho đóng / mở lại trình duyệt để đổi lựa chọn */
    openLevelUp(this: Game, keys?: string[]): void {
        if (this.state !== 'play' || this.pendingLevels <= 0) return;
        this.state = 'levelup';
        this.startPick = false;
        Audio.play('levelup');
        this.joyActive = false;
        this.joyG.clear();
        this.swapMode = false;
        this.mainChoices = null;
        this.choices = [];
        if (keys) for (const k of keys) { const c = this.choiceFromKey(k); if (c) this.choices.push(c); }
        if (this.choices.length === 0) this.choices = this.rollChoices();
        this.renderCards();
        this.saveRun();
    },

    /** Đầu ván: chọn 1 trong 2 chiêu khởi đầu (keys: lựa chọn đã lưu khi tải ván) */
    openStartPick(this: Game, keys?: string[]): void {
        this.state = 'levelup';
        this.startPick = true;
        this.joyActive = false;
        this.joyG.clear();
        this.swapMode = false;
        this.mainChoices = null;
        this.choices = [];
        if (keys) for (const k of keys) { const c = this.choiceFromKey(k); if (c) this.choices.push(c); }
        if (this.choices.length === 0) {
            const pool = SKILLS.filter(d => d.kind === 'active' && d.make && d.id !== this.char.startSkills[0] && (!d.chars || d.chars.indexOf(this.char.id) >= 0));
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
            }
            this.choices = pool.slice(0, 2).map(d => this.choiceFromKey('start:' + d.id)!);
        }
        this.renderCards();
        this.saveRun();
    },

    /** Dựng bảng chọn từ this.choices: lên cấp, chiêu khởi đầu, hoặc bảng chọn chiêu bị thay */
    renderCards(this: Game): void {
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        const w = this.w, h = this.h;
        const ov = mkNode('LevelUp', this.overlay, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 195);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, () => { }, this);
        const n = this.choices.length;
        const P = this.portrait; // màn hình dọc: tiêu đề và thẻ xếp từ trên xuống
        // màn hình dọc: các thẻ nằm ngang một hàng ở nửa dưới màn hình (ngón cái với tới)
        const cardsBottom = -h / 2 + 20;
        // màn ngang: thẻ co theo bề rộng màn hình (bảng đổi chiêu có tới 5 thẻ: 5 x 262 + khe > 1280 thì bị cắt 2 mép)
        const gap = P ? 8 : n > 3 ? 16 : 30;
        const cw = P ? Math.floor((w - 24 - (n - 1) * gap) / n) : Math.min(n > 3 ? 262 : 290, Math.floor((w - 48 - (n - 1) * gap) / n));
        let ch = P ? 400 : 390;
        if (P) {
            // màn hình dọc: đo chữ thật của từng thẻ để thẻ đủ cao, chữ không đè lên nhau
            const tw = cw - 12;
            const measure = (text: string, size: number, bold = false) => {
                const l = mkLabel(ov, text, this.fs(size), WHITE, 0, 0, { anchorY: 1, width: tw, bold });
                const hh = labelHeight(l);
                l.node.destroy();
                return hh;
            };
            let need = 0;
            for (const c of this.choices) {
                need = Math.max(need, 132 + measure(c.title, 14, true) + 8 + measure(c.tag, 10, true) + 8 + measure(c.desc, 11) + 36);
            }
            ch = Math.min(Math.ceil(need), Math.floor(h * 0.62));
        }
        const cardsTop = cardsBottom + ch;
        const hy = P ? cardsTop + 58 : 225, hy2 = P ? cardsTop + 26 : 182, hb = P ? h / 2 - 60 : -300;
        if (this.startPick) {
            mkLabel(ov, 'CHIÊU KHỞI ĐẦU', 40, hex('#ffd76a'), 0, hy, { bold: true, outline: true });
            mkLabel(ov, P ? 'Chọn 1 trong 2' : 'Chọn 1 trong 2 · nhấn chuột hoặc phím 1, 2', P ? 13 : 18, rgba(220, 225, 240), 0, hy2);
        } else if (this.swapMode) {
            mkLabel(ov, 'ĐỔI CHIÊU', 40, hex('#ffd76a'), 0, hy, { bold: true, outline: true });
            mkLabel(ov, 'Chọn chiêu muốn bỏ', 18, rgba(220, 225, 240), 0, hy2);
            mkButton(ov, '← Quay lại', 0, hb, 220, 48, '#2a3448', () => this.swapBack(), 18);
        } else {
            mkLabel(ov, 'LĨNH NGỘ CÔNG PHÁP', P ? 26 : 40, hex('#ffd76a'), 0, hy, { bold: true, outline: true });
            mkLabel(ov, 'Cấp ' + this.level + ': chọn 1 trong ' + n + ' thẻ' + (P ? '' : ' · nhấn chuột hoặc phím số, Esc bỏ qua'), P ? 13 : 18, rgba(220, 225, 240), 0, hy2);
        }
        // lần đầu thấy bảng chọn thẻ: nói rõ chiêu tự đánh và thẻ dùng để làm gì
        if (!this.swapMode && Save.firstTip('cards')) {
            mkLabel(ov, 'Chiêu tự đánh, chỉ cần chạy né quái. Lên cấp thì chọn 1 thẻ để học chiêu mới hoặc nâng chiêu cũ.',
                P ? this.fs(12) : 18, hex('#9fe3ff'), 0, P ? hy + 34 : hy + 62, { width: P ? w - 40 : 900, anchorY: 0 });
        }

        for (let i = 0; i < n; i++) {
            const c = this.choices[i];
            const x = (i - (n - 1) / 2) * (cw + gap);
            const y = P ? cardsBottom + ch / 2 : -40;
            const card = mkNode('Card', ov, x, y, cw, ch);
            const g = card.addComponent(Graphics);
            const col = hex(c.color);
            const draw = (hover: boolean) => {
                g.clear();
                panel(g, -cw / 2, -ch / 2, cw, ch, 14, hover ? rgba(38, 46, 70, 250) : rgba(24, 30, 48, 245), hover ? hex('#ffe9a8') : col, hover ? 3 : 2);
                g.fillColor = new Color(col.r, col.g, col.b, 50);
                if (P) g.roundRect(-cw / 2 + 4, ch / 2 - 120, cw - 8, 116, 11);
                else g.roundRect(-cw / 2 + 4, ch / 2 - 70, cw - 8, 66, 11);
                g.fill();
            };
            draw(false);
            const kindTxt = c.kind === 'active' ? 'CHỦ ĐỘNG' : c.kind === 'passive' ? 'BỊ ĐỘNG' : 'VẬT PHẨM';
            if (P) {
                // màn hình dọc: thẻ đứng, icon ở đầu, chữ xếp từ trên xuống
                const iy = ch / 2 - 72;
                const ig = mkGfx('IconGlow', card, 0, iy);
                ig.fillColor = new Color(col.r, col.g, col.b, 45);
                ig.circle(0, 0, 32);
                ig.fill();
                if (Sprites.has(c.icon)) {
                    Sprites.make(card, c.icon, 56, 56, 0, iy);
                } else {
                    // chưa có icon: hiện chữ viết tắt tên chiêu trên nền màu của chiêu
                    skillGlyph(card, c.icon.replace('icon_', ''), col, 30, iy);
                }
                const tw = cw - 12;
                mkLabel(card, kindTxt, this.fs(10), lighten(col, 0.3), 0, ch / 2 - 12, { bold: true, anchorY: 1, width: tw });
                // xếp chữ theo chiều cao thật của từng đoạn (tên có thể xuống 2 dòng), không dùng toạ độ cố định
                let ty = ch / 2 - 132;
                const tl = mkLabel(card, c.title, this.fs(14), WHITE, 0, ty, { bold: true, outline: true, anchorY: 1, width: tw });
                ty -= labelHeight(tl) + 8;
                if (!CARD_BADGE[c.tag]) {
                    const tg = mkLabel(card, c.tag, this.fs(10), hex('#ffd76a'), 0, ty, { bold: true, anchorY: 1, width: tw });
                    ty -= labelHeight(tg) + 8;
                }
                // mô tả dài (vd. Đoạn Hồn Kiếm) tự thu chữ cho vừa phần còn lại của thẻ
                const dl = mkLabel(card, c.desc, this.fs(11), rgba(225, 230, 245), 0, ty, { anchorY: 1, width: tw });
                dl.overflow = Label.Overflow.SHRINK;
                dl.enableWrapText = true;
                dl.node.getComponent(UITransform)!.setContentSize(tw, Math.max(24, ty + ch / 2 - 14));
            } else {
                mkLabel(card, kindTxt, 13, lighten(col, 0.3), 0, ch / 2 - 18, { bold: true });
                const tl = mkLabel(card, c.title, 24, WHITE, 0, ch / 2 - 46, { bold: true, outline: true });
                // tên dài trong thẻ hẹp: thu nhỏ chữ cho vừa một dòng thay vì tràn ra ngoài thẻ
                tl.overflow = Label.Overflow.SHRINK;
                tl.enableWrapText = false;
                tl.node.getComponent(UITransform)!.setContentSize(cw - 24, 40);
                // icon công pháp (24px gốc x4); chiêu chưa có icon trong atlas thì vẽ biểu tượng bằng code
                const iy = ch / 2 - 130;
                const ig = mkGfx('IconGlow', card, 0, iy);
                ig.fillColor = new Color(col.r, col.g, col.b, 45);
                ig.circle(0, 0, 62);
                ig.fill();
                if (Sprites.has(c.icon)) Sprites.make(card, c.icon, 96, 96, 0, iy);
                else skillGlyph(card, c.icon.replace('icon_', ''), col, 46, iy);
                if (!CARD_BADGE[c.tag]) mkLabel(card, c.tag, 18, hex('#ffd76a'), 0, ch / 2 - 200, { bold: true });
                // nội dung dài thu nhỏ vừa khung mô tả, không tràn khỏi đáy thẻ
                const dl = mkLabel(card, c.desc, 18, rgba(225, 230, 245), 0, -70, { width: cw - 40 });
                dl.overflow = Label.Overflow.SHRINK;
                dl.enableWrapText = true;
                dl.node.getComponent(UITransform)!.setContentSize(cw - 40, ch - 250);
                mkLabel(card, '[' + (i + 1) + ']', 18, rgba(160, 170, 200), 0, -ch / 2 + 24, { bold: true });
            }
            if (CARD_BADGE[c.tag]) this.cardBadge(card, cw, ch, i, CARD_BADGE[c.tag]);
            card.on(Node.EventType.TOUCH_END, () => this.choose(i), this);
            card.on(Node.EventType.MOUSE_ENTER, () => draw(true), this);
            card.on(Node.EventType.MOUSE_LEAVE, () => draw(false), this);
        }
        // bỏ qua lượt lên cấp/đột phá hiện tại, không bắt buộc phải nhận 1 trong 3
        if (!this.startPick && !this.swapMode) {
            const bw = P ? 132 : 160, bh = P ? 40 : 46;
            mkButton(ov, 'Bỏ qua', w / 2 - bw / 2 - (P ? 12 : 20), h / 2 - bh / 2 - (P ? 12 : 18), bw, bh, '#3a4466', () => this.skipLevelUp(), P ? 14 : 18);
        }
        this.panelNode = ov;
    },

    /** nhãn MỚI / ĐỔI: đè lên góc trên phải thẻ, nghiêng nhẹ, bật ra khi thẻ hiện */
    cardBadge(this: Game, card: Node, cw: number, ch: number, i: number, [text, fill, glow]: [string, string, Color]): void {
        const P = this.portrait, bw = (P ? 46 : 64) + (text.length > 3 ? (P ? 10 : 14) : 0), bh = P ? 22 : 28;
        const n = mkNode('CardBadge', card, cw / 2 - bw / 2 + (P ? 6 : 10), ch / 2 - bh / 2 + (P ? 6 : 10), bw, bh);
        n.angle = -12;
        const g = n.addComponent(Graphics);
        g.fillColor = glow;
        g.roundRect(-bw / 2 - 4, -bh / 2 - 4, bw + 8, bh + 8, bh / 2 + 4);
        g.fill();
        panel(g, -bw / 2, -bh / 2, bw, bh, bh / 2, hex(fill), hex('#ffe066'), 2);
        mkLabel(n, text, P ? 13 : 18, WHITE, 0, 1, { bold: true, outline: true });
        n.setScale(0, 0, 1);
        tween(n).delay(0.15 + i * 0.08).to(0.18, { scale: new Vec3(1.3, 1.3, 1) }).to(0.12, { scale: new Vec3(1, 1, 1) }).start();
    },

    /** bỏ qua lựa chọn lên cấp hiện tại; cảnh giới đã đột phá thì vẫn giữ nguyên */
    skipLevelUp(this: Game): void {
        if (this.state !== 'levelup' || this.startPick || this.swapMode) return;
        this.pendingLevels = Math.max(0, this.pendingLevels - 1);
        this.swapMode = false;
        this.mainChoices = null;
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        this.state = 'play';
        this.levelUpDelay = 0.15;
        this.refreshSkillBar();
        Audio.play('pick');
        this.saveRun();
    },

    swapBack(this: Game): void {
        this.choices = this.mainChoices || this.choices;
        this.mainChoices = null;
        this.swapMode = false;
        this.renderCards();
    },

    /** danh sách lựa chọn để lưu ván (luôn là bảng lên cấp gốc, không lưu bảng đổi chiêu) */
    listKeys(this: Game): string[] {
        return (this.swapMode && this.mainChoices ? this.mainChoices : this.choices).map(c => c.key);
    },

    choose(this: Game, i: number): void {
        if (this.state !== 'levelup') return;
        const c = this.choices[i];
        if (!c) return;
        if (c.sub) { // đổi chiêu: mở bảng chọn chiêu bị thay, chưa tốn lượt lên cấp
            this.mainChoices = this.choices;
            this.swapMode = true;
            this.choices = c.sub();
            this.renderCards();
            return;
        }
        c.apply();
        Audio.play('pick');
        if (this.startPick) this.startPick = false;
        else this.pendingLevels--;
        this.swapMode = false;
        this.mainChoices = null;
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        this.state = 'play';
        this.levelUpDelay = 0.15;
        this.refreshSkillBar();
        this.saveRun();
    },

    /** thẻ "đổi chiêu": chiêu mới def sẽ thay 1 trong các chiêu đang có */
    swapChoice(this: Game, def: SkillDef): Choice {
        return {
            key: 'swap:' + def.id, title: def.name, tag: SWAP_TAG, desc: def.desc[0], color: def.color, kind: def.kind, icon: 'icon_' + def.id,
            apply: () => { }, sub: () => this.replaceOptions(def),
        };
    },

    replaceOptions(this: Game, def: SkillDef): Choice[] {
        return this.chosenActives().map(sk => ({
            key: 'repl:' + def.id + ':' + sk.def.id, title: sk.def.name, tag: 'BỊ THAY · cấp ' + sk.level, desc: 'Thay bằng ' + def.name + '.',
            color: sk.def.color, kind: 'active', icon: 'icon_' + sk.def.id,
            apply: () => this.replaceSkill(sk, def.id),
        }));
    },

    replaceSkill(this: Game, old: Skill, newId: string): void {
        const def = getSkillDef(newId);
        const i = this.actives.indexOf(old);
        if (!def || !def.make || i < 0) return;
        old.destroy();
        this.actives[i] = def.make(def);
    },

    /** chiêu chủ động tính vào giới hạn 4 (không gồm Phi Kiếm đánh thường) */
    chosenActives(this: Game): Skill[] {
        return this.actives.filter(s => s.def.id !== this.char.startSkills[0]);
    },
};
