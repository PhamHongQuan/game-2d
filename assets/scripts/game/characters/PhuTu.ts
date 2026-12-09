import { Node, Sprite, Color, Graphics, Label } from 'cc';
import { TAU, mkGfx, mkLabel, hex, WHITE, rgba, panel, setText, labelWidth, lighten } from '../../core/UI';
import { Audio } from '../../core/Audio';
import { BALANCE } from '../../data/Balance';
import { PHU_REALMS } from '../../data/Realms';
import type { Enemy, PlayerStats } from '../Types';
import { FX_CIRCLE, FX_ROCK, FX_RUNEBURST } from '../Fx';
import { Sprites } from '../Sprites';
import { Character, HeroStory, StoryPreview, ULT_GOLD } from './Character';
import type { UltPreviewInfo, TierTrack } from './Character';

const KIM = hex('#ffe28a');
const MOC = hex('#6fe39a');
const THUY = hex('#8fd3ff');
const HOA = hex('#ff8a4a');
const THO = hex('#d8a05a');
const ELEM = [KIM, MOC, THUY, HOA, THO];
const ELEM_SFX = ['slash', 'heal', 'magnet', 'shoot', 'impact'];
const DARK = hex('#120a1e');
const BLACK = new Color(0, 0, 0, 255);

const AN_AT = [20, 60, 120, 200, 320];
const AN_NAMES = ['Hoả Ấn', 'Thuỷ Ấn', 'Lôi Ấn', 'Thổ Ấn', 'Mộc Ấn'];
const AN_DESC = [
    '+5% sát thương, +0.3 hồi máu mỗi giây.',
    '+8% phạm vi phù thuật.',
    '-8% hồi chiêu, +2 phòng ngự.',
    '+8% sát thương phù thuật.',
    '+8% phạm vi, -5% hồi chiêu, +3% bạo kích, +5% sinh lực.',
];
const AN_COL = ULT_GOLD;
const AN_PIPS = [HOA, THUY, hex('#ffe27a'), THO, MOC];

const ULT_RAISE = 0.5;
const ULT_PULSE0 = 0.6;
const ULT_PULSE_GAP = 0.5;
const ULT_FINAL = 3.1;
const ULT_END = 3.8;

interface UltCast {
    t: number;
    g: Graphics;
    title: Label;
    sub: Label;
    pulses: number;
    final: boolean;
}

const ease01 = (k: number) => k * k * (3 - 2 * k);

/** Phù tu: pháp thuật ngũ hành diện rộng, thân thể yếu, khống chế và hồi phục theo nhịp. */
export class PhuTu extends Character {
    /** mục giả trong lưới chiêu: Tuyệt Kỹ riêng của Phù Tu; nút cấp 1..6 = 5 nhịp ngũ hành + nhịp cuối */
    readonly ultPreview: UltPreviewInfo = {
        def: {
            id: 'ult_ngu_hanh', name: 'Ngũ Hành Thiên Phù Trận', short: 'NH', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: ['phu_tu'],
            desc: [
                'Tuyệt Kỹ riêng của Phù Tu. Năm lá phù ngũ hành bay quanh người, lần lượt giáng xuống toàn màn hình rồi kết thúc bằng một vụ nổ lớn. Bất tử khi đang thi triển.',
                'Tầng 1 Kim Ấn: sát thương và đẩy lùi kẻ địch trong tầm nhìn.',
                'Tầng 2 Mộc Ấn: hồi sinh lực cho bản thân.',
                'Tầng 3 Thuỷ Ấn: đóng băng kẻ địch thường, Yêu Vương chỉ bị chậm.',
                'Tầng 4 Hoả Ấn: thiêu đốt kẻ địch trong 4 giây.',
                'Tầng 5 Thổ Ấn: đẩy lùi mạnh, nhịp cuối Ngũ Hành Quy Nhất nổ tung.',
            ],
        },
        loop: 4.9,
    };

    readonly tierTrack: TierTrack = {
        label: 'Ngũ Hành Ấn',
        tiers: AN_NAMES.map((name, i) => ({ name, desc: AN_DESC[i] })),
    };

    readonly id = 'phu_tu';
    readonly name = 'Tô Linh Nhi';
    readonly title = 'Phù tu Ngũ Hành Phù Tông';
    readonly desc = 'Thiếu nữ tinh thông phù lục ngũ hành, kích nổ Phù Ấn diện rộng và tự hồi phục.';
    readonly build = 'Hướng build: gắn Phù Ấn rồi kích nổ, giữ khoảng cách, hồi máu bằng Mộc Phù và dồn sát thương đơn mục tiêu bằng Diệt Vương Phù';
    readonly price = 0;
    readonly available = true;
    readonly robe = '#f2cc62';
    readonly robe2 = '#d8483a';
    readonly hair = '#2b2238';
    readonly accent = '#fff2b8';
    readonly weapon = 'talisman';
    readonly base: PlayerStats = { maxHp: 95, speed: 195, armor: 1, dmgMult: 1.05, cdMult: 1, areaMult: 1.05, xpMult: 1, regen: 0.3, pickup: 80, crit: 0.05, projBonus: 0 };
    readonly bars = [52, 74, 95, 29].map(v => v / 100); // tổng 250 điểm, bằng các nhân vật khác
    readonly startSkills = ['hoa_phu'];
    readonly basicName = 'Hoả Phù';
    readonly skillName = 'Hàn Băng Phù';
    readonly realms = PHU_REALMS;

    private cast: UltCast | null = null;
    private playerLayerIdx = 0;
    private burns: { e: Enemy; left: number; tick: number; dmg: number }[] = [];
    private tmpC = new Color();

    // ---- Ngũ Hành Ấn ----
    private phuAn = 0;
    private anTier = 0;
    private anG: Graphics | null = null;
    private anLabel: Label | null = null;
    private anProg: Label | null = null;
    private anStatsL: Label | null = null;
    private anBox = { x: 0, y: 0, w: 0, h: 0, pad: 0, pipR: 0, pipStep: 0, nameX: 0 };
    private anNameW = 0;
    private anNameTier = -1;
    private anStoryPending = false;

    get hasUlt() { return true; }
    setPreviewTier(t: number) { this.anTier = t; }
    get casting() { return this.cast !== null; }
    get ultColor() { return ULT_GOLD; }
    ultCooldown(): number { return 80; }
    ultKillMult(): number { return 1.1; }

    modifyStats(s: PlayerStats) {
        const t = this.anTier;
        if (t >= 1) { s.dmgMult *= 1.05; s.regen += 0.3; }
        if (t >= 2) s.areaMult *= 1.08;
        if (t >= 3) { s.cdMult *= 0.92; s.armor += 2; }
        if (t >= 4) s.dmgMult *= 1.08;
        if (t >= 5) { s.areaMult *= 1.08; s.cdMult *= 0.95; s.crit += 0.03; s.maxHp *= 1.05; }
    }

    onEnemyKilled(e: Enemy) {
        if (this.g && this.g.dying) return;
        super.onEnemyKilled(e);
        this.addPhuAn(e.boss ? 15 : e.elite ? 3 : 1);
    }

    private tierOf(pts: number): number {
        let t = 0;
        for (const a of AN_AT) if (pts >= a) t++;
        return t;
    }

    private addPhuAn(n: number) {
        this.phuAn += n;
        const t = this.tierOf(this.phuAn);
        if (t <= this.anTier) return;
        this.anTier = t;
        const G = this.g;
        G.recalcStats();
        G.screenFlash(0.5, 255, 215, 106);
        Audio.play('breakthrough');
        G.fx.ring(G.px, G.py, 20, 260, AN_COL, 0.7, 8);
        G.fx.burst(G.px, G.py, AN_COL, 40, 300, 4, 0.8);
        G.fx.spr(FX_RUNEBURST, G.px, G.py, 192, 0.8, { s1: 1.6, tint: AN_COL });
        G.floatText(G.px, G.py + 80, 'NGŨ HÀNH ẤN TẦNG ' + t + ': ' + AN_NAMES[t - 1].toUpperCase(), AN_COL, 26);
        if (this.casting) this.anStoryPending = true;
        else G.openStory('hero');
    }

    ultTimeScale(): number {
        const T = this.cast ? this.cast.t : ULT_END;
        if (T < ULT_RAISE) return 0.12;
        if (T < ULT_FINAL) return 0.55;
        if (T < ULT_FINAL + 0.14) return 0.05;
        return 1;
    }

    update(dt: number) {
        super.update(dt);
        this.updateBurns(dt);
        if (this.anStoryPending && !this.casting && !this.g.dying && this.g.state === 'play') {
            this.anStoryPending = false;
            this.g.openStory('hero');
        }
    }

    private updateBurns(dt: number) {
        const G = this.g;
        if (!G || G.dying) return;
        const arr = this.burns;
        for (let i = arr.length - 1; i >= 0; i--) {
            const b = arr[i];
            if (!b.e.alive || b.left <= 0) { arr.splice(i, 1); continue; }
            b.left -= dt;
            b.tick -= dt;
            if (b.tick > 0) continue;
            b.tick = 0.5;
            G.damageEnemy(b.e, b.dmg);
            G.fx.particle(b.e.x + (Math.random() - 0.5) * 14, b.e.y + 4, 0, 26, 0.24, 2, HOA, 2);
        }
    }

    private addBurn(e: Enemy, dmg: number, dur: number) {
        for (const b of this.burns) {
            if (b.e !== e) continue;
            b.left = Math.max(b.left, dur);
            b.dmg = Math.max(b.dmg, dmg);
            b.tick = Math.min(b.tick, 0.2);
            return;
        }
        this.burns.push({ e, left: dur, tick: 0.2, dmg });
    }

    private applySlow(e: Enemy, mul: number, dur: number) {
        if (e.slowT > 0 && e.slowMul <= mul) return;
        e.slowMul = mul;
        e.slowT = Math.max(e.slowT, dur);
    }

    // =====================================================================
    // Ngũ Hành Ấn: bảng thông báo, lưu ván và huy hiệu HUD
    // =====================================================================
    storyText(): HeroStory {
        const t = this.anTier;
        if (t <= 0) {
            return {
                title: 'NGŨ HÀNH ẤN', color: AN_COL, btn: 'Tiếp tục tu luyện',
                lines: ['Diệt yêu thú bằng phù thuật để lĩnh ngộ Ngũ Hành Ấn. Mỗi tầng mở thêm một phần sức mạnh của ngũ hành.'],
            };
        }
        const nxt = AN_AT[t];
        return {
            title: 'NGŨ HÀNH ẤN TẦNG ' + t + ': ' + AN_NAMES[t - 1].toUpperCase(), color: AN_COL, btn: 'Tiếp tục tu luyện',
            lines: [
                'Tầng ' + t + ': ' + AN_DESC[t - 1],
                nxt === undefined ? 'Ngũ hành ấn đã đạt tầng tối đa.' : 'Đã diệt ' + this.phuAn + ' yêu thú bằng phù thuật. Diệt đủ ' + nxt + ' để lên tầng ' + (t + 1) + ': ' + AN_NAMES[t] + '.',
            ],
        };
    }

    /** khung xem trước trong bảng thông báo lên tầng Ngũ Hành Ấn */
    storyPreviewHeight(portrait: boolean): number {
        return this.anTier > 0 ? (portrait ? 130 : 150) : 0;
    }

    makeStoryPreview(box: Node, w: number, h: number): StoryPreview {
        return new PhuPreview(box, this.anTier, this.g.realm, w, h);
    }

    saveState() {
        return { ...super.saveState(), phuAn: this.phuAn };
    }

    restoreState(d: any) {
        super.restoreState(d);
        this.phuAn = typeof d.phuAn === 'number' && isFinite(d.phuAn) ? d.phuAn : 0;
        this.anTier = this.tierOf(this.phuAn);
    }

    buildHud(L: number, T: number) {
        const P = this.g.portrait;
        const pad = P ? 6 : 7, rowH = P ? 14 : 16, barH = P ? 4 : 5;
        const h = pad * 2 + rowH + (P ? 2 : 3) + barH;
        const x = L + (P ? 24 : 16), y = P ? T - 130 : T - 112;
        const pipR = P ? 3.2 : 3.8, pipStep = P ? 9 : 11;
        this.anBox = { x, y, w: 0, h, pad, pipR, pipStep, nameX: x + pad + pipR * 2 + pipStep * 4 + 7 };
        this.anG = mkGfx('PhuAnBadge', this.g.hud);
        this.anLabel = mkLabel(this.g.hud, '', P ? 12 : 16, AN_COL, this.anBox.nameX, y + (P ? 4 : 6), { anchorX: 0, outline: true, bold: true });
        this.anProg = mkLabel(this.g.hud, '', P ? 10 : 11, rgba(255, 230, 160, 210), 0, 0, { anchorX: 1, outline: true });
        this.anStatsL = mkLabel(this.g.hud, '', P ? 11 : 14, rgba(255, 230, 180), L + (P ? 24 : 16), P ? T - 152 : T - 138, { anchorX: 0, anchorY: 1, outline: true });
    }

    updateHud() {
        const label = this.anLabel;
        if (!label || !this.anG || !this.anProg) return;
        if (this.anTier !== this.anNameTier) {
            this.anNameTier = this.anTier;
            setText(label, this.anTier ? AN_NAMES[this.anTier - 1] : 'Ngũ Hành Ấn');
            this.anNameW = labelWidth(label);
        }
        this.drawAnBadge();
        if (!this.anStatsL) return;
        const lines: string[] = [];
        if (this.anTier >= 1) lines.push('• +5% sát thương, +0.3 hồi máu/giây');
        if (this.anTier >= 2) lines.push('• +8% phạm vi');
        if (this.anTier >= 3) lines.push('• -8% hồi chiêu, +2 phòng ngự');
        if (this.anTier >= 4) lines.push('• +8% sát thương');
        if (this.anTier >= 5) lines.push('• +8% phạm vi, -5% hồi chiêu, +3% bạo kích, +5% sinh lực');
        setText(this.anStatsL, lines.join('\n'));
    }

    /** huy hiệu Ngũ Hành Ấn: 5 chấm hệ + thanh tiến trình lên tầng kế */
    private drawAnBadge() {
        const g = this.anG!;
        const b = this.anBox, tier = this.anTier, P = this.g.portrait;
        const pad = b.pad, top = b.y + b.h / 2;
        const rowH = P ? 14 : 16, barH = P ? 4 : 5, gap = P ? 2 : 3;
        const rowY = top - pad - rowH / 2;
        const barY = top - pad - rowH - gap - barH / 2;
        const w = pad * 2 + b.pipR * 2 + b.pipStep * 4 + 7 + this.anNameW;
        b.w = w;
        g.clear();
        panel(g, b.x, b.y - b.h / 2, w, b.h, 8, rgba(8, 10, 18, 205), rgba(255, 215, 106, 130), 1.2);
        for (let i = 0; i < 5; i++) {
            const cx = b.x + pad + b.pipR + i * b.pipStep;
            const got = i < tier, cur = i === tier - 1;
            const r = cur ? b.pipR * (1 + 0.12 * Math.sin(this.g.time * 6)) : b.pipR;
            const c = AN_PIPS[i];
            g.fillColor = got ? (cur ? lighten(c, 0.35) : rgba(c.r, c.g, c.b, 190)) : rgba(255, 255, 255, 18);
            g.circle(cx, rowY, r); g.fill();
            if (cur) {
                g.strokeColor = WHITE;
                g.lineWidth = 1.4;
                g.circle(cx, rowY, r); g.stroke();
            } else if (!got) {
                g.strokeColor = rgba(255, 255, 255, 60);
                g.lineWidth = 1;
                g.circle(cx, rowY, r); g.stroke();
            }
        }
        const nxt = AN_AT[tier];
        const numW = P ? 38 : 50;
        const bx = b.x + pad, bw = w - pad * 2 - numW - 6;
        g.fillColor = rgba(255, 255, 255, 30);
        g.roundRect(bx, barY - barH / 2, bw, barH, barH / 2); g.fill();
        const frac = nxt === undefined ? 1 : Math.max(0, Math.min(1, this.phuAn / nxt));
        if (frac > 0.001) {
            g.fillColor = nxt === undefined ? hex('#ffd76a') : AN_COL;
            g.roundRect(bx, barY - barH / 2, Math.max(barH, bw * frac), barH, barH / 2);
            g.fill();
        }
        setText(this.anProg!, nxt === undefined ? 'MAX' : this.phuAn + '/' + nxt);
        this.anProg!.node.setPosition(b.x + w - pad, barY + (P ? 1 : 2), 0);
    }

    // =====================================================================
    // Tuyệt Kỹ: Ngũ Hành Thiên Phù Trận
    // =====================================================================
    protected beginUlt() {
        const G = this.g, P = G.portrait;
        const g = mkGfx('UltCinematic', G.hud);
        g.node.setSiblingIndex(0);
        const title = mkLabel(G.hud, 'NGŨ HÀNH THIÊN PHÙ TRẬN', P ? 26 : 48, ULT_GOLD, 0, G.h * (P ? 0.2 : 0.22), { bold: true, outline: true, width: P ? G.w - 30 : 0 });
        const sub = mkLabel(G.hud, 'Tuyệt kỹ của Phù Tu - Tầng ' + this.anTier, P ? 14 : 19, THUY, 0, G.h * (P ? 0.2 : 0.22) - (P ? 32 : 48), { outline: true });
        title.node.active = sub.node.active = false;
        this.playerLayerIdx = G.playerLayer.getSiblingIndex();
        this.cast = { t: 0, g, title, sub, pulses: 0, final: false };
        G.playerDir = 0;
        G.clearForCinematic();
        Audio.play('breakthrough');
        G.fx.ring(G.px, G.py, 10, 140, ULT_GOLD, 0.4, 5);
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
            } else if (T < ULT_PULSE0) {
                av.act('raise', 0.1);
                lift = 22 * ease01((T - ULT_RAISE) / (ULT_PULSE0 - ULT_RAISE));
            } else if (T < ULT_FINAL) {
                // giữ nguyên tư thế niệm trận suốt 5 nhịp ngũ hành: chỉ diễn một lần,
                // không bật lại tư thế đánh mỗi nhịp
                av.act('raise', 0.1);
                lift = 22 + Math.sin(T * 3.2) * 3;
            } else if (T < ULT_FINAL + 0.2) {
                av.act('atk', 0.1);
                lift = 22 * (1 - ease01((T - ULT_FINAL) / 0.2));
            } else {
                av.act('jmp', 0.1);
            }
            av.lift = lift;
        }
        const top = G.world.children.length - 1;
        if (G.playerLayer.getSiblingIndex() !== top) G.playerLayer.setSiblingIndex(top);
        const big = 1 + 0.3 * ease01(Math.min(1, T / 0.3)) * (T > ULT_END - 0.4 ? Math.max(0, (ULT_END - T) / 0.4) : 1);
        G.playerNode.setScale(big, big, 1);
        while (U.pulses < 5 && T >= ULT_PULSE0 + U.pulses * ULT_PULSE_GAP) {
            this.elementPulse(U.pulses, this.anTier);
            U.pulses++;
        }
        if (!U.final && T >= ULT_FINAL) { U.final = true; this.finalBlast(this.anTier); }
        if (T >= 0.4) U.title.node.active = U.sub.node.active = true;
        this.drawCinematic(U);
        if (T >= ULT_END) this.stopUlt();
    }

    /** một nhịp ngũ hành: sát thương toàn màn hình kèm hiệu ứng riêng của hệ */
    private elementPulse(i: number, tier: number) {
        const G = this.g;
        const base = this.ultDmg();
        const col = ELEM[i];
        const power = 1 + 0.08 * tier;
        const R = 520 + tier * 25;
        if (i === 1) G.heal(G.stats.maxHp * 0.12);
        for (const e of G.enemies) {
            if (!e.alive || !G.visible(e)) continue;
            const a = Math.atan2(e.y - G.py, e.x - G.px);
            const kb = i === 0 ? 260 : i === 4 ? 420 : 120;
            G.damageEnemy(e, base * power * (e.boss ? 0.35 : 1), Math.cos(a) * kb, Math.sin(a) * kb);
            if (i === 2) this.applySlow(e, e.boss ? 0.6 : 0, 1.2);
            else if (i === 3) this.addBurn(e, base * 0.25 * power, 4);
            else if (i === 4) this.applySlow(e, 0.6, 0.8);
            if (tier >= 3) G.fx.bolt([e.x + (Math.random() - 0.5) * 80, e.y + 300, e.x, e.y], col, 0.22, 2);
        }
        G.fx.ring(G.px, G.py, 20, R, col, 0.55, 5 + tier * 0.7);
        for (let k = 0; k < tier; k++) {
            G.fx.ring(G.px, G.py, 30 + k * 20, R * (0.7 + k * 0.06), ELEM[(i + k + 1) % 5], 0.4 + k * 0.03, 2);
        }
        G.fx.flash(G.px, G.py, 150 + tier * 12, col, 0.22);
        G.fx.burst(G.px, G.py, col, 16 + tier * 5, 300 + tier * 20, 3.5, 0.55);
        G.fx.spr('fx_runes_0', G.px, G.py, 300 + tier * 12, 0.5, { tint: col, spin: i % 2 ? 40 : -40 });
        Audio.play(ELEM_SFX[i], 0.8);
    }

    private finalBlast(tier: number) {
        const G = this.g, base = this.ultDmg();
        const power = 1 + 0.06 * tier;
        G.screenFlash(0.35 + tier * 0.02, 255, 245, 210);
        G.shake(16 + tier * 2);
        Audio.play('bossdie');
        Audio.play('thunder');
        G.fx.ring(G.px, G.py, 20, 620 + tier * 35, ULT_GOLD, 0.8, 10 + tier);
        G.fx.ring(G.px, G.py, 10, 380 + tier * 20, WHITE, 0.5, 6);
        G.fx.burst(G.px, G.py, ULT_GOLD, 60 + tier * 12, 520 + tier * 20, 5, 0.9);
        G.fx.spr(FX_RUNEBURST, G.px, G.py, 360 + tier * 20, 0.9, { s1: 1.8, tint: ULT_GOLD });
        G.fx.spr(FX_CIRCLE, G.px, G.py, 300, 0.6, { s1: 2.2 });
        G.fx.spr(FX_ROCK, G.px, G.py, 320, 0.7);
        for (const e of G.enemies) {
            if (!e.alive || !G.visible(e)) continue;
            const a = Math.atan2(e.y - G.py, e.x - G.px);
            G.damageEnemy(e, base * 5 * power * (e.boss ? 0.35 : 1), Math.cos(a) * 700, Math.sin(a) * 700);
        }
        const n = Math.min(5, tier);
        const waves = tier >= 5 ? 2 : 1;
        for (let w = 0; w < waves; w++) {
            for (let k = 0; k < n; k++) {
                const a = k * TAU / Math.max(1, n) + w * 0.55;
                const rr = 110 + k * 22 + w * 70;
                const x = G.px + Math.cos(a) * rr, y = G.py + Math.sin(a) * rr;
                const col = ELEM[k % 5];
                G.fx.ring(x, y, 10, 120 + tier * 8, col, 0.5, 4);
                G.fx.burst(x, y, col, 10 + tier * 2, 180, 3, 0.5);
                G.fx.flash(x, y, 50 + tier * 4, col, 0.2);
                for (const e of G.enemiesInRadius(x, y, 110 + tier * 6)) {
                    G.damageEnemy(e, base * (1 + tier * 0.2) * (e.boss ? 0.35 : 1), 0, 0);
                }
            }
        }
        G.clearHostileShots();
    }

    /** tối màn hình, khung điện ảnh, chữ tên chiêu */
    private drawCinematic(U: UltCast) {
        const G = this.g, g = U.g, w = G.w, h = G.h, T = U.t;
        g.clear();
        const inK = Math.min(1, T / 0.5);
        const outK = T > ULT_FINAL ? Math.max(0, 1 - (T - ULT_FINAL) / 0.5) : 1;
        const k = inK * outK;
        const z = G.zoom, sc = G.playerNode.scale.x, cy = (8 + (G.avatar ? G.avatar.lift : 0)) * z * sc;
        const R = Math.hypot(w, h) / 2 + 60, r0 = 105 * z * sc, N = 12, step = (R - r0) / N;
        for (let i = 0; i < N; i++) {
            g.lineWidth = step + 1;
            g.strokeColor = G.fx.col(DARK, 170 * k * Math.min(1, (i + 1) / 5));
            g.circle(0, cy, r0 + step * (i + 0.5));
            g.stroke();
        }
        const bar = h * (G.portrait ? 0.06 : 0.09) * ease01(Math.min(1, T / 0.35)) * outK;
        g.fillColor = BLACK;
        g.rect(-w / 2, h / 2 - bar, w, bar); g.fill();
        g.rect(-w / 2, -h / 2, w, bar); g.fill();
        if (U.title.node.active) {
            const tk = T - 0.4;
            const s = 1 + 0.5 * Math.max(0, 1 - tk / 0.2);
            U.title.node.setScale(s, s, 1);
            const a = 255 * Math.max(0, Math.min(1, (ULT_FINAL - T) / 0.4));
            this.tmpC.set(ULT_GOLD.r, ULT_GOLD.g, ULT_GOLD.b, a);
            U.title.color = this.tmpC;
            this.tmpC.set(THUY.r, THUY.g, THUY.b, a);
            U.sub.color = this.tmpC;
        }
    }

    private ultDmg(): number {
        const B = BALANCE, t = this.g.time;
        return 30 * (1 + 0.06 * this.anTier) * (1 + t / 60 * B.hpPerMin + Math.pow(t / B.hpQuadDiv, 2) * B.hpQuadMul);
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
}

/**
 * Khung xem trước tầng Ngũ Hành Ấn: Tô Linh Nhi đứng bên trái, mỗi nhịp ném một lá phù theo hệ
 * vào 3 yêu lang bên phải và gắn ấn; hết một vòng ngũ hành thì ấn nổ. Số ấn bay quanh người
 * bằng tầng Ấn đã đạt, tầng càng cao nhịp ném càng nhanh.
 */
class PhuPreview implements StoryPreview {
    private T = 0;
    private lastHit = -1;
    private player: Sprite;
    private idle: string;
    private atk: string;
    private ex: number[] = [];
    private foes: Sprite[] = [];
    private flash: number[] = [];
    private marks: number[] = [];
    private sigil: Sprite;
    private ringG: Graphics;
    private markG: Graphics;
    private hitG: Graphics;
    private burnT = [0, 0, 0];
    private freezeT = [0, 0, 0];
    private knock = [0, 0, 0];
    private impactT = 0;
    private impactEl = 0;
    private impactX = 0;
    private impactY = 0;
    private burstT = 0;
    private burstX = 0;
    private burstY = 0;
    private c = new Color();
    private readonly px: number;
    private readonly y0 = -10;

    constructor(parent: Node, private tier: number, realm: number, w: number, h: number) {
        const bg = mkGfx('Bg', parent);
        panel(bg, -w / 2, -h / 2, w, h, 12, rgba(10, 10, 20, 235), ULT_GOLD, 1);
        this.px = -w / 2 + Math.min(110, w * 0.18);
        const base = 'char_phu_tu', skin = realm > 0 && Sprites.has(base + '_cg' + realm + '_r0') ? base + '_cg' + realm : base;
        this.idle = skin + '_r0';
        this.atk = Sprites.has(skin + '_atk_r') ? skin + '_atk_r' : base + '_atk_r';
        this.ringG = mkGfx('Ring', parent);
        this.markG = mkGfx('Marks', parent);
        this.player = Sprites.make(parent, this.idle, 64, 64, this.px, this.y0);
        const n = 3, x0 = this.px + Math.max(150, w * 0.28), span = Math.min(w / 2 - 50 - x0, 190);
        for (let i = 0; i < n; i++) {
            const x = x0 + span * i / (n - 1);
            this.ex.push(x);
            this.foes.push(Sprites.make(parent, Sprites.has('mon_lang_l0') ? 'mon_lang_l0' : 'mon_lang', 56, 56, x, this.y0 - 4));
            this.flash.push(0);
            this.marks.push(0);
        }
        this.sigil = Sprites.make(parent, Sprites.has('proj_phu') ? 'proj_phu' : 'proj_sword', 26, 26);
        this.sigil.node.angle = -90;
        this.sigil.node.active = false;
        this.hitG = mkGfx('HitG', parent);
    }

    update(dt: number) {
        if (!this.player.isValid) return;
        this.T += dt;
        const period = this.tier >= 4 ? 1.05 : 1.35;
        const cyc = Math.floor(this.T / period);
        const tc = this.T - cyc * period;
        const elem = cyc % 5;
        const target = cyc % this.foes.length;
        // nhân vật: vung tay ném phù rồi đứng chờ
        Sprites.set(this.player, tc < 0.18 ? this.atk : this.idle);
        this.player.node.setPosition(this.px, this.y0 + Math.sin(this.T * 2) * 1.2);
        // lá phù bay theo đường cong tới mục tiêu
        const launch = 0.1, fly = 0.3;
        const tx = this.ex[target], ty = this.y0 - 4;
        const k = Math.min(1, Math.max(0, (tc - launch) / fly));
        const flying = tc >= launch && tc <= launch + fly + 0.04;
        this.sigil.node.active = flying;
        if (flying) {
            this.sigil.node.setPosition(
                this.px + (tx - this.px) * k,
                this.y0 + 8 + (ty - this.y0) * k + Math.sin(k * Math.PI) * 26);
            this.sigil.color = ELEM[elem];
        }
        // chạm mục tiêu: loé lên, gắn thêm một ấn; hệ cuối vòng thì ấn nổ
        if (k >= 1 && this.lastHit !== cyc) {
            this.lastHit = cyc;
            this.flash[target] = 0.2;
            this.marks[target] = Math.min(5, this.marks[target] + 1);
            // tầng 2 lan ấn rộng hơn, tầng 3 đóng băng, tầng 4 thiêu đốt
            this.impactT = 0.3;
            this.impactEl = elem;
            this.impactX = tx;
            this.impactY = ty;
            if (this.tier >= 3) this.freezeT[target] = 0.45;
            if (this.tier >= 4) this.burnT[target] = 1.1;
            if (elem === 4) {
                this.marks[target] = 0;
                this.burstT = 0.35;
                this.burstX = tx;
                this.burstY = ty;
                // tầng 5: sóng ngũ hành quy nhất đẩy lùi cả hàng
                if (this.tier >= 5) for (let i = 0; i < this.knock.length; i++) this.knock[i] = 18;
            }
        }
        for (let i = 0; i < this.foes.length; i++) {
            if (this.flash[i] > 0) this.flash[i] -= dt;
            const f = this.flash[i] > 0;
            if (this.knock[i] > 0) {
                this.knock[i] = Math.max(0, this.knock[i] - dt * 70);
                this.foes[i].node.setPosition(this.ex[i] + this.knock[i], this.y0 - 4);
            }
            if (this.freezeT[i] > 0) {
                this.freezeT[i] -= dt;
                this.c.set(150, 225, 255, 255);
            } else if (this.burnT[i] > 0) {
                this.burnT[i] -= dt;
                this.c.set(255, f ? 170 : 235, f ? 120 : 150, 255);
            } else this.c.set(255, f ? 150 : 255, f ? 150 : 255, 255);
            this.foes[i].color = this.c;
        }
        // chớp ấn va chạm + lửa thiêu đốt trên mục tiêu
        const hg = this.hitG;
        hg.clear();
        if (this.impactT > 0) {
            this.impactT -= dt;
            const kk = 1 - Math.max(0, this.impactT) / 0.3;
            const col = ELEM[this.impactEl];
            const rr = (this.tier >= 2 ? 46 : 30) * (0.5 + kk);
            hg.lineWidth = 2;
            hg.strokeColor = rgba(col.r, col.g, col.b, Math.round(210 * (1 - kk)));
            hg.circle(this.impactX, this.impactY, rr);
            hg.stroke();
            for (let i = 0; i < 8; i++) {
                const a = i * TAU / 8 + kk;
                hg.fillColor = rgba(col.r, col.g, col.b, Math.round(225 * (1 - kk)));
                hg.circle(this.impactX + Math.cos(a) * rr, this.impactY + Math.sin(a) * rr * 0.7, 2.5);
                hg.fill();
            }
        }
        for (let i = 0; i < this.foes.length; i++) {
            if (this.burnT[i] <= 0) continue;
            const fx = this.ex[i] + this.knock[i], fy = this.y0 - 4;
            for (let j = 0; j < 2; j++) {
                const ph = (this.T * 2 + j * 0.5 + i * 0.3) % 1;
                hg.fillColor = rgba(255, 150, 60, Math.round(200 * (1 - ph)));
                hg.circle(fx + Math.sin((ph + i) * 9) * 12, fy + 14 + ph * 26, 2.5 - ph);
                hg.fill();
            }
        }
        // vòng ngũ hành quanh nhân vật: số điểm bằng tầng Ấn
        const g = this.ringG;
        g.clear();
        const n = Math.max(1, this.tier);
        const spin = this.T * 1.4;
        for (let i = 0; i < n; i++) {
            const a = spin + i * TAU / n;
            const col = ELEM[i % 5];
            g.fillColor = rgba(col.r, col.g, col.b, 210);
            g.circle(this.px + Math.cos(a) * 40, this.y0 + 2 + Math.sin(a) * 15, 4);
            g.fill();
        }
        if (this.burstT > 0) {
            this.burstT -= dt;
            const kk = 1 - Math.max(0, this.burstT) / 0.35;
            g.lineWidth = 3;
            g.strokeColor = rgba(255, 215, 106, 220 * (1 - kk));
            g.circle(this.burstX, this.burstY, 18 + kk * 70);
            g.stroke();
            // tầng 5: Ngũ Hành Quy Nhất loé thêm vòng ngũ sắc
            if (this.tier >= 5) {
                g.lineWidth = 2;
                for (let e2 = 0; e2 < 5; e2++) {
                    const col = ELEM[e2];
                    g.strokeColor = rgba(col.r, col.g, col.b, 190 * (1 - kk));
                    g.circle(this.burstX, this.burstY, 26 + kk * 104 + e2 * 5);
                    g.stroke();
                }
            }
            for (let i = 0; i < 8; i++) {
                const a = i * TAU / 8 + spin;
                const col = ELEM[i % 5];
                g.fillColor = rgba(col.r, col.g, col.b, 220 * (1 - kk));
                g.circle(this.burstX + Math.cos(a) * (18 + kk * 60), this.burstY + Math.sin(a) * (18 + kk * 60), 3);
                g.fill();
            }
        }
        // ấn đang gắn trên từng mục tiêu
        const mg = this.markG;
        mg.clear();
        mg.fillColor = rgba(255, 215, 106, 230);
        for (let i = 0; i < this.foes.length; i++) {
            const m = this.marks[i];
            for (let j = 0; j < m; j++) {
                const a = this.T * 3 + j * TAU / Math.max(1, m);
                mg.circle(this.ex[i] + Math.cos(a) * 14, this.y0 + 34 + Math.sin(a) * 5, 2.4);
            }
        }
        mg.fill();
    }
}
