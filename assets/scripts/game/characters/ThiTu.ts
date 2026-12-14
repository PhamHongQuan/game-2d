import { Color, Graphics, Node, Sprite } from 'cc';
import { hex, mkGfx, mkNode, TAU, WHITE, rgba } from '../../core/UI';
import { Sprites } from '../Sprites';
import { Audio } from '../../core/Audio';
import { BALANCE } from '../../data/Balance';
import { THI_REALMS } from '../../data/Realms';
import type { Enemy, PlayerStats } from '../Types';
import { THI, THI_GREEN, THI_DARK, COFFIN, THI_BINH, drawThiBinh, THI_BELL, drawHandBell, drawChime, thiBodies, thiReset, thiOnKill, thiRaise, thiSave, thiLoad } from '../Skills';
import { Character, HeroStory, StoryPreview, previewBase, previewFoes, CUT_T } from './Character';
import type { CharHost, TierTrack, TierStyle, UltPreviewInfo, UltCine } from './Character';

const SOFT = new Color(190, 240, 230, 255);

const TD_AT = [40, 140, 320, 560, 860];
const TD_NAMES = ['Hành Thi', 'Thiết Thi', 'Phi Thi', 'Dạ Xoa', 'Kim Thân Thi'];
const TD_DESC = [
    'Tối đa 6 thi binh.',
    'Tối đa 8 thi binh, thi binh +30% máu.',
    'Tối đa 10 thi binh, thi binh nhảy vồ quái ở xa.',
    'Tối đa 12 thi binh, thi binh +25% sát thương.',
    'Tinh anh hoặc Yêu Vương chết thì đứng dậy thành Kim Thân Thi, to và không rã.',
];
const CAPS = [4, 6, 8, 10, 12, 12];
const DARK = hex('#0e140c');
const WOOD = hex('#4a3020');
const PAPER = hex('#e8c860');

/** Bách Quan Khai: chen hình, lắc chuông vẽ trận, quan tài rơi, bật nắp, thả thi binh tạm thời rồi khép cảnh */
const INTRO_LEN = 0.7;
const ULT_INTRO = CUT_T + INTRO_LEN;
const ULT_DROP = ULT_INTRO + 0.45;
const ULT_OPEN = ULT_INTRO + 0.95;
const ULT_END = ULT_INTRO + 1.8;
const ULT_R = 150;
/** trận dưới đất và lửa ma đánh dấu chỗ quan tài cắm; chưa có hình thì vẽ bằng code */
const TRAN = 'skill_thi_tran';
const LAN_HOA = 'skill_lan_hoa';

interface Coffin { node: Node; x: number; y: number; a: number; gold: boolean; flame: Sprite | null; }
interface UltCast extends UltCine {
    coffins: Coffin[]; opened: boolean; landed: boolean; rang: boolean;
    /** chỗ đứng lúc tung chiêu: trận và chuông bám theo đây */
    ox: number; oy: number;
    /** trận dưới đất: nút cha nén dọc thành mặt phẳng đất, bên trong là hình hoặc nét vẽ code */
    tran: Node; tranSpr: Sprite | null; tranG: Graphics;
    /** chuông, sóng chuông, lửa ma vẽ code */
    mo: Graphics; bell: Sprite | null;
}
const tc = new Color();
const ca = (c: Color, a: number) => tc.set(c.r, c.g, c.b, Math.max(0, Math.min(255, Math.round(a))));

/** cung tròn bán kính r từ góc a0, quét da radian */
function arcPath(g: Graphics, r: number, a0: number, da: number) {
    const n = Math.max(2, Math.ceil(Math.abs(da) / 0.12));
    for (let i = 0; i <= n; i++) {
        const a = a0 + da * i / n;
        if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
}

const ease01 = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/** Thi tu Luyện Thi Tông: quái chết đứng dậy theo mình, đội xác chặn đường và cắn thay. */
export class ThiTu extends Character {
    readonly ultPreview: UltPreviewInfo = {
        def: {
            id: 'ult_bach_quan', name: 'Bách Quan Khai', short: 'BQ', kind: 'active', maxLevel: 6, color: '#5ef0d0', chars: ['thi_tu'],
            desc: [
                'Tuyệt Kỹ của Thi Tu. 12 quan tài cắm xuống quanh người, mỗi cái thả ra 1 thi binh tạm thời đứng 8 giây. Thi binh cũ hồi đầy máu. Hết giờ thi binh tạm thời cùng nổ.',
                'Tầng 1 Hành Thi: thi binh tạm thời đứng 10 giây.',
                'Tầng 2 Thiết Thi: thêm 4 quan tài.',
                'Tầng 3 Phi Thi: thi binh tạm thời nhảy vồ quái ở xa.',
                'Tầng 4 Dạ Xoa: nổ mạnh hơn 50%.',
                'Tầng 5 Kim Thân Thi: một quan tài vàng thả ra Kim Thân Thi.',
            ],
        },
        loop: 6,
    };

    readonly tierTrack: TierTrack = {
        label: 'Thi Đạo',
        tiers: TD_NAMES.map((name, i) => ({ name, desc: TD_DESC[i] })),
    };

    readonly id = 'thi_tu';
    readonly name = 'Âm Cửu U';
    readonly title = 'Thi tu Luyện Thi Tông';
    readonly desc = 'Nữ đạo sĩ đeo quan tài. Quất dây mực vào quái, quái chết thì đứng dậy theo mình.';
    readonly build = 'Lối chơi: quất dây mực dựng thi binh, để đội xác chắn đường, cho xác yếu tự nổ';
    readonly price = 0;
    readonly available = true;
    readonly robe = '#3c4a36';
    readonly robe2 = '#1e2a20';
    readonly hair = '#c8c8b0';
    readonly accent = '#e8c860';
    readonly weapon = 'talisman';
    readonly base: PlayerStats = { maxHp: 100, speed: 178, armor: 1, dmgMult: 1, cdMult: 1, areaMult: 1, xpMult: 1, regen: 0.2, pickup: 70, crit: 0.05, projBonus: 0 };
    readonly bars = [55, 45, 60, 90].map(v => v / 100); // tổng 250 điểm, bằng các nhân vật khác
    readonly startSkills = ['cau_thi_tuyen'];
    readonly basicName = 'Câu Thi Tuyến';
    readonly skillName = 'Khởi Thi';
    readonly realms = THI_REALMS;

    protected readonly tierStyle: TierStyle = { at: TD_AT, col: THI_GREEN, edge: hex('#e8c860'), soft: SOFT, none: 'Thi Đạo', saveKey: 'thiDao' };

    protected readonly cineSfx = '';

    private cast: UltCast | null = null;

    get hasUlt() { return true; }
    get casting() { return this.cast !== null; }
    get ultColor() { return THI_GREEN; }
    ultCooldown(): number { return 80; }

    hurtMult(): number {
        const cap = this.g.stats.thiGuard || 0;
        if (!cap) return 1;
        let n = 0;
        for (const b of thiBodies) if (!b.decoy && b.hp > 0) n++;
        return 1 - Math.min(cap, 0.01 * n);
    }

    attach(g: CharHost) {
        super.attach(g);
        thiReset();
    }

    saveState(): { [k: string]: number | object } {
        return { ...super.saveState(), thi: thiSave() };
    }

    restoreState(d: { [k: string]: unknown }): void {
        super.restoreState(d);
        thiReset();
        thiLoad(this.g, d.thi);
    }

    onEnemyKilled(e: Enemy) {
        if (this.g && this.g.dying) return;
        super.onEnemyKilled(e);
        thiOnKill(this.g, e, this.tier >= 5);
    }

    update(dt: number) {
        super.update(dt);
        const t = this.tier;
        THI.cap = CAPS[t];
        THI.hpMul = t >= 2 ? 1.3 : 1;
        THI.biteMul = this.g.stats.dmgMult * (t >= 4 ? 1.25 : 1);
        THI.leap = t >= 3;
        if (THI.iframe > 0) { this.g.iframe = Math.max(this.g.iframe, THI.iframe); THI.iframe = 0; }
        if (THI.raised > 0) {
            const n = THI.raised;
            THI.raised = 0;
            if (this.tierStyle) this.addTierPts(n);
        }
    }

    storyText(): HeroStory {
        if (this.tier <= 0) {
            return {
                title: 'THI ĐẠO', color: THI_GREEN, btn: 'Tiếp tục tu luyện',
                lines: ['Dựng thi binh để ngộ Thi Đạo. Mỗi tầng đội xác đông hơn, mạnh hơn.'],
            };
        }
        return super.storyText()!;
    }

    makeStoryPreview(box: Node, w: number, h: number): StoryPreview {
        return new ThiPreview(box, this.tier, this.g.realm, w, h);
    }

    protected tierNeed(nxt: number): string {
        return 'Đã dựng ' + this.tierPts + ' thi binh. Dựng đủ ' + nxt;
    }

    protected tierStats(): string[] {
        let n = 0;
        for (const b of thiBodies) if (!b.decoy && !b.gold && !b.temp) n++;
        return ['• Thi binh ' + n + '/' + THI.cap];
    }

    // =====================================================================
    // Tuyệt Kỹ: Bách Quan Khai
    // =====================================================================
    ultTimeScale(): number { return !this.cast ? 1 : this.cast.t < CUT_T ? 0.08 : this.cast.t < ULT_OPEN + 0.2 ? 0.3 : 1; }

    protected beginUlt() {
        const G = this.g, t = this.tier, n = t >= 2 ? 16 : 12, ox = G.px, oy = G.py;
        const coffins: Coffin[] = [];
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU, x = ox + Math.cos(a) * ULT_R, y = oy + Math.sin(a) * ULT_R * 0.75;
            const node = mkNode('Quan', G.projLayer, x, y + 400);
            if (Sprites.has(COFFIN)) Sprites.make(node, COFFIN, 48, 64, 0, 8).color = t >= 5 && i === 0 ? PAPER : WHITE;
            else drawCoffin(mkGfx('G', node), t >= 5 && i === 0);
            node.active = false; // mở màn xong mới rơi
            coffins.push({ node, x, y, a, gold: t >= 5 && i === 0, flame: null });
        }
        const tran = mkNode('BachQuanTran', G.underLayer, ox, oy);
        tran.setScale(1, 0.75, 1);
        const D = ULT_R * 2 + 60;
        const tranSpr = Sprites.has(TRAN) ? Sprites.make(tran, TRAN, D, D) : null;
        const tranG = mkGfx('TranCode', tran);
        const mo = mkGfx('MoMan', G.projLayer);
        const bell = Sprites.has(THI_BELL) ? Sprites.make(G.projLayer, THI_BELL, 44, 44, ox, oy + 72) : null;
        if (bell) bell.node.active = false;
        this.cast = {
            ...this.openCine('BÁCH QUAN KHAI', 26, 48, 'Tuyệt kỹ của Thi Tu · Tầng ' + t, SOFT),
            coffins, opened: false, landed: false, rang: false, ox, oy, tran, tranSpr, tranG, mo, bell,
        };
        this.cutIn(this.cast, THI_GREEN, 'thi_ult_cutin');
    }

    updateUlt(dt: number) {
        const U = this.cast;
        if (!U) return;
        const G = this.g;
        U.t += dt;
        const T = U.t;
        G.iframe = Math.max(G.iframe, 0.6);
        if (G.avatar) G.avatar.act(T < ULT_OPEN ? 'raise' : 'cast', 0.1);
        const outK = T > ULT_END - 0.5 ? Math.max(0, (ULT_END - T) / 0.5) : 1;
        this.drawIntro(U, T - CUT_T, outK);
        for (let i = 0; i < U.coffins.length; i++) {
            const c = U.coffins[i], k = ease01((T - ULT_INTRO - i * 0.015) / (ULT_DROP - ULT_INTRO));
            if (!c.node.isValid) continue;
            c.node.active = T >= ULT_INTRO;
            c.node.setPosition(c.x, c.y + 400 * (1 - k));
        }
        if (!U.landed && T >= ULT_DROP) {
            U.landed = true;
            G.shake(12);
            G.fx.ring(G.px, G.py, 20, ULT_R + 40, THI_GREEN, 0.4, 6, true);
            for (const c of U.coffins) G.fx.burst(c.x, c.y, WOOD, 6, 120, 3, 0.4);
            Audio.play('thi_ult_roi');
        }
        if (!U.opened && T >= ULT_OPEN) { U.opened = true; this.ultOpen(U); }
        if (T >= CUT_T) U.title.node.active = U.sub.node.active = true;
        this.drawCinematic(U);
        if (T >= ULT_END) this.stopUlt();
    }

    private ultOpen(U: UltCast) {
        const G = this.g, t = this.tier;
        const life = t >= 1 ? 10 : 8, boom = this.ultDmg() * (t >= 4 ? 1.5 : 1);
        const frames: string[] = [];
        for (const b of thiBodies) {
            if (b.decoy) continue;
            b.hp = b.maxHp;
            if (b.frame) frames.push(b.frame);
        }
        // SpriteFrame trong atlas không mang tên: lấy tên hình từ def của quái, không có quái nào thì dựng Cương Thi
        for (const e of G.enemies) {
            const f = e.def && e.def.sprite;
            if (frames.length < 6 && e.alive && !e.boss && f) frames.push(Sprites.has(f) ? f : f + '_d0');
        }
        if (!frames.length) frames.push(Sprites.has('mon_thi') ? 'mon_thi' : 'mon_thi_d0');
        for (let i = 0; i < U.coffins.length; i++) {
            const c = U.coffins[i], frame = frames[i % frames.length];
            const b = c.gold ? thiRaise(G, c.x, c.y - 20, frame, 300, 110, { gold: true, temp: life })
                : thiRaise(G, c.x, c.y - 20, frame, 160, 60, { temp: life });
            if (!c.gold) b.boom = boom;
            G.fx.pillar(c.x, c.y, 90, 20, THI_GREEN, 0.4);
            G.fx.burst(c.x, c.y, THI_DARK, 8, 140, 3, 0.4);
        }
        G.screenFlash(0.25, 140, 200, 120);
        G.shake(8);
        Audio.play('thi_ult_mo');
    }

    /**
     * Mở màn sau màn chen hình, T tính từ lúc đó, theo giờ thật vì thế giới đang chạy chậm:
     * lắc chuông trên đầu, ba tiếng ngân; trận dây mực tự vẽ quanh người, quét tới đâu lửa ma bừng lên ở chỗ quan tài sẽ cắm tới đó.
     * Trận nằm lại dưới đất tới hết chiêu.
     */
    private drawIntro(U: UltCast, T: number, outK: number) {
        const g = U.mo, tg = U.tranG, start = -Math.PI / 2;
        g.clear(); tg.clear();
        if (U.tranSpr) U.tranSpr.color = ca(WHITE, 0);
        if (T < 0) return;
        if (!U.rang) {
            U.rang = true;
            if (U.bell) U.bell.node.active = true;
            Audio.play('thi_linh');
        }
        const sweep = Math.min(1, T / (INTRO_LEN * 0.85));
        // trận dưới đất
        const ta = Math.min(1, T / 0.25) * outK;
        if (U.tranSpr) {
            const s = 0.7 + 0.3 * ease01(T / INTRO_LEN);
            U.tranSpr.node.setScale(s, s, 1);
            U.tranSpr.node.angle = T * 25;
            U.tranSpr.color = ca(WHITE, 235 * ta);
        } else {
            tg.lineWidth = 10;
            tg.strokeColor = ca(THI_GREEN, 70 * ta);
            arcPath(tg, ULT_R, start, sweep * TAU); tg.stroke();
            tg.lineWidth = 3;
            tg.strokeColor = ca(INK, 235 * ta);
            arcPath(tg, ULT_R, start, sweep * TAU); tg.stroke();
            tg.lineWidth = 2;
            tg.strokeColor = ca(PAPER, 200 * ta);
            arcPath(tg, ULT_R * 0.62, start + T * 2, -sweep * TAU); tg.stroke();
        }
        // lửa ma ở chỗ quan tài sẽ cắm, tắt khi quan tài chạm đất
        const lanSpr = Sprites.has(LAN_HOA);
        for (const c of U.coffins) {
            const rel = ((c.a - start) % TAU + TAU) % TAU, lit = sweep * TAU >= rel && T < ULT_DROP - CUT_T;
            if (!lit) { if (c.flame && c.flame.isValid) c.flame.node.active = false; continue; }
            const fl = Math.sin(T * 19 + c.a * 5), fa = 220 * Math.min(1, (sweep * TAU - rel) / 0.6 + 0.3);
            if (lanSpr) {
                if (!c.flame) c.flame = Sprites.make(this.g.projLayer, LAN_HOA, 36, 36, c.x, c.y + 14);
                c.flame.node.active = true;
                c.flame.node.setPosition(c.x + fl, c.y + 14 + 2 * Math.sin(T * 7 + c.a));
                c.flame.node.angle = fl * 6;
                c.flame.color = ca(WHITE, fa);
                continue;
            }
            g.fillColor = ca(THI_GREEN, fa * 0.5);
            g.ellipse(c.x, c.y, 14, 5); g.fill();
            g.fillColor = ca(THI_GREEN, fa);
            g.moveTo(c.x - 6, c.y); g.lineTo(c.x + 6, c.y); g.lineTo(c.x + fl * 2, c.y + 18 + 5 * Math.sin(T * 17 + c.a * 3)); g.close(); g.fill();
            g.fillColor = ca(WHITE, fa);
            g.moveTo(c.x - 2.5, c.y + 1); g.lineTo(c.x + 2.5, c.y + 1); g.lineTo(c.x + fl, c.y + 9); g.close(); g.fill();
        }
        // chuông lắc trên đầu và ba tiếng ngân
        const bx = U.ox, by = U.oy + 72, life = INTRO_LEN + 0.3;
        if (T < life) {
            const sw = Math.sin(T * 26) * 0.35 * (1 - T / life), ba = T < INTRO_LEN ? 255 : 255 * (1 - (T - INTRO_LEN) / 0.3);
            if (U.bell) {
                U.bell.node.angle = sw * 57.3;
                U.bell.color = ca(WHITE, ba);
            } else drawHandBell(g, bx, by, sw, ba, Math.sin(T * 40));
        } else if (U.bell) U.bell.node.active = false;
        if (T < 0.9) drawChime(g, bx, by, T);
    }

    private drawCinematic(U: UltCast) {
        const g = U.g, T = U.t;
        g.clear();
        const outK = T > ULT_END - 0.5 ? Math.max(0, (ULT_END - T) / 0.5) : 1;
        this.cineDark(g, Math.min(1, T / 0.4) * outK, DARK);
        this.cineBars(g, T, outK);
        if (U.title.node.active) this.cineTitle(U, 1, 255 * outK, SOFT);
        this.drawCutIn(U, T, DARK, THI_GREEN);
    }

    private ultDmg(): number {
        const B = BALANCE, t = this.g.time;
        return 40 * (1 + t / 60 * B.hpPerMin + Math.pow(t / B.hpQuadDiv, 2) * B.hpQuadMul);
    }

    stopUlt() {
        const U = this.cast;
        if (!U) return;
        for (const c of U.coffins) {
            if (!c.node.isValid) continue;
            this.g.fx.burst(c.x, c.y, WOOD, 6, 100, 3, 0.4);
            c.node.destroy();
        }
        for (const c of U.coffins) if (c.flame && c.flame.isValid) c.flame.node.destroy();
        if (U.tran.isValid) U.tran.destroy();
        if (U.mo.isValid) U.mo.node.destroy();
        if (U.bell && U.bell.isValid) U.bell.node.destroy();
        this.closeCine(U);
        this.cast = null;
    }

    /** Luyện Công Trường: dọn thi binh tạm thời của vòng diễn trước */
    resetPreview() {
        super.resetPreview();
        for (const b of thiBodies) if (b.temp) { b.boom = 0; b.hp = 0; }
    }
}

function drawCoffin(g: Graphics, gold: boolean) {
    g.fillColor = new Color(0, 0, 0, 70);
    g.ellipse(0, -26, 20, 6); g.fill();
    g.fillColor = gold ? PAPER : WOOD;
    g.moveTo(-12, -26); g.lineTo(12, -26); g.lineTo(16, 14); g.lineTo(0, 24); g.lineTo(-16, 14); g.close(); g.fill();
    g.strokeColor = new Color(20, 12, 8, 255);
    g.lineWidth = 2;
    g.moveTo(-12, -26); g.lineTo(12, -26); g.lineTo(16, 14); g.lineTo(0, 24); g.lineTo(-16, 14); g.close(); g.stroke();
    // dây mực quấn chéo thân quan tài
    g.strokeColor = gold ? WOOD : new Color(26, 26, 26, 255);
    g.lineWidth = 2;
    g.moveTo(-14, -6); g.lineTo(14, 2); g.moveTo(-14, 6); g.lineTo(14, -10); g.stroke();
}

/** màu thi binh theo tầng: Hành Thi xám lam, Thiết Thi ánh thép, Dạ Xoa ngả tím */
const TIER_TINT = [new Color(165, 215, 215, 255), new Color(165, 215, 215, 255), new Color(170, 190, 215, 255),
    new Color(170, 190, 215, 255), new Color(190, 170, 230, 255), new Color(170, 190, 215, 255)];
const INK = hex('#1a1a1a');

/**
 * Khung hoạt ảnh tab Thi Đạo: quất dây mực hạ 3 con sói, sói đứng dậy thành thi binh,
 * rồi cả đội lao vào đợt sói mới. Tầng 3 trở lên thi binh nhảy vồ, tầng 5 con giữa thành Kim Thân Thi.
 */
class ThiPreview implements StoryPreview {
    private T = 0;
    private readonly player: Sprite;
    private readonly idle: string;
    private readonly atk: string;
    private readonly px: number;
    private readonly y0 = -10;
    private ex: number[] = [];
    private foes: Sprite[] = [];
    /** thi binh: hình thi_binh, chưa có trong atlas thì vẽ bằng code mỗi khung theo độ đục */
    private mins: { node: Node; spr: Sprite | null; gfx: Graphics | null }[] = [];
    private g: Graphics;
    private c = new Color();

    constructor(parent: Node, private tier: number, realm: number, w: number, h: number) {
        const b = previewBase(parent, 'thi_tu', realm, w, h, rgba(8, 18, 20, 235), THI_GREEN);
        this.px = b.px; this.idle = b.idle; this.atk = b.atk;
        this.g = mkGfx('ThiFx', parent);
        this.player = Sprites.make(parent, this.idle, 64, 64, this.px, this.y0);
        const x0 = this.px + Math.max(110, w * 0.2);
        previewFoes(parent, x0, Math.min(w / 2 - 50 - x0, 170), this.y0 - 4, this.ex, this.foes);
        for (let i = 0; i < 3; i++) {
            const node = mkNode('ThiBinh', parent);
            const spr = Sprites.has(THI_BINH) ? Sprites.make(node, THI_BINH, 56, 56, 0, 0) : null;
            node.active = false;
            this.mins.push({ node, spr, gfx: spr ? null : mkGfx('Body', node) });
        }
    }

    update(dt: number) {
        if (!this.player.isValid) return;
        this.T = (this.T + dt) % 5.2;
        const T = this.T, g = this.g, gold = this.tier >= 5, leap = this.tier >= 3;
        g.clear();
        Sprites.setPose(this.player, (T < 2.4 && T % 0.8 < 0.2) ? this.atk : this.idle, this.idle, this.y0);
        for (let i = 0; i < 3; i++) {
            const f = this.foes[i], m = this.mins[i], hit = i * 0.8, ex = this.ex[i];
            const big = gold && i === 1, ms = big ? 1.35 : 1;
            // 1. dây mực quất tới
            if (T >= hit && T < hit + 0.25) {
                const k = Math.min(1, (T - hit) / 0.12), x1 = this.px + 20 + (ex - this.px - 20) * k;
                g.strokeColor = this.col(THI_GREEN, 110); g.lineWidth = 7;
                g.moveTo(this.px + 20, this.y0 + 6); g.quadraticCurveTo((this.px + x1) / 2, this.y0 + 22, x1, this.y0 + 4); g.stroke();
                g.strokeColor = this.col(INK, 250); g.lineWidth = 3;
                g.moveTo(this.px + 20, this.y0 + 6); g.quadraticCurveTo((this.px + x1) / 2, this.y0 + 22, x1, this.y0 + 4); g.stroke();
            }
            // 2. sói ngã, 3. đứng dậy thành thi binh tại chỗ, 4. về đứng cạnh người, 5. đợt sói mới, thi binh lao lên
            const fall = Math.max(0, Math.min(1, (T - hit - 0.15) / 0.3));
            const rise = Math.max(0, Math.min(1, (T - hit - 0.55) / 0.3));
            const back = Math.max(0, Math.min(1, (T - 2.6) / 0.5));
            const charge = Math.max(0, Math.min(1, (T - 3.6) / (leap ? 0.35 : 0.6)));
            const respawn = Math.max(0, Math.min(1, (T - 3.1) / 0.4));
            const foeA = T < 3.1 ? 1 - fall : respawn;
            f.node.active = foeA > 0.02;
            this.c.set(255, 255, 255, Math.round(255 * foeA));
            if (T > 3.6 && T % 0.4 < 0.12) this.c.set(255, 150, 150, 255);
            f.color = this.c;
            m.node.active = rise > 0 && T < 5.0;
            if (!m.node.active) continue;
            const slotX = this.px - 30 - i * 26, slotY = this.y0 - 10 + (i % 2) * 10;
            let x = ex + (slotX - ex) * back, y = this.y0 - 4 + (slotY - this.y0 + 4) * back;
            if (charge > 0) {
                x = slotX + (ex - 30 - slotX) * charge;
                y = slotY + (this.y0 - 4 - slotY) * charge + (leap ? Math.sin(charge * Math.PI) * 40 : 0);
            }
            // đang đi về chỗ hoặc lao lên thì nhảy từng nhịp như cương thi; tầng 3 trở lên đã có cú vồ riêng
            const walk = (back > 0 && back < 1 && charge <= 0) || (!leap && charge > 0 && charge < 1);
            if (walk) y += Math.abs(Math.sin(T * Math.PI / 0.42)) * 8;
            m.node.setPosition(x, y + 6 * (1 - rise));
            m.node.setScale(ms, ms * rise, 1); // thi binh quay mặt sang phải, về phía bầy sói
            const a = Math.round(255 * Math.min(1, rise * 1.5) * (T > 4.7 ? (5 - T) / 0.3 : 1));
            if (m.spr) {
                const tint = big ? PAPER : TIER_TINT[this.tier] || TIER_TINT[0];
                this.c.set(tint.r, tint.g, tint.b, a);
                m.spr.color = this.c;
            } else if (m.gfx) {
                m.gfx.clear();
                drawThiBinh(m.gfx, 56, big ? PAPER : null, a);
            }
            // dây mực trói ngang thân, quầng lân hỏa lúc mới dậy
            g.strokeColor = this.col(INK, 220); g.lineWidth = 2;
            g.moveTo(x - 12 * ms, y + 2); g.lineTo(x + 12 * ms, y + 8); g.stroke();
            if (rise < 1) {
                g.fillColor = this.col(THI_GREEN, 120 * (1 - rise));
                g.ellipse(ex, this.y0 - 22, 26, 9); g.fill();
            }
            if (charge >= 1 && T % 0.4 < 0.1) {
                g.fillColor = this.col(this.tier >= 4 ? hex('#d0a0ff') : THI_GREEN, 200);
                g.circle(ex - 10, this.y0 + 4, 6); g.fill();
            }
        }
    }

    private col(c: Color, a: number): Color { return this.c.set(c.r, c.g, c.b, Math.round(a)); }
}
