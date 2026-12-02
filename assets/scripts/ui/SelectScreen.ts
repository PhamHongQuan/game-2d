import { Node, Graphics, Color, Label, Sprite } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, fmtTime, setText, labelHeight, WHITE } from '../core/UI';
import { Save } from '../core/Save';
import { CHARACTERS } from '../data/Characters';
import type { CharacterDef } from '../data/Characters';
import { REALMS, STAGES, stageOfLevel } from '../data/Realms';
import { Art, makePalette } from '../game/Art';
import { Aura } from '../game/Aura';
import { Sprites } from '../game/Sprites';
import { Audio } from '../core/Audio';
import { PreviewScreen } from './PreviewScreen';
import { CodexScreen } from './CodexScreen';
import { getCharacter } from '../data/Characters';

interface Mote { x: number; y: number; vy: number; s: number; ph: number; }

/** Màn hình chọn nhân vật / sơn môn */
export class SelectScreen {
    root: Node;
    private w: number;
    private h: number;
    private t = 0;
    private auras: Aura[] = [];
    private realmIdx = 0;
    private realmTimer = 0;
    private motesG: Graphics;
    private motes: Mote[] = [];
    private tmp = new Color();
    private previews: { sp: Sprite; frames: string[] }[] = [];
    private preview: PreviewScreen | null = null;
    private codex: CodexScreen | null = null;

    constructor(parent: Node, w: number, h: number, onStart: (id: string) => void) {
        this.w = w;
        this.h = h;
        this.root = mkNode('SelectScreen', parent, 0, 0, w, h);
        this.drawBackground();
        this.motesG = mkGfx('Motes', this.root);
        for (let i = 0; i < 50; i++) {
            this.motes.push({ x: (Math.random() - 0.5) * w, y: (Math.random() - 0.5) * h, vy: 10 + Math.random() * 25, s: 1 + Math.random() * 2, ph: Math.random() * 6 });
        }

        mkLabel(this.root, 'TU TIÊN: VẠN YÊU SINH TỒN', 46, hex('#ffd76a'), 0, h / 2 - 62, { bold: true, outline: true });
        mkLabel(this.root, 'Chọn đệ tử bước lên con đường nghịch thiên tu tiên', 19, rgba(210, 220, 240), 0, h / 2 - 104);
        // bật / tắt nhạc & âm thanh
        const mus = mkButton(this.root, '', -w / 2 + 95, h / 2 - 34, 150, 40, '#2a3448', () => {
            Audio.toggleMusic();
            setText(mus.getComponentInChildren(Label)!, 'Nhạc: ' + (Save.data.musicOn ? 'Bật' : 'Tắt'));
        }, 16);
        setText(mus.getComponentInChildren(Label)!, 'Nhạc: ' + (Save.data.musicOn ? 'Bật' : 'Tắt'));
        const sfx = mkButton(this.root, '', -w / 2 + 255, h / 2 - 34, 150, 40, '#2a3448', () => {
            Audio.toggleSfx();
            setText(sfx.getComponentInChildren(Label)!, 'Âm thanh: ' + (Save.data.sfxOn ? 'Bật' : 'Tắt'));
        }, 16);
        setText(sfx.getComponentInChildren(Label)!, 'Âm thanh: ' + (Save.data.sfxOn ? 'Bật' : 'Tắt'));
        mkButton(this.root, 'Đồ Giám', w / 2 - 108, h / 2 - 78, 170, 42, '#6a4a1a', () => this.openCodex(), 18);
        mkLabel(this.root, 'Kho vàng: ' + Save.data.gold, 22, hex('#ffd34d'), w / 2 - 28, h / 2 - 30, { anchorX: 1, bold: true, outline: true });

        const n = CHARACTERS.length;
        const cw = 400, gap = 50;
        for (let i = 0; i < n; i++) {
            const x = (i - (n - 1) / 2) * (cw + gap);
            this.buildCard(CHARACTERS[i], x, -30, cw, 500, onStart);
        }

        const sd = Save.data;
        const rec = sd.runs > 0
            ? 'Kỷ lục: sống ' + fmtTime(sd.bestTime) + ' · cao nhất ' + REALMS[sd.bestRealm].name + ' (cấp ' + sd.bestLevel + ') · ' + sd.runs + ' lần tu luyện'
            : 'Chưa có kỷ lục — hãy bắt đầu tu luyện!';
        mkLabel(this.root, rec, 17, rgba(200, 210, 230), 0, -h / 2 + 52);
        mkLabel(this.root, 'Di chuyển: WASD / phím mũi tên / kéo chuột (cảm ứng)  ·  Chiêu thức tự thi triển  ·  P / ESC: tạm dừng', 15, rgba(150, 160, 185), 0, -h / 2 + 24);

        // có ván đang chơi dở (đóng trình duyệt giữa chừng) -> hỏi chơi tiếp
        const run = Save.loadRun();
        if (run) this.showResume(run, onStart);
    }

    private showResume(run: any, onStart: (id: string) => void) {
        const w = this.w, h = this.h;
        const ov = mkNode('Resume', this.root, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: any) => { e.propagationStopped = true; }, this);
        const pw = 560, ph = 300;
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(ov, 'VÁN TU LUYỆN ĐANG DỞ', 32, hex('#ffd76a'), 0, ph / 2 - 44, { bold: true, outline: true });
        const c = getCharacter(run.char);
        const lv = run.level || 1, rk = Math.min(REALMS.length - 1, run.realm || 0);
        mkLabel(ov, c.name, 22, WHITE, 0, ph / 2 - 92, { bold: true });
        const info = REALMS[rk].name + ' · ' + STAGES[stageOfLevel(lv)] + ' (cấp ' + lv + ')   ·   ' + fmtTime(run.time || 0) + '   ·   Diệt ' + (run.kills || 0);
        mkLabel(ov, info, 18, hex(REALMS[rk].c1), 0, ph / 2 - 124);
        mkButton(ov, 'Tiếp tục tu luyện', 0, -10, 320, 56, '#2f6b4a', () => onStart('__continue__'), 21);
        mkButton(ov, 'Bỏ ván này (không nhận vàng)', 0, -84, 320, 46, '#6a2f2f', () => {
            Save.clearRun();
            ov.destroy();
        }, 16);
    }

    /** Đồ Giám: tra cứu vật phẩm + yêu thú */
    private openCodex() {
        if (this.codex || this.preview) return;
        this.codex = new CodexScreen(this.root, this.w, this.h, () => {
            if (this.codex) this.codex.destroy();
            this.codex = null;
        });
    }

    private drawBackground() {
        const w = this.w, h = this.h;
        const g = mkGfx('Bg', this.root);
        // trời đêm chuyển màu
        const bands = 24;
        for (let i = 0; i < bands; i++) {
            const k = i / (bands - 1);
            g.fillColor = rgba(14 + 20 * k, 16 + 22 * k, 34 + 30 * k);
            g.rect(-w / 2, h / 2 - (i + 1) * h / bands, w, h / bands + 1);
            g.fill();
        }
        // trăng
        g.fillColor = rgba(255, 240, 200, 25);
        g.circle(w * 0.3, h * 0.22, 110); g.fill();
        g.fillColor = rgba(255, 240, 200, 45);
        g.circle(w * 0.3, h * 0.22, 75); g.fill();
        g.fillColor = rgba(255, 245, 220, 255);
        g.circle(w * 0.3, h * 0.22, 48); g.fill();
        // núi ba lớp
        const layers = [
            { c: rgba(38, 44, 70), base: -h * 0.05, amp: 160, seed: 1 },
            { c: rgba(28, 33, 54), base: -h * 0.18, amp: 130, seed: 2 },
            { c: rgba(18, 22, 36), base: -h * 0.32, amp: 100, seed: 3 },
        ];
        for (const L of layers) {
            g.fillColor = L.c;
            g.moveTo(-w / 2, -h / 2);
            const steps = 16;
            for (let i = 0; i <= steps; i++) {
                const x = -w / 2 + i * w / steps;
                const n = Math.sin(i * 1.7 + L.seed * 3.1) * 0.5 + Math.sin(i * 0.63 + L.seed) * 0.5;
                const peak = (i % 2 === 0) ? 1 : 0.55;
                g.lineTo(x, L.base + Math.abs(n) * L.amp * peak);
            }
            g.lineTo(w / 2, -h / 2);
            g.close();
            g.fill();
            // sương mù
            g.fillColor = rgba(180, 190, 220, 14);
            g.ellipse(0, L.base + 10, w * 0.7, 40);
            g.fill();
        }
    }

    private buildCard(c: CharacterDef, x: number, y: number, cw: number, ch: number, onStart: (id: string) => void) {
        const unlocked = c.available && Save.isUnlocked(c.id);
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
            const aura = new Aura(prev);
            aura.node.setScale(1.9, 1.9, 1);
            this.auras.push(aura);
        }
        if (Sprites.has('char_' + c.id)) {
            Sprites.make(prev, 'fx_shadow', 96, 96, 0, -50).color = new Color(0, 0, 0, 110);
            const sp = Sprites.make(prev, 'char_' + c.id, 128, 128, 0, 14);
            if (!unlocked) sp.color = new Color(45, 45, 55, 255);
            else {
                const anim = Sprites.dirAnim('char_' + c.id);
                if (anim) this.previews.push({ sp, frames: anim[0] });
            }
        } else {
            const art = mkNode('Art', prev);
            art.setScale(1.9, 1.9, 1);
            const pal = unlocked
                ? makePalette(c.robe, c.robe2, c.hair, c.accent, c.weapon)
                : makePalette('#3a3a44', '#2a2a33', '#1a1a20', '#4a4a55', c.weapon);
            Art.cultivator(art.addComponent(Graphics), pal);
        }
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
        mkLabel(card, 'Đánh thường: ' + c.basicName + '   ·   Chiêu: ' + c.skillName, 14, hex('#ffd76a'), 0, yy);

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
        if (unlocked) {
            card.on(Node.EventType.TOUCH_END, () => onStart(c.id), this);
        }
    }

    /** Luyện Công Trường: xem trước kỹ năng + aura / ngoại hình theo cảnh giới */
    private openPreview(c: CharacterDef) {
        if (this.preview || this.codex) return;
        this.preview = new PreviewScreen(this.root, this.w, this.h, c, () => {
            if (this.preview) this.preview.destroy();
            this.preview = null;
        });
    }

    update(dt: number) {
        if (this.preview) { this.preview.update(dt); return; }
        if (this.codex) return;
        this.t += dt;
        this.realmTimer -= dt;
        if (this.realmTimer <= 0) {
            this.realmTimer = 2.2;
            this.realmIdx = (this.realmIdx + 1) % REALMS.length; // aura đổi lần lượt qua các cảnh giới
        }
        for (const a of this.auras) a.update(dt, this.realmIdx, this.t);
        for (const p of this.previews) Sprites.set(p.sp, p.frames[Math.floor(this.t * 6) % p.frames.length]);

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
        if (this.preview) this.preview.destroy();
        this.preview = null;
        if (this.codex) this.codex.destroy();
        this.codex = null;
        if (this.root.isValid) this.root.destroy();
    }
}
