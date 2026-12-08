import { Node, Graphics, Color, Label, Sprite, Mask, UITransform, EventTouch, EventMouse } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, setText, labelHeight, dragGuard, WHITE } from '../core/UI';
import type { Character } from '../data/Characters';
import { realmPower, auraStyleOf } from '../data/Realms';
import { BALANCE } from '../data/Balance';
import { Aura } from '../game/Aura';
import { Avatar } from '../game/Avatar';
import { Art, makePalette } from '../game/Art';
import { Fx, drawQiGather } from '../game/Fx';
import { Sprites } from '../game/Sprites';
import { Audio } from '../core/Audio';
import { SKILLS, Skill, SkillDef, skillIcon, maDeathQueue } from '../game/Skills';
import type { GameApi, Enemy, PlayerStats, ProjectileSpec } from '../game/Types';

const PROJ_SIZE: { [k: string]: number } = { sword: 72, orbit: 72, ma_viem: 64, ma_shadow: 64 };
const PROJ_ANGLE: { [k: string]: number } = { sword: -90, orbit: -90 };
const SPARK = ['fx_spark_0', 'fx_spark_1', 'fx_spark_2', 'fx_spark_3', 'fx_spark_4'];
const CIRCLE = ['fx_circle_0', 'fx_circle_1', 'fx_circle_2', 'fx_circle_3'];
const RUNEBURST = ['fx_runeburst_0', 'fx_runeburst_1', 'fx_runeburst_2', 'fx_runeburst_3', 'fx_runeburst_4', 'fx_runeburst_5'];
// vị trí các tượng đá luyện công quanh nhân vật
const DUMMY_POS = [[-230, 120], [230, 130], [-250, -120], [240, -130], [0, 220], [0, -215], [-80, 40], [90, -30]];
const ease01 = (k: number) => k * k * (3 - 2 * k);
const ARENA_W = 760, ARENA_H = 560, ZOOM = 0.9;

// ---- Tuyệt Kỹ Thiên Kiếm Phá Không (bản xem trước, cùng nhịp với Game.updateUlt) ----
const ROCK = ['fx_rock_8', 'fx_rock_9', 'fx_rock_10', 'fx_rock_11', 'fx_rock_12', 'fx_rock_13'];
const ULT_GOLD = new Color(255, 236, 160, 255), ULT_BLUE = new Color(159, 216, 255, 255), ULT_DARK = new Color(8, 12, 28, 255);
const ULT_TINT = [new Color(255, 255, 255, 255), new Color(205, 240, 255, 255), new Color(150, 215, 255, 255), new Color(255, 236, 160, 255), new Color(255, 250, 235, 255), new Color(255, 214, 110, 255)];
const U_RAISE = 0.3, U_LAUNCH = 1.15, U_RAIN0 = 1.3, U_RAIN1 = 3.3, U_DIVE = 3.35, U_IMPACT = 3.6, U_END = 4.3, U_FALL = 0.22;
const U_LOOP = 5.6; // nghỉ một chút rồi thi triển lại
const TAU = Math.PI * 2;
/** mục giả trong lưới chiêu: Tuyệt Kỹ riêng của Kiếm Tu; nút cấp 1..6 = Kiếm Đạo tầng 0..5 */
const ULT_DEF: SkillDef = {
    id: 'ult_thien_kiem', name: 'Thiên Kiếm Phá Không', short: 'TK', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: ['kiem_tu'],
    desc: [
        'Tuyệt Kỹ riêng của Kiếm Tu. Thanh Tuyệt Kỹ tự hồi theo thời gian; diệt yêu thú rút ngắn thêm, Yêu Vương góp nhiều hơn nhưng mỗi lượt chỉ giảm tối đa 25%. Đầy thì nhấn Space hoặc nút tròn để thi triển. Vạn kiếm mưa xuống khắp màn hình, rồi cự kiếm giáng vào kẻ địch mạnh nhất, sóng xung kích quét mọi kẻ địch trong tầm nhìn. Bất tử khi đang thi triển.',
        'Tầng 1 (Kiếm Khí): 90 thanh kiếm rơi',
        'Tầng 2 (Kiếm Ý): 120 thanh kiếm rơi',
        'Tầng 3 (Kiếm Thế): 150 thanh kiếm rơi',
        'Tầng 4 (Kiếm Tâm): 180 thanh kiếm rơi',
        'Tầng 5 (Nhân Kiếm Hợp Nhất): 210 thanh kiếm rơi, hồi nhanh hơn 15%, thêm 4 cự kiếm phụ nổ quanh tâm',
    ],
};
/** mục giả trong lưới chiêu: Tuyệt Kỹ riêng của Phù Tu; nút cấp 1..6 = 5 nhịp ngũ hành + nhịp cuối */
const PHU_ULT_DEF: SkillDef = {
    id: 'ult_ngu_hanh', name: 'Ngũ Hành Thiên Phù Trận', short: 'NH', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: ['phu_tu'],
    desc: [
        'Tuyệt Kỹ riêng của Phù Tu. Năm lá phù ngũ hành bay quanh người, lần lượt giáng xuống toàn màn hình rồi kết thúc bằng một vụ nổ lớn. Bất tử khi đang thi triển.',
        'Tầng 1 Kim Ấn: sát thương và đẩy lùi kẻ địch trong tầm nhìn.',
        'Tầng 2 Mộc Ấn: hồi sinh lực cho bản thân.',
        'Tầng 3 Thuỷ Ấn: đóng băng kẻ địch thường, Yêu Vương chỉ bị chậm.',
        'Tầng 4 Hoả Ấn: thiêu đốt kẻ địch trong 4 giây.',
        'Tầng 5 Thổ Ấn: đẩy lùi mạnh, nhịp cuối Ngũ Hành Quy Nhất nổ tung.',
    ],
};
const PHU_ELEM = [hex('#ffe28a'), hex('#6fe39a'), hex('#8fd3ff'), hex('#ff8a4a'), hex('#d8a05a')];
const P_RAISE = 0.5, P_PULSE0 = 0.6, P_GAP = 0.5, P_FINAL = 3.1, P_END = 3.8, P_LOOP = 4.9;
/** mục giả trong lưới chiêu: Tuyệt Kỹ riêng của Ma Tu; nút cấp 1..6 = tầng Ma Đạo 0..5 */
const MA_ULT_DEF: SkillDef = {
    id: 'ult_hoa_ma', name: 'Hóa Ma', short: 'HM', kind: 'active', maxLevel: 6, color: '#cc3355', chars: ['ma_tu'],
    desc: [
        'Tuyệt Kỹ riêng của Ma Tu. Nhập ma hồi đầy sinh lực rồi hóa ma: sóng ma khí đẩy lùi và gây sát thương quanh thân, giữ chân thân ma 14 giây, sát thương +40%, tốc độ +18%, tầm đánh +30%, giáp +2, hồi 0.8 sinh lực mỗi giây. Bất tử khi biến hình.',
        'Tầng 1 Huyết Ma: hóa ma 16 giây, sát thương +50%, tốc độ +21%, tầm đánh +35%, giáp +3, hồi 1.2 sinh lực mỗi giây, thân ma lớn hơn.',
        'Tầng 2 Hồn Ma: hóa ma 18 giây, sát thương +60%, tốc độ +23%, tầm đánh +40%, giáp +4, hồi 1.6 sinh lực mỗi giây, thân ma lớn hơn.',
        'Tầng 3 Ma Thần: hóa ma 20 giây, sát thương +70%, tốc độ +26%, tầm đánh +45%, giáp +5, hồi 2.0 sinh lực mỗi giây, thân ma lớn hơn.',
        'Tầng 4 Ma Vương: hóa ma 22 giây, sát thương +80%, tốc độ +28%, tầm đánh +50%, giáp +6, hồi 2.4 sinh lực mỗi giây, thân ma lớn hơn.',
        'Tầng 5 Thiên Ma: hóa ma 24 giây, sát thương +90%, tốc độ +31%, tầm đánh +55%, giáp +7, hồi 2.8 sinh lực mỗi giây, thân ma lớn nhất.',
    ],
};
const MA_COL = hex('#cc3355'), MA_LIGHT = hex('#e0a0c0');
const M_RAISE = 0.3, M_SWITCH = 0.9, M_BURST = 1.5, M_END = 1.8, M_LOOP = 7.0;

/** icon chiêu; Tuyệt Kỹ dùng vòng phù văn, khớp với nút tròn trong trận */
function iconOf(parent: Node, d: SkillDef, size: number, x: number, y: number): Node {
    if ((d === ULT_DEF || d === PHU_ULT_DEF || d === MA_ULT_DEF) && Sprites.has('fx_runes_0')) return Sprites.make(parent, 'fx_runes_0', size, size, x, y).node;
    return skillIcon(parent, d, size, x, y);
}

interface Dummy extends Enemy { hx: number; hy: number; }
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
    private char: Character;
    private world: Node;
    private aura: Aura;
    private avatar: Avatar | null;
    private dummies: Dummy[] = [];
    private projs: Proj[] = [];
    private projPool: { [k: string]: Node[] } = {};
    private texts: DmgText[] = [];
    private textLayer: Node;
    private skills: Skill[] = [];
    private defs: SkillDef[];
    private sel = 0; // chỉ số kỹ năng đang xem
    private level = 1;
    private realm = 0;
    private shakeAmt = 0;
    private btQueue: { at: number; fn: () => void }[] = [];
    private skillBtns: Node[] = [];
    private perPage = 6; // 2 hàng x 3 cột mỗi trang
    private skillPage = 0;
    private skillLayout: () => void = () => { };
    private pageL: Label = null as any;
    private pagerNodes: Node[] = [];
    private lvlBtns: Node[] = [];
    private realmBtns: Node[] = [];
    private selG: Graphics;
    private titleL: Label;
    private titleIcon: Node | null = null;
    private titleX = 0;
    private descLs: Label[] = [];
    private descTop = 0;
    private realmL: Label;
    private realmDescL: Label;
    private lvlHdr: Label = null as any;
    // Tuyệt Kỹ xem trước
    private ultT = -1; // < 0: không chạy
    private ultSpawned = 0;
    private ultDrops: number[] = []; // x, y, thời điểm chạm đất
    private ultHeld: Sprite | null = null;
    private ultG: Graphics = null as any; // trời tối (trong sân, dưới nhân vật và tượng)
    private ultFrame: Graphics = null as any; // khung điện ảnh + chớp sáng (toạ độ khung sân)
    private ultTitle: Label = null as any;
    private ultSub: Label = null as any;
    private ultFlash = 0;
    private ultKind: 'kiem' | 'phu' | 'ma' = 'kiem';
    private ultPulses = 0;
    private ultFinal = false;
    private ultTx = 0; private ultTy = 0;
    private dummyId = 1;
    // tượng đá bất tử nên giả lập hạ gục cho chiêu cần quái chết: Oán Hồn, Huyết Nổ Ấn
    private deathDemo = false;
    private deathDemoT = 0;
    private tmp = new Color();
    private onClose: () => void;
    private portrait = false; // màn dọc
    private skillWrap: Node | null = null; private realmWrap: Node | null = null;
    private tabBtnsP: Node[] = [];
    // màn dọc: 2 tab nằm trong khung cắt (vTop..vBot, toạ độ bảng), kéo để cuộn tab đang mở
    private clipN: Node | null = null;
    private vTop = 0; private vBot = 0; private scrollBaseX = 0; private scrollBaseY = 0;
    private scroll = 0; private dragging = false; private dragStartY = 0; private dragPrevY = 0;
    private aW = ARENA_W; private aH = ARENA_H; private zm = ZOOM; // màn dọc: sân nhỏ hơn, nằm trên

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
        if (char.id === 'kiem_tu') this.defs.unshift(ULT_DEF); // Tuyệt Kỹ riêng đứng đầu
        else if (char.id === 'phu_tu') this.defs.unshift(PHU_ULT_DEF);
        else if (char.id === 'ma_tu') this.defs.unshift(MA_ULT_DEF);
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
        this.ultG = mkGfx('UltDark', this.world);
        const actors = mkNode('Actors', this.world);
        this.projLayer = mkNode('Proj', this.world);
        this.fx = new Fx(this.world);
        this.fx.ground.parent = auraLayer; // hiệu ứng mặt đất nằm dưới nhân vật, giống trong trận
        this.textLayer = mkNode('Texts', this.world);
        this.aura = new Aura(auraLayer, char.realms, auraStyleOf(char.id));
        for (let i = 0; i < DUMMY_POS.length; i++) this.makeDummy(actors, DUMMY_POS[i][0], DUMMY_POS[i][1]);
        this.avatar = Avatar.create(actors, char.id, char.weapon, char.realms);
        // nhân vật chưa có sprite trong atlas: vẽ bằng code như trong trận
        if (!this.avatar) Art.cultivator(mkNode('Art', actors).addComponent(Graphics), makePalette(char.robe, char.robe2, char.hair, char.accent, char.weapon));
        this.aura.front.parent = this.projLayer; // lớp trước nhân vật (mây kiếp, sét...)
        this.ultFrame = mkGfx('UltFrame', clip);
        const tY = this.aH / 2 - (P ? 52 : 70);
        const phu = char.id === 'phu_tu', ma = char.id === 'ma_tu';
        const ultName = ma ? 'NHẬP MA HÓA MA' : phu ? 'NGŨ HÀNH THIÊN PHÙ TRẬN' : 'THIÊN KIẾM PHÁ KHÔNG';
        const ultBy = ma ? 'Tuyệt kỹ của Ma Tu' : phu ? 'Tuyệt kỹ của Phù Tu' : 'Tuyệt kỹ của Kiếm Tu';
        this.ultTitle = mkLabel(clip, ultName, P ? 24 : 38, ULT_GOLD, 0, tY, { bold: true, outline: true });
        this.ultSub = mkLabel(clip, ultBy, P ? 13 : 17, ma ? MA_COL : ULT_BLUE, 0, tY - (P ? 26 : 38), { outline: true });
        this.ultTitle.node.active = this.ultSub.node.active = false;

        // ---------- bảng điều khiển (bên phải) ----------
        let px0: number, pw: number, L: Node, y: number;
        if (P) {
            // màn dọc: một khung bảng điều khiển dưới sân tập, chia 2 tab: Công pháp / Aura (cảnh giới)
            const sTop = ay - this.aH / 2 - 14, sBot = -h / 2 + 80;
            pw = w - 24; px0 = -pw / 2;
            panel(mkGfx('Panel', this.root), -pw / 2, sBot, pw, sTop - sBot, 14, rgba(18, 22, 36, 240), rgba(255, 255, 255, 40), 2);
            L = this.root;
            this.selG = mkGfx('Sel', this.root);
            y = sTop - 18;
        } else {
            px0 = -w / 2 + 24 + this.aW + 24; pw = w / 2 - 24 - px0;
            const pg = mkGfx('Panel', this.root);
            panel(pg, px0, -h / 2 + 16, pw, h - 32, 14, rgba(18, 22, 36, 240), rgba(255, 255, 255, 40), 2);
            L = this.root;
            this.selG = mkGfx('Sel', this.root);
            y = h / 2 - 44;
        }
        const pcx = px0 + pw / 2;
        mkLabel(L, char.name + ' (' + char.title + ')', P ? 14 : 18, WHITE, pcx, y, { bold: true, outline: true, width: P ? pw - 24 : undefined, align: 'center' });
        y -= 34;
        // 2 tab nằm cùng một hàng ngay dưới tên nhân vật
        const tw2 = (pw - 24 - 8) / 2;
        const tabPair = (k: number, text: string, dx: number) => {
            const on = mkButton(L, text, pcx + dx, y, tw2, 36, '#5a6fa8', () => this.showTab(k), 16);
            const off = mkButton(L, text, pcx + dx, y, tw2, 36, '#161c2c', () => this.showTab(k), 16);
            on.getComponentInChildren(Label)!.color = hex('#ffd76a');
            return [on, off];
        };
        this.tabBtnsP = [...tabPair(0, 'Công pháp', -(tw2 / 2 + 4)), ...tabPair(1, 'Cảnh giới', tw2 / 2 + 4)];
        y -= 38; // dưới hàng tab, rồi mới đến nội dung
        const contentTop = y;
        // khung cuộn cho cả 2 màn: màn dọc kéo ngón tay, màn ngang lăn bánh xe chuột (cùng một cột nội dung)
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
            const btn = mkButton(skillWrap, d.name, 0, 0, bw, bh, '#2a3448', () => this.selectSkill(i), P ? 14 : 13);
            // icon chiêu bên trái, chữ lùi sang phải nhường chỗ; mọi nút cùng một màu chữ
            const isz = 24;
            iconOf(btn, d, isz, -bw / 2 + 6 + isz / 2, 0);
            const bl = btn.getComponentInChildren(Label)!;
            if (d === ULT_DEF || d === PHU_ULT_DEF) bl.color = hex('#ffd76a');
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
            mkButton(skillWrap, '<', px0 + 38, pagerY, 40, 26, '#2a3448', () => turn(-1), 14),
            mkButton(skillWrap, '>', px0 + pw - 38, pagerY, 40, 26, '#2a3448', () => turn(1), 14),
        ];
        this.pageL = mkLabel(skillWrap, '', 14, WHITE, pcx, pagerY, { bold: true });
        this.pagerNodes = pager.concat([this.pageL.node]);
        this.pagerNodes.forEach(n => n.active = pages > 1);
        this.skillLayout();
        y = pagerY - (P ? 54 : 30);
        this.lvlHdr = mkLabel(skillWrap, 'Cấp', 15, hex('#9fd8ff'), px0 + 18, y, { anchorX: 0, bold: true });
        const lw = (pw - 80) / 6;
        for (let i = 1; i <= 6; i++) {
            this.lvlBtns.push(mkButton(skillWrap, '' + i, px0 + 62 + lw / 2 + (i - 1) * lw, y, lw - 6, P ? 38 : 30, '#2a3448', () => this.selectLevel(i), 15));
        }
        y -= P ? 54 : 30;
        this.titleL = mkLabel(skillWrap, '', 17, WHITE, px0 + 18, y, { anchorX: 0, bold: true });
        this.titleX = px0 + 18;
        y -= P ? 32 : 26;
        // mô tả neo mép trên; dòng 0 có thể dài 2 dòng -> chừa chỗ (vị trí dòng sau tính lại theo chiều cao thật)
        this.descTop = y;
        for (let i = 0; i < 6; i++) {
            this.descLs.push(mkLabel(skillWrap, '', P ? 12 : 13, rgba(200, 205, 220), px0 + 18, y, { anchorX: 0, width: pw - 36, anchorY: 1 }));
        }
        y = contentTop - 34; // cùng vị trí bắt đầu như tab Công pháp
        const rw = (pw - 48) / 3, rr = P ? 50 : 36; // rr: khoảng cách giữa các hàng nút cảnh giới
        const realms = this.char.realms;
        for (let i = 0; i < realms.length; i++) {
            const bx = px0 + 18 + rw / 2 + (i % 3) * (rw + 6), by = y - Math.floor(i / 3) * rr;
            const b = mkButton(realmWrap, realms[i].name, bx, by, rw, P ? 38 : 30, '#232b3c', () => this.selectRealm(i, true), 14);
            b.getComponentInChildren(Label)!.color = hex(realms[i].c1);
            this.realmBtns.push(b);
        }
        y -= (Math.ceil(realms.length / 3) - 1) * rr + (P ? 62 : 40); // từ hàng nút cuối xuống tên cảnh giới
        this.realmL = mkLabel(realmWrap, '', 15, WHITE, px0 + 18, y, { anchorX: 0, bold: true });
        // neo mép trên: mô tả dài 2 dòng (Hợp Thể, Đại Thừa, Độ Kiếp...) mọc xuống dưới thay vì đè lên tên cảnh giới
        this.realmDescL = mkLabel(realmWrap, '', 13, rgba(190, 195, 215), px0 + 18, y - (P ? 26 : 12), { anchorX: 0, width: pw - 36, anchorY: 1 });
        this.skillWrap = skillWrap; this.realmWrap = realmWrap;
        mkButton(this.root, '← Quay lại', pcx, -h / 2 + 46, pw - 36, 44, '#5a3030', () => this.onClose(), 18);

        this.selectRealm(0, false);
        this.selectSkill(0);
        this.showTab(0);
    }

    /** 0 = Công pháp, 1 = Cảnh giới */
    private showTab(i: number) {
        if (!this.skillWrap || !this.realmWrap) return;
        this.skillWrap.active = i === 0;
        this.realmWrap.active = i === 1;
        for (let k = 0; k < 2; k++) {
            this.tabBtnsP[2 * k].active = k === i;     // nút đang chọn
            this.tabBtnsP[2 * k + 1].active = k !== i; // nút chưa chọn
        }
        this.scroll = 0; // đổi tab thì cuộn về đầu
        this.applyScroll();
    }

    /** kéo ngón tay trên khung cắt: nội dung đi theo tay; kéo quá 8px thì coi là cuộn, không bấm nút */
    private onDrag(y: number) {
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
    private maxScroll(): number {
        const wrap = this.skillWrap!.active ? this.skillWrap! : this.realmWrap!;
        let low = Infinity;
        for (const c of wrap.children) {
            const t = c.getComponent(UITransform);
            if (!c.active || !t) continue;
            low = Math.min(low, c.position.y - t.anchorY * t.height);
        }
        return Math.max(0, this.vBot - low + 8);
    }

    /** lăn bánh xe (dy > 0 là cuộn xuống), kẹp trong khoảng cuộn hợp lệ */
    private scrollBy(dy: number) {
        this.scroll = Math.max(0, Math.min(this.maxScroll(), this.scroll + dy));
        this.applyScroll();
    }

    private applyScroll() {
        this.skillWrap!.setPosition(this.scrollBaseX, this.scrollBaseY + this.scroll);
        this.realmWrap!.setPosition(this.scrollBaseX, this.scrollBaseY + this.scroll);
        this.drawSelection();
    }

    // ---------------- dựng cảnh ----------------
    private buildGround() {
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

    private makeDummy(parent: Node, x: number, y: number) {
        const node = mkNode('Dummy', parent, x, y);
        Sprites.make(node, 'fx_shadow', 56, 56, 0, -30).color = new Color(0, 0, 0, 110);
        const body = mkNode('Body', node);
        const sp = Sprites.has('mon_thach') ? Sprites.make(body, 'mon_thach', 72, 72, 0, 6) : null;
        const d = {
            id: this.dummyId++, def: null as any, node, body, flash: body, ring: body, bar: null as any, sprite: sp,
            dir: 0, face: 1, faceT: 0, animT: 0, x, y, kx: 0, ky: 0, hp: 1e9, maxHp: 12000, dmg: 0, speed: 0, radius: 24, xp: 0,
            alive: true, elite: false, boss: false, flashT: 0, slowT: 0, slowMul: 1, atkT: 0, shootT: 0,
            dashT: 0, dashCd: 0, dashX: 0, dashY: 0, hitT: {}, hx: x, hy: y,
        } as Dummy;
        this.dummies.push(d);
    }

    private calcStats(): PlayerStats {
        const b = this.char.base, r = realmPower(this.realm, this.char.realms);
        return {
            maxHp: b.maxHp, speed: b.speed, armor: b.armor,
            dmgMult: b.dmgMult * (1 + BALANCE.realmDmg * r), cdMult: b.cdMult, areaMult: b.areaMult * (1 + 0.03 * r),
            xpMult: 1, regen: 0, pickup: b.pickup, crit: b.crit + 0.01 * r, projBonus: 0,
        };
    }

    // ---------------- lựa chọn ----------------
    private selectSkill(i: number) {
        this.sel = i;
        this.ultKind = this.defs[i] === PHU_ULT_DEF ? 'phu' : this.defs[i] === MA_ULT_DEF ? 'ma' : 'kiem';
        const pg = Math.floor(i / this.perPage);
        if (pg !== this.skillPage) {
            this.skillPage = pg;
            this.skillLayout();
        }
        this.rebuildSkills();
    }

    private selectLevel(lv: number) {
        this.level = lv;
        this.rebuildSkills();
    }

    private selectRealm(k: number, effect: boolean) {
        this.realm = Math.max(0, Math.min(this.char.realms.length - 1, k));
        this.stats = this.calcStats();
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

    /** hình đột phá riêng của hệ; chưa có thì dùng bộ Kiếm Tu */
    private btFrame(k: number): string {
        const st = auraStyleOf(this.char.id);
        if (st !== 'kiem') {
            const own = 'breakthrough_' + st + '_' + k;
            if (Sprites.has(own)) return own;
        }
        return 'breakthrough_' + k;
    }

    /** hiệu ứng đột phá giống gameplay; Độ Kiếp có màn bão lôi riêng */
    private playBreakthrough(k: number, c: Color) {
        this.btQueue.length = 0;
        const bt = this.btFrame(k);
        if (k === 8 && Sprites.has(bt)) {
            this.kiepPreview(c);
            return;
        }
        if (Sprites.has(bt)) {
            this.fx.ring(0, 0, 16, 280, c, 0.6, 8);
            if (auraStyleOf(this.char.id) === 'kiem' && (k === 4 || k === 5)) {
                this.fx.spr(bt, 0, -20, 200, 1.4, { s1: 1.7, spin: 40, ground: true });
            } else {
                this.fx.spr(bt, 0, 8, 200, 1.4, { s1: 1.6, spin: k === 2 ? 30 : k === 1 ? 20 : 0 });
            }
        } else {
            this.fx.ring(0, 0, 20, 360, c, 0.8, 10);
            this.fx.ring(0, 0, 10, 220, WHITE, 0.6, 6);
            this.fx.spr(CIRCLE, 0, 4, 160, 0.7, { s1: 4, tint: c });
            this.fx.spr(RUNEBURST, 0, 8, 192, 1.0, { s1: 1.5 });
        }
        this.fx.burst(0, 0, c, 40, 380, 4, 1.0);
        this.shake(8);
    }

    private scheduleBt(delay: number, fn: () => void) {
        this.btQueue.push({ at: this.time + delay, fn });
    }

    /** Độ Kiếp: nhiều lớp mây, sét dồn dập, sóng xung kích và nhát cuối */
    private kiepPreview(c: Color) {
        const kc = hex('#c896ff');
        const kh = hex('#faf0ff');
        this.fx.spr('breakthrough_8', 0, 110, 240, 1.6, { s1: 1.9, spin: 8 });
        this.fx.spr('breakthrough_8', -80, 96, 170, 1.5, { s1: 1.5, spin: -14 });
        this.fx.spr('breakthrough_8', 80, 94, 170, 1.5, { s1: 1.5, spin: 14 });
        this.fx.streak(0, 500, 0, 0, kh, 0.55, 14);
        this.fx.streak(0, 500, 0, 0, kc, 0.8, 8);
        this.fx.ring(0, 0, 30, 420, c, 0.9, 12);
        this.fx.ring(0, 0, 10, 300, WHITE, 0.6, 6);
        this.fx.flash(0, 0, 150, kh, 0.5);
        this.fx.burst(0, 0, kc, 70, 480, 5, 1.2);
        this.fx.burst(0, 0, WHITE, 35, 360, 4, 0.9);
        this.shake(20);
        Audio.play('thunder');

        const strike = (delay: number, n: number) => {
            this.scheduleBt(delay, () => {
                for (let i = 0; i < n; i++) {
                    const top = (Math.random() - 0.5) * 180;
                    const mid = (Math.random() - 0.5) * 120;
                    const hx = (Math.random() - 0.5) * 120;
                    const hy = (Math.random() - 0.5) * 60;
                    this.fx.bolt([top, 500, mid, 260, hx, hy], i % 2 ? kh : kc, 0.3 + Math.random() * 0.15, 4 + Math.random() * 3);
                    this.fx.flash(hx, hy, 70 + Math.random() * 50, kh, 0.3);
                }
                this.fx.ring(0, 0, 40, 280 + Math.random() * 140, kc, 0.45, 6);
                this.shake(10);
            });
        };
        strike(0.12, 4);
        strike(0.3, 5);
        strike(0.5, 4);
        strike(0.72, 6);
        strike(0.95, 5);

        this.scheduleBt(1.12, () => {
            this.fx.spr('breakthrough_8', 0, 80, 280, 0.55, { s1: 1.35 });
            this.fx.bolt([0, 520, -30, 260, 0, 0], kh, 0.4, 10);
            this.fx.bolt([-40, 520, 45, 250, 0, 8], WHITE, 0.35, 6);
            this.fx.ring(0, 0, 20, 560, WHITE, 0.7, 14);
            this.fx.flash(0, 0, 240, WHITE, 0.5);
            this.fx.burst(0, 0, kh, 90, 600, 6, 1.1);
            this.shake(24);
            Audio.play('lightning');
        });
    }

    /** điểm nhấn ngoại hình mới có ở cảnh giới k */

    private rebuildSkills() {
        for (const s of this.skills) s.destroy();
        this.skills.length = 0;
        this.fx.clearAll();
        for (const p of this.projs) { p.node.active = false; this.projPool[p.kind].push(p.node); }
        this.projs.length = 0;
        // tượng đá: bỏ trạng thái của chiêu cũ (bị làm chậm / đang trôi về chỗ / số sát thương còn bay)
        for (const d of this.dummies) {
            d.slowT = 0; d.flashT = 0; d.kx = 0; d.ky = 0; d.hitT = {}; d.phuAn = 0; d.phuT = 0;
            d.alive = true;
            d.x = d.hx; d.y = d.hy;
            d.node.setPosition(d.x, d.y);
        }
        this.deathDemo = false; this.deathDemoT = 0;
        maDeathQueue.length = 0;
        for (const t of this.texts) t.label.node.destroy();
        this.texts.length = 0;
        this.resetUlt();
        const ult = this.defs[this.sel] === ULT_DEF || this.defs[this.sel] === PHU_ULT_DEF || this.defs[this.sel] === MA_ULT_DEF;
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
        setText(this.titleL, ult ? '' : d.name + ' (cấp ' + this.level + ')');
        if (ult) {
            setText(this.ultSub, this.defs[this.sel] === PHU_ULT_DEF ? 'Tuyệt kỹ của Phù Tu - Tầng ' + (this.level - 1)
                : this.defs[this.sel] === MA_ULT_DEF ? 'Tuyệt kỹ của Ma Tu - Tầng ' + (this.level - 1)
                : 'Tuyệt kỹ của Kiếm Tu');
        }
        // icon chiêu trước tiêu đề; tiêu đề một màu chung cho mọi chiêu
        if (this.titleIcon) { this.titleIcon.destroy(); this.titleIcon = null; }
        if (!ult) {
            const tp = this.titleL.node.position;
            this.titleIcon = iconOf(this.titleL.node.parent!, d, 28, this.titleX + 14, tp.y);
            this.titleL.node.setPosition(this.titleX + 34, tp.y);
        }
        for (let i = 0; i < this.descLs.length; i++) {
            const line = i < d.desc.length ? (i === 0 || ult ? d.desc[i] : 'Cấp ' + (i + 1) + ': ' + d.desc[i]) : '';
            setText(this.descLs[i], line);
            this.descLs[i].color = i < this.level ? rgba(225, 235, 250) : rgba(120, 125, 140); // cấp chưa đạt thì mờ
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
    private drawSelection() {
        const g = this.selG;
        g.clear();
        g.lineWidth = 3;
        g.strokeColor = hex('#ffd76a');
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
        let dmg = base * this.stats.dmgMult;
        const crit = Math.random() < this.stats.crit;
        if (crit) dmg *= 2;
        dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2)));
        if (maxFrac && maxFrac > 0 && e.maxHp > 0) dmg = Math.min(dmg, Math.max(1, Math.round(e.maxHp * maxFrac)));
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
    castPose(pose: 'atk' | 'jmp' | 'raise', dur: number) { this.avatar?.act(pose, dur); }

    shake(a: number) {
        this.shakeAmt = Math.max(this.shakeAmt, a);
    }

    private dmgText(x: number, y: number, s: string, crit: boolean) {
        if (this.texts.length > 40) return;
        const label = mkLabel(this.textLayer, s, crit ? 24 : 17, crit ? hex('#ffd34d') : WHITE, x, y, { bold: true, outline: true });
        this.texts.push({ label, x: x + (Math.random() - 0.5) * 16, y, t: 0 });
    }

    // ---------------- vòng lặp ----------------
    update(dt: number) {
        dt = Math.min(dt, 1 / 30);
        this.time += dt;
        while (this.btQueue.length && this.btQueue[0].at <= this.time) this.btQueue.shift()!.fn();
        const t = this.time;
        if (this.avatar) this.avatar.update(dt, t, false, 0, 0);
        // Tuyệt Kỹ: nhân vật bay lên và phóng to -> aura bay và phóng to theo (giống Game)
        const av = this.ultT >= 0 ? this.avatar : null, big = av ? av.node.scale.x : 1;
        this.aura.setPosition(0, av ? av.lift * big : 0);
        this.aura.setScale(big);
        this.aura.update(dt, this.realm, t);
        this.runDeathDemo(dt);
        for (const s of this.skills) s.update(dt, this);
        if (this.deathDemo) {
            for (const d of this.dummies) d.alive = true;
            this.deathDemo = false;
        }
        if (this.ultT >= 0) {
            if (this.ultKind === 'phu') this.updateUltPhu(dt);
            else if (this.ultKind === 'ma') this.updateUltMa(dt);
            else this.updateUlt(dt);
        }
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

    private updateProjectiles(dt: number) {
        for (let i = this.projs.length - 1; i >= 0; i--) {
            const p = this.projs[i];
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.node.setPosition(p.x, p.y);
            for (const e of this.dummies) {
                if (p.hit.has(e.id)) continue;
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

    private updateDummies(dt: number) {
        for (const d of this.dummies) {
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
    private runDeathDemo(dt: number) {
        const id = this.defs[this.sel].id;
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

    // ---------------- Tuyệt Kỹ xem trước ----------------
    private resetUlt() {
        this.ultT = -1;
        this.ultSpawned = 0;
        this.ultDrops.length = 0;
        this.ultFlash = 0;
        this.ultPulses = 0;
        this.ultFinal = false;
        if (this.ultHeld) { this.ultHeld.node.destroy(); this.ultHeld = null; }
        this.ultG.clear();
        this.ultFrame.clear();
        this.ultTitle.node.active = this.ultSub.node.active = false;
        if (this.avatar) {
            this.avatar.lift = 0;
            this.avatar.node.setScale(1, 1, 1);
            this.avatar.setSkinOverride(null);
            this.avatar.glowTint = null;
        }
    }

    /** Thiên Kiếm Phá Không chạy lặp: nhún người -> giơ cự kiếm -> phóng lên trời -> mưa kiếm -> vút lên bổ xuống, cự kiếm giáng */
    private updateUlt(dt: number) {
        const T0 = this.ultT;
        this.ultT += dt;
        const T = this.ultT;
        if (T >= U_LOOP) { this.resetUlt(); this.ultT = 0; return; }
        const passed = (m: number) => T0 < m && T >= m;
        const ease = (k: number) => k * k * (3 - 2 * k);
        const tier = this.level - 1, av = this.avatar, fx = this.fx;
        const tint = ULT_TINT[tier];
        if (T0 === 0) Audio.play('breakthrough'); // âm thanh theo đúng các mốc của Game.updateUlt
        // ---- động tác nhân vật ----
        let lift = 0;
        if (T < U_RAISE) { av?.act('jmp', 0.1); lift = -3 * Math.sin(T / U_RAISE * Math.PI); }
        else if (T < U_DIVE) { av?.act('raise', 0.1); lift = 34 * ease(Math.min(1, (T - U_RAISE) / 0.5)) + Math.sin(T * 3) * 3; }
        else if (T < U_IMPACT) {
            const k = (T - U_DIVE) / (U_IMPACT - U_DIVE);
            if (k < 0.45) { av?.act('jmp', 0.1); lift = 34 + 40 * ease(k / 0.45); }
            else { av?.act('atk', 0.1); lift = 74 * (1 - ease((k - 0.45) / 0.55)); }
        } else if (T < U_END - 0.3) av?.act('atk', 0.1);
        const big = T < U_END ? 1 + 0.4 * ease(Math.min(1, T / 0.3)) * (T > U_END - 0.4 ? Math.max(0, (U_END - T) / 0.4) : 1) : 1;
        if (av) {
            av.lift = lift;
            av.node.setScale(big, big, 1);
            const top = av.node.parent!.children.length - 1; // nổi lên trên tượng đá
            if (av.node.getSiblingIndex() !== top) av.node.setSiblingIndex(top);
        }
        // ---- cự kiếm trên tay ----
        if (T >= U_RAISE && T < U_LAUNCH && av) {
            if (!this.ultHeld && Sprites.has('proj_bigsword')) this.ultHeld = Sprites.make(av.node, 'proj_bigsword', 128, 128);
            if (this.ultHeld) {
                const k = ease(Math.min(1, (T - U_RAISE) / 0.4));
                this.ultHeld.node.setPosition(0, 8 + lift + 50 + 34 * k);
                this.ultHeld.node.setScale(0.4 + 0.6 * k, 0.4 + 0.6 * k, 1);
                const zap = 0.5 + 0.5 * Math.sin(T * 30);
                this.tmp.set(255, 236 + 19 * zap, 160 + 95 * zap, 255);
                this.ultHeld.color = this.tmp;
                if (Math.random() < 0.5) fx.spr(SPARK, (Math.random() - 0.5) * 30 * big, (8 + lift + 60 + Math.random() * 70) * big, 40, 0.18, { tint: ULT_GOLD });
            }
            if (Math.random() < 0.7) {
                const a = Math.random() * TAU, r = 120 + Math.random() * 80, hy = (8 + lift + 80) * big;
                fx.particle(Math.cos(a) * r, hy + Math.sin(a) * r, -Math.cos(a) * r * 6, -Math.sin(a) * r * 6, 0.16, 3, Math.random() < 0.5 ? ULT_BLUE : ULT_GOLD, 0);
            }
        }
        if (passed(U_RAISE + 0.25)) { this.ultTitle.node.active = this.ultSub.node.active = true; this.shake(5); Audio.play('slash'); }
        if (passed(U_LAUNCH)) {
            if (this.ultHeld) { this.ultHeld.node.destroy(); this.ultHeld = null; }
            const hy = (8 + lift + 70) * big;
            if (Sprites.has('proj_bigsword')) fx.spr('proj_bigsword', 0, hy, 144, 0.3, { vy: 2600, tint: ULT_GOLD });
            fx.streak(0, hy, 0, hy + 900, WHITE, 0.35, 10);
            fx.ring(0, hy, 10, 200, ULT_GOLD, 0.45, 6);
            this.ultFlash = 0.25;
            this.shake(10);
            Audio.play('lightning');
        }
        // ---- mưa kiếm: số thanh theo tầng (bằng nửa trong trận vì sân nhỏ) ----
        const hw = this.aW / 2 / this.zm - 20, hh = this.aH / 2 / this.zm - 20;
        if (T >= U_RAIN0 && T < U_RAIN1) {
            const total = (60 + 30 * tier) / 2;
            const want = Math.min(total, Math.floor(total * (T - U_RAIN0) / (U_RAIN1 - U_RAIN0)) + 1);
            while (this.ultSpawned < want) {
                this.ultSpawned++;
                let x = (Math.random() * 2 - 1) * hw, y = (Math.random() * 2 - 1) * hh;
                if (Math.random() < 0.45) {
                    const e = this.dummies[Math.floor(Math.random() * this.dummies.length)];
                    x = e.hx + (Math.random() - 0.5) * 16; y = e.hy + (Math.random() - 0.5) * 16;
                }
                if (Math.abs(x) < 70 && Math.abs(y) < 90) x += x < 0 ? -90 : 90; // chừa chỗ quanh nhân vật
                const V = 1500, bg = Math.random() < 0.2;
                fx.spr('proj_sword', x, y + V * U_FALL + 20, bg ? 84 : 60, U_FALL, { rot: 180, vy: -V, tint: bg ? ULT_GOLD : tint });
                fx.streak(x, y + 340, x, y + 40, ULT_BLUE, U_FALL + 0.08, bg ? 4 : 2);
                this.ultDrops.push(x, y, T + U_FALL);
            }
        }
        for (let i = 0; i < this.ultDrops.length;) {
            if (this.ultDrops[i + 2] > T) { i += 3; continue; }
            const x = this.ultDrops[i], y = this.ultDrops[i + 1];
            this.ultDrops.splice(i, 3);
            for (const e of this.enemiesInRadius(x, y, 46)) this.damageEnemy(e, 34);
            fx.spr('proj_sword', x, y + 22, 52, 0.45, { rot: 180, tint });
            fx.spr(SPARK, x, y, 48, 0.2);
            fx.ring(x, y, 4, 40, ULT_BLUE, 0.25, 2);
            if (Math.random() < 0.25) { this.shake(3); Audio.play('impact', 0.5); }
        }
        // ---- cự kiếm giáng vào một tượng đá ----
        if (passed(U_DIVE)) {
            const e = this.dummies[Math.floor(Math.random() * this.dummies.length)];
            this.ultTx = e.hx; this.ultTy = e.hy;
            const V = 2600, fall = U_IMPACT - U_DIVE;
            if (Sprites.has('proj_bigsword')) fx.spr('proj_bigsword', this.ultTx, this.ultTy + 64 + V * fall, 288, fall, { rot: 180, vy: -V, tint: ULT_GOLD });
            fx.streak(this.ultTx, this.ultTy + 900, this.ultTx, this.ultTy + 80, ULT_GOLD, fall + 0.1, 14);
            Audio.play('slash');
        }
        if (passed(U_IMPACT)) {
            const tx = this.ultTx, ty = this.ultTy;
            this.ultFlash = 0.35;
            this.shake(18);
            Audio.play('bossdie');
            Audio.play('thunder');
            if (Sprites.has('proj_bigsword')) fx.spr('proj_bigsword', tx, ty + 120, 288, 1.4, { rot: 180, tint: ULT_GOLD });
            fx.ring(tx, ty, 20, 520, ULT_GOLD, 0.7, 10);
            fx.ring(tx, ty, 10, 320, WHITE, 0.45, 6);
            fx.burst(tx, ty, ULT_GOLD, 60, 520, 5, 0.9);
            fx.spr(RUNEBURST, tx, ty, 320, 0.9, { s1: 1.8, tint: ULT_GOLD });
            fx.spr(ROCK, tx, ty, 320, 0.9);
            fx.spr(CIRCLE, tx, ty, 256, 0.5, { s1: 2.2 });
            if (tier >= 5 && Sprites.has('proj_bigsword')) {
                for (let i = 0; i < 4; i++) {
                    const a = i * TAU / 4 + Math.PI / 4, sx = tx + Math.cos(a) * 170, sy = ty + Math.sin(a) * 120;
                    fx.spr('proj_bigsword', sx, sy + 60, 168, 1.1, { rot: 180, tint: ULT_TINT[5] });
                    fx.ring(sx, sy, 10, 160, ULT_GOLD, 0.5, 5);
                    for (const e of this.enemiesInRadius(sx, sy, 130)) this.damageEnemy(e, 34 * 1.5);
                }
            }
            for (const e of this.dummies) {
                const d = Math.hypot(e.x - tx, e.y - ty), near = Math.max(0, 1 - d / 400), a = Math.atan2(e.y - ty, e.x - tx);
                this.damageEnemy(e, 34 * (2.5 + 3.5 * near), Math.cos(a) * 700, Math.sin(a) * 700);
            }
        }
        if (T >= U_END) {
            // thi triển xong: trả nhân vật về như cũ, chờ vòng sau
            if (av && av.lift !== 0) { av.lift = 0; av.node.setScale(1, 1, 1); }
            this.ultG.clear(); this.ultFrame.clear();
            this.ultTitle.node.active = this.ultSub.node.active = false;
            return;
        }
        this.drawUlt(T);
        this.ultFlash = Math.max(0, this.ultFlash - dt);
    }

    /** trời tối sầm, tia sáng, khung điện ảnh, chớp sáng, chữ tên chiêu */
    private drawUlt(T: number) {
        const g = this.ultG, f = this.ultFrame, w = this.aW, h = this.aH;
        const inK = Math.min(1, T / 0.5), outK = T > U_IMPACT ? Math.max(0, 1 - (T - U_IMPACT) / (U_END - U_IMPACT)) : 1;
        const k = inK * outK;
        const W = w / this.zm + 80, H = h / this.zm + 80; // toạ độ sân (đã thu phóng)
        g.clear();
        g.fillColor = this.fx.col(ULT_DARK, 175 * k);
        g.rect(-W / 2, -H / 2, W, H);
        g.fill();
        f.clear();
        if (this.ultFlash > 0) {
            f.fillColor = this.fx.col(new Color(255, 248, 220, 255), 200 * Math.min(1, this.ultFlash / 0.25));
            f.rect(-w / 2, -h / 2, w, h);
            f.fill();
        }
        const bar = h * 0.08 * ease01(Math.min(1, T / 0.35)) * outK;
        f.fillColor = rgba(0, 0, 0, 255);
        f.rect(-w / 2, h / 2 - bar, w, bar); f.fill();
        f.rect(-w / 2, -h / 2, w, bar); f.fill();
        if (this.ultTitle.node.active) {
            const tk = T - (U_RAISE + 0.25);
            const sc = 1 + 0.6 * Math.max(0, 1 - tk / 0.18);
            this.ultTitle.node.setScale(sc, sc, 1);
            const a = 255 * Math.max(0, Math.min(1, (U_DIVE - T) / 0.4));
            this.ultTitle.color = this.fx.col(ULT_GOLD, a);
            this.ultSub.color = this.fx.col(ULT_BLUE, a);
        }
    }

    // ---- Ngũ Hành Thiên Phù Trận: bản xem trước, cùng nhịp với Game.updateUlt ----
    private updateUltPhu(dt: number) {
        const T0 = this.ultT;
        this.ultT += dt;
        const T = this.ultT;
        if (T >= P_LOOP) { this.resetUlt(); this.ultT = 0; return; }
        const ease = (k: number) => k * k * (3 - 2 * k);
        const av = this.avatar, fx = this.fx;
        if (T0 === 0) Audio.play('breakthrough');
        let lift = 0;
        if (T < P_RAISE) {
            av?.act('jmp', 0.1);
            lift = -3 * Math.sin(T / P_RAISE * Math.PI);
        } else if (T < P_PULSE0) {
            av?.act('raise', 0.1);
            lift = 22 * ease((T - P_RAISE) / (P_PULSE0 - P_RAISE));
        } else if (T < P_FINAL) {
            // như trong ván: giữ tư thế niệm trận, không diễn lại động tác mỗi nhịp
            av?.act('raise', 0.1);
            lift = 22 + Math.sin(T * 3.2) * 3;
        } else if (T < P_FINAL + 0.2) {
            av?.act('atk', 0.1);
            lift = 22 * (1 - ease((T - P_FINAL) / 0.2));
        } else {
            av?.act('jmp', 0.1);
        }
        const big = T < P_END ? 1 + 0.3 * ease(Math.min(1, T / 0.3)) * (T > P_END - 0.4 ? Math.max(0, (P_END - T) / 0.4) : 1) : 1;
        if (av) {
            av.lift = lift;
            av.node.setScale(big, big, 1);
            const top = av.node.parent!.children.length - 1;
            if (av.node.getSiblingIndex() !== top) av.node.setSiblingIndex(top);
        }
        const tier = Math.max(0, this.level - 1);
        while (this.ultPulses < 5 && T >= P_PULSE0 + this.ultPulses * P_GAP) {
            this.phuPulse(this.ultPulses, tier);
            this.ultPulses++;
        }
        if (!this.ultFinal && T >= P_FINAL) { this.ultFinal = true; this.phuFinal(tier); }
        if (T >= 0.4) this.ultTitle.node.active = this.ultSub.node.active = true;
        if (T >= P_END) {
            if (av && av.lift !== 0) { av.lift = 0; av.node.setScale(1, 1, 1); }
            this.ultG.clear();
            this.ultFrame.clear();
            this.ultTitle.node.active = this.ultSub.node.active = false;
            return;
        }
        this.drawUltPhu(T);
        this.ultFlash = Math.max(0, this.ultFlash - dt);
    }

    private phuPulse(i: number, tier: number) {
        const col = PHU_ELEM[i], fx = this.fx;
        const R = 380 + tier * 25;
        fx.ring(0, 0, 20, R, col, 0.55, 5 + tier * 0.7);
        for (let k = 0; k < tier; k++) {
            fx.ring(0, 0, 30 + k * 20, R * (0.7 + k * 0.06), PHU_ELEM[(i + k + 1) % 5], 0.4 + k * 0.03, 2);
        }
        fx.flash(0, 0, 120 + tier * 12, col, 0.22);
        fx.burst(0, 0, col, 18 + tier * 6, 300 + tier * 20, 3.5, 0.55);
        fx.spr('fx_runes_0', 0, 0, 240 + tier * 12, 0.5, { tint: col, spin: i % 2 ? 40 : -40 });
        if (tier >= 3) {
            for (let k = 0; k < tier - 2; k++) {
                const a = Math.random() * TAU, rr = 90 + Math.random() * 170;
                const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
                fx.bolt([x, y + 280, x, y], PHU_ELEM[(i + 2) % 5], 0.3, 3);
            }
        }
        const dmg = 20 + tier * 8;
        for (const e of this.dummies) {
            if (Math.hypot(e.x, e.y) > 520) continue;
            const a = Math.atan2(e.y, e.x);
            this.damageEnemy(e, dmg, Math.cos(a) * 180, Math.sin(a) * 180);
            if (i === 2) { e.slowT = 1.2; e.slowMul = 0; }
        }
        this.shake(3 + tier * 0.8);
        Audio.play(['slash', 'heal', 'magnet', 'shoot', 'impact'][i], 0.7);
    }

    private phuFinal(tier: number) {
        const fx = this.fx;
        this.ultFlash = 0.35 + tier * 0.02;
        this.shake(16 + tier * 2);
        Audio.play('bossdie');
        Audio.play('thunder');
        fx.ring(0, 0, 20, 560 + tier * 35, ULT_GOLD, 0.8, 10 + tier);
        fx.ring(0, 0, 10, 360 + tier * 20, WHITE, 0.5, 6);
        fx.burst(0, 0, ULT_GOLD, 60 + tier * 12, 520 + tier * 20, 5, 0.9);
        fx.spr(RUNEBURST, 0, 0, 340 + tier * 20, 0.9, { s1: 1.8, tint: ULT_GOLD });
        fx.spr(CIRCLE, 0, 0, 280, 0.6, { s1: 2.2 });
        fx.spr(ROCK, 0, 0, 300, 0.8);
        const baseDmg = 120 + tier * 30;
        for (const e of this.dummies) {
            const a = Math.atan2(e.y, e.x);
            this.damageEnemy(e, baseDmg, Math.cos(a) * 600, Math.sin(a) * 600);
        }
        // càng nhiều tầng càng thêm các vụ nổ nguyên tố quanh tâm
        const n = Math.min(5, tier);
        const waves = tier >= 5 ? 2 : 1;
        for (let w = 0; w < waves; w++) {
            for (let k = 0; k < n; k++) {
                const a = k * TAU / Math.max(1, n) + w * 0.55;
                const rr = 110 + k * 22 + w * 70;
                const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
                const col = PHU_ELEM[k % 5];
                fx.ring(x, y, 10, 120 + tier * 8, col, 0.5, 4);
                fx.burst(x, y, col, 10 + tier * 2, 180, 3, 0.5);
                fx.flash(x, y, 50 + tier * 4, col, 0.2);
                for (const e of this.dummies) {
                    if (Math.hypot(e.x - x, e.y - y) < 110 + tier * 6) this.damageEnemy(e, 40 + tier * 10, 0, 0);
                }
            }
        }
    }

    private drawUltPhu(T: number) {
        const g = this.ultG, f = this.ultFrame, w = this.aW, h = this.aH;
        const inK = Math.min(1, T / 0.5);
        const outK = T > P_FINAL ? Math.max(0, 1 - (T - P_FINAL) / 0.5) : 1;
        const k = inK * outK;
        const W = w / this.zm + 80, H = h / this.zm + 80;
        g.clear();
        g.fillColor = this.fx.col(ULT_DARK, 175 * k);
        g.rect(-W / 2, -H / 2, W, H);
        g.fill();
        f.clear();
        if (this.ultFlash > 0) {
            f.fillColor = this.fx.col(new Color(255, 248, 220, 255), 200 * Math.min(1, this.ultFlash / 0.25));
            f.rect(-w / 2, -h / 2, w, h);
            f.fill();
        }
        const bar = h * 0.08 * ease01(Math.min(1, T / 0.35)) * outK;
        f.fillColor = rgba(0, 0, 0, 255);
        f.rect(-w / 2, h / 2 - bar, w, bar); f.fill();
        f.rect(-w / 2, -h / 2, w, bar); f.fill();
        if (this.ultTitle.node.active) {
            const tk = T - 0.4;
            const sc = 1 + 0.6 * Math.max(0, 1 - tk / 0.18);
            this.ultTitle.node.setScale(sc, sc, 1);
            const a = 255 * Math.max(0, Math.min(1, (P_FINAL - T) / 0.4));
            this.ultTitle.color = this.fx.col(ULT_GOLD, a);
            this.ultSub.color = this.fx.col(hex('#8fd3ff'), a);
        }
    }

    // ---- Hóa Ma: Nhập Ma -> Hóa Ma -> giữ hình, bản xem trước cùng nhịp với MaTu.updateUlt ----
    private updateUltMa(dt: number) {
        const T0 = this.ultT;
        this.ultT += dt;
        const T = this.ultT;
        if (T >= M_LOOP) { this.resetUlt(); this.ultT = 0; return; }
        const ease = (k: number) => k * k * (3 - 2 * k);
        const av = this.avatar;
        if (T0 === 0) {
            Audio.play('breakthrough');
            setText(this.ultTitle, 'NHẬP MA');
            setText(this.ultSub, 'Ma khí xâm thể');
        }
        const form = T >= M_END;
        let lift = 0;
        if (!form) {
            if (T < M_RAISE) { av?.act('jmp', 0.1); lift = -3 * Math.sin(T / M_RAISE * Math.PI); }
            else if (T < M_BURST) { av?.act('raise', 0.1); lift = 20 * ease(Math.min(1, (T - M_RAISE) / (M_SWITCH - M_RAISE))); }
            else { av?.act('atk', 0.1); lift = 20 * (1 - ease((T - M_BURST) / (M_END - M_BURST))); }
        } else if (Math.floor((T - M_END) / 0.8) % 3 === 0) {
            av?.act('atk', 0.16); // giữ hình ma: thỉnh thoảng vung vuốt
        }
        const tier = Math.max(0, Math.min(5, this.level - 1));
        const big = form ? 1.5 + 0.1 * tier : 1 + 0.3 * ease(Math.min(1, T / 0.3)) * (T > M_BURST ? Math.max(0, (M_END - T) / (M_END - M_BURST)) : 1);
        if (av) {
            av.lift = form ? 0 : lift;
            av.node.setScale(big, big, 1);
            const top = av.node.parent!.children.length - 1;
            if (av.node.getSiblingIndex() !== top) av.node.setSiblingIndex(top);
        }
        if (this.ultPulses === 0 && T >= M_SWITCH) {
            this.ultPulses = 1;
            setText(this.ultTitle, 'HÓA MA');
            setText(this.ultSub, 'Chân thân ma hiện thế');
            Audio.play('breakthrough');
            this.ultFlash = 0.2;
            this.shake(6);
            this.maSurge();
        }
        if (this.ultPulses < 2 && T >= M_BURST) {
            this.ultPulses = 2;
            this.maBoom();
        }
        if (!this.ultFinal && T >= M_END) {
            this.ultFinal = true;
            if (av) {
                av.setSkinOverride('char_ma_tu_demon');
                av.glowTint = MA_COL;
                av.lookFlash = 1;
            }
            this.ultFlash = 0.35;
            this.ultTitle.node.active = this.ultSub.node.active = false;
        }
        if (T >= 0.3 && T < M_END) this.ultTitle.node.active = this.ultSub.node.active = true;
        this.drawUltMa(T);
        this.ultFlash = Math.max(0, this.ultFlash - dt);
    }

    /** ma khí dâng lên khi chân thân hiện thế */
    private maSurge() {
        const n = 12 + 4 * Math.max(0, Math.min(5, this.level - 1));
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 85;
            this.fx.particle(Math.cos(a) * r, Math.sin(a) * r * 0.3 - 6, -Math.cos(a) * (50 + Math.random() * 40), 150 + Math.random() * 130, 0.45 + Math.random() * 0.25, 2.4, i % 3 ? MA_COL : MA_LIGHT, 1.4, -30);
        }
        this.fx.streak(0, -30, 0, 210, MA_COL, 0.36, 8);
        this.fx.streak(0, -30, 0, 150, MA_LIGHT, 0.28, 3);
    }

    /** "bùm" khi nạp xong, ngay trước khi hóa thân */
    private maBoom() {
        const t = Math.max(0, Math.min(5, this.level - 1));
        this.ultFlash = 0.5;
        this.shake(18 + 2 * t);
        Audio.play('bossdie');
        Audio.play('thunder');
        this.fx.ring(0, 0, 20, 520 + 40 * t, MA_COL, 0.7, 10);
        this.fx.ring(0, 0, 10, 320 + 16 * t, MA_LIGHT, 0.45, 5);
        this.fx.burst(0, 0, MA_COL, 52 + 8 * t, 540 + 16 * t, 5, 0.9);
        this.fx.burst(0, 0, MA_LIGHT, 18, 380, 3, 0.6);
        this.fx.spr(RUNEBURST, 0, 0, 340 + 16 * t, 0.9, { s1: 1.8, tint: MA_COL });
        this.fx.streak(0, -40, 0, 260, MA_COL, 0.36, 9);
        this.fx.streak(0, -20, 0, 190, MA_LIGHT, 0.28, 4);
        // sóng ma khí hóa ma: gây sát thương quanh thân như trong trận
        const R = 230 + 16 * t;
        for (const e of this.enemiesInRadius(0, 0, R)) this.damageEnemy(e, 45 + 15 * t);
        this.fx.ring(0, 0, 24, R, MA_COL, 0.5, 7);
    }

    private drawUltMa(T: number) {
        const g = this.ultG, f = this.ultFrame, w = this.aW, h = this.aH;
        const inK = Math.min(1, T / 0.5);
        const outK = T < M_END ? Math.max(0, 1 - (T - M_BURST) / (M_END - M_BURST)) : 0;
        const k = inK * outK;
        const W = w / this.zm + 80, H = h / this.zm + 80;
        g.clear();
        if (k > 0) {
            g.fillColor = this.fx.col(ULT_DARK, 175 * k);
            g.rect(-W / 2, -H / 2, W, H);
            g.fill();
        }
        // ma khí từ đất bốc lên hội tụ vào thân
        drawQiGather(g, 0, 8 + (this.avatar ? this.avatar.lift : 0), T, k, 1, MA_COL, MA_LIGHT, W / 2, H / 2, 8 + 6 * Math.max(0, Math.min(5, this.level - 1)));
        // giữ hình ma: vòng huyết khí quanh chân, thân ma càng lớn vòng càng rộng
        if (T >= M_END) {
            const sc = 1.05 + 0.045 * Math.max(0, Math.min(5, this.level - 1));
            const R = 36 * sc;
            const t = (T - M_END) * 2.6;
            g.lineWidth = 2.5;
            for (let i = 0; i < 3; i++) {
                const a = t + i * Math.PI * 2 / 3;
                g.strokeColor = this.fx.col(MA_COL, 165);
                g.arc(0, 0, R, a, a + 1.1, false);
                g.stroke();
            }
            for (let i = 0; i < 6; i++) {
                const yy = -20 * sc + ((T - M_END) * 26 + i * 13) % (48 * sc);
                const xx = Math.sin(T * 2.1 + i * 1.7) * (10 + i % 3 * 3) * sc;
                g.fillColor = this.fx.col(i % 2 ? MA_LIGHT : MA_COL, 150);
                g.circle(xx, yy, 1.6 + i % 2);
                g.fill();
            }
        }
        f.clear();
        if (this.ultFlash > 0) {
            f.fillColor = this.fx.col(new Color(255, 228, 235, 255), 200 * Math.min(1, this.ultFlash / 0.25));
            f.rect(-w / 2, -h / 2, w, h);
            f.fill();
        }
        const bar = h * 0.08 * ease01(Math.min(1, T / 0.35)) * outK;
        f.fillColor = rgba(0, 0, 0, 255);
        f.rect(-w / 2, h / 2 - bar, w, bar); f.fill();
        f.rect(-w / 2, -h / 2, w, bar); f.fill();
        if (this.ultTitle.node.active) {
            const tk = T < M_SWITCH ? T - M_RAISE : T - M_SWITCH;
            const sc = 1 + 0.6 * Math.max(0, 1 - Math.max(0, tk) / 0.18);
            this.ultTitle.node.setScale(sc, sc, 1);
            const fade = T < M_SWITCH ? Math.min(1, (T - 0.3) / 0.2) : Math.max(0, (M_BURST - T) / 0.25);
            const a = 255 * Math.max(0, Math.min(1, fade));
            this.ultTitle.color = this.fx.col(ULT_GOLD, a);
            this.ultSub.color = this.fx.col(MA_LIGHT, a);
        }
    }

    destroy() {
        for (const s of this.skills) s.destroy();
        this.skills.length = 0;
        if (this.root.isValid) this.root.destroy();
    }
}
