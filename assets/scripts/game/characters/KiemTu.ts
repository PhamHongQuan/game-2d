import { Node, Graphics, Color, Label, Sprite } from 'cc';
import { TAU, mkGfx, mkLabel, hex, rgba, panel, setText, arcPath, lighten, labelWidth, WHITE } from '../../core/UI';
import { Audio } from '../../core/Audio';
import { BALANCE } from '../../data/Balance';
import { REALMS } from '../../data/Realms';
import { Sprites } from '../Sprites';
import { FX_ROCK, FX_RUNEBURST, FX_CIRCLE, FX_SPARK } from '../Fx';
import type { Enemy, PlayerStats, Projectile, ProjectileSpec } from '../Types';
import { Character, HeroStory, StoryPreview, ULT_GOLD } from './Character';
import type { UltPreviewInfo, TierTrack } from './Character';

// Kiếm Đạo: điểm tích từ kill bằng Phi Kiếm, mỗi mốc mở một tầng
const KIEM_DAO_NAMES = ['', 'Kiếm Khí', 'Kiếm Ý', 'Kiếm Thế', 'Kiếm Tâm', 'Nhân Kiếm Hợp Nhất'];
const KIEM_DAO_AT = [25, 70, 140, 260, 450]; // số quái hạ bằng Phi Kiếm cần để lên tầng 1..5
const KIEM_DAO_DESC = ['', 'Mọi chiêu kiếm +10% sát thương', 'Mọi chiêu kiếm +10% phạm vi; Phi Kiếm xuyên thêm 1 mục tiêu', 'Trúng liên tiếp tăng sát thương mọi chiêu kiếm, tối đa +15%', 'Hồi chiêu -15%', 'Phi Kiếm kết liễu quái thì tách 2 kiếm ảnh bay sang quái gần đó; Tuyệt Kỹ hồi nhanh hơn 15%'];
/** màu Phi Kiếm theo tầng Kiếm Đạo: trắng -> lam nhạt -> lam -> kim -> bạch kim rực */
const SWORD_TINT = [new Color(255, 255, 255, 255), new Color(205, 240, 255, 255), new Color(150, 215, 255, 255), new Color(255, 236, 160, 255), new Color(255, 250, 235, 255), new Color(255, 214, 110, 255)];
/** độ dài vệt sáng (giây) sau Phi Kiếm theo tầng */
const SWORD_TRAIL = [0, 0.1, 0.16, 0.22, 0.3, 0.36];
const STREAK_MAX = 5; // tầng Kiếm Thế: 5 cú trúng liên tiếp = +15% (tối đa)
const KIEM_COL = new Color(159, 216, 255, 255);
const STREAK_GOLD = new Color(255, 215, 90, 255);
const SWORD_SIZE = 72; // = PROJ_SIZE.sword trong Game
// Thiên Kiếm Phá Không: mốc thời gian thi triển
const ULT_RAISE = 0.3; // nhún người lấy đà -> giơ kiếm lên trời
const ULT_LAUNCH = 1.15; // phóng kiếm lên trời
const ULT_RAIN0 = 1.3, ULT_RAIN1 = 3.3; // mưa kiếm
const ULT_DIVE = 3.35; // bay lên rồi bổ xuống, cự kiếm giáng
const ULT_IMPACT = 3.6;
const ULT_END = 4.3;
const ULT_FALL = 0.22; // thời gian một thanh kiếm rơi từ trời xuống
const ULT_CD_BASE = 80; // giây hồi đầy khi không có điểm diệt quái
const ULT_CD_PER_TIER = 2.5; // mỗi tầng Kiếm Đạo giảm nhẹ
const ULT_CD_MIN = 50;
const ULT_DARK = new Color(8, 12, 28, 255);
const ease01 = (k: number) => k * k * (3 - 2 * k);

interface UltCast {
    t: number; g: Graphics; drops: number[]; spawned: number; total: number;
    held: Sprite | null; title: Label; sub: Label; tx: number; ty: number;
}

export class KiemTu extends Character {
    /** mục giả trong lưới chiêu: Tuyệt Kỹ riêng của Kiếm Tu; nút cấp 1..6 = Kiếm Đạo tầng 0..5 */
    readonly ultPreview: UltPreviewInfo = {
        def: {
            id: 'ult_thien_kiem', name: 'Thiên Kiếm Phá Không', short: 'TK', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: ['kiem_tu'],
            desc: [
                'Tuyệt Kỹ riêng của Kiếm Tu. Thanh Tuyệt Kỹ tự hồi theo thời gian; diệt yêu thú rút ngắn thêm, Yêu Vương góp nhiều hơn nhưng mỗi lượt chỉ giảm tối đa 25%. Đầy thì nhấn Space hoặc nút tròn để thi triển. Vạn kiếm mưa xuống khắp màn hình, rồi cự kiếm giáng vào kẻ địch mạnh nhất, sóng xung kích quét mọi kẻ địch trong tầm nhìn. Bất tử khi đang thi triển.',
                'Tầng 1 (Kiếm Khí): 90 thanh kiếm rơi',
                'Tầng 2 (Kiếm Ý): 120 thanh kiếm rơi',
                'Tầng 3 (Kiếm Thế): 150 thanh kiếm rơi',
                'Tầng 4 (Kiếm Tâm): 180 thanh kiếm rơi',
                'Tầng 5 (Nhân Kiếm Hợp Nhất): 210 thanh kiếm rơi, hồi nhanh hơn 15%, thêm 4 cự kiếm phụ nổ quanh tâm',
            ],
        },
        loop: 5.6,
    };

    readonly tierTrack: TierTrack = {
        label: 'Kiếm Đạo',
        tiers: [1, 2, 3, 4, 5].map(t => ({ name: KIEM_DAO_NAMES[t], desc: KIEM_DAO_DESC[t] })),
    };

    readonly id = 'kiem_tu';
    readonly name = 'Lý Kiếm Phong';
    readonly title = 'Kiếm tu Thanh Vân Kiếm Tông';
    readonly desc = 'Thiếu niên kiếm tu, thân pháp cân bằng, lấy kiếm ngự địch. Càng tu luyện, kiếm trận càng dày đặc.';
    readonly build = 'Hướng build: phi kiếm số lượng, kiếm trận cận chiến, lôi kiếm bạo kích';
    readonly price = 0;
    readonly available = true;
    readonly robe = '#e9eef5';
    readonly robe2 = '#5b8fd6';
    readonly hair = '#1b1b2a';
    readonly accent = '#f0c75e';
    readonly weapon = 'sword';
    readonly base: PlayerStats = { maxHp: 110, speed: 190, armor: 1, dmgMult: 0.92, cdMult: 1, areaMult: 1, xpMult: 1, regen: 0.2, pickup: 70, crit: 0.05, projBonus: 0 };
    readonly bars = [66, 61, 72, 51].map(v => v / 100); // tổng 250 điểm, bằng các nhân vật khác
    readonly startSkills = ['phi_kiem'];
    readonly basicName = 'Phi Kiếm';
    readonly skillName = 'Kiếm Khí Trảm';
    readonly realms = REALMS;

    private kiemDao = 0; // điểm Kiếm Đạo trong ván
    private tier = 0; // tầng Kiếm Đạo hiện tại 0..5
    private streak = 0; // số cú trúng liên tiếp, reset khi bị đánh
    private kiemLabel: Label | null = null;
    private statsL: Label | null = null; // bảng chỉ số Kiếm Đạo trên HUD
    /** huy hiệu Kiếm Đạo: 5 chấm tầng + thanh tiến trình hạ quái lên tầng kế */
    private kiemG: Graphics | null = null;
    private kiemProg: Label | null = null;
    private kiemBox = { x: 0, y: 0, w: 0, h: 0, pad: 0, pipR: 0, pipStep: 0, nameX: 0 };
    private kiemNameW = 0; private kiemNameTier = -1;
    private streakL: Label | null = null; // số chuỗi trúng trên đầu nhân vật
    private ring: Graphics | null = null; // vòng kiếm khí quanh người
    private heartSword: Sprite | null = null; // bóng kiếm vàng sau vai
    private cast: UltCast | null = null;
    private playerLayerIdx = 0; // thứ tự lớp nhân vật trước khi Tuyệt Kỹ đưa lên trên cùng
    private tmpSword = new Color();
    private tmpC = new Color();

    // =====================================================================
    // Kiếm Đạo
    // =====================================================================
    modifyStats(s: PlayerStats) {
        if (this.tier >= 4) s.cdMult *= 0.85;
        if (this.tier >= 2) s.areaMult *= 1.1;
    }

    /** hệ số sát thương mọi chiêu kiếm: tầng hiện tại + chuỗi trúng */
    damageMult(): number {
        let m = 1;
        if (this.tier >= 1) m *= 1.1;
        if (this.tier >= 3) m *= 1 + Math.min(0.15, 0.03 * this.streak);
        return m;
    }

    onDamageDealt(_e: Enemy) {
        if (this.tier >= 3) this.streak++;
    }

    onHurt() { this.streak = 0; }

    projectilePierce(s: ProjectileSpec): number {
        return s.kind === 'sword' && this.tier >= 2 ? s.pierce + 1 : s.pierce;
    }

    projectileTint(kind: string): Color | null {
        return kind === 'sword' ? this.swordTint() : null;
    }

    updateProjectile(p: Projectile, dt: number) {
        if (p.kind !== 'sword' || this.tier <= 0) return;
        p.trailT = (p.trailT || 0) - dt;
        if (p.trailT <= 0) {
            p.trailT = 0.03;
            this.g.fx.spr('proj_sword', p.x, p.y, SWORD_SIZE, SWORD_TRAIL[this.tier], { rot: p.node.angle, s1: 0.5, tint: this.swordTint() });
        }
    }

    onProjectileKill(e: Enemy, p: Projectile) {
        if (p.kind !== 'sword') return;
        this.addKiemDao(1);
        if (this.tier >= 5 && !p.child) this.splitSword(e, p);
    }

    private tierOf(pts: number): number {
        let t = 0;
        for (const a of KIEM_DAO_AT) if (pts >= a) t++;
        return t;
    }

    /** màu Phi Kiếm hiện tại: theo tầng; tầng Kiếm Thế thì càng nhiều chuỗi trúng càng ngả vàng rực */
    private swordTint(): Color {
        const t = this.tier;
        if (t < 3) return SWORD_TINT[t];
        const k = Math.min(1, this.streak / STREAK_MAX);
        const a = SWORD_TINT[2], b = SWORD_TINT[Math.min(t, 5)];
        this.tmpSword.set(a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k, 255);
        return this.tmpSword;
    }

    private addKiemDao(n: number) {
        const G = this.g;
        this.kiemDao += n;
        const t = this.tierOf(this.kiemDao);
        if (t <= this.tier) return;
        this.tier = t;
        G.recalcStats();
        G.screenFlash(0.5, 159, 216, 255);
        Audio.play('breakthrough');
        G.fx.ring(G.px, G.py, 20, 260, KIEM_COL, 0.7, 8);
        G.fx.burst(G.px, G.py, KIEM_COL, 40, 300, 4, 0.8);
        G.fx.spr(FX_RUNEBURST, G.px, G.py, 192, 0.8, { s1: 1.6, tint: KIEM_COL });
        G.floatText(G.px, G.py + 80, 'KIẾM ĐẠO TẦNG ' + t + ': ' + KIEM_DAO_NAMES[t].toUpperCase(), KIEM_COL, 26);
        G.openStory('hero'); // dừng trận để người chơi đọc rõ tầng mới và lợi ích
    }

    /** Nhân Kiếm Hợp Nhất: Phi Kiếm kết liễu quái thì tách 2 kiếm ảnh nửa sát thương bay sang 2 quái gần nhất */
    private splitSword(dead: Enemy, p: Projectile) {
        const G = this.g;
        const near = G.enemiesInRadius(dead.x, dead.y, 260).filter(o => o.alive && o !== dead && !p.hit.has(o.id));
        near.sort((a, b) => ((a.x - dead.x) ** 2 + (a.y - dead.y) ** 2) - ((b.x - dead.x) ** 2 + (b.y - dead.y) ** 2));
        const base = Math.atan2(p.vy, p.vx);
        for (let i = 0; i < 2; i++) {
            const o = near[i];
            const a = o ? Math.atan2(o.y - dead.y, o.x - dead.x) : base + (i ? 0.6 : -0.6);
            G.spawnProjectile({ kind: 'sword', x: dead.x, y: dead.y, angle: a, speed: 620, dmg: p.dmg * 0.5, pierce: 0, life: 0.6, radius: 8, child: true });
        }
        G.fx.spr(FX_SPARK, dead.x, dead.y, 56, 0.25, { tint: SWORD_TINT[5] });
    }

    // =====================================================================
    // HUD & hiệu ứng quanh người
    // =====================================================================
    buildHud(L: number, T: number) {
        const P = this.g.portrait;
        const pad = P ? 6 : 7, rowH = P ? 14 : 16, barH = P ? 4 : 5;
        const h = pad * 2 + rowH + (P ? 2 : 3) + barH;
        const x = L + (P ? 24 : 16), y = P ? T - 130 : T - 112;
        const pipR = P ? 3.2 : 3.8, pipStep = P ? 9 : 11;
        this.kiemBox = { x, y, w: 0, h, pad, pipR, pipStep, nameX: x + pad + pipR * 2 + pipStep * 4 + 7 };
        this.kiemG = mkGfx('KiemBadge', this.g.hud);
        this.kiemLabel = mkLabel(this.g.hud, '', P ? 12 : 16, hex('#9fd8ff'), this.kiemBox.nameX, y + (P ? 4 : 6), { anchorX: 0, outline: true, bold: true });
        this.kiemProg = mkLabel(this.g.hud, '', P ? 10 : 11, rgba(200, 230, 255, 210), 0, 0, { anchorX: 1, outline: true });
        // bảng chỉ số ngay dưới huy hiệu, neo mép trên, thêm dòng thì mọc xuống
        this.statsL = mkLabel(this.g.hud, '', P ? 11 : 14, rgba(200, 230, 255), L + (P ? 24 : 16), P ? T - 152 : T - 138, { anchorX: 0, anchorY: 1, outline: true });
    }

    updateHud() {
        const label = this.kiemLabel;
        if (!label || !this.kiemG) return;
        if (this.tier !== this.kiemNameTier) {
            this.kiemNameTier = this.tier;
            setText(label, this.tier ? KIEM_DAO_NAMES[this.tier] : 'Chưa lĩnh ngộ');
            this.kiemNameW = labelWidth(label);
        }
        this.drawKiemBadge();
    }

    /** huy hiệu Kiếm Đạo: 5 chấm tầng + thanh tiến trình lên tầng kế, thay dòng chữ "hạ X/Y quái" */
    private drawKiemBadge() {
        const g = this.kiemG!;
        const b = this.kiemBox, tier = this.tier, P = this.g.portrait;
        const pad = b.pad, top = b.y + b.h / 2;
        const rowH = P ? 14 : 16, barH = P ? 4 : 5, gap = P ? 2 : 3;
        const rowY = top - pad - rowH / 2;
        const barY = top - pad - rowH - gap - barH / 2;
        const w = pad * 2 + b.pipR * 2 + b.pipStep * 4 + 7 + this.kiemNameW;
        b.w = w;
        g.clear();
        panel(g, b.x, b.y - b.h / 2, w, b.h, 8, rgba(8, 10, 18, 205), rgba(159, 216, 255, 130), 1.2);
        // 5 chấm tầng: tầng đã đạt tô sáng, tầng hiện tại nhấp nháy
        for (let i = 0; i < 5; i++) {
            const cx = b.x + pad + b.pipR + i * b.pipStep;
            const got = i < tier, cur = i === tier - 1;
            const r = cur ? b.pipR * (1 + 0.12 * Math.sin(this.g.time * 6)) : b.pipR;
            const path = () => {
                g.moveTo(cx, rowY + r); g.lineTo(cx + r, rowY); g.lineTo(cx, rowY - r); g.lineTo(cx - r, rowY); g.close();
            };
            path();
            g.fillColor = got ? (cur ? lighten(KIEM_COL, 0.35) : rgba(KIEM_COL.r, KIEM_COL.g, KIEM_COL.b, 190)) : rgba(255, 255, 255, 18);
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
        // thanh tiến trình: hạ bao nhiêu quái bằng Phi Kiếm để lên tầng kế
        const nxt = KIEM_DAO_AT[tier];
        const numW = P ? 38 : 50;
        const bx = b.x + pad, bw = w - pad * 2 - numW - 6;
        g.fillColor = rgba(255, 255, 255, 30);
        g.roundRect(bx, barY - barH / 2, bw, barH, barH / 2); g.fill();
        const frac = nxt === undefined ? 1 : Math.max(0, Math.min(1, this.kiemDao / nxt));
        if (frac > 0.001) {
            g.fillColor = nxt === undefined ? hex('#ffd76a') : KIEM_COL;
            g.roundRect(bx, barY - barH / 2, Math.max(barH, bw * frac), barH, barH / 2);
            g.fill();
        }
        setText(this.kiemProg!, nxt === undefined ? 'MAX' : this.kiemDao + '/' + nxt);
        this.kiemProg!.node.setPosition(b.x + w - pad, barY + (P ? 1 : 2), 0);
    }

    /**
     * Mỗi khung hình: tầng 3 hiện chuỗi trúng trên đầu, tầng 4 vòng kiếm khí, tầng 5 bóng cự kiếm sau vai,
     * và bảng chỉ số Kiếm Đạo trên HUD.
     */
    update(dt: number) {
        super.update(dt);
        const G = this.g, t = this.tier, node = G.playerNode;
        if (t >= 3 && this.streak > 0) {
            if (!this.streakL) this.streakL = mkLabel(node, '', 16, WHITE, 0, 62, { bold: true, outline: true });
            const n = Math.min(this.streak, STREAK_MAX), full = this.streak >= STREAK_MAX;
            this.streakL.node.active = true;
            setText(this.streakL, full ? 'KIẾM THẾ +15%' : 'Chuỗi ×' + n + ' (+' + n * 3 + '%)');
            this.streakL.color = full ? STREAK_GOLD : WHITE;
            const sc = full ? 1 + 0.08 * Math.sin(G.time * 10) : 1;
            this.streakL.node.setScale(sc, sc, 1);
        } else if (this.streakL) this.streakL.node.active = false;
        // vòng kiếm khí: 3 cung sáng xoay quanh người + 6 điểm kiếm khí
        if (t >= 4) {
            if (!this.ring) {
                this.ring = mkGfx('KiemRing', node);
                this.ring.node.setSiblingIndex(0); // nằm dưới nhân vật
            }
            const g = this.ring, a0 = G.time * 1.6, R = 44;
            g.clear();
            g.lineWidth = 3;
            for (let i = 0; i < 3; i++) {
                const a = a0 + i * TAU / 3;
                g.strokeColor = G.fx.col(KIEM_COL, 150);
                arcPath(g, 0, 4, R, a, a + 1.2, 10);
                g.stroke();
            }
            for (let i = 0; i < 6; i++) {
                const a = -a0 * 0.7 + i * TAU / 6;
                g.fillColor = G.fx.col(WHITE, 170 + 60 * Math.sin(G.time * 6 + i));
                g.circle(Math.cos(a) * (R + 8), 4 + Math.sin(a) * (R + 8) * 0.9, 2.5);
                g.fill();
            }
        } else if (this.ring) this.ring.clear();
        // Nhân Kiếm Hợp Nhất: bóng kiếm vàng lơ lửng sau vai, đung đưa theo nhịp thở
        if (t >= 5 && Sprites.has('proj_bigsword')) {
            if (!this.heartSword) {
                this.heartSword = Sprites.make(node, 'proj_bigsword', 72, 72);
                this.heartSword.node.setSiblingIndex(1); // sau thân nhân vật
            }
            const hs = this.heartSword, lift = G.avatar ? G.avatar.lift : 0;
            hs.node.active = !this.cast || this.cast.t > ULT_IMPACT;
            hs.node.setPosition(30 + Math.sin(G.time * 1.3) * 3, 46 + lift + Math.sin(G.time * 2.1) * 4);
            hs.node.angle = -12 + Math.sin(G.time * 1.7) * 6;
            this.tmpC.set(255, 220, 120, 150 + 50 * Math.sin(G.time * 3));
            hs.color = this.tmpC;
        } else if (this.heartSword) this.heartSword.node.active = false;
        if (!this.statsL) return;
        const lines: string[] = [];
        const total = Math.round((this.damageMult() - 1) * 100);
        if (t >= 1) lines.push('• Chiêu kiếm +' + total + '% sát thương');
        if (t >= 2) lines.push('• Chiêu kiếm +10% phạm vi', '• Phi Kiếm xuyên thêm 1 mục tiêu');
        if (t >= 3) lines.push('• Chuỗi trúng ' + Math.min(this.streak, STREAK_MAX) + '/' + STREAK_MAX + ' (+' + Math.round(Math.min(0.15, 0.03 * this.streak) * 100) + '%)');
        if (t >= 4) lines.push('• Hồi chiêu -15%');
        if (t >= 5) lines.push('• Kết liễu tách 2 kiếm ảnh', '• Tuyệt Kỹ hồi nhanh hơn 15%');
        setText(this.statsL, lines.join('\n'));
    }

    // =====================================================================
    // Bảng thông báo lên tầng & lưu ván
    // =====================================================================
    storyText(): HeroStory {
        const t = this.tier, nxt = KIEM_DAO_AT[t];
        return {
            title: 'KIẾM ĐẠO TẦNG ' + t + ': ' + KIEM_DAO_NAMES[t].toUpperCase(), color: hex('#9fd8ff'), btn: 'Tiếp tục tu luyện',
            lines: [
                'Tầng ' + t + ': ' + KIEM_DAO_DESC[t] + '.',
                nxt === undefined ? 'Kiếm đạo đã đạt tầng tối đa.' : 'Đã hạ ' + this.kiemDao + ' quái bằng Phi Kiếm. Hạ đủ ' + nxt + ' quái để lên tầng ' + (t + 1) + ': ' + KIEM_DAO_NAMES[t + 1] + '.',
            ],
        };
    }

    storyPreviewHeight(portrait: boolean): number {
        return this.tier > 0 ? (portrait ? 130 : 150) : 0;
    }

    makeStoryPreview(box: Node, w: number, h: number): StoryPreview {
        return new KiemPreview(box, this.tier, this.g.realm, w, h);
    }

    saveState() {
        return { ...super.saveState(), kiemDao: this.kiemDao };
    }

    restoreState(d: any) {
        super.restoreState(d);
        this.kiemDao = typeof d.kiemDao === 'number' && isFinite(d.kiemDao) ? d.kiemDao : 0;
        this.tier = this.tierOf(this.kiemDao);
    }

    // =====================================================================
    // Tuyệt Kỹ: Thiên Kiếm Phá Không
    // =====================================================================
    get hasUlt() { return true; }
    setPreviewTier(t: number) { this.tier = t; }
    get casting() { return this.cast !== null; }
    get ultColor() { return KIEM_COL; }

    /** Kiếm Đạo chỉ giảm nhẹ, cảnh giới không nhân theo tốc độ diệt quái */
    ultCooldown(): number {
        let cd = ULT_CD_BASE - ULT_CD_PER_TIER * this.tier;
        if (this.tier >= 5) cd *= 0.85;
        return Math.max(ULT_CD_MIN, cd);
    }

    ultKillMult(): number { return 1 + 0.1 * this.tier; }

    /** gần như đứng lại khi vận công, khựng hình lúc phóng kiếm và lúc cự kiếm giáng */
    ultTimeScale(): number {
        const T = this.cast ? this.cast.t : ULT_END;
        if (T < ULT_LAUNCH) return 0.12;
        if (T < ULT_LAUNCH + 0.12) return 0.03;
        if (T >= ULT_IMPACT && T < ULT_IMPACT + 0.14) return 0.04;
        return 1;
    }

    /** sát thương gốc một thanh kiếm rơi, tăng theo thời gian như máu quái để Tuyệt Kỹ không bị lỗi thời */
    private ultDmg(): number {
        const B = BALANCE, t = this.g.time;
        return 34 * (1 + t / 60 * B.hpPerMin + Math.pow(t / B.hpQuadDiv, 2) * B.hpQuadMul);
    }

    /**
     * Nhún người lấy đà -> bay lên, giơ cự kiếm lên trời, trời tối sầm, chữ hiện ra
     * -> phóng kiếm lên trời, khựng hình, loé sáng -> vạn kiếm mưa xuống khắp màn hình, nhiều hơn theo Kiếm Đạo
     * -> vút lên rồi bổ xuống, cự kiếm giáng vào mục tiêu mạnh nhất, sóng xung kích quét mọi kẻ địch trong tầm nhìn.
     * Bất tử suốt lúc thi triển.
     */
    protected beginUlt() {
        const G = this.g, P = G.portrait;
        const g = mkGfx('UltCinematic', G.hud);
        g.node.setSiblingIndex(0); // dưới lớp chớp màn hình và chữ HUD
        const title = mkLabel(G.hud, 'THIÊN KIẾM PHÁ KHÔNG', P ? 30 : 52, ULT_GOLD, 0, G.h * (P ? 0.2 : 0.22), { bold: true, outline: true, width: P ? G.w - 30 : 0 });
        const sub = mkLabel(G.hud, 'Tuyệt kỹ của Kiếm Tu', P ? 15 : 20, KIEM_COL, 0, G.h * (P ? 0.2 : 0.22) - (P ? 34 : 50), { outline: true });
        title.node.active = sub.node.active = false;
        this.playerLayerIdx = G.playerLayer.getSiblingIndex();
        this.cast = { t: 0, g, drops: [], spawned: 0, total: 60 + 30 * this.tier, held: null, title, sub, tx: G.px, ty: G.py };
        G.playerDir = 0; // quay mặt ra màn hình
        G.clearForCinematic();
        Audio.play('breakthrough');
        G.fx.ring(G.px, G.py, 10, 120, KIEM_COL, 0.4, 5);
    }

    updateUlt(dt: number) {
        const U = this.cast;
        if (!U) return;
        const G = this.g;
        const T0 = U.t;
        U.t += dt;
        const T = U.t, px = G.px, py = G.py;
        const passed = (m: number) => T0 < m && T >= m;
        G.iframe = Math.max(G.iframe, 0.6);
        const av = G.avatar;
        // ---- động tác nhân vật ----
        let lift = 0;
        if (T < ULT_RAISE) {
            av?.act('jmp', 0.1); // nhún người lấy đà
            lift = -3 * Math.sin(T / ULT_RAISE * Math.PI);
        } else if (T < ULT_DIVE) {
            av?.act('raise', 0.1); // hai tay giơ kiếm lên trời
            lift = 34 * ease01(Math.min(1, (T - ULT_RAISE) / 0.5)) + Math.sin(T * 3) * 3;
        } else if (T < ULT_IMPACT) {
            const k = (T - ULT_DIVE) / (ULT_IMPACT - ULT_DIVE);
            G.playerDir = 0;
            if (k < 0.45) { av?.act('jmp', 0.1); lift = 34 + 40 * ease01(k / 0.45); } // vút lên
            else { av?.act('atk', 0.1); lift = 74 * (1 - ease01((k - 0.45) / 0.55)); } // bổ xuống
        } else if (T < ULT_END - 0.3) {
            av?.act('atk', 0.1); // giữ thế chém sau cú giáng
        }
        if (av) av.lift = lift;
        // nhân vật nổi lên trên cây, tượng, kiếm rơi... và phóng to để thấy rõ động tác
        const top = G.world.children.length - 1;
        if (G.playerLayer.getSiblingIndex() !== top) G.playerLayer.setSiblingIndex(top);
        const big = 1 + 0.4 * ease01(Math.min(1, T / 0.3)) * (T > ULT_END - 0.4 ? Math.max(0, (ULT_END - T) / 0.4) : 1);
        G.playerNode.setScale(big, big, 1);
        // ---- cự kiếm trên tay: hiện khi giơ lên, toả sáng dần, phóng đi lúc ULT_LAUNCH ----
        if (T >= ULT_RAISE && T < ULT_LAUNCH) {
            if (!U.held && Sprites.has('proj_bigsword')) {
                U.held = Sprites.make(G.playerNode, 'proj_bigsword', 128, 128);
            }
            if (U.held) {
                const k = ease01(Math.min(1, (T - ULT_RAISE) / 0.4));
                U.held.node.setPosition(0, 8 + lift + 50 + 34 * k);
                U.held.node.setScale(0.4 + 0.6 * k, 0.4 + 0.6 * k, 1);
                const zap = 0.5 + 0.5 * Math.sin(T * 30);
                this.tmpC.set(255, 236 + 19 * zap, 160 + 95 * zap, 255); // kim quang chớp nháy
                U.held.color = this.tmpC;
                if (Math.random() < 0.5) G.fx.spr(FX_SPARK, px + (Math.random() - 0.5) * 30, py + 8 + lift + 60 + Math.random() * 70, 40, 0.18, { tint: ULT_GOLD });
            }
            // linh khí tụ về thân kiếm
            if (Math.random() < 0.7) {
                const a = Math.random() * TAU, r = 120 + Math.random() * 80;
                const hx = px, hy = py + 8 + lift + 80;
                G.fx.particle(hx + Math.cos(a) * r, hy + Math.sin(a) * r, -Math.cos(a) * r * 6, -Math.sin(a) * r * 6, 0.16, 3, Math.random() < 0.5 ? KIEM_COL : ULT_GOLD, 0);
            }
        }
        if (passed(ULT_RAISE + 0.25)) {
            U.title.node.active = U.sub.node.active = true;
            Audio.play('slash');
            G.shake(5);
        }
        if (passed(ULT_LAUNCH)) {
            if (U.held) { U.held.node.destroy(); U.held = null; }
            const hy = py + 8 + lift + 70;
            if (Sprites.has('proj_bigsword')) G.fx.spr('proj_bigsword', px, hy, 144, 0.3, { vy: 2600, tint: ULT_GOLD });
            G.fx.streak(px, hy, px, hy + G.h / G.zoom, WHITE, 0.35, 10);
            G.fx.ring(px, hy, 10, 200, ULT_GOLD, 0.45, 6);
            G.screenFlash(0.25, 255, 245, 210);
            G.shake(10);
            Audio.play('lightning');
        }
        // ---- mưa kiếm ----
        if (T >= ULT_RAIN0 && T < ULT_RAIN1) {
            const want = Math.min(U.total, Math.floor(U.total * (T - ULT_RAIN0) / (ULT_RAIN1 - ULT_RAIN0)) + 1);
            const z = G.zoom, hw = G.w / 2 / z - 20, hh = G.h / 2 / z - 20;
            const tint = this.swordTint();
            while (U.spawned < want) {
                U.spawned++;
                let x = px + (Math.random() * 2 - 1) * hw, y = py + (Math.random() * 2 - 1) * hh;
                // 45%: nhắm thẳng vào yêu thú trong tầm nhìn
                if (Math.random() < 0.45) {
                    const e = G.randomEnemyNear(px, py, Math.max(hw, hh) * 1.5);
                    if (e) { x = e.x + (Math.random() - 0.5) * 16; y = e.y + (Math.random() - 0.5) * 16; }
                }
                if (Math.abs(x - px) < 70 && Math.abs(y - py) < 90) x += x < px ? -90 : 90; // chừa chỗ quanh nhân vật
                const V = 1500, bigS = Math.random() < 0.2;
                G.fx.spr('proj_sword', x, y + V * ULT_FALL + 20, bigS ? 84 : 60, ULT_FALL, { rot: 180, vy: -V, tint: bigS ? ULT_GOLD : tint });
                G.fx.streak(x, y + 340, x, y + 40, KIEM_COL, ULT_FALL + 0.08, bigS ? 4 : 2);
                U.drops.push(x, y, T + ULT_FALL);
            }
        }
        // kiếm chạm đất: sát thương vùng nhỏ, kiếm cắm lại chốc lát
        const base = this.ultDmg();
        for (let i = 0; i < U.drops.length;) {
            if (U.drops[i + 2] > T) { i += 3; continue; }
            const x = U.drops[i], y = U.drops[i + 1];
            U.drops.splice(i, 3);
            for (const e of G.enemiesInRadius(x, y, 46)) G.damageEnemy(e, base * (e.boss ? 0.3 : 1), 0, 0);
            G.fx.spr('proj_sword', x, y + 22, 52, 0.45, { rot: 180, tint: this.swordTint() });
            G.fx.spr(FX_SPARK, x, y, 48, 0.2);
            G.fx.ring(x, y, 4, 40, KIEM_COL, 0.25, 2);
            if (Math.random() < 0.25) { G.shake(3); Audio.play('impact', 0.5); }
        }
        // ---- cự kiếm giáng: nhắm boss / yêu thú mạnh nhất trong tầm nhìn ----
        if (passed(ULT_DIVE)) {
            let best: Enemy | null = null;
            for (const e of G.enemies) {
                if (!e.alive || !G.inReach(e)) continue;
                const sc = e.boss ? 1e9 : e.elite ? 1e6 : e.hp;
                if (!best || sc > (best.boss ? 1e9 : best.elite ? 1e6 : best.hp)) best = e;
            }
            U.tx = best ? best.x : px;
            U.ty = best ? best.y : py + 90;
            const V = 2600, fall = ULT_IMPACT - ULT_DIVE;
            if (Sprites.has('proj_bigsword')) G.fx.spr('proj_bigsword', U.tx, U.ty + 64 + V * fall, 288, fall, { rot: 180, vy: -V, tint: ULT_GOLD });
            G.fx.streak(U.tx, U.ty + G.h / G.zoom, U.tx, U.ty + 80, ULT_GOLD, fall + 0.1, 14);
            Audio.play('slash');
        }
        if (passed(ULT_IMPACT)) {
            const tx = U.tx, ty = U.ty;
            G.screenFlash(0.35, 255, 250, 225);
            G.shake(18);
            Audio.play('bossdie');
            Audio.play('thunder');
            if (Sprites.has('proj_bigsword')) G.fx.spr('proj_bigsword', tx, ty + 120, 288, 1.4, { rot: 180, tint: ULT_GOLD });
            G.fx.ring(tx, ty, 20, 520, ULT_GOLD, 0.7, 10);
            G.fx.ring(tx, ty, 10, 320, WHITE, 0.45, 6);
            G.fx.burst(tx, ty, ULT_GOLD, 60, 520, 5, 0.9);
            G.fx.spr(FX_RUNEBURST, tx, ty, 320, 0.9, { s1: 1.8, tint: ULT_GOLD });
            G.fx.spr(FX_ROCK, tx, ty, 320, 0.9);
            G.fx.spr(FX_CIRCLE, tx, ty, 256, 0.5, { s1: 2.2 });
            // Nhân Kiếm Hợp Nhất: thêm 4 cự kiếm phụ cắm quanh tâm, mỗi thanh nổ một vòng
            if (this.tier >= 5 && Sprites.has('proj_bigsword')) {
                for (let i = 0; i < 4; i++) {
                    const a = i * TAU / 4 + Math.PI / 4, sx = tx + Math.cos(a) * 170, sy = ty + Math.sin(a) * 120;
                    G.fx.spr('proj_bigsword', sx, sy + 60, 168, 1.1, { rot: 180, tint: SWORD_TINT[5] });
                    G.fx.ring(sx, sy, 10, 160, ULT_GOLD, 0.5, 5);
                    for (const e of G.enemiesInRadius(sx, sy, 130)) G.damageEnemy(e, base * 1.5 * (e.boss ? 0.35 : 1));
                }
            }
            // sóng xung kích: mọi kẻ địch trong tầm nhìn, gần tâm thì đau hơn
            for (const e of G.enemies) {
                if (!e.alive || !G.visible(e)) continue;
                const d = Math.hypot(e.x - tx, e.y - ty), near = Math.max(0, 1 - d / 400);
                const a = Math.atan2(e.y - ty, e.x - tx);
                G.damageEnemy(e, base * (2.5 + 3.5 * near) * (e.boss ? 0.35 : 1), Math.cos(a) * 700, Math.sin(a) * 700);
            }
            G.clearHostileShots(); // đánh tan đạn địch
        }
        this.drawCinematic(U);
        if (T >= ULT_END) this.stopUlt();
    }

    /** trời tối sầm + khung điện ảnh + chữ tên chiêu, toạ độ màn hình */
    private drawCinematic(U: UltCast) {
        const G = this.g, g = U.g, w = G.w, h = G.h, T = U.t;
        g.clear();
        const inK = Math.min(1, T / 0.5), outK = T > ULT_IMPACT ? Math.max(0, 1 - (T - ULT_IMPACT) / (ULT_END - ULT_IMPACT)) : 1;
        const k = inK * outK;
        // trời tối sầm nhưng chừa vùng sáng quanh nhân vật, vòng đen dày dần ra ngoài
        const z = G.zoom, sc = G.playerNode.scale.x, cy = (8 + (G.avatar ? G.avatar.lift : 0)) * z * sc;
        const R = Math.hypot(w, h) / 2 + 60, r0 = 105 * z * sc, N = 12, step = (R - r0) / N;
        for (let i = 0; i < N; i++) {
            g.lineWidth = step + 1;
            g.strokeColor = G.fx.col(ULT_DARK, 170 * k * Math.min(1, (i + 1) / 5));
            g.circle(0, cy, r0 + step * (i + 0.5));
            g.stroke();
        }
        // khung điện ảnh
        const bar = h * (G.portrait ? 0.06 : 0.09) * ease01(Math.min(1, T / 0.35)) * outK;
        g.fillColor = rgba(0, 0, 0, 255);
        g.rect(-w / 2, h / 2 - bar, w, bar); g.fill();
        g.rect(-w / 2, -h / 2, w, bar); g.fill();
        // chữ: phóng to rồi thu về, mờ dần trước cú giáng
        if (U.title.node.active) {
            const tk = T - (ULT_RAISE + 0.25);
            const s = 1 + 0.6 * Math.max(0, 1 - tk / 0.18);
            U.title.node.setScale(s, s, 1);
            const a = 255 * Math.max(0, Math.min(1, (ULT_DIVE - T) / 0.4));
            this.tmpC.set(ULT_GOLD.r, ULT_GOLD.g, ULT_GOLD.b, a);
            U.title.color = this.tmpC;
            this.tmpC.set(KIEM_COL.r, KIEM_COL.g, KIEM_COL.b, a);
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
        if (U.held) U.held.node.destroy();
        if (G.avatar) G.avatar.lift = 0;
        G.playerNode.setScale(1, 1, 1);
        G.playerLayer.setSiblingIndex(this.playerLayerIdx); // trả lớp nhân vật về dưới lớp cây
        this.cast = null;
        G.iframe = Math.max(G.iframe, 0.8); // vừa đáp đất: bất tử thêm chốc lát
    }
}

/**
 * Khung xem trước tầng Kiếm Đạo trong bảng thông báo lên tầng: Kiếm Tu đứng bên trái vung tay phóng Phi Kiếm
 * vào 3 yêu lang bên phải, lặp mãi. Hiện đúng hiệu ứng của tầng vừa đạt, cộng dồn các tầng trước:
 *  1 kiếm ngả lam + vệt sáng · 2 xuyên thêm 1 mục tiêu · 3 chuỗi trúng tăng dần, kiếm ngả vàng
 *  4 vòng kiếm khí quanh người, phóng nhanh hơn · 5 kết liễu thì tách 2 kiếm ảnh, bóng cự kiếm vàng sau vai.
 */
class KiemPreview implements StoryPreview {
    private T = 0;
    private cyc = -1;
    private player: Sprite;
    private idle: string;
    private atk: string;
    private ex: number[] = [];
    private foes: Sprite[] = [];
    private flash: number[] = [];
    private dead: number[] = []; // > 0: đang tan biến, giây còn lại; < 0: đã chết chờ hồi sinh
    private sword: Sprite;
    private ghosts: Sprite[] = [];
    private kids: { sp: Sprite; vx: number; vy: number; t: number }[] = [];
    private ring: Graphics;
    private streakL: Label | null = null;
    private hits = 0; // số mục tiêu Phi Kiếm đã trúng trong lượt này
    private streak = 0;
    private c = new Color();
    private readonly px: number;
    private readonly y0 = -8;

    constructor(parent: Node, private tier: number, realm: number, private W: number, private H: number) {
        const bg = mkGfx('Bg', parent);
        panel(bg, -W / 2, -H / 2, W, H, 12, rgba(8, 12, 22, 235), KIEM_COL, 1);
        this.px = -W / 2 + Math.min(110, W * 0.18);
        const base = 'char_kiem_tu', skin = realm > 0 && Sprites.has(base + '_cg' + realm + '_r0') ? base + '_cg' + realm : base;
        this.idle = skin + '_r0';
        this.atk = Sprites.has(skin + '_atk_r') ? skin + '_atk_r' : base + '_atk_r';
        this.ring = mkGfx('Ring', parent);
        if (tier >= 5 && Sprites.has('proj_bigsword')) {
            const bs = Sprites.make(parent, 'proj_bigsword', 72, 72, this.px - 14, this.y0 + 40);
            bs.node.angle = 14;
            bs.color = new Color(255, 214, 110, 200);
        }
        this.player = Sprites.make(parent, this.idle, 64, 64, this.px, this.y0);
        const n = 3, x0 = this.px + Math.max(150, W * 0.28), span = Math.min(W / 2 - 50 - x0, 190);
        for (let i = 0; i < n; i++) {
            const x = x0 + span * i / (n - 1);
            this.ex.push(x);
            this.foes.push(Sprites.make(parent, Sprites.has('mon_lang_l0') ? 'mon_lang_l0' : 'mon_lang', 56, 56, x, this.y0 - 4));
            this.flash.push(0); this.dead.push(0);
        }
        const trail = SWORD_TRAIL[Math.min(tier, SWORD_TRAIL.length - 1)];
        if (trail > 0) for (let i = 0; i < 4; i++) this.ghosts.push(Sprites.make(parent, 'proj_sword', 40, 40));
        this.sword = Sprites.make(parent, 'proj_sword', 40, 40);
        this.sword.node.angle = -90; // mũi chĩa sang phải
        for (const gh of this.ghosts) gh.node.angle = -90;
        this.sword.node.active = false;
        if (tier >= 3) this.streakL = mkLabel(parent, '', 15, WHITE, this.px, this.y0 + 52, { bold: true, outline: true });
    }

    private tint(): Color {
        const t = this.tier;
        if (t < 3) return SWORD_TINT[t];
        const k = Math.min(1, this.streak / STREAK_MAX), a = SWORD_TINT[2], b = SWORD_TINT[Math.min(t, 5)];
        this.c.set(a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k, 255);
        return this.c;
    }

    update(dt: number) {
        if (!this.player.isValid) return;
        this.T += dt;
        const t = this.tier, period = t >= 4 ? 0.95 : 1.25;
        const cyc = Math.floor(this.T / period), tc = this.T - cyc * period;
        if (cyc !== this.cyc) {
            this.cyc = cyc;
            this.hits = 0;
            // yêu lang đã chết thì hồi sinh ở lượt sau
            for (let i = 0; i < this.dead.length; i++) if (this.dead[i] < 0) this.dead[i] = 0;
            if (t >= 3) this.streak = this.streak >= STREAK_MAX + 2 ? 0 : this.streak; // giữ mức tối đa thêm 2 lượt rồi đếm lại
        }
        // nhân vật: vung tay lúc phóng kiếm
        Sprites.set(this.player, tc < 0.16 ? this.atk : this.idle);
        this.player.node.setPosition(this.px, this.y0 + Math.sin(this.T * 2) * 1.2);
        // Phi Kiếm bay sang phải
        const v = 560, launch = 0.1, sx = this.px + 26 + v * (tc - launch);
        const pierce = t >= 2 ? 1 : 0;
        const flying = tc >= launch && this.hits <= pierce && sx < this.W / 2 - 20;
        this.sword.node.active = flying;
        const tint = this.tint();
        if (flying) {
            this.sword.node.setPosition(sx, this.y0 + 4);
            this.sword.color = tint;
            for (let i = 0; i < this.foes.length; i++) {
                if (this.dead[i] !== 0 || sx < this.ex[i] - 16 || (this.hits > i)) continue;
                if (i < this.hits) continue;
                // trúng mục tiêu thứ i, theo thứ tự từ gần đến xa
                this.hits = i + 1;
                this.flash[i] = 0.14;
                if (t >= 3) this.streak++;
                const last = this.hits > pierce;
                if (t >= 5 && last) this.kill(i, sx);
                break;
            }
        }
        const trail = SWORD_TRAIL[Math.min(t, SWORD_TRAIL.length - 1)];
        this.ghosts.forEach((gh, k) => {
            gh.node.active = flying;
            if (!flying) return;
            gh.node.setPosition(sx - (k + 1) * trail * v / 4, this.y0 + 4);
            this.c.set(tint.r, tint.g, tint.b, 150 * (1 - (k + 1) / 5));
            gh.color = this.c;
        });
        // yêu lang: loé trắng khi trúng, tan biến khi bị kết liễu
        for (let i = 0; i < this.foes.length; i++) {
            const f = this.foes[i];
            if (this.flash[i] > 0) this.flash[i] -= dt;
            let a = 255;
            if (this.dead[i] > 0) { this.dead[i] -= dt; a = 255 * Math.max(0, this.dead[i] / 0.4); if (this.dead[i] <= 0) this.dead[i] = -1; }
            else if (this.dead[i] < 0) a = 0;
            this.c.set(255, this.flash[i] > 0 ? 120 : 255, this.flash[i] > 0 ? 120 : 255, a);
            f.color = this.c;
        }
        // kiếm ảnh, tầng 5
        for (let i = this.kids.length - 1; i >= 0; i--) {
            const k = this.kids[i];
            k.t -= dt;
            if (k.t <= 0) { k.sp.node.destroy(); this.kids.splice(i, 1); continue; }
            const p = k.sp.node.position;
            k.sp.node.setPosition(p.x + k.vx * dt, p.y + k.vy * dt);
            this.c.set(255, 214, 110, 255 * Math.min(1, k.t / 0.15));
            k.sp.color = this.c;
        }
        // chuỗi trúng, tầng 3+
        if (this.streakL) {
            const n = Math.min(this.streak, STREAK_MAX), full = this.streak >= STREAK_MAX;
            setText(this.streakL, n === 0 ? '' : full ? 'KIẾM THẾ +15%' : 'Chuỗi ×' + n + ' (+' + n * 3 + '%)');
            this.streakL.color = full ? STREAK_GOLD : WHITE;
        }
        // vòng kiếm khí, tầng 4+
        const g = this.ring;
        g.clear();
        if (t >= 4) {
            const a0 = this.T * 1.6, R = 40, cx = this.px, cy = this.y0 + 2;
            g.lineWidth = 3;
            for (let i = 0; i < 3; i++) {
                const a = a0 + i * TAU / 3;
                g.strokeColor = rgba(159, 216, 255, 150);
                arcPath(g, cx, cy, R, a, a + 1.2, 10);
                g.stroke();
            }
            for (let i = 0; i < 6; i++) {
                const a = -a0 * 0.7 + i * TAU / 6;
                g.fillColor = rgba(255, 255, 255, 170 + 60 * Math.sin(this.T * 6 + i));
                g.circle(cx + Math.cos(a) * (R + 8), cy + Math.sin(a) * (R + 8) * 0.9, 2.5);
                g.fill();
            }
        }
    }

    /** tầng 5: kết liễu mục tiêu -> tan biến, tách 2 kiếm ảnh bay chéo lên / xuống */
    private kill(i: number, x: number) {
        this.dead[i] = 0.4;
        const parent = this.player.node.parent!;
        for (const s of [1, -1]) {
            const sp = Sprites.make(parent, 'proj_sword', 30, 30, x, this.y0 + 4);
            const a = s * 0.6;
            sp.node.angle = -90 + a * 180 / Math.PI;
            this.kids.push({ sp, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, t: 0.35 });
        }
    }
}
