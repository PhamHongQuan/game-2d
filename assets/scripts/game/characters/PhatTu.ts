import { Color, Graphics, Node, Sprite } from 'cc';
import { mkGfx, mkNode, hex, WHITE, rgba } from '../../core/UI';
import { Audio } from '../../core/Audio';
import { BALANCE } from '../../data/Balance';
import { PHAT_REALMS } from '../../data/Realms';
import type { Enemy, PlayerStats } from '../Types';
import { Sprites } from '../Sprites';
import { PHAT, phatDecoys, phatReset, phatWave, isDinh, drawBell, PHAT_GOLD, PHAT_BRONZE, PHAT_LIGHT } from '../Skills';
import { Character, HeroStory, StoryPreview, ULT_GOLD, previewBase, previewFoes, CUT_T } from './Character';
import type { CharHost, UltPreviewInfo, TierTrack, TierStyle, UltCine } from './Character';

const DARK = hex('#1a1208');
const SOFT = new Color(255, 230, 170, 255);
const DECOY_C = new Color(255, 215, 120, 255);
const DIM = new Color(70, 55, 40, 170);
/** cam cà sa: viền dải chen hình và bóng chữ, tách khỏi chữ vàng */
const CUT_EDGE = hex('#d8642a');

const PP_AT = [30, 90, 180, 300, 460];
const PP_NAMES = ['Sa Di', 'Tỳ Kheo', 'Thiền Sư', 'La Hán', 'Bồ Tát'];
const PP_DESC = [
    'Sóng chuông +15% sát thương.',
    'Chuông chỉ cần 10 Âm, sóng rộng hơn 15%.',
    'Mỗi lần ngân ra 2 vòng sóng.',
    'Định lâu hơn 0,5 giây, -15% hồi chiêu.',
    'Chuông chỉ cần 8 Âm, ngân ra 3 vòng, vòng cuối sát thương gấp đôi.',
];

/** Kim Thân: mỗi tầng giảm 4% sát thương nhận vào, mất 1 tầng sau 3 giây không ngân */
const KT_MAX = 5;
const KT_STEP = 0.04;
const KT_DECAY = 3;
/** Công Đức: mỗi lần chuông ngân hồi % máu tối đa */
const CONG_DUC = 0.015;

const ULT_DROP = 0.5;
const ULT_RING0 = 0.6;
const ULT_GAP = 0.33;
const ULT_RINGS = 9;
const ULT_LAST = ULT_RING0 + ULT_GAP * (ULT_RINGS - 1);
const ULT_END = ULT_LAST + 0.65;
const DO_HOA_MAX = 12;

/** ct: đồng hồ màn chen hình, chạy trước; t của cảnh chính chỉ bắt đầu đếm khi chen hình xong */
interface UltCast extends UltCine { rings: number; bell: Node; pulse: number; ct: number; }

const ease01 = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/** Phật tu Lôi Âm Tự: đánh gần tích Âm, chuông ngân đẩy lùi và Định quái, càng đánh càng cứng. */
export class PhatTu extends Character {
    readonly ultPreview: UltPreviewInfo = {
        def: {
            id: 'ult_kim_chung', name: 'Kim Chung Tráo', short: 'KC', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: ['phat_tu'],
            desc: [
                'Tuyệt Kỹ của Phật Tu. Chuông lớn úp xuống người, ngân 9 lần, mỗi lần một vòng rộng hơn. Lần cuối độ hóa quái thường còn dưới 20% máu thành tượng La Hán kéo quái về phía mình. Không nhận sát thương khi đang thi triển.',
                'Tầng 1 Sa Di: +Sát thương mỗi lần ngân.',
                'Tầng 2 Tỳ Kheo: vòng sóng rộng hơn.',
                'Tầng 3 Thiền Sư: tượng La Hán đứng lâu hơn.',
                'Tầng 4 La Hán: Định lâu hơn.',
                'Tầng 5 Bồ Tát: độ hóa cả quái còn dưới 30% máu.',
            ],
        },
        loop: 5.2,
    };

    readonly tierTrack: TierTrack = {
        label: 'Phật Pháp',
        tiers: PP_NAMES.map((name, i) => ({ name, desc: PP_DESC[i] })),
    };

    readonly id = 'phat_tu';
    readonly name = 'Giác Minh';
    readonly title = 'Phật tu Lôi Âm Tự';
    readonly desc = 'Thiền sư cầm tích trượng. Đánh gần tích Âm, chuông ngân thì đẩy lùi và Định quái.';
    readonly build = 'Lối chơi: áp sát quét trượng, giữ nhịp chuông để Định quái, chờ Yêu Vương bị Trấn rồi dồn Phật Thủ Ấn';
    readonly price = 0;
    readonly available = true;
    readonly robe = '#e8a33c';
    readonly robe2 = '#a8402e';
    readonly hair = '#f5d6b8';
    readonly accent = '#ffd76a';
    readonly weapon = 'staff';
    readonly base: PlayerStats = { maxHp: 145, speed: 180, armor: 3, dmgMult: 0.92, cdMult: 1, areaMult: 1, xpMult: 1, regen: 0.2, pickup: 70, crit: 0.05, projBonus: 0 };
    readonly bars = [95, 50, 62, 43].map(v => v / 100); // tổng 250 điểm, bằng các nhân vật khác
    readonly startSkills = ['thien_truong'];
    readonly basicName = 'Thiền Trượng';
    readonly skillName = 'Sư Tử Hống';
    readonly realms = PHAT_REALMS;

    protected readonly tierStyle: TierStyle = { at: PP_AT, col: ULT_GOLD, edge: hex('#ffd76a'), soft: SOFT, none: 'Phật Pháp', saveKey: 'phatPhap' };

    protected readonly cineSfx = '';
    private cast: UltCast | null = null;
    private kimThan = 0;
    private kimT = 0;
    private seenRing = 0;
    private amG: Graphics | null = null;
    private headG: Graphics | null = null;
    private headN: Node | null = null;
    private bells: Sprite[] = [];
    private lit = 0;
    private litAt = -9;

    get hasUlt() { return true; }
    get casting() { return this.cast !== null; }
    get ultColor() { return ULT_GOLD; }
    ultCooldown(): number { return 80; }

    attach(g: CharHost) {
        super.attach(g);
        phatReset();
        this.seenRing = 0;
    }

    modifyStats(s: PlayerStats) {
        if (this.tier >= 4) s.cdMult *= 0.85;
    }

    damageMult(e?: Enemy): number {
        return e && e.boss && isDinh(this.g, e) ? 1.3 : 1;
    }

    hurtMult(): number { return 1 - KT_STEP * this.kimThan; }

    onEnemyKilled(e: Enemy) {
        if (this.g && this.g.dying) return;
        super.onEnemyKilled(e);
        if (PHAT.waving) this.addTierPts(e.boss ? 15 : e.elite ? 3 : 1);
    }

    update(dt: number) {
        super.update(dt);
        const G = this.g, t = this.tier, cut = G.stats.bellCut || 0;
        PHAT.need = Math.max(5, (t >= 5 ? 8 : t >= 2 ? 10 : 12) - cut);
        PHAT.waves = t >= 5 ? 3 : t >= 3 ? 2 : 1;
        PHAT.rMul = (t >= 2 ? 1.15 : 1) * (1 + 0.08 * cut);
        PHAT.dmgMul = t >= 1 ? 1.15 : 1;
        PHAT.dinhDur = t >= 4 ? 1.5 : 1;
        PHAT.goldLast = t >= 5;
        if (PHAT.rings !== this.seenRing) {
            this.seenRing = PHAT.rings;
            this.kimThan = Math.min(KT_MAX, this.kimThan + 1);
            this.kimT = 0;
            G.heal(G.stats.maxHp * CONG_DUC, true);
        } else if (this.kimThan > 0) {
            this.kimT += dt;
            if (this.kimT >= KT_DECAY) { this.kimT = 0; this.kimThan--; }
        }
        this.updateDecoys(dt);
        this.drawAm();
    }

    /** ô chuông trên đầu: mỗi ô một Âm, đủ ô thì chuông ngân. Chấm Kim Thân dưới chân */
    private drawAm() {
        const G = this.g;
        if (!this.amG || !this.amG.isValid) {
            this.amG = mkGfx('ChungAm', G.playerNode);
            this.amG.node.setSiblingIndex(0);
        }
        const g = this.amG, rx = 26, ry = 9, cy = -24;
        g.clear();
        g.lineWidth = 2;
        g.strokeColor = G.fx.col(WHITE, 40);
        g.ellipse(0, cy, rx, ry); g.stroke();
        g.fillColor = G.fx.col(PHAT_LIGHT, 230);
        for (let i = 0; i < this.kimThan; i++) {
            const x = (i - (this.kimThan - 1) / 2) * 7, y = cy - ry - 4;
            g.moveTo(x, y + 3); g.lineTo(x + 2.5, y); g.lineTo(x, y - 3); g.lineTo(x - 2.5, y); g.close();
        }
        g.fill();
        this.drawBells();
    }

    /** hàng chuông nhỏ trên đầu: mỗi Âm thắp một chuông, đủ hàng thì chuông lớn ngân */
    private drawBells() {
        const G = this.g, n = PHAT.need, am = Math.min(n, Math.floor(PHAT.am));
        const spr = Sprites.has('skill_chuong');
        if (!this.headN || !this.headN.isValid) { this.headN = mkNode('ChungO', G.playerNode); this.bells = []; this.headG = null; }
        const N = this.headN;
        N.setSiblingIndex(G.playerNode.children.length - 1);
        N.active = !this.cast;
        if (!N.active) return;
        const gap = n > 10 ? 9 : 11, size = n > 10 ? 11 : 13;
        N.setPosition(0, 48 + (G.avatar ? G.avatar.lift : 0));
        if (am > this.lit) this.litAt = G.time;
        this.lit = am;
        const litT = 0.18 - (G.time - this.litAt);
        if (spr) {
            while (this.bells.length < n) this.bells.push(Sprites.make(N, 'skill_chuong', size, size));
            for (let i = 0; i < this.bells.length; i++) {
                const b = this.bells[i], on = i < am;
                b.node.active = i < n;
                if (i >= n) continue;
                b.node.setPosition((i - (n - 1) / 2) * gap, 0);
                const pop = on && i === am - 1 && litT > 0 ? 1 + litT * 2.5 : 1;
                b.node.setScale(pop * size / 13, pop * size / 13, 1);
                b.color = on ? WHITE : DIM;
            }
            return;
        }
        if (!this.headG) this.headG = mkGfx('ChungOG', N);
        const h = this.headG;
        h.clear();
        for (let i = 0; i < n; i++) {
            const x = (i - (n - 1) / 2) * gap, on = i < am;
            h.fillColor = on ? PHAT_GOLD : DIM;
            h.rect(x - 3, -3, 6, 6); h.fill();
        }
    }

    // =====================================================================
    // Tượng La Hán
    // =====================================================================
    private addDecoy(e: Enemy, life: number) {
        const G = this.g;
        const node = mkNode('LaHan', G.world, e.x, e.y);
        const halo = mkGfx('Halo', node);
        halo.fillColor = new Color(255, 215, 106, 70);
        halo.ellipse(0, -e.radius * 0.6, e.radius * 1.5, e.radius * 0.55); halo.fill();
        // SpriteFrame trong atlas không mang tên: lấy tên hình từ def của quái
        const sp = e.def && e.def.sprite, frame = sp ? (Sprites.has(sp) ? sp : sp + '_d0') : '';
        if (Sprites.has('skill_la_han')) Sprites.make(node, 'skill_la_han', 56, 56, 0, 8);
        else if (frame && Sprites.has(frame)) Sprites.make(node, frame, e.radius * 3.2, e.radius * 3.2, 0, 6).color = DECOY_C;
        else {
            const b = mkGfx('Body', node);
            b.fillColor = DECOY_C;
            b.ellipse(0, 0, 14, 10); b.fill();
            b.circle(0, 16, 8); b.fill();
        }
        phatDecoys.push({ x: e.x, y: e.y, hp: e.maxHp, t: life, node });
        G.fx.pillar(e.x, e.y, 120, 24, PHAT_GOLD, 0.4);
        G.fx.burst(e.x, e.y, PHAT_LIGHT, 8, 120, 2.5, 0.4);
    }

    private updateDecoys(dt: number) {
        const G = this.g;
        for (let i = phatDecoys.length - 1; i >= 0; i--) {
            const s = phatDecoys[i];
            s.t -= dt;
            if (s.t > 0 && s.hp > 0 && s.node.isValid) {
                const p = 1 + 0.04 * Math.sin(G.time * 3 + i);
                s.node.setScale(p, p, 1);
                continue;
            }
            if (s.node.isValid) {
                G.fx.burst(s.x, s.y, PHAT_GOLD, 14, 160, 3, 0.5);
                G.fx.ring(s.x, s.y, 10, 50, PHAT_GOLD, 0.35, 3, true);
                s.node.destroy();
            }
            phatDecoys.splice(i, 1);
        }
    }

    // =====================================================================
    // Phật Pháp: bảng thông báo và bảng chỉ số
    // =====================================================================
    storyText(): HeroStory {
        if (this.tier <= 0) {
            return {
                title: 'PHẬT PHÁP', color: ULT_GOLD, btn: 'Tiếp tục tu luyện',
                lines: ['Dùng sóng chuông hạ yêu thú để ngộ Phật Pháp. Mỗi tầng chuông ngân mạnh hơn.'],
            };
        }
        return super.storyText()!;
    }

    makeStoryPreview(box: Node, w: number, h: number): StoryPreview {
        return new PhatPreview(box, this.tier, this.g.realm, w, h);
    }

    protected tierNeed(nxt: number): string {
        return 'Đã dùng sóng chuông hạ ' + this.tierPts + ' yêu thú. Hạ đủ ' + nxt;
    }

    protected tierStats(): string[] {
        const lines = ['• Chuông cần ' + PHAT.need + ' Âm, ' + PHAT.waves + ' vòng sóng'];
        if (this.kimThan > 0) lines.push('• Kim Thân giảm ' + Math.round(KT_STEP * this.kimThan * 100) + '% sát thương nhận');
        return lines;
    }

    // =====================================================================
    // Tuyệt Kỹ: Kim Chung Tráo
    // =====================================================================
    ultTimeScale(): number {
        if (this.cast && this.cast.ct < CUT_T) return 0.08;
        const T = this.cast ? this.cast.t : ULT_END;
        if (T < ULT_DROP) return 0.2;
        if (T < ULT_LAST + 0.2) return 0.6;
        return 1;
    }

    protected beginUlt() {
        const G = this.g;
        const bell = mkNode('KimChung', G.playerNode);
        if (Sprites.has('skill_dai_chuong')) {
            // quầng vàng phía sau, thân chuông trong suốt để thấy người ngồi bên trong
            Sprites.make(bell, 'skill_dai_chuong', 176, 176, 0, 20).color = new Color(255, 220, 120, 40);
            Sprites.make(bell, 'skill_dai_chuong', 160, 160, 0, 20).color = new Color(255, 245, 210, 65);
        } else {
            const b = mkGfx('Bell', bell);
            drawBell(b, 0, 20, 62, new Color(255, 215, 106, 70));
            b.lineWidth = 3;
            b.strokeColor = new Color(255, 242, 184, 200);
            b.moveTo(-50, -17); b.lineTo(50, -17); b.stroke();
        }
        bell.setPosition(0, 420);
        bell.active = false; // chen hình xong mới rơi
        this.cast = { ...this.openCine('KIM CHUNG TRÁO', 26, 48, 'Tuyệt kỹ của Phật Tu · Tầng ' + this.tier, SOFT), rings: 0, bell, pulse: 0, ct: 0 };
        this.cutIn(this.cast, CUT_EDGE, 'phat_ult_cutin');
    }

    updateUlt(dt: number) {
        const U = this.cast;
        if (!U) return;
        const G = this.g;
        G.iframe = Math.max(G.iframe, 0.6);
        if (U.ct < CUT_T) {
            U.ct += dt;
            const g = U.g;
            g.clear();
            this.cineDark(g, Math.min(1, U.ct / 0.4), DARK);
            this.cineBars(g, U.ct, 1);
            this.drawCutIn(U, U.ct, DARK, CUT_EDGE);
            if (U.ct >= CUT_T) U.title.node.active = U.sub.node.active = U.bell.active = true;
            return;
        }
        U.t += dt;
        const T = U.t;
        if (G.avatar) G.avatar.act(T < ULT_DROP ? 'jmp' : 'raise', 0.1);
        const top = G.world.children.length - 1;
        if (G.playerLayer.getSiblingIndex() !== top) G.playerLayer.setSiblingIndex(top);
        // chuông rơi từ trời úp xuống người, mỗi lần ngân phồng lên rồi thu lại
        U.pulse = Math.max(0, U.pulse - dt * 4);
        const drop = ease01(T / ULT_DROP);
        U.bell.setPosition(0, 420 * (1 - drop));
        const s = 1 + 0.12 * U.pulse;
        U.bell.setScale(s, s, 1);
        if (T >= ULT_DROP && T - dt < ULT_DROP) {
            G.shake(10);
            G.fx.ring(G.px, G.py, 20, 180, PHAT_GOLD, 0.4, 6, true);
            G.fx.burst(G.px, G.py - 10, PHAT_BRONZE, 20, 240, 3, 0.4);
            Audio.play('phat_chuong_roi');
        }
        while (U.rings < ULT_RINGS && T >= ULT_RING0 + U.rings * ULT_GAP) {
            this.ultRing(U.rings);
            U.rings++;
            U.pulse = 1;
        }
        this.drawCinematic(U);
        if (T >= ULT_END) this.stopUlt();
    }

    private ultRing(i: number) {
        const G = this.g, t = this.tier, last = i === ULT_RINGS - 1;
        const R = (200 + 320 * i / (ULT_RINGS - 1)) * (t >= 2 ? 1.15 : 1);
        const dmg = this.ultDmg() * 0.8 * (1 + 0.08 * t) * (last ? 2.5 : 1);
        phatWave(G, G.px, G.py, R, dmg, last ? PHAT_LIGHT : PHAT_GOLD, 0.35);
        this.bellGhosts(R, last ? 4 : 2);
        G.fx.flash(G.px, G.py + 20, last ? 160 : 110, PHAT_LIGHT, 0.18);
        G.shake(last ? 0 : 4);
        Audio.play('phat_dai_chuong', 0.8);
        if (!last) return;
        G.screenFlash(0.3, 255, 240, 200);
        G.shake(14);
        Audio.play('phat_do_hoa');
        const thr = t >= 5 ? 0.3 : 0.2;
        let n = 0;
        for (const e of G.enemies) {
            if (n >= DO_HOA_MAX) break;
            if (!e.alive || e.boss || e.elite || !G.visible(e) || e.hp > e.maxHp * thr) continue;
            this.addDecoy(e, 10 + (t >= 3 ? 4 : 0));
            G.floatText(e.x, e.y + e.radius + 10, 'Độ hóa', ULT_GOLD, 16);
            G.damageEnemy(e, e.maxHp * 10);
            n++;
        }
        G.clearHostileShots();
    }

    /** xung kích hình chuông: bóng chuông trong suốt phình ra tới mép sóng rồi tan */
    private bellGhosts(R: number, n: number) {
        const G = this.g, x = G.px, y = G.py + 20;
        for (let j = 0; j < n; j++) {
            const life = 0.5 + 0.14 * j, big = (R * 2 / 160) * (1 - 0.18 * j);
            const ok = Sprites.has('skill_dai_chuong') && G.fx.spr('skill_dai_chuong', x, y, 160, life,
                { s1: big, tint: j % 2 ? PHAT_GOLD : PHAT_LIGHT, fadeOut: 1, alpha: 0.5 - 0.08 * j });
            if (!ok) G.fx.add(life, (g, k) => drawBell(g, x, y, 62 * (1 + (big - 1) * k), G.fx.col(PHAT_GOLD, 110 * (1 - k))));
        }
    }

    private drawCinematic(U: UltCast) {
        const g = U.g, T = U.t;
        g.clear();
        const outK = T > ULT_LAST ? Math.max(0, 1 - (T - ULT_LAST) / 0.5) : 1;
        // chen hình đã làm tối sẵn và mở dải đen, tên chiêu từ dải bay lên đây
        this.cineDark(g, outK, DARK);
        this.cineBars(g, T + 1, outK);
        if (U.title.node.active) {
            this.cineTitle(U, 1, 255 * Math.max(0, Math.min(1, (ULT_LAST - T) / 0.4)), SOFT);
        }
    }

    private ultDmg(): number {
        const B = BALANCE, t = this.g.time;
        return 30 * (1 + t / 60 * B.hpPerMin + Math.pow(t / B.hpQuadDiv, 2) * B.hpQuadMul);
    }

    stopUlt() {
        const U = this.cast;
        if (!U) return;
        if (U.bell.isValid) U.bell.destroy();
        this.closeCine(U);
        this.cast = null;
    }
}

/** khung tầng Phật Pháp: quét trượng tích Âm, đủ Âm thì chuông ngân, sóng đẩy lùi và Định quái */
class PhatPreview implements StoryPreview {
    private T = 0;
    private player: Sprite;
    private idle: string;
    private atk: string;
    private ex: number[] = [];
    private foes: Sprite[] = [];
    private knock = [0, 0, 0];
    private dinh = [0, 0, 0];
    private flash = [0, 0, 0];
    private g: Graphics;
    private am = 0;
    private lastHit = -1;
    private ringT = -1;
    private c = new Color();
    private readonly px: number;
    private readonly y0 = -10;
    private readonly need: number;
    private readonly waves: number;
    private slash: Sprite | null = null;
    private slashF: string[] | null;
    private bell: Sprite | null = null;
    private beads: Sprite[] = [];

    constructor(parent: Node, private tier: number, realm: number, w: number, h: number) {
        const b = previewBase(parent, 'phat_tu', realm, w, h, rgba(20, 14, 6, 235), ULT_GOLD);
        this.px = b.px; this.idle = b.idle; this.atk = b.atk;
        this.g = mkGfx('PhatFx', parent);
        this.player = Sprites.make(parent, this.idle, 64, 64, this.px, this.y0);
        const x0 = this.px + Math.max(90, w * 0.16);
        previewFoes(parent, x0, Math.min(w / 2 - 50 - x0, 150), this.y0 - 4, this.ex, this.foes);
        this.need = tier >= 5 ? 3 : tier >= 2 ? 4 : 5;
        this.waves = tier >= 5 ? 3 : tier >= 3 ? 2 : 1;
        this.slashF = Sprites.strip('fx_thien_truong');
        if (this.slashF) {
            this.slash = Sprites.make(parent, this.slashF[0], 84, 84, this.px + 34, this.y0);
            this.slash.node.angle = 180;
            this.slash.node.active = false;
        }
        if (Sprites.has('skill_chuong')) {
            this.bell = Sprites.make(parent, 'skill_chuong', 40, 40, this.px, this.y0 + 62);
            this.bell.node.active = false;
        }
        if (Sprites.has('proj_trang_hat')) for (let i = 0; i < this.need; i++) {
            this.beads.push(Sprites.make(parent, 'proj_trang_hat', 12, 12, this.px + (i - (this.need - 1) / 2) * 13, this.y0 + 40));
        }
    }

    update(dt: number) {
        if (!this.player.isValid) return;
        this.T += dt;
        const period = 0.5, cyc = Math.floor(this.T / period), tc = this.T - cyc * period;
        const ringing = this.ringT >= 0;
        Sprites.setPose(this.player, !ringing && tc < 0.2 ? this.atk : this.idle, this.idle, this.y0);
        if (!ringing && tc >= 0.1 && this.lastHit !== cyc) {
            this.lastHit = cyc;
            this.flash[0] = 0.18;
            if (++this.am >= this.need) { this.am = 0; this.ringT = 0; }
        }
        const gap = 0.28, ringLen = 0.7 + gap * (this.waves - 1);
        if (ringing) {
            const prev = this.ringT;
            this.ringT += dt;
            for (let j = 0; j < this.waves; j++) {
                const at = j * gap + 0.15;
                if (prev >= at || this.ringT < at) continue;
                const big = this.tier >= 5 && j === this.waves - 1;
                for (let i = 0; i < 3; i++) {
                    this.knock[i] = Math.min(60, this.knock[i] + (big ? 30 : 20));
                    this.dinh[i] = this.tier >= 4 ? 1.6 : 1.0;
                    this.flash[i] = 0.2;
                }
            }
            if (this.ringT > ringLen + 0.5) this.ringT = -1;
        }
        for (let i = 0; i < 3; i++) {
            if (this.flash[i] > 0) this.flash[i] -= dt;
            if (this.dinh[i] > 0) this.dinh[i] -= dt;
            else this.knock[i] = Math.max(0, this.knock[i] - dt * 40);
            this.foes[i].node.setPosition(this.ex[i] + this.knock[i], this.y0 - 4);
            const f = this.flash[i] > 0;
            if (this.dinh[i] > 0) this.c.set(255, 225, 130, 255);
            else this.c.set(255, f ? 150 : 255, f ? 150 : 255, 255);
            this.foes[i].color = this.c;
        }
        const g = this.g;
        g.clear();
        // vệt trượng quét về phía quái
        const swing = !ringing && tc < 0.2;
        if (this.slash && this.slashF) {
            this.slash.node.active = swing;
            if (swing) Sprites.set(this.slash, this.slashF[Math.min(this.slashF.length - 1, Math.floor(tc / 0.2 * this.slashF.length))]);
        } else if (swing) {
            const k = tc / 0.2;
            g.lineWidth = 4;
            g.strokeColor = rgba(255, 215, 106, Math.round(220 * (1 - k)));
            g.arc(this.px + 18, this.y0, 34, 1.1 - k * 2.2, 1.1 - k * 2.2 + 1.2, true);
            g.stroke();
        }
        // hạt Âm trên đầu, đủ thì chuông ngân
        for (let i = 0; i < this.beads.length; i++) {
            const on = i < this.am || ringing;
            this.beads[i].color = on ? WHITE : this.c.set(110, 90, 60, 200);
        }
        for (let i = 0; !this.beads.length && i < this.need; i++) {
            const x = this.px + (i - (this.need - 1) / 2) * 11, on = i < this.am || ringing;
            g.fillColor = on ? rgba(255, 215, 106, 235) : rgba(120, 90, 40, 160);
            g.circle(x, this.y0 + 46, 3.5);
            g.fill();
        }
        if (this.bell) {
            this.bell.node.active = ringing;
            if (ringing) {
                const k0 = Math.min(1, this.ringT / 0.15);
                this.bell.node.angle = 12 * Math.sin(this.ringT * 22) * (1 - Math.min(1, this.ringT / 0.9));
                this.bell.node.setScale(0.6 + 0.4 * k0, 0.6 + 0.4 * k0, 1);
            }
        }
        if (ringing) {
            const k0 = Math.min(1, this.ringT / 0.15);
            if (!this.bell) drawBell(g, this.px, this.y0 + 58, 20 + 4 * Math.sin(this.ringT * 40) * (1 - k0 * 0.5), rgba(255, 215, 106, 230));
            for (let j = 0; j < this.waves; j++) {
                const k = (this.ringT - j * gap) / 0.7;
                if (k < 0 || k > 1) continue;
                const big = this.tier >= 5 && j === this.waves - 1;
                const r = 20 + k * (this.tier >= 2 ? 230 : 200);
                g.lineWidth = big ? 6 : 3;
                g.strokeColor = rgba(255, big ? 240 : 215, big ? 180 : 106, Math.round(220 * (1 - k)));
                g.ellipse(this.px, this.y0, r, r * 0.45);
                g.stroke();
            }
        }
    }
}
