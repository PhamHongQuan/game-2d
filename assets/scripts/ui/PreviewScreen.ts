import { Node, Graphics, Color, Label, Sprite, Mask, UITransform, EventTouch, EventMouse } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, setText, labelHeight, dragGuard, WHITE, PAL, BTN } from '../core/UI';
import { createCharacter } from '../data/Characters';
import type { Character } from '../data/Characters';
import { ULT_GOLD } from '../game/characters/Character';
import type { UltPreviewInfo, StoryPreview } from '../game/characters/Character';
import { realmPower, auraStyleOf } from '../data/Realms';
import { BALANCE } from '../data/Balance';
import { Aura } from '../game/Aura';
import { Avatar } from '../game/Avatar';
import { Art, makePalette } from '../game/Art';
import { Fx, FX_SPARK as SPARK } from '../game/Fx';
import { Sprites } from '../game/Sprites';
import { Audio } from '../core/Audio';
import { realmSfx } from '../game/Breakthrough';
import { SKILLS, Skill, SkillDef, skillIcon, maDeathQueue, rollDamage, thiMark, thiReset, THI } from '../game/Skills';
import type { GameApi, Enemy, PlayerStats, ProjectileSpec } from '../game/Types';
import { PreviewHost } from './PreviewUlt';

const MA_COL = hex('#cc3355');
const CRIT_TEXT = PAL.gold;

const PROJ_SIZE: { [k: string]: number } = { sword: 72, orbit: 72, ma_viem: 64, ma_shadow: 64 };
const PROJ_ANGLE: { [k: string]: number } = { sword: -90, orbit: -90 };
// vị trí các tượng đá luyện công quanh nhân vật
const DUMMY_POS = [[-230, 120], [230, 130], [-250, -120], [240, -130], [0, 220], [0, -215], [-80, 40], [90, -30]];
const ARENA_W = 760, ARENA_H = 560, ZOOM = 0.9;


/** icon chiêu; Tuyệt Kỹ dùng vòng phù văn, khớp với nút tròn trong trận */
function iconOf(parent: Node, d: SkillDef, size: number, x: number, y: number, ult: boolean): Node {
    if (ult && Sprites.has('fx_runes_0')) return Sprites.make(parent, 'fx_runes_0', size, size, x, y).node;
    return skillIcon(parent, d, size, x, y);
}

/** deadT: Thi Tu hạ tượng thật, còn bao lâu nữa thì tượng dựng lại */
interface Dummy extends Enemy { hx: number; hy: number; deadT: number; }
interface Proj { node: Node; kind: string; x: number; y: number; vx: number; vy: number; dmg: number; pierce: number; life: number; radius: number; hit: Set<number>; }
interface DmgText { label: Label; x: number; y: number; t: number; }

/**
 * Luyện Công Trường — xem trước kỹ năng (chạy đúng code chiêu thức trong trận) và aura + ngoại hình 9 cảnh giới.
 * Mục tiêu là tượng đá bất tử, bị đánh lùi thì tự trôi về chỗ cũ.
 */
export class PreviewScreen implements GameApi {
    // ---- GameApi ----
    time = 0;
    px = 0;
    py = 0;
    stats: PlayerStats;
    fx: Fx;
    projLayer: Node;
    underLayer: Node;

    root: Node;
    char: Character;
    world: Node;
    aura: Aura;
    avatar: Avatar | null;
    dummies: Dummy[] = [];
    projs: Proj[] = [];
    projPool: { [k: string]: Node[] } = {};
    texts: DmgText[] = [];
    textLayer: Node;
    skills: Skill[] = [];
    defs: SkillDef[];
    sel = 0; // chỉ số kỹ năng đang xem
    level = 1;
    realm = 0;
    shakeAmt = 0;
    btQueue: { at: number; fn: () => void }[] = [];
    skillBtns: Node[] = [];
    perPage = 6; // 2 hàng x 3 cột mỗi trang
    skillPage = 0;
    skillLayout: () => void = () => { };
    pageL: Label = null!;
    pagerNodes: Node[] = [];
    lvlBtns: Node[] = [];
    realmBtns: Node[] = [];
    selG: Graphics;
    titleL: Label;
    titleIcon: Node | null = null;
    titleX = 0;
    descLs: Label[] = [];
    descTop = 0;
    realmL: Label;
    realmDescL: Label;
    lvlHdr: Label = null!;
    // Tuyệt Kỹ xem trước
    // Tuyệt Kỹ xem trước: chạy đúng code Tuyệt Kỹ của nhân vật, qua PreviewHost
    ultT = -1; // < 0: không chạy; tính giờ thật trong một vòng diễn
    ultInfo: UltPreviewInfo | null = null;
    /** instance nhân vật riêng của sân tập: Tuyệt Kỹ, hệ số sát thương theo tầng */
    hero: Character;
    host: PreviewHost;
    /** khung sân tập đóng vai màn hình: Tuyệt Kỹ vẽ trời tối, khung điện ảnh và tên chiêu vào đây */
    hud: Node = null!;
    flashG: Graphics = null!;
    flashT = 0;
    flashColor = new Color(255, 255, 255, 255);
    playerLayer: Node = null!;
    playerNode: Node = null!;
    dummyId = 1;
    // tượng đá bất tử nên giả lập hạ gục cho chiêu cần quái chết: Oán Hồn, Huyết Nổ Ấn
    deathDemo = false;
    deathDemoT = 0;
    tmp = new Color();
    onClose: () => void;
    portrait = false; // màn dọc
    skillWrap: Node | null = null; realmWrap: Node | null = null; tierWrap: Node | null = null;
    tabBtnsP: Node[] = [];
    /** tab hệ tầng riêng: tầng đang chọn 0..5 và các nút 1..5 */
    tier = 0;
    tierBtns: Node[] = [];
    tierL: Label = null!;
    tierDescL: Label = null!;
    /** khung hoạt ảnh đặc trưng của tầng, dựng giữa sân tập khi mở tab hệ tầng */
    tierPrev: StoryPreview | null = null;
    tierPrevNode: Node | null = null;
    // màn dọc: các tab nằm trong khung cắt (vTop..vBot, toạ độ bảng), kéo để cuộn tab đang mở
    clipN: Node | null = null;
    vTop = 0; vBot = 0; scrollBaseX = 0; scrollBaseY = 0;
    scroll = 0; dragging = false; dragStartY = 0; dragPrevY = 0;
    aW = ARENA_W; aH = ARENA_H; zm = ZOOM; // màn dọc: sân nhỏ hơn, nằm trên

    constructor(parent: Node, w: number, h: number, char: Character, onClose: () => void) {
        this.char = char;
        this.onClose = onClose;
        this.root = mkNode('PreviewScreen', parent, 0, 0, w, h);
        // chặn thao tác xuống màn chọn nhân vật bên dưới
        this.root.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; }, this);
        const bg = mkGfx('Bg', this.root);
        bg.fillColor = rgba(8, 10, 20, 235);
        bg.rect(-w / 2, -h / 2, w, h);
        bg.fill();

        this.defs = SKILLS.filter(s => s.kind === 'active' && (!s.chars || s.chars.indexOf(char.id) >= 0));
        this.hero = createCharacter(char.id);
        this.host = new PreviewHost(this);
        this.hero.attach(this.host);
        this.ultInfo = this.hero.ultPreview;
        if (this.ultInfo) this.defs.unshift(this.ultInfo.def); // Tuyệt Kỹ riêng đứng đầu
        this.stats = this.calcStats();
        const P = h > w;
        this.portrait = P;
        // màn dọc: camera lùi ra (0.58) để thấy hết tượng đá và tầm đánh của chiêu, không chỉ phần giữa sân
        if (P) { this.aW = w - 24; this.aH = 292; this.zm = 0.58; this.perPage = 4; }
        // màn ngang hẹp (1280): sân tập nhường chỗ để bảng điều khiển rộng ít nhất 540px, tên chiêu đủ chỗ
        else this.aW = Math.max(560, Math.min(ARENA_W, w - 24 * 3 - 540));

        // ---------- sân tập (bên trái, có mặt nạ cắt viền) ----------
        const ax = P ? 0 : -w / 2 + 24 + this.aW / 2, ay = P ? h / 2 - 40 - this.aH / 2 : -14;
        const frame = mkGfx('ArenaFrame', this.root, ax, ay);
        panel(frame, -this.aW / 2 - 6, -this.aH / 2 - 6, this.aW + 12, this.aH + 12, 14, rgba(20, 26, 40, 255), hex(char.robe2), 3);
        const clip = mkNode('ArenaClip', this.root, ax, ay, this.aW, this.aH);
        const mask = clip.addComponent(Mask);
        mask.type = Mask.Type.GRAPHICS_RECT;
        this.world = mkNode('World', clip);
        this.world.setScale(this.zm, this.zm, 1);
        this.buildGround();
        this.underLayer = mkNode('Under', this.world);
        const auraLayer = mkNode('AuraLayer', this.world);
        const actors = mkNode('Actors', this.world);
        this.projLayer = mkNode('Proj', this.world);
        this.fx = new Fx(this.world);
        this.fx.ground.parent = auraLayer; // hiệu ứng mặt đất nằm dưới nhân vật, giống trong trận
        this.textLayer = mkNode('Texts', this.world);
        this.aura = new Aura(auraLayer, char.realms, auraStyleOf(char.id));
        for (let i = 0; i < DUMMY_POS.length; i++) this.makeDummy(actors, DUMMY_POS[i][0], DUMMY_POS[i][1]);
        this.playerLayer = mkNode('PlayerLayer', this.world);
        this.playerLayer.setSiblingIndex(actors.getSiblingIndex() + 1);
        this.playerNode = mkNode('Player', this.playerLayer);
        this.avatar = Avatar.create(this.playerNode, char.id, char.weapon, char.realms);
        // nhân vật chưa có sprite trong atlas: vẽ bằng code như trong trận
        if (!this.avatar) Art.cultivator(mkNode('Art', this.playerNode).addComponent(Graphics), makePalette(char.robe, char.robe2, char.hair, char.accent, char.weapon));
        this.aura.front.parent = this.projLayer; // lớp trước nhân vật (mây kiếp, sét...)
        this.hud = mkNode('UltHud', clip, 0, 0, this.aW, this.aH);
        this.flashG = mkGfx('Flash', this.hud);

        // ---------- bảng điều khiển (bên phải) ----------
        let px0: number, pw: number, L: Node, y: number;
        if (P) {
            // màn dọc: một khung bảng điều khiển dưới sân tập, chia tab: Công pháp / Cảnh giới / hệ tầng riêng
            const sTop = ay - this.aH / 2 - 14, sBot = -h / 2 + 80;
            pw = w - 24; px0 = -pw / 2;
            panel(mkGfx('Panel', this.root), -pw / 2, sBot, pw, sTop - sBot, 14, PAL.panelDeep, rgba(255, 255, 255, 40), 2);
            L = this.root;
            this.selG = mkGfx('Sel', this.root);
            y = sTop - 18;
        } else {
            px0 = -w / 2 + 24 + this.aW + 24; pw = w / 2 - 24 - px0;
            const pg = mkGfx('Panel', this.root);
            panel(pg, px0, -h / 2 + 16, pw, h - 32, 14, PAL.panelDeep, rgba(255, 255, 255, 40), 2);
            L = this.root;
            this.selG = mkGfx('Sel', this.root);
            y = h / 2 - 44;
        }
        const pcx = px0 + pw / 2;
        mkLabel(L, char.name + ' (' + char.title + ')', P ? 14 : 18, WHITE, pcx, y, { bold: true, outline: true, width: P ? pw - 24 : undefined, align: 'center' });
        y -= 34;
        // 2-3 tab nằm cùng một hàng ngay dưới tên nhân vật: Công pháp / Cảnh giới / hệ tầng riêng
        const track = this.hero.tierTrack;
        const tabTexts = ['Công pháp', 'Cảnh giới'];
        if (track) tabTexts.push(track.label);
        const nTab = tabTexts.length, tabGap = 8;
        const tw2 = (pw - 24 - tabGap * (nTab - 1)) / nTab;
        const tabX = (i: number) => pcx - (tw2 * nTab + tabGap * (nTab - 1)) / 2 + tw2 / 2 + i * (tw2 + tabGap);
        const tabPair = (k: number, text: string) => {
            const on = mkButton(L, text, tabX(k), y, tw2, 36, BTN.tab, () => this.showTab(k), P ? 13 : 15);
            const off = mkButton(L, text, tabX(k), y, tw2, 36, BTN.tabOff, () => this.showTab(k), P ? 13 : 15);
            on.getComponentInChildren(Label)!.color = PAL.gold;
            return [on, off];
        };
        this.tabBtnsP = [];
        for (let k = 0; k < nTab; k++) this.tabBtnsP.push(...tabPair(k, tabTexts[k]));
        y -= 38; // dưới hàng tab, rồi mới đến nội dung
        const contentTop = y;
        // khung cuộn cho mọi tab: màn dọc kéo ngón tay, màn ngang lăn bánh xe chuột (cùng một cột nội dung)
        this.vTop = contentTop + 12; this.vBot = -h / 2 + 86; // đỉnh khung nằm trong khe giữa hàng tab (hoặc tên nhân vật) và nội dung đầu tiên
        const cy = (this.vTop + this.vBot) / 2;
        this.scrollBaseX = -pcx; this.scrollBaseY = -cy; // nội dung dùng toạ độ bảng; khung cắt đặt ở (pcx, cy) nên lùi lại (-pcx, -cy)
        this.clipN = mkNode('ScrollClip', L, pcx, cy, pw, this.vTop - this.vBot);
        this.clipN.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT;
        this.clipN.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            dragGuard.active = false; this.dragging = false;
            this.dragStartY = this.dragPrevY = e.getUILocation().y;
        }, this);
        this.clipN.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => this.onDrag(e.getUILocation().y), this);
        const endDrag = () => { dragGuard.active = false; this.dragging = false; };
        this.clipN.on(Node.EventType.TOUCH_END, endDrag, this);
        this.clipN.on(Node.EventType.TOUCH_CANCEL, endDrag, this);
        // bánh xe: getScrollY() âm khi lăn xuống, nội dung cuộn lên như khi kéo ngón tay lên
        this.clipN.on(Node.EventType.MOUSE_WHEEL, (e: EventMouse) => this.scrollBy(-e.getScrollY()), this);
        const skillWrap = mkNode('TabSkill', this.clipN!, this.scrollBaseX, this.scrollBaseY);
        const realmWrap = mkNode('TabRealm', this.clipN!, this.scrollBaseX, this.scrollBaseY);
        y = contentTop - 34; // khoảng giữa hàng tab và hàng chiêu đầu tiên
        // lưới chiêu: 3 cột x 2 hàng mỗi trang; nhiều hơn 6 chiêu thì chia trang bằng < >
        // PC: nới khoảng cách giữa các nút (ngang 12, dọc 14) để Phi Kiếm / đánh thường và chiêu phóng kiếm không dính sát nhau
        const cols = P ? 2 : 3, gx = P ? 6 : 12, bw = (pw - 36 - gx * (cols - 1)) / cols, rowH = P ? 48 : 44, bh = P ? 38 : 30, perPage = this.perPage;
        const skY = y;
        for (let i = 0; i < this.defs.length; i++) {
            const d = this.defs[i];
            const btn = mkButton(skillWrap, d.name, 0, 0, bw, bh, BTN.back, () => this.selectSkill(i), P ? 14 : 13);
            // icon chiêu bên trái, chữ lùi sang phải nhường chỗ; mọi nút cùng một màu chữ
            const isz = 24;
            iconOf(btn, d, isz, -bw / 2 + 6 + isz / 2, 0, this.isUlt(d));
            const bl = btn.getComponentInChildren(Label)!;
            if (this.isUlt(d)) bl.color = ULT_GOLD;
            bl.node.setPosition(bl.node.position.x + (isz + 4) / 2, bl.node.position.y);
            // chữ chỉ được dùng phần nút còn lại sau icon; tên dài thì tự thu nhỏ cho vừa thay vì tràn ra ngoài
            bl.enableWrapText = false;
            bl.overflow = Label.Overflow.SHRINK;
            bl.node.getComponent(UITransform)!.setContentSize(bw - isz - 16, bh - 4);
            this.skillBtns.push(btn);
        }
        const pages = Math.max(1, Math.ceil(this.defs.length / perPage));
        const pagerY = skY - 2 * rowH - (P ? 2 : 6);
        this.skillLayout = () => {
            for (let i = 0; i < this.skillBtns.length; i++) {
                const local = i - this.skillPage * perPage;
                const btn = this.skillBtns[i];
                btn.active = local >= 0 && local < perPage;
                if (btn.active) btn.setPosition(px0 + 18 + bw / 2 + (local % cols) * (bw + gx), skY - Math.floor(local / cols) * rowH);
            }
            setText(this.pageL, (this.skillPage + 1) + ' / ' + pages);
        };
        const turn = (d: number) => {
            this.skillPage = Math.max(0, Math.min(pages - 1, this.skillPage + d));
            this.skillLayout();
            // chiêu đang chọn không nằm ở trang mới: chọn chiêu đầu trang để hiệu ứng chạy ngay
            if (Math.floor(this.sel / perPage) !== this.skillPage) this.selectSkill(this.skillPage * perPage);
        };
        const pager = [
            mkButton(skillWrap, '<', px0 + 38, pagerY, 40, 26, BTN.back, () => turn(-1), 14),
            mkButton(skillWrap, '>', px0 + pw - 38, pagerY, 40, 26, BTN.back, () => turn(1), 14),
        ];
        this.pageL = mkLabel(skillWrap, '', 14, WHITE, pcx, pagerY, { bold: true });
        this.pagerNodes = pager.concat([this.pageL.node]);
        this.pagerNodes.forEach(n => n.active = pages > 1);
        this.skillLayout();
        y = pagerY - (P ? 54 : 30);
        this.lvlHdr = mkLabel(skillWrap, 'Cấp', 15, PAL.sky, px0 + 18, y, { anchorX: 0, bold: true });
        const lw = (pw - 80) / 6;
        for (let i = 1; i <= 6; i++) {
            this.lvlBtns.push(mkButton(skillWrap, '' + i, px0 + 62 + lw / 2 + (i - 1) * lw, y, lw - 6, P ? 38 : 30, BTN.back, () => this.selectLevel(i), 15));
        }
        y -= P ? 54 : 30;
        this.titleL = mkLabel(skillWrap, '', 17, WHITE, px0 + 18, y, { anchorX: 0, bold: true });
        this.titleX = px0 + 18;
        y -= P ? 32 : 26;
        // mô tả neo mép trên; dòng 0 có thể dài 2 dòng -> chừa chỗ (vị trí dòng sau tính lại theo chiều cao thật)
        this.descTop = y;
        for (let i = 0; i < 6; i++) {
            this.descLs.push(mkLabel(skillWrap, '', P ? 12 : 13, PAL.textDim, px0 + 18, y, { anchorX: 0, width: pw - 36, anchorY: 1 }));
        }
        y = contentTop - 34; // cùng vị trí bắt đầu như tab Công pháp
        const rw = (pw - 48) / 3, rr = P ? 50 : 36; // rr: khoảng cách giữa các hàng nút cảnh giới
        const realms = this.char.realms;
        for (let i = 0; i < realms.length; i++) {
            const bx = px0 + 18 + rw / 2 + (i % 3) * (rw + 6), by = y - Math.floor(i / 3) * rr;
            const b = mkButton(realmWrap, realms[i].name, bx, by, rw, P ? 38 : 30, BTN.back, () => this.selectRealm(i, true), 14);
            b.getComponentInChildren(Label)!.color = hex(realms[i].c1);
            this.realmBtns.push(b);
        }
        y -= (Math.ceil(realms.length / 3) - 1) * rr + (P ? 62 : 40); // từ hàng nút cuối xuống tên cảnh giới
        this.realmL = mkLabel(realmWrap, '', 15, WHITE, px0 + 18, y, { anchorX: 0, bold: true });
        // neo mép trên: mô tả dài 2 dòng (Hợp Thể, Đại Thừa, Độ Kiếp...) mọc xuống dưới thay vì đè lên tên cảnh giới
        this.realmDescL = mkLabel(realmWrap, '', 13, PAL.textDim, px0 + 18, y - (P ? 26 : 12), { anchorX: 0, width: pw - 36, anchorY: 1 });
        // tab hệ tầng riêng: 5 nút tầng + tên và hiệu ứng của tầng đang chọn
        const tierWrap = mkNode('TabTier', this.clipN!, this.scrollBaseX, this.scrollBaseY);
        y = contentTop - 34;
        if (track) {
            const tw = (pw - 36 - 24) / 5;
            for (let i = 0; i < track.tiers.length; i++) {
                const bx = px0 + 18 + tw / 2 + i * (tw + 6);
                const b = mkButton(tierWrap, '' + (i + 1), bx, y, tw, P ? 38 : 30, BTN.back, () => this.selectTier(i + 1), 15);
                b.getComponentInChildren(Label)!.color = ULT_GOLD;
                this.tierBtns.push(b);
            }
            y -= P ? 52 : 40;
            this.tierL = mkLabel(tierWrap, '', 15, ULT_GOLD, px0 + 18, y, { anchorX: 0, bold: true });
            this.tierDescL = mkLabel(tierWrap, '', P ? 12 : 13, PAL.textDim, px0 + 18, y - (P ? 26 : 12), { anchorX: 0, width: pw - 36, anchorY: 1 });
        }
        this.skillWrap = skillWrap; this.realmWrap = realmWrap; this.tierWrap = tierWrap;
        mkButton(this.root, '← Quay lại', pcx, -h / 2 + 46, pw - 36, 44, BTN.danger, () => this.onClose(), 18);

        this.selectRealm(0, false);
        this.selectSkill(0);
        this.showTab(0);
    }

    /** 0 = Công pháp, 1 = Cảnh giới, 2 = hệ tầng riêng (nếu nhân vật có) */
    showTab(i: number) {
        if (!this.skillWrap || !this.realmWrap || !this.tierWrap) return;
        this.skillWrap.active = i === 0;
        this.realmWrap.active = i === 1;
        this.tierWrap.active = i === 2;
        const nTab = this.tabBtnsP.length / 2;
        for (let k = 0; k < nTab; k++) {
            this.tabBtnsP[2 * k].active = k === i;     // nút đang chọn
            this.tabBtnsP[2 * k + 1].active = k !== i; // nút chưa chọn
        }
        // đổi tab: dừng hoạt ảnh của tab vừa rời để không lẫn sang tab mới
        this.clearSkillFx();
        this.clearTierPrev();
        if (i === 0) this.rebuildSkills(); // Công pháp: chạy lại đúng chiêu đang chọn
        else if (i === 2 && this.hero.tierTrack) { // hệ tầng: khung hoạt ảnh đặc trưng của tầng
            if (this.tier < 1) this.tier = 1;
            this.showTierPrev();
        }
        this.scroll = 0; // đổi tab thì cuộn về đầu
        this.applyScroll();
    }

    /** kéo ngón tay trên khung cắt: nội dung đi theo tay; kéo quá 8px thì coi là cuộn, không bấm nút */
    onDrag(y: number) {
        if (!this.dragging) {
            if (Math.abs(y - this.dragStartY) < 8) return;
            this.dragging = true;
            dragGuard.active = true;
        }
        this.scroll = Math.max(0, Math.min(this.maxScroll(), this.scroll + (y - this.dragPrevY)));
        this.dragPrevY = y;
        this.applyScroll();
    }

    /** cuộn tối đa để đáy nội dung vừa chạm đáy khung (0 nếu nội dung ngắn hơn khung) */
    maxScroll(): number {
        const wrap = this.skillWrap!.active ? this.skillWrap! : this.realmWrap!.active ? this.realmWrap! : this.tierWrap!;
        let low = Infinity;
        for (const c of wrap.children) {
            const t = c.getComponent(UITransform);
            if (!c.active || !t) continue;
            low = Math.min(low, c.position.y - t.anchorY * t.height);
        }
        return Math.max(0, this.vBot - low + 8);
    }

    /** lăn bánh xe (dy > 0 là cuộn xuống), kẹp trong khoảng cuộn hợp lệ */
    scrollBy(dy: number) {
        this.scroll = Math.max(0, Math.min(this.maxScroll(), this.scroll + dy));
        this.applyScroll();
    }

    applyScroll() {
        this.skillWrap!.setPosition(this.scrollBaseX, this.scrollBaseY + this.scroll);
        this.realmWrap!.setPosition(this.scrollBaseX, this.scrollBaseY + this.scroll);
        this.tierWrap!.setPosition(this.scrollBaseX, this.scrollBaseY + this.scroll);
        this.drawSelection();
    }

    // ---------------- dựng cảnh ----------------
    buildGround() {
        const ts = 64;
        const nx = Math.ceil(this.aW / this.zm / ts / 2) + 1, ny = Math.ceil(this.aH / this.zm / ts / 2) + 1;
        const VAR = ['ground_f1', 'ground_f2', 'ground_f3', 'ground_2'];
        for (let iy = ny; iy >= -ny; iy--) {
            for (let ix = -nx; ix <= nx; ix++) {
                const h = Math.abs(Math.sin(ix * 12.9898 + iy * 78.233) * 43758.5453) % 1;
                Sprites.make(this.world, h < 0.2 ? VAR[Math.floor(h * 20) % 4] : 'ground_0', ts, ts, ix * ts + ts / 2, iy * ts + ts / 2);
                if (h > 0.82) Sprites.make(this.world, 'detail_' + (Math.floor(h * 100) % 8), ts, ts, ix * ts + ts / 2, iy * ts + ts / 2);
            }
        }
    }

    makeDummy(parent: Node, x: number, y: number) {
        const node = mkNode('Dummy', parent, x, y);
        const body = mkNode('Body', node);
        const sp = Sprites.has('mon_thach') ? Sprites.make(body, 'mon_thach', 72, 72, 0, 6) : null;
        const d = {
            id: this.dummyId++, def: null!, node, body, flash: body, ring: body, bar: null!, sprite: sp,
            dir: 0, face: 1, faceT: 0, animT: 0, x, y, kx: 0, ky: 0, hp: 1e9, maxHp: 12000, dmg: 0, speed: 0, radius: 24, xp: 0,
            alive: true, elite: false, boss: false, flashT: 0, slowT: 0, slowMul: 1, atkT: 0, shootT: 0,
            dashT: 0, dashCd: 0, dashX: 0, dashY: 0, hitT: {}, hx: x, hy: y, deadT: 0,
        } as Dummy;
        this.dummies.push(d);
    }

    calcStats(): PlayerStats {
        const b = this.char.base, r = realmPower(this.realm, this.char.realms);
        return {
            maxHp: b.maxHp, speed: b.speed, armor: b.armor,
            dmgMult: b.dmgMult * (1 + BALANCE.realmDmg * r), cdMult: b.cdMult, areaMult: b.areaMult * (1 + 0.03 * r),
            xpMult: 1, regen: 0, pickup: b.pickup, crit: b.crit + 0.01 * r, projBonus: 0,
        };
    }

    isUlt(d: SkillDef): boolean { return !!this.ultInfo && d === this.ultInfo.def; }

    // ---------------- lựa chọn ----------------
    selectSkill(i: number) {
        this.sel = i;
        const pg = Math.floor(i / this.perPage);
        if (pg !== this.skillPage) {
            this.skillPage = pg;
            this.skillLayout();
        }
        this.rebuildSkills();
    }

    selectLevel(lv: number) {
        this.level = lv;
        this.rebuildSkills();
    }

    /** chọn tầng hệ riêng (1..5): đổi khung hoạt ảnh đặc trưng của tầng */
    selectTier(t: number) {
        const track = this.hero.tierTrack;
        if (!track) return;
        this.tier = Math.max(1, Math.min(track.tiers.length, t));
        this.showTierPrev();
    }

    /** khung hoạt ảnh đặc trưng của tầng đang chọn, dựng giữa sân tập như bảng lên tầng trong ván */
    showTierPrev() {
        this.hero.setPreviewTier(this.tier);
        this.refreshTier();
        this.recalcStats();
        this.clearTierPrev();
        const clip = this.world.parent;
        if (!clip) return;
        const h = this.portrait ? 150 : 170;
        const box = mkNode('TierPrev', clip, 0, 0, this.aW, h);
        const prev = this.hero.makeStoryPreview(box, this.aW, h);
        if (!prev) { box.destroy(); return; }
        this.tierPrevNode = box;
        this.tierPrev = prev;
        this.drawSelection();
    }

    /** bỏ khung hoạt ảnh của tab hệ tầng */
    clearTierPrev() {
        this.tierPrev = null;
        if (this.tierPrevNode) { this.tierPrevNode.destroy(); this.tierPrevNode = null; }
    }

    /** tên + hiệu ứng của tầng đang chọn trong tab hệ tầng */
    refreshTier() {
        const track = this.hero.tierTrack;
        if (!track || !this.tierL || !this.tierDescL) return;
        const it = track.tiers[this.tier - 1];
        setText(this.tierL, it ? 'Tầng ' + this.tier + ': ' + it.name : 'Chưa lên tầng');
        this.tierL.color = it ? ULT_GOLD : PAL.textDim;
        setText(this.tierDescL, it ? it.desc : '');
    }

    selectRealm(k: number, effect: boolean) {
        this.realm = Math.max(0, Math.min(this.char.realms.length - 1, k));
        this.recalcStats();
        if (this.avatar) {
            this.avatar.setRealm(this.realm);
            if (effect) this.avatar.lookFlash = 0.9;
        }
        const R = this.char.realms[this.realm];
        const c = hex(R.c1);
        setText(this.realmL, R.name);
        this.realmL.color = c;
        setText(this.realmDescL, R.desc);
        if (effect) this.playBreakthrough(this.realm, c);
        this.drawSelection();
    }

    /** hiệu ứng đột phá giống gameplay: vòng tròn mở rộng; Độ Kiếp thêm thiên quang và kiếp vân xoáy, không sét */
    playBreakthrough(k: number, c: Color) {
        this.btQueue.length = 0;
        this.fx.ring(0, 0, 16, 240 + k * 24, c, 0.7, 10);
        this.fx.ring(0, 0, 10, 170 + k * 18, WHITE, 0.55, 5);
        this.fx.ring(0, 0, 24, 340 + k * 26, c, 0.9, 4);
        if (k === 8) {
            this.fx.pillar(0, 0, 600, 90, c, 1.3);
            this.fx.vortex(0, 0, 280, c, 1.5, 5);
            this.fx.ring(0, 0, 20, 520, WHITE, 0.9, 8, true);
        }
        this.fx.burst(0, 0, c, 40, 380, 4, 1.0);
        this.shake(8);
        realmSfx(k);
    }

    /** điểm nhấn ngoại hình mới có ở cảnh giới k */

    /** dọn hoạt ảnh tab đang xem: chiêu, đạn, hiệu ứng, sát thương nổi; tượng đá về chỗ */
    clearSkillFx() {
        for (const s of this.skills) s.destroy();
        this.skills.length = 0;
        this.fx.clearAll();
        for (const p of this.projs) { p.node.active = false; this.projPool[p.kind].push(p.node); }
        this.projs.length = 0;
        // tượng đá: bỏ trạng thái của chiêu cũ (bị làm chậm / đang trôi về chỗ / số sát thương còn bay)
        for (const d of this.dummies) {
            d.slowT = 0; d.flashT = 0; d.kx = 0; d.ky = 0; d.hitT = {}; d.phuAn = 0; d.phuT = 0;
            d.alive = true; d.deadT = 0; d.node.active = true;
            d.x = d.hx; d.y = d.hy;
            d.node.setPosition(d.x, d.y);
        }
        this.deathDemo = false; this.deathDemoT = 0; this.px = this.py = 0;
        maDeathQueue.length = 0;
        // thi binh chỉ chạy khi còn chiêu Thi Tu, chiêu đã huỷ thì chúng đứng đơ trên sân: dọn hết
        thiReset();
        this.btQueue.length = 0;
        for (const t of this.texts) t.label.node.destroy();
        this.texts.length = 0;
        this.stopUlt();
    }

    rebuildSkills() {
        this.clearSkillFx();
        const ult = this.isUlt(this.defs[this.sel]);
        // tầng chỉ dùng khi xem Tuyệt Kỹ; chiêu thường xem với nhân vật chưa lên tầng
        this.hero.setPreviewTier(ult ? this.level - 1 : 0);
        this.recalcStats();
        if (ult) this.ultT = 0;
        // Tuyệt Kỹ: nút cấp là tầng Kiếm Đạo 0..5
        setText(this.lvlHdr, ult ? 'Tầng' : 'Cấp');
        this.lvlBtns.forEach((b, i) => setText(b.getComponentInChildren(Label)!, '' + (ult ? i : i + 1)));
        for (const d of [this.defs[this.sel]]) {
            if (!d.make) continue;
            const s = d.make(d);
            s.level = Math.min(this.level, d.maxLevel);
            s.timer = 0.3;
            this.skills.push(s);
        }
        // mô tả
        const d = this.defs[this.sel];
        // Tuyệt Kỹ: bỏ hẳn tiêu đề trong khung review, tên đã có trên nút chiêu và hiệu ứng giữa sân
        this.titleL.node.active = !ult;
        setText(this.titleL, ult ? '' : d.name + ' · cấp ' + this.level);
        // icon chiêu trước tiêu đề; tiêu đề một màu chung cho mọi chiêu
        if (this.titleIcon) { this.titleIcon.destroy(); this.titleIcon = null; }
        if (!ult) {
            const tp = this.titleL.node.position;
            this.titleIcon = iconOf(this.titleL.node.parent!, d, 28, this.titleX + 14, tp.y, ult);
            this.titleL.node.setPosition(this.titleX + 34, tp.y);
        }
        for (let i = 0; i < this.descLs.length; i++) {
            const line = i < d.desc.length ? (i === 0 || ult ? d.desc[i] : 'Cấp ' + (i + 1) + ': ' + d.desc[i]) : '';
            setText(this.descLs[i], line);
            this.descLs[i].color = i < this.level ? PAL.text : rgba(120, 125, 140); // cấp chưa đạt thì mờ
        }
        // xếp các dòng mô tả nối tiếp nhau theo chiều cao thật; Tuyệt Kỹ không có tiêu đề nên kéo mô tả lên
        let y = this.descTop + (ult ? (this.portrait ? 32 : 26) : 0);
        for (const l of this.descLs) {
            l.node.setPosition(l.node.position.x, y);
            // đo chiều cao thật của dòng (kể cả khi chữ xuống 2 dòng) để dòng sau không đè lên
            if (l.string) y -= labelHeight(l) + (this.portrait ? 16 : 8);
        }
        this.scroll = Math.min(this.scroll, this.maxScroll()); this.applyScroll(); // mô tả dài hơn thì cập nhật cuộn
        this.drawSelection();
    }

    /** viền vàng quanh nút đang chọn */
    drawSelection() {
        const g = this.selG;
        g.clear();
        g.lineWidth = 3;
        g.strokeColor = PAL.gold;
        const dy = this.scroll; // viền nằm trên selG (không cắt), nên cộng độ cuộn
        const mark = (n: Node | undefined) => {
            if (!n || !n.activeInHierarchy) return;
            const t = n.getComponent(UITransform)!;
            const p = n.position;
            const py = p.y + dy;
            if (py - t.height / 2 > this.vTop || py + t.height / 2 < this.vBot) return; // đã cuộn khỏi khung
            g.roundRect(p.x - t.width / 2 - 3, py - t.height / 2 - 3, t.width + 6, t.height + 6, 11);
            g.stroke();
        };
        mark(this.skillBtns[this.sel]);
        mark(this.lvlBtns[this.level - 1]);
        mark(this.realmBtns[this.realm]);
        mark(this.tierBtns[this.tier - 1]);
    }

    // ---------------- GameApi ----------------
    visible(_e: Enemy): boolean { return true; } // sân tập luôn nằm trọn trong khung
    inReach(_e: Enemy): boolean { return true; }

    nearestEnemy(x: number, y: number, maxR: number): Enemy | null {
        let best: Enemy | null = null, bd = maxR * maxR;
        for (const e of this.dummies) {
            if (!e.alive) continue;
            const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
            if (d < bd) { bd = d; best = e; }
        }
        return best;
    }

    enemiesInRadius(x: number, y: number, r: number): Enemy[] {
        const out: Enemy[] = [];
        for (const e of this.dummies) {
            if (!e.alive) continue;
            const rr = r + e.radius;
            if ((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y) < rr * rr) out.push(e);
        }
        return out;
    }

    randomEnemyNear(x: number, y: number, r: number): Enemy | null {
        const list = this.enemiesInRadius(x, y, r);
        return list.length ? list[Math.floor(Math.random() * list.length)] : null;
    }

    damageEnemy(e: Enemy, base: number, kx = 0, ky = 0, maxFrac?: number) {
        const { dmg, crit } = rollDamage(this.stats, base, e, maxFrac, this.hero.damageMult());
        e.flashT = 0.1;
        Audio.play('hit'); // như Game.damageEnemy: Hộ Thể và các chiêu đánh trúng không tự phát tiếng
        e.kx += kx * 0.6;
        e.ky += ky * 0.6;
        this.fx.spr(SPARK, e.x + (Math.random() - 0.5) * e.radius, e.y + (Math.random() - 0.5) * e.radius, crit ? 64 : 32, 0.2);
        this.dmgText(e.x, e.y + 44, '' + dmg, crit);
    }

    spawnProjectile(s: ProjectileSpec) {
        const pool = this.projPool[s.kind] || (this.projPool[s.kind] = []);
        let node = pool.pop();
        if (!node) {
            node = mkNode('P_' + s.kind, this.projLayer);
            const sz = PROJ_SIZE[s.kind] || 40;
            if (Sprites.has('proj_' + s.kind)) Sprites.make(node, 'proj_' + s.kind, sz, sz);
            else Art.projectile(node.addComponent(Graphics), s.kind);
        }
        node.active = true;
        node.angle = s.angle * 180 / Math.PI + (PROJ_ANGLE[s.kind] || 0);
        node.setPosition(s.x, s.y);
        this.projs.push({
            node, kind: s.kind, x: s.x, y: s.y, vx: Math.cos(s.angle) * s.speed, vy: Math.sin(s.angle) * s.speed,
            dmg: s.dmg, pierce: s.pierce, life: s.life, radius: s.radius, hit: new Set<number>(),
        });
    }

    heal(_v: number) { } // sân tập không có người chơi thật để hồi máu
    addShield(_v: number, _dur: number) { } // sân tập không có người chơi thật để che chắn
    selfDamage(_v: number) { } // Ma Tu hiến sinh lực: sân tập không có máu thật để trừ
    get hp() { return this.stats.maxHp; } // sân tập luôn đầy máu để chiêu hiến máu vẫn diễn
    castPose(pose: 'atk' | 'cast' | 'jmp' | 'raise', dur: number) { this.avatar?.act(pose, dur); }

    shake(a: number) {
        this.shakeAmt = Math.max(this.shakeAmt, a);
    }

    dmgText(x: number, y: number, s: string, crit: boolean) {
        this.floatText(x, y, s, crit ? CRIT_TEXT : WHITE, crit ? 24 : 17);
    }

    floatText(x: number, y: number, s: string, color: Color, size: number) {
        if (this.texts.length > 40) return;
        const label = mkLabel(this.textLayer, s, size, color, x, y, { bold: true, outline: true });
        this.texts.push({ label, x: x + (Math.random() - 0.5) * 16, y, t: 0 });
    }

    screenFlash(t: number, r: number, g: number, b: number) {
        this.flashT = t;
        this.flashColor.set(r, g, b, 255);
    }

    /** chỉ số sân tập cộng hiệu ứng riêng của nhân vật, như Game.recalcStats */
    recalcStats() {
        this.stats = this.calcStats();
        this.hero.modifyStats(this.stats);
    }

    stopUlt() {
        this.ultT = -1;
        this.hero.resetPreview();
        this.flashT = 0;
        this.flashG.clear();
        if (this.avatar) this.avatar.lift = 0;
    }

    // ---------------- vòng lặp ----------------
    update(rawDt: number) {
        const realDt = Math.min(rawDt, 1 / 30);
        const H = this.hero, casting = H.casting;
        // Tuyệt Kỹ làm chậm thế giới như trong trận, hoạt cảnh vẫn theo giờ thật
        const dt = casting ? realDt * H.ultTimeScale() : realDt;
        this.time += dt;
        while (this.btQueue.length && this.btQueue[0].at <= this.time) this.btQueue.shift()!.fn();
        const t = this.time;
        if (this.avatar) this.avatar.update(dt, t, false, 0, 0);
        // Tuyệt Kỹ: nhân vật bay lên và phóng to -> aura bay và phóng to theo (giống Game)
        const big = this.playerNode.scale.x;
        // phóng to quanh bàn chân như trong trận
        // Hoán Thi dời người đi: đứng luôn ở chỗ mới như trong trận, chỉ đổi chỗ trôi ra ngoài sân tập mới đưa về giữa
        if (Math.abs(this.px) > ARENA_W / 2 - 60 || Math.abs(this.py) > ARENA_H / 2 - 60) {
            this.fx.burst(this.px, this.py, WHITE, 10, 120, 2.5, 0.3);
            this.px = this.py = 0;
        }
        this.playerNode.setPosition(this.px, this.py + 24 * (big - 1));
        this.aura.setPosition(this.px, this.py + 20 * (big - 1) + (casting && this.avatar ? this.avatar.lift * big : 0));
        this.aura.setScale(big);
        this.aura.update(dt, this.realm, t);
        this.runDeathDemo(dt);
        for (const s of this.skills) s.update(dt, this);
        if (this.deathDemo) {
            for (const d of this.dummies) d.alive = true;
            this.deathDemo = false;
        }
        // như Game: nhân vật tự cập nhật mỗi khung hình, nên hiệu ứng theo tầng tự bật tắt khi đổi tầng
        THI.raised = 0; // sân tập: tầng do người xem chọn, thi binh dựng lên không cộng điểm Thi Đạo
        H.update(dt);
        // tab hệ tầng: khung hoạt ảnh đặc trưng chạy theo nhịp thật
        if (this.tierPrev) this.tierPrev.update(realDt);
        if (this.ultT >= 0) {
            if (this.ultT === 0) H.previewCast();
            this.ultT += realDt;
            if (H.casting) H.updateUlt(realDt);
            if (this.ultT >= this.ultInfo!.loop) { H.resetPreview(); this.ultT = 0; }
        }
        this.drawFlash(realDt);
        this.updateProjectiles(dt);
        this.updateDummies(dt);
        this.fx.update(dt);
        for (let i = this.texts.length - 1; i >= 0; i--) {
            const tx = this.texts[i];
            tx.t += dt;
            if (tx.t > 0.7) { tx.label.node.destroy(); this.texts.splice(i, 1); continue; }
            tx.label.node.setPosition(tx.x, tx.y + tx.t * 50);
            const c = tx.label.color;
            this.tmp.set(c.r, c.g, c.b, 255 * Math.min(1, (0.7 - tx.t) / 0.3));
            tx.label.color = this.tmp;
        }
        if (this.shakeAmt > 0) {
            this.shakeAmt = Math.max(0, this.shakeAmt - dt * 30);
            this.world.setPosition((Math.random() - 0.5) * this.shakeAmt, (Math.random() - 0.5) * this.shakeAmt);
        }
    }

    drawFlash(dt: number) {
        const g = this.flashG;
        g.clear();
        if (this.flashT <= 0) return;
        this.flashT -= dt;
        const c = this.flashColor;
        this.tmp.set(c.r, c.g, c.b, 170 * Math.max(0, Math.min(1.4, this.flashT / 0.6)));
        g.fillColor = this.tmp;
        g.rect(-this.aW / 2, -this.aH / 2, this.aW, this.aH);
        g.fill();
    }

    updateProjectiles(dt: number) {
        for (let i = this.projs.length - 1; i >= 0; i--) {
            const p = this.projs[i];
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.node.setPosition(p.x, p.y);
            for (const e of this.dummies) {
                if (!e.alive || p.hit.has(e.id)) continue;
                const rr = p.radius + e.radius;
                if ((e.x - p.x) * (e.x - p.x) + (e.y - p.y) * (e.y - p.y) < rr * rr) {
                    p.hit.add(e.id);
                    const sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1;
                    this.damageEnemy(e, p.dmg, p.vx / sp * 110, p.vy / sp * 110);
                    p.pierce--;
                    if (p.pierce < 0) { p.life = 0; break; }
                }
            }
            if (p.life <= 0) {
                p.node.active = false;
                this.projPool[p.kind].push(p.node);
                this.projs.splice(i, 1);
            }
        }
    }

    updateDummies(dt: number) {
        for (const d of this.dummies) {
            if (d.deadT > 0) {
                d.deadT -= dt;
                if (d.deadT > 0) continue;
                // tượng mới dựng lại ở chỗ cũ
                d.alive = true; d.node.active = true; d.hitT = {};
                d.x = d.hx; d.y = d.hy; d.kx = d.ky = 0;
                this.fx.ring(d.x, d.y, 6, 40, WHITE, 0.3, 3);
            }
            // bị đánh lùi rồi trôi về chỗ cũ
            d.x += d.kx * dt;
            d.y += d.ky * dt;
            d.kx *= Math.max(0, 1 - 6 * dt);
            d.ky *= Math.max(0, 1 - 6 * dt);
            d.x += (d.hx - d.x) * Math.min(1, 2.5 * dt);
            d.y += (d.hy - d.y) * Math.min(1, 2.5 * dt);
            d.node.setPosition(d.x, d.y);
            if (d.slowT > 0) d.slowT -= dt;
            if (d.flashT > 0) d.flashT -= dt;
            if (d.sprite) {
                if (d.flashT > 0) this.tmp.set(255, 110, 110, 255);
                else if (d.slowT > 0) this.tmp.set(150, 200, 255, 255);
                else this.tmp.set(255, 255, 255, 255);
                d.sprite.color = this.tmp;
            }
        }
    }

    /**
     * Tượng đá bất tử nên các chiêu "quái chết mới kích hoạt" sẽ không thấy gì.
     * Oán Hồn: giả lập hạ một tượng đá để sinh hồn, hồi sinh ngay sau khung hình.
     * Huyết Nổ Ấn: cho dấu đang gắn tự nổ, quái xung quanh vẫn sống để ăn sát thương.
     */
    runDeathDemo(dt: number) {
        const id = this.defs[this.sel].id;
        // Thi Tu: cứ chừng 1 giây giả lập hạ một tượng đá, tượng đang dính dây mực sẽ đứng dậy thành thi binh
        if (this.char.id === 'thi_tu') {
            this.deathDemoT -= dt;
            if (this.deathDemoT > 0) return;
            this.deathDemoT = 1.1;
            // hạ thật một tượng: tượng biến mất, thi binh đứng dậy đúng chỗ đó. Luôn chừa vài tượng cho thi binh cắn
            const live = this.dummies.filter((x) => x.alive);
            if (live.length <= 2) return;
            const d = live[Math.floor(Math.random() * live.length)];
            // chiêu cần thi binh có sẵn: cho tượng dính dây mực trước khi hạ để chắc chắn đứng dậy
            if (id !== 'cau_thi_tuyen' && id !== 'khoi_thi') thiMark(d, this, 3);
            d.alive = false; d.node.active = false; d.deadT = 2.6;
            this.fx.burst(d.x, d.y + 10, WHITE, 10, 140, 2.5, 0.35);
            this.hero.onEnemyKilled(d);
            this.skills[0]?.previewKill(this);
            return;
        }
        if (id !== 'oan_hon' && id !== 'huyet_no_an') return;
        this.deathDemoT -= dt;
        if (this.deathDemoT > 0) return;
        // Huyết Nổ Ấn: cho dấu đang gắn tự nổ, quái xung quanh vẫn sống để ăn sát thương
        if (id === 'huyet_no_an') {
            this.deathDemoT = 1.4;
            this.skills[0]?.previewKill(this);
            return;
        }
        // Oán Hồn: hạ một tượng đá để sinh hồn, hồn bay sang tượng khác
        this.deathDemoT = 0.75;
        const d = this.dummies[Math.floor(Math.random() * this.dummies.length)];
        if (!d) return;
        d.alive = false;
        this.deathDemo = true;
        maDeathQueue.push({ x: d.x, y: d.y });
        this.fx.burst(d.x, d.y + 10, MA_COL, 8, 160, 2.5, 0.35);
    }

    destroy() {
        this.hero.resetPreview();
        for (const s of this.skills) s.destroy();
        this.skills.length = 0;
        if (this.root.isValid) this.root.destroy();
    }
}
