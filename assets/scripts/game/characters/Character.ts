import { Node, Graphics, Color, Label, EventTouch } from 'cc';
import { TAU, mkNode, mkGfx, mkLabel, rgba, setText, arcPath, WHITE } from '../../core/UI';
import { Audio } from '../../core/Audio';
import { Sprites } from '../Sprites';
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

export type WeaponKind = 'sword' | 'talisman';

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
    protected g: CharHost = null as any;

    attach(g: CharHost) { this.g = g; }

    // ---------------- chỉ số & chiến đấu ----------------
    /** chỉnh chỉ số gốc, gọi trước khi cộng bị động */
    modifyStats(_s: PlayerStats): void { }
    /** hệ số nhân mọi sát thương người chơi gây ra */
    damageMult(): number { return 1; }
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
    }
    /** dựng nhãn riêng trên HUD; L, T là mép trái, mép trên màn hình */
    buildHud(_L: number, _T: number): void { }
    /** cập nhật nhãn HUD riêng, gọi cùng nhịp với HUD chung */
    updateHud(): void { }

    // ---------------- bảng thông báo riêng ----------------
    storyText(): HeroStory | null { return null; }
    /** chiều cao khung xem trước trong bảng thông báo, 0 = không có */
    storyPreviewHeight(_portrait: boolean): number { return 0; }
    makeStoryPreview(_box: Node, _w: number, _h: number): StoryPreview | null { return null; }

    // ---------------- lưu ván ----------------
    /** các field gộp thẳng vào bản lưu ván, giữ tên cũ để save cũ vẫn nạp được */
    saveState(): { [k: string]: number } {
        return this.hasUlt ? { ult: Math.round(this.ult * 1000) / 1000 } : {};
    }
    restoreState(d: any): void {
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
    setPreviewTier(_t: number): void { }
    /** thi triển ngay, không cần thanh nộ đầy */
    previewCast(): void {
        this.ult = 1;
        this.castUlt();
    }
    /** dừng mọi hiệu ứng Tuyệt Kỹ còn lại để diễn vòng mới */
    resetPreview(): void { this.stopUlt(); }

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
