import { Node, Graphics, Color, Label, Sprite } from 'cc';
import { TAU, mkGfx, mkLabel, hex, rgba, panel, setText, arcPath, lighten, labelWidth, WHITE } from '../../core/UI';
import { Audio } from '../../core/Audio';
import { MA_REALMS } from '../../data/Realms';
import { Sprites } from '../Sprites';
import { FX_RUNEBURST, drawQiGather } from '../Fx';
import { maDeathQueue, maSkillFx } from '../Skills';
import type { Enemy, PlayerStats } from '../Types';
import { Character, HeroStory, StoryPreview, ULT_GOLD } from './Character';
import type { UltPreviewInfo, TierTrack } from './Character';

const MA_COL = hex('#cc3355');
const MA_LIGHT = hex('#e0a0c0');
const BLACK = new Color(0, 0, 0, 255);
const DARK = hex('#1a0a12');

const MA_DAO_AT = [25, 70, 150, 280, 480];
const MA_DAO_NAMES = ['', 'Huyết Ma', 'Hồn Ma', 'Ma Thần', 'Ma Vương', 'Thiên Ma'];
const MA_DAO_DESC = [
    '',
    '+10% sát thương, Huyết Trảo hút máu +50%',
    '+10% phạm vi chiêu, Huyết Trảo trúng thêm mục tiêu',
    'Hạ quái hồi thêm 1% sinh lực tối đa',
    'Hồi chiêu -15%, Huyết Bạo sát thương tăng 30%',
    'Huyết Trảo kết liễu tạo oán hồn, Tuyệt Kỹ hồi nhanh hơn 15%',
];

const ULT_RAISE = 0.3;
const ULT_SWITCH = 0.9;
const ULT_BURST = 1.5;
const ULT_END = 1.8;

interface UltCast {
    t: number;
    g: Graphics;
    title: Label;
    sub: Label;
    switched: boolean;
    burst: boolean;
}

const ease01 = (k: number) => k * k * (3 - 2 * k);

export class MaTu extends Character {
    /** mục giả trong lưới chiêu: Tuyệt Kỹ riêng của Ma Tu; nút cấp 1..6 = tầng Ma Đạo 0..5 */
    readonly ultPreview: UltPreviewInfo = {
        def: {
            id: 'ult_hoa_ma', name: 'Hóa Ma', short: 'HM', kind: 'active', maxLevel: 6, color: '#cc3355', chars: ['ma_tu'],
            desc: [
                'Tuyệt Kỹ riêng của Ma Tu. Nhập ma hồi đầy sinh lực rồi hóa ma: sóng ma khí đẩy lùi và gây sát thương quanh thân, giữ chân thân ma 14 giây, sát thương +40%, tốc độ +18%, tầm đánh +30%, giáp +2, hồi 0.8 sinh lực mỗi giây. Bất tử khi biến hình.',
                'Tầng 1 Huyết Ma: hóa ma 16 giây, sát thương +50%, tốc độ +21%, tầm đánh +35%, giáp +3, hồi 1.2 sinh lực mỗi giây, thân ma lớn hơn.',
                'Tầng 2 Hồn Ma: hóa ma 18 giây, sát thương +60%, tốc độ +23%, tầm đánh +40%, giáp +4, hồi 1.6 sinh lực mỗi giây, thân ma lớn hơn.',
                'Tầng 3 Ma Thần: hóa ma 20 giây, sát thương +70%, tốc độ +26%, tầm đánh +45%, giáp +5, hồi 2.0 sinh lực mỗi giây, thân ma lớn hơn.',
                'Tầng 4 Ma Vương: hóa ma 22 giây, sát thương +80%, tốc độ +28%, tầm đánh +50%, giáp +6, hồi 2.4 sinh lực mỗi giây, thân ma lớn hơn.',
                'Tầng 5 Thiên Ma: hóa ma 24 giây, sát thương +90%, tốc độ +31%, tầm đánh +55%, giáp +7, hồi 2.8 sinh lực mỗi giây, thân ma lớn nhất.',
            ],
        },
        loop: 7.0,
    };

    readonly tierTrack: TierTrack = {
        label: 'Ma Đạo',
        tiers: [1, 2, 3, 4, 5].map(t => ({ name: MA_DAO_NAMES[t], desc: MA_DAO_DESC[t] })),
    };

    readonly id = 'ma_tu';
    readonly name = 'Trần Huyết Vô';
    readonly title = 'Ma tu Huyết Hồn Tông';
    readonly desc = 'Thanh niên ma tu lạnh lùng, hy sinh sinh lực để triệu hồi sức mạnh hắc ám. Càng nguy hiểm, sức mạnh càng bùng nổ.';
    readonly build = 'Hướng build: cận chiến bằng Huyết Trảo, hy sinh máu bùng sát thương, triệu hồi oán hồn tiêu diệt kẻ địch';
    readonly price = 0; // mở sẵn từ đầu, không cần mua
    readonly available = true;
    readonly robe = '#2a1a2e';
    readonly robe2 = '#8a1a2a';
    readonly hair = '#1a0a1e';
    readonly accent = '#cc3355';
    readonly weapon = 'talisman' as const;
    readonly base: PlayerStats = { maxHp: 150, speed: 185, armor: 3, dmgMult: 1.0, cdMult: 1, areaMult: 1, xpMult: 1, regen: 0.5, pickup: 70, crit: 0.08, projBonus: 0 };
    readonly bars = [0.82, 0.55, 0.7, 0.62];
    readonly startSkills = ['huyet_trao'];
    readonly basicName = 'Huyết Trảo';
    readonly skillName = 'Ma Viêm';
    readonly realms = MA_REALMS;

    private maDao = 0;
    private tier = 0;
    private cast: UltCast | null = null;
    private formOn = false;
    private formT = 0;
    private formAtkT = 0;
    private formAuraG: Graphics | null = null;
    private playerLayerIdx = 0;
    private tmpC = new Color();

    private maG: Graphics | null = null;
    private maLabel: Label | null = null;
    private maProg: Label | null = null;
    private maStatsL: Label | null = null;
    private maBox = { x: 0, y: 0, w: 0, h: 0, pad: 0, pipR: 0, pipStep: 0, nameX: 0 };
    private maNameW = 0;
    private maNameTier = -1;
    private auraG: Graphics | null = null;

    // =====================================================================
    // Ma Đạo
    // =====================================================================
    modifyStats(s: PlayerStats) {
        if (this.tier >= 1) s.dmgMult *= 1.1;
        if (this.tier >= 2) s.areaMult *= 1.1;
        if (this.tier >= 4) s.cdMult *= 0.85;
        if (this.tier >= 5) s.maxHp *= 1.08;
        if (this.formOn) {
            s.dmgMult *= 1 + this.formPower();
            s.speed *= 1 + this.formSpeed();
            s.areaMult *= 1 + this.formArea();
            s.armor += this.formArmor();
            s.regen += this.formRegen();
        }
    }

    /** Hóa Ma mạnh dần theo tầng Ma Đạo: giữ hình lâu hơn, đánh mạnh hơn, thân ma lớn hơn */
    formTime(): number { return 14 + 2 * this.tier; }
    formPower(): number { return 0.40 + 0.10 * this.tier; }
    formSpeed(): number { return 0.18 + 0.025 * this.tier; }
    formArea(): number { return 0.30 + 0.05 * this.tier; }
    formArmor(): number { return 2 + this.tier; }
    formRegen(): number { return 0.8 + 0.4 * this.tier; }
    formScale(): number { return 1.5 + 0.1 * this.tier; }

    damageMult(): number {
        let m = 1;
        if (this.tier >= 1) m *= 1.1;
        if (this.g.hp / this.g.stats.maxHp < 0.5) m *= 1 + 0.06 * this.tier;
        return m;
    }

    onEnemyKilled(e: Enemy) {
        if (this.g && this.g.dying) return;
        super.onEnemyKilled(e);
        maDeathQueue.push({ x: e.x, y: e.y });
        if (this.tier >= 3) this.g.heal(this.g.stats.maxHp * 0.01, true);
        if (this.tier >= 5) maDeathQueue.push({ x: e.x, y: e.y });
        // Ma Đạo: hạ quái là tích điểm; sinh lực dưới 50% nhận gấp đôi để giữ lối chơi liều
        const gain = e.boss ? 15 : e.elite ? 3 : 1;
        this.addMaDao(this.g.hp / this.g.stats.maxHp < 0.5 ? gain * 2 : gain);
    }

    onDamageDealt(e: Enemy) {
        if (e.curseT && e.curseT > 0) {
            this.g.heal(e.curseMul || 2, true);
        }
    }

    private tierOf(pts: number): number {
        let t = 0;
        for (const a of MA_DAO_AT) if (pts >= a) t++;
        return t;
    }

    private addMaDao(n: number) {
        this.maDao += n;
        const t = this.tierOf(this.maDao);
        if (t <= this.tier) return;
        this.tier = t;
        const G = this.g;
        G.recalcStats();
        G.screenFlash(0.5, 204, 51, 85);
        Audio.play('breakthrough');
        G.fx.ring(G.px, G.py, 20, 260, MA_COL, 0.7, 8);
        G.fx.burst(G.px, G.py, MA_COL, 40, 300, 4, 0.8);
        G.fx.spr(FX_RUNEBURST, G.px, G.py, 192, 0.8, { s1: 1.6, tint: MA_COL });
        G.floatText(G.px, G.py + 80, 'MA ĐẠO TẦNG ' + t + ': ' + MA_DAO_NAMES[t].toUpperCase(), MA_COL, 26);
        if (this.casting) return;
        G.openStory('hero');
    }

    // =====================================================================
    // HUD
    // =====================================================================
    buildHud(L: number, T: number) {
        const P = this.g.portrait;
        const pad = P ? 6 : 7, rowH = P ? 14 : 16, barH = P ? 4 : 5;
        const h = pad * 2 + rowH + (P ? 2 : 3) + barH;
        const x = L + (P ? 24 : 16), y = P ? T - 130 : T - 112;
        const pipR = P ? 3.2 : 3.8, pipStep = P ? 9 : 11;
        this.maBox = { x, y, w: 0, h, pad, pipR, pipStep, nameX: x + pad + pipR * 2 + pipStep * 4 + 7 };
        this.maG = mkGfx('MaDaoBadge', this.g.hud);
        this.maLabel = mkLabel(this.g.hud, '', P ? 12 : 16, MA_COL, this.maBox.nameX, y + (P ? 4 : 6), { anchorX: 0, outline: true, bold: true });
        this.maProg = mkLabel(this.g.hud, '', P ? 10 : 11, rgba(230, 180, 200, 210), 0, 0, { anchorX: 1, outline: true });
        this.maStatsL = mkLabel(this.g.hud, '', P ? 11 : 14, rgba(230, 180, 200), L + (P ? 24 : 16), P ? T - 152 : T - 138, { anchorX: 0, anchorY: 1, outline: true });
    }

    updateHud() {
        const label = this.maLabel;
        if (!label || !this.maG) return;
        if (this.tier !== this.maNameTier) {
            this.maNameTier = this.tier;
            setText(label, this.tier ? MA_DAO_NAMES[this.tier] : 'Chưa nhập ma');
            this.maNameW = labelWidth(label);
        }
        this.drawMaBadge();
    }

    private drawMaBadge() {
        const g = this.maG!;
        const b = this.maBox, tier = this.tier, P = this.g.portrait;
        const pad = b.pad, top = b.y + b.h / 2;
        const rowH = P ? 14 : 16, barH = P ? 4 : 5, gap = P ? 2 : 3;
        const rowY = top - pad - rowH / 2;
        const barY = top - pad - rowH - gap - barH / 2;
        const w = pad * 2 + b.pipR * 2 + b.pipStep * 4 + 7 + this.maNameW;
        b.w = w;
        g.clear();
        panel(g, b.x, b.y - b.h / 2, w, b.h, 8, rgba(8, 10, 18, 205), rgba(204, 51, 85, 130), 1.2);
        for (let i = 0; i < 5; i++) {
            const cx = b.x + pad + b.pipR + i * b.pipStep;
            const got = i < tier, cur = i === tier - 1;
            const r = cur ? b.pipR * (1 + 0.12 * Math.sin(this.g.time * 6)) : b.pipR;
            const path = () => {
                g.moveTo(cx, rowY + r); g.lineTo(cx + r, rowY); g.lineTo(cx, rowY - r); g.lineTo(cx - r, rowY); g.close();
            };
            path();
            g.fillColor = got ? (cur ? lighten(MA_COL, 0.35) : rgba(MA_COL.r, MA_COL.g, MA_COL.b, 190)) : rgba(255, 255, 255, 18);
            g.fill();
            if (cur) {
                path();
                g.strokeColor = WHITE;
                g.lineWidth = 1.4;
                g.stroke();
            } else if (!got) {
                path();
                g.strokeColor = rgba(255, 255, 255, 60);
                g.lineWidth = 1;
                g.stroke();
            }
        }
        const nxt = MA_DAO_AT[tier];
        const numW = P ? 38 : 50;
        const bx = b.x + pad, bw = w - pad * 2 - numW - 6;
        g.fillColor = rgba(255, 255, 255, 30);
        g.roundRect(bx, barY - barH / 2, bw, barH, barH / 2); g.fill();
        const frac = nxt === undefined ? 1 : Math.max(0, Math.min(1, this.maDao / nxt));
        if (frac > 0.001) {
            g.fillColor = nxt === undefined ? hex('#ffd76a') : MA_COL;
            g.roundRect(bx, barY - barH / 2, Math.max(barH, bw * frac), barH, barH / 2);
            g.fill();
        }
        setText(this.maProg!, nxt === undefined ? 'MAX' : this.maDao + '/' + nxt);
        this.maProg!.node.setPosition(b.x + w - pad, barY + (P ? 1 : 2), 0);
    }

    update(dt: number) {
        super.update(dt);
        const G = this.g, t = this.tier;
        if (this.formOn && G.dying) this.endForm();
        if (this.formT > 0) {
            this.formT -= dt;
            if (this.formT <= 0) this.endForm();
        }
        if (this.formOn) {
            const sc = this.formScale();
            if (Math.abs(G.playerNode.scale.x - sc) > 0.001) G.playerNode.setScale(sc, sc, 1);
            if (!this.formAuraG) {
                this.formAuraG = mkGfx('MaFormAura', G.playerNode);
                this.formAuraG.node.setSiblingIndex(0);
            }
            this.drawFormAura();
            // giữ hình ma vẫn vung vuốt để thấy động tác đánh
            this.formAtkT -= dt;
            if (this.formAtkT <= 0) {
                this.formAtkT = 0.85;
                G.avatar?.act('atk', 0.16);
            }
        } else if (t >= 3) {
            if (!this.auraG) {
                this.auraG = mkGfx('MaAura', G.playerNode);
                this.auraG.node.setSiblingIndex(0);
            }
            const g = this.auraG;
            g.clear();
            const lowHp = G.hp / G.stats.maxHp < 0.5;
            const a0 = G.time * (lowHp ? 2.4 : 1.2), R = 36;
            const alpha = lowHp ? 180 : 100;
            g.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                const a = a0 + i * TAU / 3;
                g.strokeColor = G.fx.col(MA_COL, alpha);
                arcPath(g, 0, 4, R, a, a + 1.0, 10);
                g.stroke();
            }
            if (lowHp) {
                for (let i = 0; i < 4; i++) {
                    const a = -a0 * 0.8 + i * TAU / 4;
                    g.fillColor = G.fx.col(MA_LIGHT, 140 + 60 * Math.sin(G.time * 8 + i));
                    g.circle(Math.cos(a) * (R + 6), 4 + Math.sin(a) * (R + 6) * 0.9, 2);
                    g.fill();
                }
            }
        } else if (this.auraG) this.auraG.clear();

        if (!this.maStatsL) return;
        const lines: string[] = [];
        if (this.formOn) lines.push('• HÓA MA còn ' + Math.ceil(this.formT) + ' giây');
        const total = Math.round((this.damageMult() - 1) * 100);
        if (t >= 1) lines.push('• +' + total + '% sát thương');
        if (t >= 2) lines.push('• +10% phạm vi chiêu');
        if (t >= 3) lines.push('• Hạ quái hồi 1% sinh lực');
        if (t >= 4) lines.push('• Hồi chiêu -15%');
        if (t >= 5) lines.push('• Kết liễu tạo oán hồn', '• Tuyệt Kỹ hồi nhanh hơn 15%');
        const lowHp = G.hp / G.stats.maxHp < 0.5;
        if (lowHp && t > 0) lines.push('• MA HUYẾT: +' + Math.round(0.06 * t * 100) + '% sát thương');
        if (this.formOn) {
            lines.push('• Hóa ma: +' + Math.round(this.formPower() * 100) + '% sát thương, +' + this.formArmor() + ' giáp');
            lines.push('• +' + Math.round(this.formSpeed() * 100) + '% tốc độ, +' + Math.round(this.formArea() * 100) + '% tầm đánh');
            lines.push('• Hồi ' + this.formRegen().toFixed(1) + ' sinh lực mỗi giây');
        }
        setText(this.maStatsL, lines.join('\n'));
    }

    private drawFormAura() {
        const g = this.formAuraG;
        if (!g) return;
        const G = this.g, t = G.time, R = 36;
        g.clear();
        const a0 = t * 2.6;
        g.lineWidth = 2.5;
        for (let i = 0; i < 3; i++) {
            const a = a0 + i * TAU / 3;
            g.strokeColor = G.fx.col(MA_COL, 175);
            arcPath(g, 0, 2, R, a, a + 1.1, 10);
            g.stroke();
        }
        for (let i = 0; i < 6; i++) {
            const yy = -20 + ((t * 26 + i * 13) % 48);
            const xx = Math.sin(t * 2.1 + i * 1.7) * (10 + i % 3 * 3);
            g.fillColor = G.fx.col(i % 2 ? MA_LIGHT : MA_COL, 150);
            g.circle(xx, yy, 1.6 + i % 2);
            g.fill();
        }
    }

    // =====================================================================
    // Story
    // =====================================================================
    storyText(): HeroStory {
        const t = this.tier, nxt = MA_DAO_AT[t];
        return {
            title: 'MA ĐẠO TẦNG ' + t + ': ' + MA_DAO_NAMES[t].toUpperCase(), color: MA_COL, btn: 'Tiếp tục tu luyện',
            lines: [
                'Tầng ' + t + ': ' + MA_DAO_DESC[t] + '.',
                nxt === undefined ? 'Ma đạo đã đạt tầng tối đa.' : 'Ma Đạo ' + this.maDao + ' điểm. Hạ quái tích điểm, dưới 50% sinh lực nhận gấp đôi. Cần ' + nxt + ' để lên tầng ' + (t + 1) + ': ' + MA_DAO_NAMES[t + 1] + '.',
            ],
        };
    }

    storyPreviewHeight(portrait: boolean): number {
        return this.tier > 0 ? (portrait ? 130 : 150) : 0;
    }

    makeStoryPreview(box: Node, w: number, h: number): StoryPreview {
        return new MaPreview(box, this.tier, this.g.realm, w, h);
    }

    saveState() {
        return { ...super.saveState(), maDao: this.maDao };
    }

    restoreState(d: any) {
        super.restoreState(d);
        this.maDao = typeof d.maDao === 'number' && isFinite(d.maDao) ? d.maDao : 0;
        this.tier = this.tierOf(this.maDao);
        // trạng thái hóa ma không lưu vào bản lưu: nạp lại thì trở về hình thường
        this.formOn = false;
        this.formT = 0;
        this.formAtkT = 0;
        if (this.formAuraG) { this.formAuraG.node.destroy(); this.formAuraG = null; }
        if (this.g && this.g.avatar) {
            this.g.avatar.setSkinOverride(null);
            this.g.avatar.glowTint = null;
        }
        if (this.g) this.g.playerNode.setScale(1, 1, 1);
    }

    // =====================================================================
    // Tuyệt Kỹ: Nhập Ma -> Hóa Ma -> giữ chân thân ma, mạnh dần theo tầng
    // =====================================================================
    get hasUlt() { return true; }
    setPreviewTier(t: number) { this.tier = t; }
    resetPreview() {
        this.stopUlt();
        this.endForm();
    }
    get casting() { return this.cast !== null; }
    get ultColor() { return MA_COL; }

    ultCooldown(): number {
        let cd = 80 - 2.5 * this.tier;
        if (this.tier >= 5) cd *= 0.85;
        return Math.max(50, cd);
    }

    ultKillMult(): number { return 1 + 0.1 * this.tier; }

    ultTimeScale(): number {
        const T = this.cast ? this.cast.t : ULT_END;
        if (T < ULT_RAISE) return 0.12;
        if (T < ULT_BURST) return 0.55;
        if (T < ULT_BURST + 0.14) return 0.08;
        return 1;
    }

    /** đang hóa ma thì chưa dùng lại được Tuyệt Kỹ */
    castUlt() {
        if (this.formT > 0) {
            const G = this.g;
            if (G) G.floatText(G.px, G.py + 60, 'Đang hóa ma', rgba(230, 180, 200), 16);
            return;
        }
        super.castUlt();
    }

    protected beginUlt() {
        const G = this.g, P = G.portrait;
        const g = mkGfx('UltCinematic', G.hud);
        g.node.setSiblingIndex(0);
        const title = mkLabel(G.hud, 'NHẬP MA', P ? 28 : 50, ULT_GOLD, 0, G.h * (P ? 0.2 : 0.22), { bold: true, outline: true, width: P ? G.w - 30 : 0 });
        const sub = mkLabel(G.hud, 'Ma khí xâm thể', P ? 14 : 19, MA_COL, 0, G.h * (P ? 0.2 : 0.22) - (P ? 32 : 48), { outline: true });
        title.node.active = sub.node.active = false;
        this.playerLayerIdx = G.playerLayer.getSiblingIndex();
        this.cast = { t: 0, g, title, sub, switched: false, burst: false };
        G.playerDir = 0;
        G.clearForCinematic();
        maSkillFx(G, 'skill_ma_ult', null, G.px, G.py, 340, ULT_END,
            { loop: true, fps: 9, ground: true, fadeIn: 0.15 });
        G.fx.ring(G.px, G.py, 10, 140, MA_COL, 0.4, 5);
        Audio.play('breakthrough');
        // Tuyệt Kỹ hồi đầy sinh lực ngay khi nhập ma
        G.heal(G.stats.maxHp, true);
        G.fx.ring(G.px, G.py, 12, 170, hex('#7fff9a'), 0.5, 5);
        G.floatText(G.px, G.py + 64, 'HỒI MÁU TOÀN BỘ', ULT_GOLD, 22);
    }

    updateUlt(dt: number) {
        const U = this.cast;
        if (!U) return;
        const G = this.g;
        U.t += dt;
        const T = U.t;
        G.iframe = Math.max(G.iframe, 0.6);
        const av = G.avatar;
        if (av) {
            let lift = 0;
            if (T < ULT_RAISE) {
                av.act('jmp', 0.1);
                lift = -3 * Math.sin(T / ULT_RAISE * Math.PI);
            } else if (T < ULT_BURST) {
                av.act('raise', 0.1);
                lift = 20 * ease01((T - ULT_RAISE) / (ULT_SWITCH - ULT_RAISE));
            } else {
                av.act('atk', 0.1);
                lift = 20 * (1 - ease01((T - ULT_BURST) / (ULT_END - ULT_BURST)));
            }
            av.lift = lift;
        }
        const top = G.world.children.length - 1;
        if (G.playerLayer.getSiblingIndex() !== top) G.playerLayer.setSiblingIndex(top);
        const shrink = T > ULT_BURST ? Math.max(0, (ULT_END - T) / (ULT_END - ULT_BURST)) : 1;
        const big = 1 + 0.3 * ease01(Math.min(1, T / 0.3)) * shrink;
        G.playerNode.setScale(big, big, 1);
        if (!U.switched && T >= ULT_SWITCH) {
            U.switched = true;
            setText(U.title, 'HÓA MA');
            setText(U.sub, 'Chân thân ma hiện thế');
            Audio.play('breakthrough');
            G.screenFlash(0.2, 200, 40, 70);
            this.qiSurge();
        }
        if (!U.burst && T >= ULT_BURST) {
            U.burst = true;
            this.qiBoom();
        }
        if (T >= 0.3) U.title.node.active = U.sub.node.active = true;
        this.drawCinematic(U);
        if (T >= ULT_END) {
            this.stopUlt();
            this.startForm();
        }
    }

    /** số làn ma khí khi nạp: tầng Ma Đạo càng cao khí càng dày */
    private qiStreams(): number { return 8 + 6 * this.tier; }

    /** ma khí dâng lên khi chân thân hiện thế */
    private qiSurge() {
        const G = this.g, n = 12 + 4 * this.tier;
        for (let i = 0; i < n; i++) {
            const a = Math.random() * TAU, r = 20 + Math.random() * 85;
            const x = G.px + Math.cos(a) * r, y = G.py + Math.sin(a) * r * 0.3 - 6;
            G.fx.particle(x, y, -Math.cos(a) * (50 + Math.random() * 40), 150 + Math.random() * 130, 0.45 + Math.random() * 0.25, 2.4, i % 3 ? MA_COL : MA_LIGHT, 1.4, -30);
        }
        G.fx.streak(G.px, G.py - 30, G.px, G.py + 210, MA_COL, 0.36, 8);
        G.fx.streak(G.px, G.py - 30, G.px, G.py + 150, MA_LIGHT, 0.28, 3);
    }

    /** "bùm" khi nạp xong, ngay trước khi hóa thân — sóng ma khí đẩy lùi và gây sát thương */
    private qiBoom() {
        const G = this.g, t = this.tier;
        G.screenFlash(0.45 + 0.02 * t, 200, 50, 80);
        G.shake(22 + 2 * t);
        Audio.play('bossdie');
        Audio.play('thunder');
        G.fx.ring(G.px, G.py, 20, 600 + 40 * t, MA_COL, 0.75, 12);
        G.fx.ring(G.px, G.py, 10, 360 + 16 * t, MA_LIGHT, 0.45, 6);
        G.fx.burst(G.px, G.py, MA_COL, 64 + 8 * t, 600 + 16 * t, 5, 1.0);
        G.fx.burst(G.px, G.py, MA_LIGHT, 22, 420, 3, 0.7);
        G.fx.spr(FX_RUNEBURST, G.px, G.py, 380 + 16 * t, 0.9, { s1: 1.9, tint: MA_COL });
        G.fx.streak(G.px, G.py - 40, G.px, G.py + 300, MA_COL, 0.4, 12);
        G.fx.streak(G.px, G.py - 20, G.px, G.py + 220, MA_LIGHT, 0.3, 5);
        // sóng ma khí khi hóa ma: đẩy lùi và gây sát thương quanh thân
        const R = 230 + 16 * t;
        for (const e of G.enemiesInRadius(G.px, G.py, R)) {
            const a = Math.atan2(e.y - G.py, e.x - G.px);
            G.damageEnemy(e, 45 + 15 * t, Math.cos(a) * 380, Math.sin(a) * 380);
        }
        G.fx.ring(G.px, G.py, 24, R, MA_COL, 0.5, 7);
    }

    private drawCinematic(U: UltCast) {
        const G = this.g, g = U.g, w = G.w, h = G.h, T = U.t;
        g.clear();
        const inK = Math.min(1, T / 0.5);
        const outK = T > ULT_BURST ? Math.max(0, 1 - (T - ULT_BURST) / 0.3) : 1;
        const k = inK * outK;
        const z = G.zoom, sc = G.playerNode.scale.x, zs = z * sc;
        const cy = (8 + (G.avatar ? G.avatar.lift : 0)) * zs;
        // nền tối nhẹ thay cho các vòng tròn; ma khí từ đất bốc lên hội tụ vào thân
        g.fillColor = G.fx.col(DARK, 75 * k);
        g.rect(-w / 2, -h / 2, w, h);
        g.fill();
        drawQiGather(g, 0, cy, T, k, zs, MA_COL, MA_LIGHT, w / 2, h / 2, this.qiStreams());
        const bar = h * (G.portrait ? 0.06 : 0.09) * ease01(Math.min(1, T / 0.35)) * outK;
        g.fillColor = BLACK;
        g.rect(-w / 2, h / 2 - bar, w, bar); g.fill();
        g.rect(-w / 2, -h / 2, w, bar); g.fill();
        if (U.title.node.active) {
            const tk = T < ULT_SWITCH ? T - ULT_RAISE : T - ULT_SWITCH;
            const s = 1 + 0.5 * Math.max(0, 1 - Math.max(0, tk) / 0.2);
            U.title.node.setScale(s, s, 1);
            const fade = T < ULT_SWITCH ? Math.min(1, (T - 0.3) / 0.2) : Math.min(1, Math.max(0, (ULT_BURST - T) / 0.25));
            const a = 255 * Math.max(0, Math.min(1, fade));
            this.tmpC.set(ULT_GOLD.r, ULT_GOLD.g, ULT_GOLD.b, a);
            U.title.color = this.tmpC;
            this.tmpC.set(MA_COL.r, MA_COL.g, MA_COL.b, a);
            U.sub.color = this.tmpC;
        }
    }

    stopUlt() {
        const U = this.cast;
        if (!U) return;
        const G = this.g;
        U.g.node.destroy();
        U.title.node.destroy();
        U.sub.node.destroy();
        if (G.avatar) G.avatar.lift = 0;
        G.playerNode.setScale(1, 1, 1);
        G.playerLayer.setSiblingIndex(this.playerLayerIdx);
        this.cast = null;
        G.iframe = Math.max(G.iframe, 0.8);
    }

    /** bắt đầu giữ hình hóa ma: đổi sprite, bật buff, dựng hào quang */
    private startForm() {
        const G = this.g;
        if (!G || G.dying || this.formOn) return;
        this.formOn = true;
        this.formT = this.formTime();
        this.formAtkT = 0.2;
        const sc = this.formScale();
        G.playerNode.setScale(sc, sc, 1);
        this.formAuraG = mkGfx('MaFormAura', G.playerNode);
        this.formAuraG.node.setSiblingIndex(0);
        if (G.avatar) {
            G.avatar.setSkinOverride('char_ma_tu_demon');
            G.avatar.glowTint = MA_COL;
            G.avatar.lookFlash = 1;
        }
        G.recalcStats();
        G.iframe = Math.max(G.iframe, 0.9);
        G.screenFlash(0.35, 200, 30, 60);
        G.shake(16 + this.tier * 2);
        Audio.play('bossdie');
        G.fx.ring(G.px, G.py, 20, 380 + this.tier * 20, MA_COL, 0.6, 8);
        G.fx.burst(G.px, G.py, MA_COL, 46, 340, 4, 0.7);
        if (!maSkillFx(G, 'skill_ma_hoa', null, G.px, G.py, 260, 0.8,
            { loop: true, fps: 10, ground: true, fadeIn: 0.1 })) {
            G.fx.spr(FX_RUNEBURST, G.px, G.py, 260, 0.8, { s1: 1.6, tint: MA_COL });
        }
        G.floatText(G.px, G.py + 84, 'HÓA MA ' + this.formTime() + ' GIÂY', ULT_GOLD, 30);
    }

    /** hết giờ: trả lại hình thường và chỉ số gốc */
    private endForm() {
        if (!this.formOn) return;
        const G = this.g;
        this.formOn = false;
        this.formT = 0;
        this.formAtkT = 0;
        if (this.formAuraG) {
            this.formAuraG.node.destroy();
            this.formAuraG = null;
        }
        if (G) {
            G.playerNode.setScale(1, 1, 1);
            if (G.avatar) {
                G.avatar.setSkinOverride(null);
                G.avatar.glowTint = null;
            }
            G.recalcStats();
            G.screenFlash(0.2, 120, 30, 50);
            G.fx.ring(G.px, G.py, 10, 220, MA_COL, 0.5, 6);
            G.floatText(G.px, G.py + 70, 'HÓA MA TAN', rgba(230, 180, 200), 20);
        }
    }
}

class MaPreview implements StoryPreview {
    private T = 0;
    private cyc = -1;
    private player: Sprite;
    private idle: string;
    private atk: string;
    private ex: number[] = [];
    private foes: Sprite[] = [];
    private flash: number[] = [];
    private slash: Sprite;
    private slashG: Graphics;
    private ring: Graphics;
    private moteG: Graphics;
    private motes: { x0: number; y0: number; t: number }[] = [];
    private ghost: Sprite | null = null;
    private ghostT = 0;
    private ghostX = 0;
    private ghostY = 0;
    private hitCyc = -1;
    private splashT = 0;
    private splashX = 0;
    private splashY = 0;
    private healT = 0;
    private c = new Color();
    private readonly px: number;
    private readonly y0 = -8;

    constructor(parent: Node, private tier: number, realm: number, private W: number, private H: number) {
        const bg = mkGfx('Bg', parent);
        panel(bg, -W / 2, -H / 2, W, H, 12, rgba(12, 6, 14, 235), MA_COL, 1);
        this.px = -W / 2 + Math.min(110, W * 0.18);
        const base = 'char_ma_tu', skin = realm > 0 && Sprites.has(base + '_cg' + realm + '_r0') ? base + '_cg' + realm : base;
        this.idle = skin + '_r0';
        this.atk = Sprites.has(skin + '_atk_r') ? skin + '_atk_r' : base + '_atk_r';
        this.ring = mkGfx('Ring', parent);
        this.player = Sprites.has(this.idle) ? Sprites.make(parent, this.idle, 64, 64, this.px, this.y0) : Sprites.make(parent, 'char_kiem_tu_r0', 64, 64, this.px, this.y0);
        const n = 3, x0 = this.px + Math.max(60, W * 0.14), span = Math.min(W / 2 - 40 - x0, 60);
        for (let i = 0; i < n; i++) {
            const x = x0 + span * i / (n - 1);
            this.ex.push(x);
            this.foes.push(Sprites.make(parent, Sprites.has('mon_lang_l0') ? 'mon_lang_l0' : 'mon_lang', 56, 56, x, this.y0 - 4));
            this.flash.push(0);
        }
        // nhát vuốt cận chiến tại mục tiêu
        this.slash = Sprites.make(parent, Sprites.has('skill_huyet_trao_1') ? 'skill_huyet_trao_1' : 'skill_huyet_trao_0', 130, 130);
        this.slash.node.active = false;
        this.slashG = mkGfx('SlashG', parent);
        this.moteG = mkGfx('Motes', parent);
        // tầng 5: oán hồn bốc lên từ mục tiêu trúng đòn
        if (tier >= 5 && Sprites.has('proj_ma_shadow')) {
            this.ghost = Sprites.make(parent, 'proj_ma_shadow', 52, 52);
            this.ghost.node.active = false;
        }
    }

    update(dt: number) {
        if (!this.player.isValid) return;
        this.T += dt;
        const period = this.tier >= 4 ? 0.85 : 1.1;
        const cyc = Math.floor(this.T / period), tc = this.T - cyc * period;
        if (cyc !== this.cyc) this.cyc = cyc;
        const target = cyc % this.foes.length;
        const tx = this.ex[target], ty = this.y0 - 4;
        // Ma Tu vung vuốt tại chỗ, không lao tới quái
        if (Sprites.has(this.atk)) Sprites.set(this.player, tc < 0.30 ? this.atk : this.idle);
        this.player.node.setPosition(this.px, this.y0 + Math.sin(this.T * 2) * 1.2);
        // nhát vuốt loé lên ngay tại mục tiêu
        const show = tc >= 0.12 && tc < 0.30;
        this.slashG.clear();
        this.slash.node.active = show;
        if (show) {
            const k = (tc - 0.12) / 0.18;
            const f = 'skill_huyet_trao_' + (k < 0.55 ? 0 : 1);
            if (Sprites.has(f)) Sprites.set(this.slash, f);
            this.slash.node.setPosition(tx - 2, ty + 10);
            this.slash.node.angle = -20;
            const sc = 1.0 + k * 0.4;
            this.slash.node.setScale(sc, sc, 1);
            this.c.set(255, 255, 255, Math.round(255 * (1 - k)));
            this.slash.color = this.c;
            // vòng va chạm đỏ cho dễ thấy
            this.slashG.lineWidth = 3;
            this.slashG.strokeColor = rgba(255, 90, 110, Math.round(210 * (1 - k)));
            this.slashG.circle(tx, ty + 8, 22 + k * 42);
            this.slashG.stroke();
            // tầng 4: thêm vòng huyết bạo loang rộng
            if (this.tier >= 4) {
                this.slashG.lineWidth = 2;
                this.slashG.strokeColor = rgba(255, 160, 180, Math.round(150 * (1 - k)));
                this.slashG.circle(tx, ty + 8, 34 + k * 60);
                this.slashG.stroke();
            }
        }
        // trúng đòn mỗi lượt: hút máu, lan mục tiêu kế, hồi sinh lực, oán hồn
        if (tc >= 0.14 && this.hitCyc !== cyc) {
            this.hitCyc = cyc;
            if (this.tier >= 1) {
                for (let i = 0; i < 7; i++) {
                    const a = Math.random() * TAU;
                    this.motes.push({ x0: tx + Math.cos(a) * 10, y0: ty + Math.sin(a) * 10 + 4, t: Math.random() * 0.12 });
                }
            }
            if (this.tier >= 2) {
                const n2 = (target + 1) % this.foes.length;
                this.flash[n2] = 0.16;
                this.splashT = 0.28;
                this.splashX = this.ex[n2];
                this.splashY = ty + 8;
            }
            if (this.tier >= 3) this.healT = 0.45;
            if (this.tier >= 5 && this.ghost) {
                this.ghostT = 0.55;
                this.ghostX = tx;
                this.ghostY = ty + 4;
            }
        }
        if (tc >= 0.14 && tc < 0.14 + dt * 2) this.flash[target] = 0.16;
        for (let i = 0; i < this.foes.length; i++) {
            if (this.flash[i] > 0) this.flash[i] -= dt;
            const f = this.flash[i] > 0;
            this.c.set(255, f ? 100 : 255, f ? 100 : 255, 255);
            this.foes[i].color = this.c;
        }
        // hạt máu hút về thân Ma Tu, vòng lan sang mục tiêu kế, nhịp hồi sinh lực, oán hồn tầng 5
        const mg = this.moteG;
        mg.clear();
        for (let i = this.motes.length - 1; i >= 0; i--) {
            const m = this.motes[i];
            m.t += dt;
            const p = m.t / 0.45;
            if (p >= 1) { this.motes.splice(i, 1); continue; }
            const x = m.x0 + (this.px - m.x0) * p;
            const y = m.y0 + (this.y0 + 4 - m.y0) * p + Math.sin(p * Math.PI) * 12;
            mg.fillColor = rgba(204, 51, 85, Math.round(230 * (1 - p * 0.4)));
            mg.circle(x, y, 2.5 - p);
            mg.fill();
        }
        if (this.splashT > 0) {
            this.splashT -= dt;
            const k = 1 - Math.max(0, this.splashT) / 0.28;
            mg.lineWidth = 2;
            mg.strokeColor = rgba(255, 90, 110, Math.round(200 * (1 - k)));
            mg.circle(this.splashX, this.splashY, 12 + k * 34);
            mg.stroke();
        }
        if (this.healT > 0) {
            this.healT -= dt;
            const k = 1 - Math.max(0, this.healT) / 0.45;
            mg.lineWidth = 2;
            mg.strokeColor = rgba(255, 150, 120, Math.round(180 * (1 - k)));
            mg.circle(this.px, this.y0 + 4, 20 + k * 26);
            mg.stroke();
        }
        if (this.ghost && this.ghostT > 0) {
            this.ghostT -= dt;
            const k = 1 - Math.max(0, this.ghostT) / 0.55;
            this.ghost.node.active = true;
            this.ghost.node.setPosition(this.ghostX + Math.sin(k * 6) * 6, this.ghostY + k * 46);
            this.c.set(255, 220, 220, Math.round(200 * (1 - k)));
            this.ghost.color = this.c;
            if (this.ghostT <= 0) this.ghost.node.active = false;
        }
        const g = this.ring;
        g.clear();
        if (this.tier >= 3) {
            const a0 = this.T * 1.6, R = 36;
            g.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                const a = a0 + i * TAU / 3;
                g.strokeColor = rgba(204, 51, 85, 150);
                arcPath(g, this.px, this.y0 + 2, R, a, a + 1.0, 10);
                g.stroke();
            }
        }
    }
}
