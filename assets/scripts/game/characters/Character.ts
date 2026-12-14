import { Node, Graphics, Color, Label, EventTouch, Sprite } from 'cc';
import { TAU, mkNode, mkGfx, mkLabel, rgba, setText, arcPath, hex, panel, lighten, labelWidth, WHITE } from '../../core/UI';
import { Audio } from '../../core/Audio';
import { Sprites } from '../Sprites';
import { FX_RUNEBURST } from '../Fx';
import { maxLevelOf } from '../../data/Realms';
import type { Realm } from '../../data/Realms';
import type { Avatar } from '../Avatar';
import type { StoryId } from '../GameShared';
import type { Enemy, GameApi, PlayerStats, Projectile, ProjectileSpec } from '../Types';
import type { SkillDef } from '../SkillBase';

/** diệt quái góp tối đa 25% thanh Tuyệt Kỹ mỗi lượt, phần còn lại hồi theo thời gian */
const ULT_KILL_CAP = 0.25;
export const ULT_GOLD = new Color(255, 236, 160, 255);
const ORB_BLUE = new Color(90, 170, 255, 255); // quả cầu linh khí trên nút Tuyệt Kỹ

export type WeaponKind = 'sword' | 'talisman' | 'staff';

/** nội dung bảng thông báo riêng của nhân vật (vd. lên tầng Kiếm Đạo) */
export interface HeroStory { title: string; lines: string[]; color: Color; btn: string; }

/**
 * Những gì nhân vật được dùng từ nơi chứa nó: Game trong trận, hoặc sân tập của Luyện Công Trường.
 * w, h, hud là khung màn hình chứa nhân vật; người chơi luôn ở giữa khung.
 */
export interface CharHost extends GameApi {
    w: number;
    h: number;
    portrait: boolean;
    readonly zoom: number;
    hud: Node;
    world: Node;
    playerLayer: Node;
    playerNode: Node;
    avatar: Avatar | null;
    iframe: number;
    playerDir: number;
    hp: number;
    realm: number;
    enemies: Enemy[];
    state: string;
    /** khác null khi đang diễn cảnh Tâm Ma chết */
    dying: object | null;
    screenFlash(t: number, r: number, g: number, b: number): void;
    floatText(x: number, y: number, s: string, color: Color, size: number): void;
    recalcStats(): void;
    clearForCinematic(): void;
    clearHostileShots(): void;
    openStory(id: StoryId): void;
    /** hiện gợi ý hướng dẫn trên banner, mỗi id chỉ một lần trong đời save */
    firstTip(id: string, title: string, sub: string): void;
}

/** Tuyệt Kỹ trong Luyện Công Trường: mục giả trong lưới chiêu và nhịp diễn lặp */
export interface UltPreviewInfo { def: SkillDef; /** giây một vòng diễn lặp, tính cả quãng nghỉ */ loop: number; }

/** một tầng của hệ tiến hoá riêng, vd. Kiếm Đạo tầng 3: Kiếm Thế */
export interface TierInfo { name: string; desc: string; }
/**
 * Hệ tầng riêng của nhân vật: Kiếm Đạo, Ma Đạo, Ngũ Hành Ấn…
 * Khác với cảnh giới; dùng cho tab thứ ba của Luyện Công Trường.
 */
export interface TierTrack { label: string; tiers: TierInfo[]; }

/** khung hoạt ảnh xem trước nằm trong bảng thông báo */
export interface StoryPreview { update(dt: number): void; }

/** cách hệ tầng riêng tích điểm và hiện trên HUD; tên, mô tả tầng lấy từ tierTrack */
export interface TierStyle {
    /** điểm cần để lên tầng 1..5 */
    at: number[];
    /** tên tầng, thanh tiến trình, hiệu ứng lên tầng */
    col: Color;
    /** viền huy hiệu, chớp màn hình lúc lên tầng */
    edge: Color;
    /** chữ tiến trình và bảng chỉ số */
    soft: Color;
    /** tên hiện trên huy hiệu khi chưa lên tầng nào */
    none: string;
    /** tên field trong bản lưu ván, giữ tên cũ để save cũ vẫn nạp được */
    saveKey: string;
    /** tiếng lúc lên tầng, mặc định breakthrough */
    sfx?: string;
    /** màu từng chấm tròn; không có thì chấm hình thoi màu col */
    pips?: Color[];
}

/** phần chung của mọi cảnh Tuyệt Kỹ: lớp tối dưới HUD và hai dòng chữ tên chiêu */
export interface UltCine { t: number; g: Graphics; title: Label; sub: Label; }

/** khung xem trước: nền, vị trí nhân vật, sprite đứng và vung tay theo cảnh giới */
export function previewBase(parent: Node, charId: string, realm: number, W: number, H: number, fill: Color, edge: Color): { px: number; idle: string; atk: string } {
    panel(mkGfx('Bg', parent), -W / 2, -H / 2, W, H, 12, fill, edge, 1);
    const base = 'char_' + charId, skin = realm > 0 && Sprites.has(base + '_cg' + realm + '_r0') ? base + '_cg' + realm : base;
    return { px: -W / 2 + Math.min(110, W * 0.18), idle: skin + '_r0', atk: Sprites.has(skin + '_atk_r') ? skin + '_atk_r' : base + '_atk_r' };
}

/** 3 yêu lang xếp hàng bên phải khung xem trước */
export function previewFoes(parent: Node, x0: number, span: number, y: number, ex: number[], foes: Sprite[]) {
    for (let i = 0; i < 3; i++) {
        const x = x0 + span * i / 2;
        ex.push(x);
        foes.push(Sprites.make(parent, Sprites.has('mon_lang_l0') ? 'mon_lang_l0' : 'mon_lang', 56, 56, x, y));
    }
}

/**
 * Lớp cha của mọi nhân vật chơi được.
 *
 * Phần dữ liệu (tên, chỉ số gốc, chiêu khởi đầu…) dùng cho màn chọn nhân vật.
 * Phần hook được Game gọi trong ván; mặc định không làm gì, nhân vật con chỉ override cái mình cần.
 * Mỗi ván tạo một instance mới qua createCharacter() nên trạng thái riêng (điểm tu luyện, thanh Tuyệt Kỹ…)
 * có thể để thẳng trong field của lớp con.
 *
 * Tuyệt Kỹ: lớp cha lo thanh nộ, nút tròn và phím Space; lớp con bật `hasUlt` và cài beginUlt/updateUlt/stopUlt.
 */
export abstract class Character {
    abstract readonly id: string;
    abstract readonly name: string;
    abstract readonly title: string;
    abstract readonly desc: string;
    abstract readonly build: string;
    abstract readonly price: number;
    /** false = đang phát triển, màn chọn hiện "sắp ra mắt" */
    abstract readonly available: boolean;
    abstract readonly robe: string;
    abstract readonly robe2: string;
    abstract readonly hair: string;
    abstract readonly accent: string;
    abstract readonly weapon: WeaponKind;
    abstract readonly base: PlayerStats;
    /** Sinh lực, Tốc độ, Công kích, Phòng ngự 0..1 để hiển thị */
    abstract readonly bars: number[];
    /** [đánh thường] luôn có; chiêu khác mở khi lên cấp */
    abstract readonly startSkills: string[];
    abstract readonly basicName: string;
    abstract readonly skillName: string;
    /** hệ cảnh giới riêng của nhân vật: cả 3 hệ đều 9 bậc chuẩn */
    abstract readonly realms: Realm[];

    /** cấp cao nhất của hệ cảnh giới này */
    get maxLevel(): number { return maxLevelOf(this.realms); }

    /** ván đang chơi; chỉ có sau attach() */
    protected g: CharHost = null!;

    attach(g: CharHost) { this.g = g; }

    // ---------------- chỉ số & chiến đấu ----------------
    /** chỉnh chỉ số gốc, gọi trước khi cộng bị động */
    modifyStats(_s: PlayerStats): void { }
    /** hệ số nhân mọi sát thương người chơi gây ra; e = quái nhận đòn */
    damageMult(_e?: Enemy): number { return 1; }
    /** hệ số nhân sát thương người chơi nhận vào, sau phòng ngự */
    hurtMult(): number { return 1; }
    /** sau mỗi đòn trúng quái, kể cả đòn kết liễu */
    onDamageDealt(_e: Enemy): void { }
    /** người chơi mất máu thật (không tính lúc bất tử) */
    onHurt(): void { }
    onEnemyKilled(e: Enemy): void {
        this.gainUlt(e.boss ? 0.25 : e.elite ? 0.05 : 0.004);
    }
    /** số mục tiêu xuyên của đạn phe mình */
    projectilePierce(s: ProjectileSpec): number { return s.pierce; }
    /** màu nhuộm sprite đạn phe mình, null = giữ nguyên */
    projectileTint(_kind: string): Color | null { return null; }
    /** mỗi khung hình cho từng viên đạn phe mình còn bay */
    updateProjectile(_p: Projectile, _dt: number): void { }
    /** đạn phe mình vừa kết liễu quái */
    onProjectileKill(_e: Enemy, _p: Projectile): void { }

    // ---------------- vòng lặp & HUD ----------------
    /** mỗi khung hình lúc đang chơi: hồi Tuyệt Kỹ theo thời gian rồi tới hiệu ứng riêng */
    update(dt: number): void {
        if (this.hasUlt) this.fillUlt(dt / this.ultCooldown());
        if (this.tierStoryPending && !this.casting && !this.g.dying && this.g.state === 'play') {
            this.tierStoryPending = false;
            this.g.openStory('hero');
        }
    }
    /** dựng huy hiệu hệ tầng trên HUD; L, T là mép trái, mép trên màn hình */
    buildHud(L: number, T: number): void {
        const S = this.tierStyle;
        if (!S) return;
        const P = this.g.portrait, hud = this.g.hud;
        const pad = P ? 6 : 7, rowH = P ? 14 : 16, barH = P ? 4 : 5;
        const h = pad * 2 + rowH + (P ? 2 : 3) + barH;
        const x = L + (P ? 24 : 16), y = P ? T - 130 : T - 112;
        const pipR = P ? 3.2 : 3.8, pipStep = P ? 9 : 11;
        this.tierBox = { x, y, w: 0, h, pad, pipR, pipStep, nameX: x + pad + pipR * 2 + pipStep * 4 + 7 };
        this.tierG = mkGfx('TierBadge', hud);
        this.tierNameL = mkLabel(hud, '', P ? 12 : 16, S.col, this.tierBox.nameX, y + (P ? 4 : 6), { anchorX: 0, outline: true, bold: true });
        this.tierProgL = mkLabel(hud, '', P ? 10 : 11, rgba(S.soft.r, S.soft.g, S.soft.b, 210), 0, 0, { anchorX: 1, outline: true });
        // bảng chỉ số ngay dưới huy hiệu, neo mép trên, thêm dòng thì mọc xuống
        this.tierStatsL = mkLabel(hud, '', P ? 11 : 14, S.soft, x, P ? T - 152 : T - 138, { anchorX: 0, anchorY: 1, outline: true });
    }
    /** cập nhật HUD riêng, gọi cùng nhịp với HUD chung */
    updateHud(): void {
        const S = this.tierStyle, label = this.tierNameL;
        if (!S || !label || !this.tierG || !this.tierProgL || !this.tierStatsL) return;
        if (this.tier !== this.tierNameShown) {
            this.tierNameShown = this.tier;
            setText(label, this.tier ? this.tierName(this.tier) : S.none);
            this.tierNameW = labelWidth(label);
        }
        this.drawTierBadge(S);
        setText(this.tierStatsL, this.tierStats().join('\n'));
    }

    // ---------------- hệ tầng riêng: Kiếm Đạo, Ngũ Hành Ấn, Ma Đạo… ----------------
    /** null = nhân vật không có hệ tầng */
    protected readonly tierStyle: TierStyle | null = null;
    /** điểm tích trong ván */
    protected tierPts = 0;
    /** tầng hiện tại 0..5 */
    protected tier = 0;
    private tierStoryPending = false;
    private tierG: Graphics | null = null;
    private tierNameL: Label | null = null;
    private tierProgL: Label | null = null;
    private tierStatsL: Label | null = null;
    private tierBox = { x: 0, y: 0, w: 0, h: 0, pad: 0, pipR: 0, pipStep: 0, nameX: 0 };
    private tierNameW = 0;
    private tierNameShown = -1;

    /** các dòng bảng chỉ số dưới huy hiệu */
    protected tierStats(): string[] { return []; }
    /** câu tiến độ trong bảng thông báo, phần trước "để lên tầng…" */
    protected tierNeed(_nxt: number): string { return ''; }

    /** tên tầng hiện tại cho bảng chỉ số, rỗng khi chưa có tầng */
    tierBadge(): string {
        return this.tierStyle && this.tier > 0 ? this.tierStyle.none + ' tầng ' + this.tier + ' ' + this.tierName(this.tier) : '';
    }

    protected tierName(t: number): string {
        const x = this.tierTrack ? this.tierTrack.tiers[t - 1] : undefined;
        return x ? x.name : this.tierStyle!.none;
    }

    private tierOf(pts: number): number {
        let t = 0;
        for (const a of this.tierStyle!.at) if (pts >= a) t++;
        return t;
    }

    protected addTierPts(n: number) {
        const S = this.tierStyle!, G = this.g;
        this.tierPts += n;
        const t = this.tierOf(this.tierPts);
        if (t <= this.tier) return;
        this.tier = t;
        G.recalcStats();
        G.screenFlash(0.5, S.edge.r, S.edge.g, S.edge.b);
        Audio.play(S.sfx || 'breakthrough');
        G.fx.ring(G.px, G.py, 20, 260, S.col, 0.7, 8);
        G.fx.burst(G.px, G.py, S.col, 40, 300, 4, 0.8);
        G.fx.spr(FX_RUNEBURST, G.px, G.py, 192, 0.8, { s1: 1.6, tint: S.col });
        G.floatText(G.px, G.py + 80, this.tierTrack!.label.toUpperCase() + ' TẦNG ' + t + ': ' + this.tierName(t).toUpperCase(), S.col, 26);
        // dừng trận để người chơi đọc rõ tầng mới; đang thi triển Tuyệt Kỹ thì chờ xong mới mở
        if (this.casting) this.tierStoryPending = true;
        else G.openStory('hero');
    }

    /** huy hiệu: 5 chấm tầng + thanh tiến trình lên tầng kế */
    private drawTierBadge(S: TierStyle) {
        const g = this.tierG!, b = this.tierBox, tier = this.tier, P = this.g.portrait;
        const pad = b.pad, top = b.y + b.h / 2;
        const rowH = P ? 14 : 16, barH = P ? 4 : 5, gap = P ? 2 : 3;
        const rowY = top - pad - rowH / 2;
        const barY = top - pad - rowH - gap - barH / 2;
        const w = pad * 2 + b.pipR * 2 + b.pipStep * 4 + 7 + this.tierNameW;
        b.w = w;
        g.clear();
        panel(g, b.x, b.y - b.h / 2, w, b.h, 8, rgba(8, 10, 18, 205), rgba(S.edge.r, S.edge.g, S.edge.b, 130), 1.2);
        // tầng đã đạt tô sáng, tầng hiện tại nhấp nháy
        for (let i = 0; i < 5; i++) {
            const cx = b.x + pad + b.pipR + i * b.pipStep;
            const got = i < tier, cur = i === tier - 1, c = S.pips ? S.pips[i] : S.col;
            const r = cur ? b.pipR * (1 + 0.12 * Math.sin(this.g.time * 6)) : b.pipR;
            const path = () => {
                if (S.pips) g.circle(cx, rowY, r);
                else { g.moveTo(cx, rowY + r); g.lineTo(cx + r, rowY); g.lineTo(cx, rowY - r); g.lineTo(cx - r, rowY); g.close(); }
            };
            path();
            g.fillColor = got ? (cur ? lighten(c, 0.35) : rgba(c.r, c.g, c.b, 190)) : rgba(255, 255, 255, 18);
            g.fill();
            if (cur || !got) {
                path();
                g.strokeColor = cur ? WHITE : rgba(255, 255, 255, 60);
                g.lineWidth = cur ? 1.4 : 1;
                g.stroke();
            }
        }
        const nxt = S.at[tier];
        const numW = P ? 38 : 50;
        const bx = b.x + pad, bw = w - pad * 2 - numW - 6;
        g.fillColor = rgba(255, 255, 255, 30);
        g.roundRect(bx, barY - barH / 2, bw, barH, barH / 2); g.fill();
        const frac = nxt === undefined ? 1 : Math.max(0, Math.min(1, this.tierPts / nxt));
        if (frac > 0.001) {
            g.fillColor = nxt === undefined ? hex('#ffd76a') : S.col;
            g.roundRect(bx, barY - barH / 2, Math.max(barH, bw * frac), barH, barH / 2);
            g.fill();
        }
        setText(this.tierProgL!, nxt === undefined ? 'MAX' : this.tierPts + '/' + nxt);
        this.tierProgL!.node.setPosition(b.x + w - pad, barY + (P ? 1 : 2), 0);
    }

    // ---------------- bảng thông báo riêng ----------------
    /** bảng lên tầng của hệ tầng riêng */
    storyText(): HeroStory | null {
        const S = this.tierStyle;
        if (!S) return null;
        const t = this.tier, nxt = S.at[t], label = this.tierTrack!.label;
        const desc = t > 0 ? this.tierTrack!.tiers[t - 1].desc : '';
        return {
            title: label.toUpperCase() + ' TẦNG ' + t + ': ' + this.tierName(t).toUpperCase(), color: S.col, btn: 'Tiếp tục tu luyện',
            lines: [
                'Tầng ' + t + ': ' + desc + (desc.endsWith('.') ? '' : '.'),
                nxt === undefined ? label[0] + label.slice(1).toLowerCase() + ' đã đạt tầng tối đa.' : this.tierNeed(nxt) + ' để lên tầng ' + (t + 1) + ': ' + this.tierName(t + 1) + '.',
            ],
        };
    }
    /** chiều cao khung xem trước trong bảng thông báo, 0 = không có */
    storyPreviewHeight(portrait: boolean): number { return this.tierStyle && this.tier > 0 ? (portrait ? 130 : 150) : 0; }
    makeStoryPreview(_box: Node, _w: number, _h: number): StoryPreview | null { return null; }

    // ---------------- lưu ván ----------------
    /** các field gộp thẳng vào bản lưu ván, giữ tên cũ để save cũ vẫn nạp được */
    saveState(): { [k: string]: number | object } {
        const o: { [k: string]: number | object } = this.hasUlt ? { ult: Math.round(this.ult * 1000) / 1000 } : {};
        if (this.tierStyle) o[this.tierStyle.saveKey] = this.tierPts;
        return o;
    }
    restoreState(d: any): void {
        if (this.tierStyle) {
            const v = d[this.tierStyle.saveKey];
            this.tierPts = typeof v === 'number' && isFinite(v) ? v : 0;
            this.tier = this.tierOf(this.tierPts);
        }
        if (!this.hasUlt) return;
        const v = typeof d.ult === 'number' && isFinite(d.ult) ? d.ult : 0;
        this.ult = Math.max(0, Math.min(1, v));
        this.ultKill = Math.min(ULT_KILL_CAP, this.ult);
    }

    // =====================================================================
    // Tuyệt Kỹ
    // =====================================================================
    get hasUlt(): boolean { return false; }
    /** dữ liệu Tuyệt Kỹ cho Luyện Công Trường, null = không có */
    readonly ultPreview: UltPreviewInfo | null = null;
    /** hệ tầng riêng hiện trong tab Luyện Công Trường; null nếu nhân vật chưa có */
    readonly tierTrack: TierTrack | null = null;
    /** đang thi triển: Game đứng yên nhân vật, hoãn lên cấp và bảng thông báo */
    get casting(): boolean { return false; }
    /** màu thanh nộ và quả cầu trên nút */
    get ultColor(): Color { return WHITE; }
    /** giây hồi đầy khi không diệt quái */
    ultCooldown(): number { return 80; }
    /** hệ số nộ nhận được khi diệt quái */
    ultKillMult(): number { return 1; }
    /** nhịp thời gian thế giới lúc thi triển */
    ultTimeScale(): number { return 1; }
    protected beginUlt(): void { }
    /** dt = giây thật */
    updateUlt(_dt: number): void { }
    /** dừng ngay, dọn node; gọi được cả khi không thi triển */
    stopUlt(): void { }

    // ---- Luyện Công Trường: diễn Tuyệt Kỹ thật trên sân tập ----
    /** đặt tầng ảnh hưởng tới Tuyệt Kỹ, 0..5 */
    setPreviewTier(t: number): void { this.tier = t; }
    /** thi triển ngay, không cần thanh nộ đầy */
    previewCast(): void {
        this.ult = 1;
        this.castUlt();
    }
    /** dừng mọi hiệu ứng Tuyệt Kỹ còn lại để diễn vòng mới */
    resetPreview(): void { this.stopUlt(); }

    // ---- cảnh Tuyệt Kỹ dùng chung: trời tối, khung điện ảnh, tên chiêu ----
    private playerLayerIdx = 0;
    private cineTmp = new Color();

    /** tiếng mở cảnh Tuyệt Kỹ, nhân vật có tiếng riêng thì để rỗng */
    protected readonly cineSfx: string = 'breakthrough';

    /** dựng lớp tối dưới HUD và chữ tên chiêu, chữ ẩn chờ lớp con bật; quay nhân vật ra màn hình */
    protected openCine(name: string, titleP: number, titlePC: number, subText: string, subCol: Color, subP = 14, subPC = 19, gapP = 32, gapPC = 48): UltCine {
        const G = this.g, P = G.portrait;
        const g = mkGfx('UltCinematic', G.hud);
        g.node.setSiblingIndex(0); // dưới lớp chớp màn hình và chữ HUD
        const ty = G.h * (P ? 0.2 : 0.22);
        const title = mkLabel(G.hud, name, P ? titleP : titlePC, ULT_GOLD, 0, ty, { bold: true, outline: true, width: P ? G.w - 30 : 0 });
        const sub = mkLabel(G.hud, subText, P ? subP : subPC, subCol, 0, ty - (P ? gapP : gapPC), { outline: true });
        title.node.active = sub.node.active = false;
        this.playerLayerIdx = G.playerLayer.getSiblingIndex();
        G.playerDir = 0;
        G.clearForCinematic();
        if (this.cineSfx) Audio.play(this.cineSfx);
        return { t: 0, g, title, sub };
    }

    /** trời tối sầm nhưng chừa vùng sáng quanh nhân vật, vòng đen dày dần ra ngoài */
    protected cineDark(g: Graphics, k: number, dark: Color) {
        const G = this.g, z = G.zoom, sc = G.playerNode.scale.x, cy = ((8 + (G.avatar ? G.avatar.lift : 0)) * sc + 24 * (sc - 1)) * z;
        const R = Math.hypot(G.w, G.h) / 2 + 60, r0 = 105 * z * sc, N = 12, step = (R - r0) / N;
        for (let i = 0; i < N; i++) {
            g.lineWidth = step + 1;
            g.strokeColor = G.fx.col(dark, 170 * k * Math.min(1, (i + 1) / 5));
            g.circle(0, cy, r0 + step * (i + 0.5));
            g.stroke();
        }
    }

    /** hai dải đen điện ảnh trên dưới */
    protected cineBars(g: Graphics, T: number, outK: number) {
        const w = this.g.w, h = this.g.h, k = T / 0.35 >= 1 ? 1 : T / 0.35;
        const bar = h * (this.g.portrait ? 0.06 : 0.09) * k * k * (3 - 2 * k) * outK;
        g.fillColor = rgba(0, 0, 0, 255);
        g.rect(-w / 2, h / 2 - bar, w, bar); g.fill();
        g.rect(-w / 2, -h / 2, w, bar); g.fill();
    }

    /** chữ tên chiêu: cỡ s, độ đậm a */
    protected cineTitle(U: UltCine, s: number, a: number, subCol: Color) {
        U.title.node.setScale(s, s, 1);
        this.cineTmp.set(ULT_GOLD.r, ULT_GOLD.g, ULT_GOLD.b, a);
        U.title.color = this.cineTmp;
        this.cineTmp.set(subCol.r, subCol.g, subCol.b, a);
        U.sub.color = this.cineTmp;
    }

    /** dọn cảnh, trả nhân vật về lớp cũ, bất tử thêm chốc lát vừa đáp đất */
    protected closeCine(U: UltCine) {
        const G = this.g;
        U.g.node.destroy();
        U.title.node.destroy();
        U.sub.node.destroy();
        if (G.avatar) G.avatar.lift = 0;
        G.playerNode.setScale(1, 1, 1);
        G.playerLayer.setSiblingIndex(this.playerLayerIdx);
        G.iframe = Math.max(G.iframe, 0.8);
    }

    /** thanh Tuyệt Kỹ 0..1 */
    protected ult = 0;
    /** phần thanh do diệt quái góp trong lượt này, chặn ở ULT_KILL_CAP */
    private ultKill = 0;
    private ultBtn: Node | null = null;
    private ultG: Graphics | null = null;
    private ultHint: Label | null = null;
    private ultReadyT = 0;
    private ultPulseT = 0;
    /** luồng linh khí bay vào nút: [góc, khoảng cách, tốc độ, màu] trong toạ độ nút */
    private ultMotes: number[] = [];

    castUlt() {
        const g = this.g;
        if (!this.hasUlt || g.state !== 'play' || g.dying || this.casting) return;
        if (this.ult < 1) {
            g.floatText(g.px, g.py + 60, 'Tuyệt Kỹ chưa đầy, ' + Math.floor(this.ult * 100) + '%', rgba(200, 210, 225), 16);
            return;
        }
        this.ult = 0;
        this.ultKill = 0;
        this.beginUlt();
    }

    protected fillUlt(v: number) {
        if (!this.hasUlt || this.casting || this.ult >= 1 || this.g.dying) return;
        this.ult = Math.min(1, this.ult + v);
        if (this.ult >= 1) this.ultReady();
    }

    /** v là lượng nộ gốc của một lần diệt quái; diệt nhanh chỉ chạm trần sớm hơn, không vượt ULT_KILL_CAP */
    protected gainUlt(v: number) {
        if (!this.hasUlt || this.casting || this.ult >= 1 || this.g.dying) return;
        const add = Math.min(v * this.ultKillMult(), ULT_KILL_CAP - this.ultKill);
        if (add <= 0) return;
        this.ult = Math.min(1, this.ult + add);
        this.ultKill = Math.min(ULT_KILL_CAP, this.ultKill + add);
        this.ultPulseT = 0.4; // nút lóe sáng và hút các luồng linh khí về tâm
        const P = this.g.portrait, n = P ? 6 : 8, R = P ? 38 : 44;
        if (this.ultMotes.length < 480) for (let i = 0; i < n; i++) this.ultMotes.push(Math.random() * TAU, R + 40 + Math.random() * 60, 60 + Math.random() * 60, i % 3);
        if (this.ult >= 1) this.ultReady();
    }

    private ultReady() {
        if (this.ult < 1) return;
        const g = this.g;
        this.ult = 1;
        this.ultReadyT = 0;
        Audio.play('magnet');
        g.floatText(g.px, g.py + 70, 'TUYỆT KỸ SẴN SÀNG' + (g.portrait ? '' : ', nhấn Space'), ULT_GOLD, 22);
        g.firstTip('ult', 'TUYỆT KỸ ĐÃ ĐẦY', g.portrait ? 'Chạm nút tròn đang sáng để tung chiêu' : 'Nhấn Space hoặc bấm nút tròn đang sáng');
    }

    /** nút tròn Tuyệt Kỹ góc dưới phải: vòng ngoài là thanh nộ, đầy thì phát sáng */
    buildUltButton() {
        if (!this.hasUlt) return;
        const G = this.g, P = G.portrait, w = G.w, h = G.h;
        const R = P ? 38 : 44;
        const n = mkNode('UltBtn', G.hud, P ? w / 2 - 58 : w / 2 - 70, P ? -h / 2 + 170 : -h / 2 + 140, R * 2 + 8, R * 2 + 8);
        this.ultBtn = n;
        this.ultG = mkGfx('Ring', n);
        if (Sprites.has('fx_runes_0')) Sprites.make(n, 'fx_runes_0', R * 1.4, R * 1.4);
        this.ultHint = mkLabel(n, P ? 'TUYỆT KỸ' : 'SPACE', P ? 11 : 13, WHITE, 0, -R - 12, { bold: true, outline: true });
        n.on(Node.EventType.TOUCH_START, (e: EventTouch) => { e.propagationStopped = true; this.castUlt(); }, this);
    }

    drawUltButton(dt: number) {
        const g = this.ultG;
        if (!g || !this.ultBtn) return;
        const G = this.g, P = G.portrait, R = P ? 38 : 44, full = this.ult >= 1, COL = this.ultColor;
        this.ultBtn.active = G.state === 'play' || G.state === 'pause';
        g.clear();
        g.fillColor = rgba(15, 20, 32, full ? 235 : 190);
        g.circle(0, 0, R); g.fill();
        // vòng ngoài: tiến độ, quét từ đỉnh theo chiều kim đồng hồ
        g.lineWidth = 5;
        g.strokeColor = rgba(255, 255, 255, 40);
        g.circle(0, 0, R); g.stroke();
        if (this.ult > 0) {
            g.strokeColor = full ? WHITE : COL;
            arcPath(g, 0, 0, R, Math.PI / 2, Math.PI / 2 - this.ult * Math.PI * 2, 40);
            g.stroke();
        }
        // khí cầu giữa nút: lớn dần theo thanh nộ, lóe lên mỗi lần nạp
        const T = G.time, pulse = this.ultPulseT / 0.4;
        this.ultPulseT = Math.max(0, this.ultPulseT - dt);
        if (full) this.ultReadyT += dt;
        const br = R * (0.12 + 0.5 * this.ult) * (1 + 0.15 * pulse) + (full ? Math.sin(this.ultReadyT * 6) * 2 : Math.sin(T * 8) * 0.8);
        if (this.ult > 0) {
            for (let i = 3; i >= 1; i--) {
                g.fillColor = G.fx.col(i > 1 ? ORB_BLUE : COL, (i === 3 ? 45 : 90) * (0.7 + 0.3 * pulse) + (full ? 30 : 0));
                g.circle(0, 0, br * (0.7 + i * 0.3)); g.fill();
            }
            g.fillColor = G.fx.col(WHITE, 220 + 35 * pulse);
            g.circle(0, 0, br * 0.65); g.fill();
        }
        // luồng linh khí: từ xa xoáy vào tâm, nhanh dần; đầy thì vẫn tụ về liên tục
        const M = this.ultMotes;
        if (full && Math.random() < dt * 10) M.push(Math.random() * TAU, R + 40 + Math.random() * 50, 50, Math.floor(Math.random() * 3));
        const cols = [COL, ORB_BLUE, WHITE];
        g.lineWidth = 2;
        for (let i = 0; i < M.length;) {
            M[i + 2] += 500 * dt;
            M[i + 1] -= M[i + 2] * dt;
            M[i] += dt * 2.5 * (40 / Math.max(15, M[i + 1])); // gần tâm thì xoáy nhanh hơn
            const d = M[i + 1];
            if (d <= br * 0.6) { M.splice(i, 4); continue; }
            const ca = Math.cos(M[i]), sa = Math.sin(M[i]), tail = Math.min(18, M[i + 2] * 0.04);
            const c = cols[M[i + 3]], a = 255 * Math.min(1, (R + 100 - d) / 30); // hiện dần khi mới sinh
            g.strokeColor = G.fx.col(c, a * 0.7);
            g.moveTo(ca * d, sa * d); g.lineTo(ca * (d + tail), sa * (d + tail)); g.stroke();
            g.fillColor = G.fx.col(c, a);
            g.circle(ca * d, sa * d, 2); g.fill();
            i += 4;
        }
        if (full) {
            const k = 0.5 + 0.5 * Math.sin(this.ultReadyT * 6);
            g.lineWidth = 3;
            g.strokeColor = G.fx.col(COL, 90 + 120 * k);
            g.circle(0, 0, R + 6 + 3 * k); g.stroke();
        }
        if (this.ultHint) {
            if (full) setText(this.ultHint, P ? 'TUYỆT KỸ' : 'SPACE');
            else setText(this.ultHint, Math.floor(this.ult * 100) + '%');
            this.ultHint.color = full ? ULT_GOLD : rgba(200, 210, 225);
        }
    }
}
