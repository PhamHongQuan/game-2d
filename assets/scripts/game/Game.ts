import { Node, Graphics, Color, Label, Sprite, UITransform, input, Input, EventKeyboard, KeyCode, EventTouch, game as ccGame, Game as CCGame } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, setText, fmtTime, lighten, applyFontSize, labelHeight, arcPath, mkVolumeRow, WHITE } from '../core/UI';
import { Save, tierOf, weekIndex, weekSeed, TIER_HP, TIER_DMG, TIER_GOLD } from '../core/Save';
import { SpatialGrid } from '../core/SpatialGrid';
import { REALMS, STAGES, LEVELS_PER_REALM, realmOfLevel, stageOfLevel, xpForLevel } from '../data/Realms';
import type { CharacterDef } from '../data/Characters';
import { ENEMIES, REALM_BOSSES, FINAL_BOSS, findEnemyDef, BOSS_SKILLS, BOSS_SKILL_NAME } from '../data/Enemies';
import { BALANCE } from '../data/Balance';
import type { EnemyDef } from '../data/Enemies';
import { Art, makePalette } from './Art';
import { Fx } from './Fx';
import { Aura } from './Aura';
import { Sprites } from './Sprites';
import { Ambient } from './Ambient';
import { Audio } from '../core/Audio';
import { Obstacles, isSolid } from './Obstacles';
import { Avatar } from './Avatar';
import { hash2, collectDecor, setWorldSeed, biomeAt, waterTile, groundTile, meadowAt, inDeepWater, DETAIL, BIOME_FOREST, BIOME_NAMES, TILE } from './World';
import { SKILLS, Skill, SkillDef, getSkillDef, skillGlyph } from './Skills';
import type { Enemy, ProjectileSpec, PlayerStats, GameApi } from './Types';
import { CodexScreen } from '../ui/CodexScreen';

const TAU = Math.PI * 2;
const PLAYER_R = 14;
const PLAYER_FOOT = 14; // vòng va chạm vật cản đặt ở chân, thấp hơn tâm nhân vật
const MAX_ENEMIES = 320;
const MAX_ACTIVE = 5; // chiêu chủ động chọn được (không tính Phi Kiếm đánh thường)
const MAX_PASSIVE = 6;
const MAX_TEXTS = 45;

interface Projectile {
    node: Node; kind: string;
    x: number; y: number; vx: number; vy: number;
    dmg: number; pierce: number; life: number; radius: number;
    hostile: boolean; hit: Set<number>; alive: boolean;
    trailT?: number; // Phi Kiếm: hẹn giờ thả bóng vệt sáng
    child?: boolean; // kiếm ảnh tách ra, không tách tiếp
}

interface Pickup {
    node: Node; kind: string;
    x: number; y: number; value: number;
    magnet: boolean; spd: number; alive: boolean;
}

interface FloatText { node: Node; label: Label; color: Color; life: number; x: number; y: number; }

interface EnemyParts { node: Node; body: Node; flash: Node; ring: Node; bar: Graphics; sprite: Sprite | null; }

const SMOKE = ['fx_smoke_0', 'fx_smoke_1', 'fx_smoke_2', 'fx_smoke_3', 'fx_smoke_4', 'fx_smoke_5'];
const ROCK = ['fx_rock_8', 'fx_rock_9', 'fx_rock_10', 'fx_rock_11', 'fx_rock_12', 'fx_rock_13'];
const RUNEBURST = ['fx_runeburst_0', 'fx_runeburst_1', 'fx_runeburst_2', 'fx_runeburst_3', 'fx_runeburst_4', 'fx_runeburst_5'];
const CIRCLE = ['fx_circle_0', 'fx_circle_1', 'fx_circle_2', 'fx_circle_3'];
const SPARK = ['fx_spark_0', 'fx_spark_1', 'fx_spark_2', 'fx_spark_3', 'fx_spark_4'];
const AURA_UP = ['fx_aura_0', 'fx_aura_1', 'fx_aura_2', 'fx_aura_3'];
const WALK_FPS = 8;
const SHADOW_COL = new Color(0, 0, 0, 110);
const CRIT_TINT = new Color(255, 220, 90, 255);
const HIT_TINT = new Color(255, 110, 110, 255);
const ELITE_TINT = new Color(255, 225, 140, 255);
const NORMAL_TINT = new Color(255, 255, 255, 255);

// kích thước hiển thị vật phẩm / đạn khi dùng sprite pixel
// (pixel gốc Ninja Adventure 16px, phóng số nguyên lần để giữ nét)
const PICKUP_SIZE: { [k: string]: number } = { xp1: 30, xp2: 40, xp3: 50, gold: 40, heal: 48, magnet: 48 };
const PROJ_SIZE: { [k: string]: number } = { sword: 72, orbit: 72, orb: 48, bossorb: 48 };
// sprite kiếm gốc chĩa mũi XUỐNG; cầu năng lượng / hoả cầu bay HƯỚNG LÊN
// góc bù để mũi sprite trùng hướng bay: trường kiếm tự vẽ & Katana đều chĩa LÊN (-90)
const PROJ_ANGLE: { [k: string]: number } = { sword: -90, orbit: -90, orb: -90, bossorb: -90 };

/** key: 'up:<id>' nâng cấp, 'new:<id>' học mới, 'item:<i>' vật phẩm -> dựng lại được khi tải ván đã lưu */
interface Choice { key: string; title: string; tag: string; desc: string; color: string; kind: string; icon: string; apply: () => void; sub?: () => Choice[]; }

type State = 'play' | 'levelup' | 'pause' | 'story' | 'over' | 'offer';
type StoryId = 'dokiep' | 'tamma' | 'phithang' | 'kiemdao';
const RUN_SAVE_EVERY = 3; // giây giữa 2 lần tự lưu ván
const KIEP_WAVES = 9; // Cửu Trọng Thiên Kiếp
// Kiếm Đạo (chỉ Kiếm Tu): điểm tích từ kill bằng Phi Kiếm, mỗi mốc mở một tầng
const KIEM_DAO_NAMES = ['', 'Kiếm Khí', 'Kiếm Ý', 'Kiếm Thế', 'Kiếm Tâm', 'Nhân Kiếm Hợp Nhất'];
const KIEM_DAO_AT = [25, 70, 140, 260, 450]; // số quái hạ bằng Phi Kiếm cần để lên tầng 1..4
const KIEM_DAO_DESC = ['', 'Mọi chiêu kiếm +10% sát thương', 'Mọi chiêu kiếm +10% phạm vi; Phi Kiếm xuyên thêm 1 mục tiêu', 'Trúng liên tiếp tăng sát thương mọi chiêu kiếm, tối đa +15%','Hồi chiêu -15%', 'Phi Kiếm kết liễu quái thì tách 2 kiếm ảnh bay sang quái gần đó; Tuyệt Kỹ hồi nhanh hơn 15%'];
/** màu Phi Kiếm theo tầng Kiếm Đạo (0..4): trắng -> lam nhạt -> lam -> kim -> bạch kim rực */
const SWORD_TINT = [new Color(255, 255, 255, 255), new Color(205, 240, 255, 255), new Color(150, 215, 255, 255), new Color(255, 236, 160, 255), new Color(255, 250, 235, 255), new Color(255, 214, 110, 255)];
/** độ dài vệt sáng (giây) sau Phi Kiếm theo tầng */
const SWORD_TRAIL = [0, 0.1, 0.16, 0.22, 0.3, 0.36];
const STREAK_MAX = 5; // tầng Kiếm Thế: 5 cú trúng liên tiếp = +15% (tối đa)
const KIEM_COL = new Color(159, 216, 255, 255);
/** Tuyệt Kỹ Kiếm Tu — Thiên Kiếm Phá Không: mốc thời gian thi triển */
const REACH = 0.78; // vùng tự nhắm mục tiêu = 78% nửa khung nhìn (xem inReach)
const ULT_RAISE = 0.3; // nhún người lấy đà -> giơ kiếm lên trời
const ULT_LAUNCH = 1.15; // phóng kiếm lên trời
const ULT_RAIN0 = 1.3, ULT_RAIN1 = 3.3; // mưa kiếm
const ULT_DIVE = 3.35; // bay lên rồi bổ xuống, cự kiếm giáng
const ULT_IMPACT = 3.6;
const ULT_END = 4.3;
const ULT_FALL = 0.22; // thời gian một thanh kiếm rơi từ trời xuống
// Hồi Tuyệt Kỹ chủ yếu theo thời gian; diệt quái chỉ rút ngắn thêm, có trần để
// cảnh giới cao đánh nhanh cũng không thể nạp nộ nhanh hơn mức cho phép.
const ULT_CD_BASE = 80; // giây hồi đầy khi không có điểm diệt quái
const ULT_CD_PER_TIER = 2.5; // mỗi tầng Kiếm Đạo giảm nhẹ
const ULT_CD_MIN = 50; // sàn hồi chiêu
const ULT_KILL_CAP = 0.25; // diệt quái góp tối đa 25% thanh mỗi lượt
const ULT_DARK = new Color(8, 12, 28, 255);
const ease01 = (k: number) => k * k * (3 - 2 * k);
const ULT_GOLD = new Color(255, 236, 160, 255);
const ORB_BLUE = new Color(90, 170, 255, 255); // quả cầu linh khí trên nút Tuyệt Kỹ
const STREAK_GOLD = new Color(255, 215, 90, 255);
const ASCEND_GOLD = 500;
// sét Độ Kiếp: tím và trắng tím, khác sét vàng-xanh của Thiên Lôi Kiếm Quyết
const KIEP_COL = new Color(200, 150, 255, 255);
const KIEP_HOT = new Color(250, 240, 255, 255);
/** màu sét theo đợt: tím (đợt 1-3), hồng tím đậm (4-6), đỏ máu (7-9) để thấy thiên kiếp ngày càng dữ */
function kiepColor(w: number): Color {
    return w <= 3 ? KIEP_COL : w <= 6 ? new Color(255, 110, 200, 255) : new Color(255, 70, 90, 255);
}
const HEART_COL = new Color(255, 90, 74, 255); // đỏ quỷ tướng
const VENOM_COL = new Color(120, 230, 90, 255);
const VORTEX_COL = new Color(150, 110, 230, 255);
const ASCEND_COL = new Color(255, 233, 168, 255); // tiên quang
const DOMAIN_COL = new Color(40, 8, 30, 255); // Ma Vực
/** Tâm Ma: bộ chiêu luân phiên theo giai đoạn (máu >66%, 33-66%, <33%) */
const HEART_ROT = [
    ['slash', 'lightning', 'summon', 'slash', 'lightning'],
    ['domain', 'slash', 'blink', 'lightning', 'summon', 'slash', 'blink'],
    ['cross', 'blink', 'domain', 'lightning', 'blink', 'slash', 'summon', 'cross'],
];
const HEART_GAP = [3.2, 2.7, 2.1]; // giây giữa hai chiêu
const HEART_SKILL: { [k: string]: string } = {
    slash: 'Song Đao Trảm', cross: 'Bát Phương Đao Vực', lightning: 'Tâm Ma Thiên Lôi',
    summon: 'Tâm Ma Phân Thân', domain: 'Ma Vực Thu Hồn', blink: 'Thuấn Ảnh Sát',
};
const BIOME_COLS = [hex('#9fe8a8'), hex('#ffd38a'), hex('#c8ccd8'), hex('#e6f6ff')];

export type ExitAction = 'menu' | 'retry';

export class Game implements GameApi {
    // ---- GameApi ----
    time = 0;
    px = 0;
    py = 0;
    stats: PlayerStats = null as any;
    fx: Fx;
    projLayer: Node;
    underLayer: Node;

    root: Node;
    private w: number;
    private h: number;
    private char: CharacterDef;
    private onExit: (a: ExitAction) => void;

    private world: Node;
    private groundG: Graphics;
    private auraLayer: Node;
    private pickupLayer: Node;
    private enemyLayer: Node;
    private playerLayer: Node;
    private textLayer: Node;
    private touchNode: Node;
    private hud: Node;
    private overlay: Node;

    private state: State = 'play';
    private aura: Aura;
    private playerNode: Node;
    private playerBody: Node;
    private curBiome = -1;
    /** hình nhân vật + ngoại hình theo cảnh giới (y phục, viền linh quang, lơ lửng, kiếm sau lưng) */
    private avatar: Avatar | null = null;
    private playerSprite: Sprite | null = null;
    private hurtNode: Node;
    private facing = 1;
    private playerDir = 0;
    private dirHoldT = 0; // giữ hướng đi một nhịp ngắn, tránh quay đầu liên tục khi input đổi trục
    /** hướng phóng kiếm gần nhất: chỉ dùng khi đứng yên, tránh quay đầu khi đang chạy ngang */
    private aimDir = 0;
    private aimT = 0; // khoá hướng ngắm; hết khoá mới đổi sang hướng ngược lại
    private moving = false;
    private walkT = 0;
    private iframe = 0;
    private pullE: Enemy | null = null; private pullT = 0; // Tử Khí Hấp Hồn: bị hút về phía Yêu Vương
    private hurtT = 0;

    private hp = 0;
    private level = 1;
    private xp = 0;
    private xpNeed = 10;
    private realm = 0;
    private kills = 0;
    private bossKills = 0;
    private goldRun = 0;
    private pendingLevels = 0;
    private bonusHp = 0;
    private levelUpDelay = 0;

    private actives: Skill[] = [];
    private passives: Skill[] = [];

    private enemies: Enemy[] = [];
    private enemyPool: { [id: string]: EnemyParts[] } = {};
    private enemyId = 1;
    private grid = new SpatialGrid<Enemy>(80);
    private scratch: Enemy[] = [];

    private projectiles: Projectile[] = [];
    private projPool: { [kind: string]: Node[] } = {};
    private pickups: Pickup[] = [];
    private pickupPool: { [kind: string]: Node[] } = {};
    private texts: FloatText[] = [];
    private textPool: FloatText[] = [];

    private spawnT = 0.5;
    private nextElite = BALANCE.eliteEvery;
    private nextTide = BALANCE.tideEvery;
    private nextBoss = 0;
    private tribulation = false;
    /** đã lên Độ Kiếp, chờ hạ Lôi Hống Ma Tôn để mở Cửu Trọng Thiên Kiếp */
    private kiepPending = false;

    private keys: { [code: number]: boolean } = {};
    private joyActive = false;
    private joyOX = 0;
    private joyOY = 0;
    private joyX = 0;
    private joyY = 0;

    private shakeAmt = 0;
    private gcx = 1e9;
    private gcy = 1e9;

    // HUD
    private hudG: Graphics = null as any;
    private flashG: Graphics = null as any;
    private joyG: Graphics = null as any;
    private lvLabel: Label = null as any;
    private hpLabel: Label = null as any;
    private realmLabel: Label = null as any;
    private timeLabel: Label = null as any;
    private killLabel: Label = null as any;
    private goldLabel: Label = null as any;
    private bannerLabel: Label = null as any;
    private bannerSub: Label = null as any;
    private bannerT = 0;
    private bannerColor = new Color(255, 220, 120, 255);
    private flashT = 0;
    private flashColor = new Color(255, 255, 255, 255);
    private skillBar: Node = null as any;
    /** nút Đồ Giám trên HUD: ẩn khi đang tạm dừng */
    private codexBtn: Node = null as any;
    private panelNode: Node | null = null;
    private choices: Choice[] = [];
    private startPick = false; // đang chọn chiêu khởi đầu (1 trong 2)
    private swapMode = false; // đang chọn chiêu bị thay (sau khi chọn "đổi chiêu")
    private mainChoices: Choice[] | null = null; // danh sách lên cấp gốc, để quay lại từ bảng đổi chiêu

    private realmCols: Color[] = [];
    private tmpC = new Color();

    // ---- lưu ván ----
    private seed = 0;
    private weekly = false; // đang chơi thử thách tuần
    /** chế độ dev: bắt đầu ở cấp này, chiêu ngẫu nhiên; không ghi kỷ lục, vàng, ván lưu */
    private dev = false;
    private kiemDao = 0; // điểm Kiếm Đạo trong ván
    private kiemTier = 0; // tầng Kiếm Đạo hiện tại (0..4)
    private swordStreak = 0; // số cú Phi Kiếm trúng liên tiếp (reset khi bị đánh)
    private kiemLabel: Label = null as any;
    private kiemStatsL: Label = null as any; // bảng chỉ số Kiếm Đạo trên HUD
    private streakL: Label | null = null; // số chuỗi trúng trên đầu nhân vật (tầng Kiếm Thế)
    private kiemRing: Graphics | null = null; // vòng kiếm khí quanh người (tầng Kiếm Tâm)
    private heartSword: Sprite | null = null; // bóng kiếm vàng sau vai (tầng Nhân Kiếm Hợp Nhất)
    /** thanh Tuyệt Kỹ 0..1 (Kiếm Tu): đầy thì bấm Space / nút tròn để thi triển */
    private ult = 0;
    /** phần thanh đã được diệt quái đóng góp trong lượt này, chặn ở ULT_KILL_CAP */
    private ultKill = 0;
    /** mạng phụ (Hồi Sinh Đan) mua bằng vàng trước khi vào trận, tối đa 1 mỗi ván */
    private extraLife = 0;
    private lifeL: Label = null as any;
    private ultBtn: Node | null = null;
    private ultG: Graphics | null = null;
    private ultHint: Label | null = null;
    private ultReadyT = 0;
    private ultPulseT = 0; // thời gian còn lại của hiệu ứng nạp khi vừa diệt quái
    /** luồng linh khí bay vào nút Tuyệt Kỹ: [góc, khoảng cách, tốc độ, màu] trong toạ độ nút */
    private ultMotes: number[] = [];
    private playerLayerIdx = 0; // thứ tự lớp nhân vật trước khi Tuyệt Kỹ đưa lên trên cùng
    /** đang thi triển Tuyệt Kỹ: t = giây thật; drops = [x, y, giờ chạm đất, ...] */
    private ultCast: {
        t: number; g: Graphics; drops: number[]; spawned: number; total: number;
        held: Sprite | null; title: Label; sub: Label; tx: number; ty: number; dove: boolean; hit: boolean;
    } | null = null;
    private tier = 0; // bậc luân hồi (0 = chưa phi thăng lần nào)
    private saveT = RUN_SAVE_EVERY;
    private bossSpawns = 0;
    /** hàng đợi cảnh giới Yêu Vương sẽ xuất hiện: mỗi cảnh giới một con, ra ở cấp Đại Viên Mãn */
    private bossQueue: number[] = [];
    /** cảnh giới cao nhất đã đưa Yêu Vương vào hàng đợi, chặn đưa trùng */
    private bossRealmDone = -1;
    // ---- cốt truyện Độ Kiếp: 0 chưa, 1 Cửu Trọng Thiên Kiếp, 2 đánh Tâm Ma, 3 đã phi thăng ----
    private arc = 0;
    // trận Tâm Ma: đấu trường tròn riêng (tâm, bán kính, đếm giờ rơi hồi máu); null = đang ở bản đồ thường
    private arena: { cx: number; cy: number; r: number } | null = null;
    /** Ma Vực của Tâm Ma: bóng tối ép từ mép đấu trường vào, đứng ngoài vòng sáng là mất máu */
    private domain: { t: number; life: number; dmg: number; hurtT: number } | null = null;
    /** Tâm Ma hấp hối -> nổ tan -> tiên quang giáng xuống, xong mới hiện bảng Phi Thăng */
    private dying: {
        t: number; e: Enemy; popT: number; rayT: number; waveT: number; boom: boolean; beam: boolean; titled: boolean;
        bx: number; by: number; lx: number; ly: number; g: Graphics; motes: number[]; title: Label[];
    } | null = null;
    private bossBarL: Label | null = null;
    private kiepWave = 0;
    private kiepT = 0;
    private pvx = 0; private pvy = 0; // vận tốc người chơi (px/giây)
    private storyPending: StoryId | null = null;
    private storyId: StoryId | null = null;
    private kiemPrev: KiemPreview | null = null; // khung xem trước tầng Kiếm Đạo trong bảng thông báo
    // ---- vòng hồi chiêu trên thanh kỹ năng ----
    private cdSlots: { g: Graphics; s: Skill; size: number }[] = [];
    /** nhấn giữ ô chiêu để xem chi tiết: chiêu đang giữ, thời gian đã giữ, khung chi tiết đang hiện */
    private pressSkill: Skill | null = null;
    private pressT = 0;
    private tipNode: Node | null = null;
    private unloadFn: (() => void) | null = null;
    /** Đồ Giám mở trong lúc tạm dừng */
    private codex: CodexScreen | null = null;
    private codexFromPlay = false; // Đồ Giám mở từ lúc đang chơi: đóng lại thì về gameplay, không về pause
    /** màn hình dọc (điện thoại): HUD, thanh kỹ năng và thẻ công pháp xếp lại */
    private portrait = false;
    /** phóng camera: màn hình dọc (điện thoại) thu nhỏ còn 0.6 lần để nhìn được xa hơn */
    private get zoom(): number { return BALANCE.viewZoom * (this.portrait ? 0.6 : 1); }

    /** cỡ chữ: màn hình dọc đã đặt kích thước logic = pixel thật (xem GameRoot), nên không cần nhân thêm */
    private fs(base: number): number { return base; }
    /** Yêu Quái Đồ Giám trong ván: đã gặp và số lần diệt, gộp vào Save khi kết thúc */
    private dexSeen = new Set<string>();
    private dexKills: { [id: string]: number } = {};

    /** resume: dữ liệu ván đã lưu (Save.loadRun) để chơi tiếp đúng chỗ cũ */
    constructor(parent: Node, w: number, h: number, char: CharacterDef, onExit: (a: ExitAction) => void, resume?: any, weekly = false, devLevel = 0, devStory = '') {
        this.w = w;
        this.h = h;
        this.portrait = h > w;
        this.char = char;
        this.onExit = onExit;
        this.tier = tierOf();
        this.weekly = weekly || !!(resume && resume.weekly);
        for (const r of REALMS) this.realmCols.push(hex(r.c1));
        // thử thách tuần: cả tuần cùng một bản đồ
        this.seed = resume ? resume.seed : this.weekly ? weekSeed(weekIndex()) : Math.floor(Math.random() * 2147483647);
        setWorldSeed(this.seed); // mỗi ván một bản đồ khác (tải ván cũ thì dựng lại đúng bản đồ cũ)

        this.root = mkNode('Game', parent, 0, 0, w, h);
        const bg = mkGfx('Bg', this.root);
        bg.fillColor = hex('#1c2a18');
        bg.rect(-w / 2, -h / 2, w, h);
        bg.fill();

        this.world = mkNode('World', this.root);
        this.world.setScale(this.zoom, this.zoom, 1);
        this.groundG = mkGfx('Ground', this.world);
        this.underLayer = mkNode('Under', this.world);
        this.auraLayer = mkNode('AuraLayer', this.world);
        this.pickupLayer = mkNode('Pickups', this.world);
        this.enemyLayer = mkNode('Enemies', this.world);
        this.playerLayer = mkNode('PlayerLayer', this.world);
        this.frontLayer = mkNode('DecorFront', this.world); // cây, tượng, cổng: vẽ đè lên nhân vật / quái
        this.projLayer = mkNode('Projectiles', this.world);
        this.fx = new Fx(this.world);
        this.textLayer = mkNode('Texts', this.world);
        this.ambient = new Ambient(this.root, w, h);
        this.touchNode = mkNode('TouchArea', this.root, 0, 0, w, h);
        this.hud = mkNode('Hud', this.root);
        this.overlay = mkNode('Overlay', this.root);

        this.aura = new Aura(this.auraLayer);
        this.fx.ground.parent = this.auraLayer; // hiệu ứng nằm trên mặt đất (trận đột phá dưới chân): dưới nhân vật
        this.playerNode = mkNode('Player', this.playerLayer);
        this.aura.front.parent = this.playerLayer; // mây kiếp, sét, nửa trước vòng lửa: thêm SAU nhân vật để đè lên
        this.avatar = Avatar.create(this.playerNode, char.id);
        if (this.avatar) {
            this.playerBody = this.avatar.body;
            this.playerSprite = this.avatar.sprite;
        } else {
            this.playerBody = mkNode('Body', this.playerNode);
            Art.cultivator(this.playerBody.addComponent(Graphics), makePalette(char.robe, char.robe2, char.hair, char.accent, char.weapon));
        }
        const hg = mkGfx('Hurt', this.playerNode);
        hg.fillColor = rgba(255, 40, 40, 110);
        hg.circle(0, 4, 20);
        hg.fill();
        this.hurtNode = hg.node;
        this.hurtNode.active = false;
        if (this.playerSprite) hg.clear(); // dùng tô màu sprite thay cho lớp đỏ

        this.dev = devLevel > 0;
        if (this.dev) {
            this.level = devLevel;
            this.realm = realmOfLevel(devLevel);
            // avatar được dựng trước khi biết cảnh giới: chỉnh lại ngoại hình cho khớp aura (chế độ dev vào thẳng cảnh giới cao)
            if (this.avatar) this.avatar.setRealm(this.realm);
            // dev: 'loi' -> vào thẳng màn Cửu Trọng Thiên Kiếp (sét đánh); 'skip' -> bỏ qua thiên kiếp, vào màn Tâm Ma
            if (devStory === 'loi') this.storyPending = 'dokiep';
            else if (devStory === 'skip') { this.arc = 2; this.storyPending = 'tamma'; }
        }
        this.recalcStats();
        this.hp = this.stats.maxHp;
        this.xpNeed = xpForLevel(this.level);
        for (const id of char.startSkills) this.addSkill(id);
        if (this.dev) this.devRandomSkills();

        this.buildHud();
        this.buildUltButton();
        this.refreshSkillBar();
        this.bindInput();
        if (resume) this.restore(resume);
        else {
            if (this.dev) {
                this.devWarmup();
                this.bossQueue.push(this.realm); // dev vào thẳng cảnh giới cao: cho Yêu Vương của cảnh giới đó
                this.bossRealmDone = this.realm;
            } else {
                this.nextBoss = 0; // Yêu Vương đầu tiên chờ mốc Đại Viên Mãn Luyện Khí
            }
            this.showBanner(REALMS[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)], this.dev ? 'Chế độ dev: bất tử, chiêu ngẫu nhiên' : 'Diệt yêu thú, thu linh thạch để tu luyện!', this.realmCols[this.realm]);
            this.saveRun(); // Phi Kiếm đánh thường đã có sẵn; chiêu mới chỉ mở khi lên cấp
            if (!this.dev) this.openLifeOffer();
        }
    }

    /**
     * Chế độ dev: đặt đồng hồ trận về thời điểm người chơi thật thường đạt tới cấp này
     * (Độ Kiếp Đại Viên Mãn ~ 19 phút, ngay trước thiên kiếp), để máu quái, nhịp sinh quái và loại quái giống thật;
     * rồi rải sẵn một bầy quái quanh màn hình như đang giữa trận, không phải chờ quái ra từng con.
     */
    private devWarmup() {
        const B = BALANCE;
        const t = Math.min(B.tribulationAt - 60, (this.level - 1) * 26);
        this.time = t;
        this.nextElite = t + 10;
        this.nextTide = t + B.tideEvery / 2;
        this.nextBoss = t + 60;
        const interval = Math.max(B.spawnMin, B.spawnStart - (B.spawnStart - B.spawnMin) * t / B.spawnRamp) / B.spawnMul;
        const perWave = 1 + Math.floor(t / B.groupEvery);
        const n = Math.min(120, Math.round(perWave / interval * 8)); // lượng quái sinh ra trong ~8 giây ở nhịp hiện tại
        const pool = this.currentPool();
        for (let i = 0; i < n; i++) {
            const a = Math.random() * TAU, r = this.spawnDist() * (0.55 + Math.random() * 0.45);
            this.spawnEnemy(this.pickDef(pool), false, false, this.px + Math.cos(a) * r, this.py + Math.sin(a) * r);
        }
        this.spawnT = interval;
    }

    /** trước khi vào trận: hỏi có muốn dùng vàng mua 1 Hồi Sinh Đan (thêm 1 mạng) không — mỗi ván 1 lần */
    private openLifeOffer() {
        this.state = 'offer';
        const w = this.w, h = this.h, P = this.portrait, price = BALANCE.lifePrice, gold = Save.data.gold;
        const ov = mkNode('LifeOffer', this.overlay, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(4, 6, 12, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, (e: any) => { e.propagationStopped = true; }, this);
        const pw = Math.min(520, w - 40), ph = P ? 330 : 320, bw = Math.min(210, (pw - 60) / 2);
        panel(mkGfx('Panel', ov), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 18, 32, 250), hex('#ff7a8a'), 3);
        this.drawLifeIcon(mkGfx('LifeIcon', ov, 0, ph / 2 - 46));
        mkLabel(ov, 'HỒI SINH ĐAN', P ? 26 : 32, hex('#ff9aa8'), 0, ph / 2 - 98, { bold: true, outline: true });
        mkLabel(ov, 'Thêm 1 mạng cho ván này: khi sinh lực về 0, bạn hồi sinh tại chỗ với đầy sinh lực. Chỉ mua được 1 lần, trước khi vào trận.',
            P ? 15 : 17, rgba(230, 232, 245), 0, ph / 2 - 150, { width: pw - 48 });
        mkLabel(ov, 'Kho vàng: ' + gold, P ? 15 : 17, hex('#ffd34d'), 0, -ph / 2 + 104, { bold: true });
        const can = gold >= price;
        mkButton(ov, can ? 'Mua (' + price + ' vàng)' : 'Không đủ vàng (' + price + ')', -bw / 2 - 10, -ph / 2 + 50, bw, 50, can ? '#2f6b4a' : '#444', () => this.closeLifeOffer(true), P ? 15 : 18, can);
        mkButton(ov, 'Vào trận luôn', bw / 2 + 10, -ph / 2 + 50, bw, 50, '#3a4466', () => this.closeLifeOffer(false), P ? 15 : 18);
        if (!P) mkLabel(ov, can ? 'Enter: mua.   Esc: vào trận luôn.' : 'Esc hoặc Enter: vào trận.', 13, rgba(150, 150, 170), 0, -ph / 2 - 18);
        this.panelNode = ov;
    }

    /** icon Hồi Sinh Đan: trái tim có dấu cộng, khác hẳn bình hồi huyết */
    private drawLifeIcon(g: Graphics) {
        g.fillColor = rgba(70, 22, 34, 255);
        g.circle(0, 0, 31); g.fill();
        g.strokeColor = hex('#ff7a8a');
        g.lineWidth = 2;
        g.circle(0, 0, 31); g.stroke();
        // trái tim
        g.fillColor = hex('#ff5a6a');
        g.circle(-11, 7, 12); g.fill();
        g.circle(11, 7, 12); g.fill();
        g.moveTo(-22, 5); g.lineTo(0, -20); g.lineTo(22, 5); g.close(); g.fill();
        // dấu cộng vàng
        g.fillColor = hex('#ffe9a8');
        g.roundRect(-4, -8, 8, 24, 2); g.fill();
        g.roundRect(-12, 0, 24, 8, 2); g.fill();
    }

    private closeLifeOffer(buy: boolean) {
        if (this.state !== 'offer') return;
        if (buy) {
            const price = BALANCE.lifePrice;
            if (Save.data.gold < price) return;
            Save.data.gold -= price;
            Save.save();
            this.extraLife = 1;
            Audio.play('heal');
            this.floatText(this.px, this.py + 60, '+1 MẠNG', hex('#ff9aa8'), 24);
        } else Audio.play('click');
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        this.state = 'play';
        this.saveRun();
    }

    /** dùng Hồi Sinh Đan: hồi đầy sinh lực, bất tử chốc lát, đẩy lùi / diệt quái quanh người */
    private revive() {
        this.extraLife = 0;
        this.hp = this.stats.maxHp;
        this.iframe = 3;
        const c = hex('#ff9aa8');
        for (const e of this.enemiesInRadius(this.px, this.py, 280)) {
            if (e.boss) continue;
            e.noLoot = true;
            this.damageEnemy(e, 1e6);
        }
        for (const p of this.projectiles) if (p.alive && p.hostile) p.life = 0;
        this.fx.ring(this.px, this.py, 10, 300, c, 0.8, 8);
        this.fx.burst(this.px, this.py, c, 50, 320, 4, 0.9);
        this.fx.spr(RUNEBURST, this.px, this.py, 256, 0.9, { s1: 1.6, tint: c });
        this.flashT = 0.5;
        this.flashColor.set(255, 200, 210, 255);
        this.shake(10);
        Audio.play('breakthrough');
        this.showBanner('HỒI SINH', 'Hồi Sinh Đan phát huy dược lực, sinh lực hồi đầy', c);
        if (this.avatar) this.avatar.lookFlash = 1;
        this.saveRun();
    }

    // =====================================================================
    // Vòng lặp
    // =====================================================================
    update(rawDt: number) {
        const realDt = Math.min(rawDt, 1 / 30);
        // cảnh Tâm Ma chết: khựng hình rồi quay chậm (thế giới và hiệu ứng chạy chậm, cảnh quay vẫn theo giờ thật)
        const dt = this.dying ? realDt * this.deathTimeScale(this.dying.t) : this.ultCast ? realDt * this.ultTimeScale(this.ultCast.t) : realDt;
        if (this.state === 'over') {
            this.fx.update(dt);
            return;
        }
        if (this.pressSkill && this.state !== 'play') this.endPress(); // mở bảng khác thì bỏ khung chi tiết
        if (this.pressSkill && !this.tipNode) {
            this.pressT += dt;
            if (this.pressT >= 0.35) this.showSkillTip(this.pressSkill);
        }
        if (this.kiemPrev) this.kiemPrev.update(realDt);
        if (this.state !== 'play') return;

        this.time += dt;
        this.updatePlayer(dt);
        this.rebuildGrid();
        this.updateSpawner(dt);
        this.updateEnemies(dt);
        if (this.arena) this.updateArena(dt);
        for (const s of this.actives) s.update(dt, this);
        this.updateProjectiles(dt);
        this.updatePickups(dt);
        this.compactEnemies();
        this.fx.update(dt);
        // Tuyệt Kỹ: nhân vật bay lên và phóng to -> aura bay và phóng to theo (bóng dưới đất vẫn ở lại)
        const big = this.ultCast ? this.playerNode.scale.x : 1;
        this.aura.setPosition(this.px, this.py + (this.ultCast && this.avatar ? this.avatar.lift * big : 0));
        this.aura.setScale(big);
        this.aura.update(dt, this.realm, this.time);
        this.updateTexts(dt);
        this.updateCamera(dt);
        this.updateGround();
        this.updateCanopyFade(dt);
        this.updateHud(dt);
        this.updateKiemFx(dt);
        this.drawBossBar();
        this.ambient.setLowHp(this.hp / this.stats.maxHp, dt);
        if (this.arc === 1 && this.state === 'play') this.updateKiep(dt);
        if (this.dying) this.updateDeath(realDt);
        if (this.ultCast && this.state === 'play') this.updateUlt(realDt);

        if (this.storyPending && this.state === 'play' && !this.ultCast) {
            const id = this.storyPending;
            this.storyPending = null;
            this.openStory(id);
        }
        if (this.state === 'play') {
            this.saveT -= dt;
            if (this.saveT <= 0) this.saveRun();
        }
        if (this.pendingLevels > 0 && this.state === 'play' && !this.dying && !this.ultCast) {
            this.levelUpDelay -= dt;
            if (this.levelUpDelay <= 0) this.openLevelUp();
        }
    }

    destroy() {
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
        ccGame.off(CCGame.EVENT_HIDE, this.onHide, this);
        if (this.unloadFn && typeof window !== 'undefined') window.removeEventListener('beforeunload', this.unloadFn);
        this.unloadFn = null;
        for (const s of this.actives) s.destroy();
        if (this.root.isValid) this.root.destroy();
    }

    // =====================================================================
    // Nhân vật & chỉ số
    // =====================================================================
    private recalcStats() {
        const b = this.char.base;
        const r = this.realm;
        const s: PlayerStats = {
            maxHp: (b.maxHp + this.bonusHp) * (1 + BALANCE.realmHp * r),
            speed: b.speed * (1 + 0.02 * r),
            armor: b.armor + Math.floor(r / 2),
            dmgMult: b.dmgMult * (1 + BALANCE.realmDmg * r) * (1 + TIER_DMG * this.tier),
            cdMult: b.cdMult * (this.kiemTier >= 4 ? 0.85 : 1),
            areaMult: b.areaMult * (1 + 0.03 * r) * (this.kiemTier >= 2 ? 1.1 : 1),
            xpMult: b.xpMult,
            regen: b.regen + 0.2 * r,
            pickup: b.pickup,
            crit: b.crit + 0.01 * r,
            projBonus: 0,
        };
        for (const p of this.passives) if (p.def.apply) p.def.apply(s, p.level);
        s.cdMult = Math.max(0.35, s.cdMult);
        const old = this.stats ? this.stats.maxHp : 0;
        this.stats = s;
        if (old > 0 && s.maxHp > old) this.hp += s.maxHp - old;
        this.hp = Math.min(this.hp, s.maxHp);
    }

    private findSkill(id: string): Skill | null {
        for (const s of this.actives) if (s.def.id === id) return s;
        for (const s of this.passives) if (s.def.id === id) return s;
        return null;
    }

    private addSkill(id: string) {
        const def = getSkillDef(id);
        if (!def) return;
        if (def.kind === 'passive') {
            this.passives.push(new Skill(def));
            this.recalcStats();
        } else if (def.make) {
            this.actives.push(def.make(def));
        }
    }

    /** dev: cấp vài chiêu chủ động và bị động ngẫu nhiên, mỗi chiêu lên một cấp ngẫu nhiên */
    private devRandomSkills() {
        const pool = SKILLS.filter(d => d.id !== this.char.startSkills[0] && (!d.chars || d.chars.indexOf(this.char.id) >= 0));
        const shuffled = pool.slice().sort(() => Math.random() - 0.5);
        const act = shuffled.filter(d => d.kind === 'active' && d.make).slice(0, 2 + Math.floor(Math.random() * (MAX_ACTIVE - 1)));
        const pas = shuffled.filter(d => d.kind === 'passive').slice(0, 1 + Math.floor(Math.random() * MAX_PASSIVE));
        for (const d of act) { this.addSkill(d.id); this.randLevel(this.actives[this.actives.length - 1]); }
        for (const d of pas) { this.addSkill(d.id); this.randLevel(this.passives[this.passives.length - 1]); }
    }

    private randLevel(s: Skill) {
        const n = 1 + Math.floor(Math.random() * s.def.maxLevel);
        for (let i = 1; i < n; i++) this.levelSkill(s);
    }

    private levelSkill(s: Skill) {
        s.level = Math.min(s.def.maxLevel, s.level + 1);
        if (s.def.kind === 'passive') this.recalcStats();
    }

    private updatePlayer(dt: number) {
        const k = this.keys;
        let mx = 0, my = 0;
        if (k[KeyCode.KEY_A] || k[KeyCode.ARROW_LEFT]) mx -= 1;
        if (k[KeyCode.KEY_D] || k[KeyCode.ARROW_RIGHT]) mx += 1;
        if (k[KeyCode.KEY_W] || k[KeyCode.ARROW_UP]) my += 1;
        if (k[KeyCode.KEY_S] || k[KeyCode.ARROW_DOWN]) my -= 1;
        if (this.joyActive) { mx += this.joyX; my += this.joyY; }
        if (this.ultCast) { mx = 0; my = 0; } // đứng yên vận công
        let len = Math.sqrt(mx * mx + my * my);
        if (len > 1) { mx /= len; my /= len; }
        // bị Tử Khí Hấp Hồn hút: kéo về phía Yêu Vương bằng 60% tốc chạy, chạy ngược chiều vẫn thoát được
        if (this.pullT > 0) {
            this.pullT -= dt;
            const e = this.pullE;
            if (e && e.alive && !this.ultCast) {
                const dx = e.x - this.px, dy = e.y - this.py, d = Math.hypot(dx, dy) || 1;
                if (d > e.radius + 20) { mx += dx / d * 0.6; my += dy / d * 0.6; }
            }
            len = Math.sqrt(mx * mx + my * my);
        }
        this.moving = len > 0.08;
        const ox = this.px, oy = this.py;
        this.px += mx * this.stats.speed * dt;
        this.py += my * this.stats.speed * dt;
        this.pvx = dt > 0 ? (this.px - ox) / dt : 0; this.pvy = dt > 0 ? (this.py - oy) / dt : 0; // để ngắm trước lôi kiếp
        // không đi xuyên cây / đá / tượng: đẩy vòng tròn ở chân nhân vật ra khỏi vật cản (trượt men theo)
        if (this.moving && this.obstacles.resolve(this.px, this.py - PLAYER_FOOT, PLAYER_R)) {
            this.px = this.obstacles.rx;
            this.py = this.obstacles.ry + PLAYER_FOOT;
            // lách góc: trượt men theo vật cản thay vì đứng ì
            this.obstacles.slide(this.px, this.py - PLAYER_FOOT, mx, my);
            const sl = this.stats.speed * 0.7 * dt;
            this.px += this.obstacles.rx * sl;
            this.py += this.obstacles.ry * sl;
            if (this.obstacles.resolve(this.px, this.py - PLAYER_FOOT, PLAYER_R)) {
                this.px = this.obstacles.rx;
                this.py = this.obstacles.ry + PLAYER_FOOT;
            }
        }
        // sông / hồ sâu: không lội được -> trượt dọc bờ
        if (this.moving && inDeepWater(this.px, this.py - PLAYER_FOOT)) {
            if (!inDeepWater(this.px, oy - PLAYER_FOOT)) this.py = oy;
            else if (!inDeepWater(ox, this.py - PLAYER_FOOT)) this.px = ox;
            else { this.px = ox; this.py = oy; }
        }
        if (mx > 0.1) this.facing = 1; else if (mx < -0.1) this.facing = -1;
        if (this.moving) this.walkT += dt;
        if (this.aimT > 0) this.aimT -= dt;
        if (this.avatar) {
            // Đang đi: ưu tiên hướng di chuyển, giữ một nhịp để không rung trái/phải.
            // Đứng yên: quay mặt theo hướng vừa phóng kiếm.
            if (this.moving) {
                this.dirHoldT -= dt;
                const nd = Sprites.dirOf(mx, my, this.playerDir);
                if (nd !== this.playerDir && this.dirHoldT <= 0) {
                    this.playerDir = nd;
                    this.dirHoldT = 0.22;
                }
            } else {
                this.dirHoldT = 0;
                if (this.aimT > 0 && !this.ultCast) this.playerDir = this.aimDir;
            }
            const f = this.moving ? Math.floor(this.walkT * WALK_FPS) % 4 : 0;
            this.avatar.update(dt, this.time, this.moving, this.playerDir, f);
        } else {
            const bob = this.moving ? Math.abs(Math.sin(this.walkT * 11)) * 3 : Math.sin(this.time * 2) * 0.8;
            this.playerBody.setPosition(0, bob);
            this.playerBody.setScale(this.facing, 1, 1);
        }
        this.playerNode.setPosition(this.px, this.py);

        if (this.iframe > 0) this.iframe -= dt;
        if (this.hurtT > 0) {
            this.hurtT -= dt;
            if (this.hurtT <= 0) {
                this.hurtNode.active = false;
                if (this.playerSprite) this.playerSprite.color = NORMAL_TINT;
            }
        }
        if (this.hp < this.stats.maxHp) this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.regen * dt);
    }

    private hurt(d: number) {
        if (this.iframe > 0 || this.state !== 'play' || this.dying) return;
        if (this.dev) { // chế độ dev: bất tử, chỉ hiện số sát thương để biết đòn có trúng
            const shown = Math.max(1, Math.round(d - this.stats.armor));
            if (Math.random() < 0.3) this.floatText(this.px, this.py + 30, '-' + shown + ' (bất tử)', rgba(255, 160, 160), 16);
            this.iframe = BALANCE.iframe;
            return;
        }
        const dmg = Math.max(1, Math.round(d - this.stats.armor));
        this.hp -= dmg;
        this.swordStreak = 0;
        this.iframe = BALANCE.iframe;
        this.hurtT = 0.15;
        this.hurtNode.active = true;
        if (this.playerSprite) this.playerSprite.color = HIT_TINT;
        this.shake(4);
        Audio.play('hurt');
        this.floatText(this.px, this.py + 30, '-' + dmg, hex('#ff5050'), 22);
        if (this.hp <= 0) {
            if (this.extraLife > 0) { this.revive(); return; }
            this.hp = 0;
            this.finish('dead');
        }
    }

    // =====================================================================
    // Tu vi, cấp độ, đột phá
    // =====================================================================
    private addXp(v: number) {
        this.xp += v * this.stats.xpMult;
        while (this.xp >= this.xpNeed) {
            this.xp -= this.xpNeed;
            this.level++;
            this.xpNeed = xpForLevel(this.level);
            this.pendingLevels++;
            // Yêu Vương của cảnh giới ra đúng cấp Đại Viên Mãn, trước khi đột phá sang cảnh giới kế
            if (this.level % LEVELS_PER_REALM === 0) this.queueRealmBoss(realmOfLevel(this.level));
            const nr = realmOfLevel(this.level);
            if (nr > this.realm) {
                this.realm = nr;
                this.breakthrough();
                // củng cố cảnh giới: tu vi dư bị giới hạn -> mỗi lần chỉ đột phá 1 cảnh giới
                this.xp = Math.min(this.xp, this.xpNeed * 0.3);
                break;
            }
        }
    }

    private breakthrough() {
        if (this.avatar) {
            this.avatar.setRealm(this.realm);
            this.avatar.lookFlash = 0.9;
        }
        this.recalcStats();
        this.hp = this.stats.maxHp;
        const R = REALMS[this.realm];
        const c = this.realmCols[this.realm];
        this.showBanner('ĐỘT PHÁ ' + R.name.toUpperCase(), R.desc, c);
        Audio.play('breakthrough');
        if (this.realm >= 2) Audio.play('lightning');
        this.flashT = 0.6;
        this.flashColor.set(c.r, c.g, c.b, 255);
        this.levelUpDelay = 1.1;
        this.shake(10);
        const px = this.px, py = this.py;
        // hào quang đột phá: hình riêng mỗi cảnh giới (art/aura/breakthrough_<cảnh giới>.png) loé ra, xoay rồi tan, không kèm vòng tròn chung;
        // chưa có hình thì dùng bộ vòng tròn đồng tâm + phù văn như cũ
        const bt = 'breakthrough_' + this.realm;
        if (Sprites.has(bt)) {
            const r = this.realm;
            if (r === 1 || r === 4 || r === 5) { // trận văn, vòng lửa, bát quái: nằm phẳng dưới chân, xoay trên mặt đất
                this.fx.spr(bt, px, py - 20, 200, 1.4, { s1: 1.8, spin: 40, fadeIn: 0.15, ground: true });
            } else if (r === 8) { // mây kiếp: trên đầu
                this.fx.spr(bt, px, py + 110, 180, 1.4, { s1: 1.5, fadeIn: 0.15 });
            } else { // kim đan xoay quanh người; nguyên anh, pháp tướng, toà sen dựng đứng
                this.fx.spr(bt, px, py + 8, 200, 1.4, { s1: 1.8, spin: r === 2 ? 30 : 0, fadeIn: 0.15 });
            }
        } else {
            this.fx.ring(px, py, 20, 360, c, 0.8, 10);
            this.fx.ring(px, py, 10, 220, WHITE, 0.6, 6);
            this.fx.spr(CIRCLE, px, py + 4, 160, 0.7, { s1: 4, tint: c });
            this.fx.spr(RUNEBURST, px, py + 8, 192, 1.0, { s1: 1.5 });
            this.fx.spr(AURA_UP, px, py + 30, 160, 0.9, { tint: c });
        }
        this.fx.burst(px, py, c, 40, 380, 4, 1.0);
        // thiên kiếp giáng xuống từ Kết Đan trở lên
        if (this.realm >= 2) {
            const bc = hex('#e6f2ff');
            for (let i = 0; i < 3 + this.realm; i++) {
                const ox = (Math.random() - 0.5) * 160;
                this.fx.bolt([px + ox, py + 520, px + ox * 0.3, py + 200, px + (Math.random() - 0.5) * 30, py], bc, 0.35 + i * 0.05, 4);
            }
        }
        // sóng linh lực quét sạch quái xung quanh
        const dmg = 40 + this.realm * 35;
        for (const e of this.enemiesInRadius(px, py, 320)) {
            const a = Math.atan2(e.y - py, e.x - px);
            this.damageEnemy(e, dmg, Math.cos(a) * 500, Math.sin(a) * 500);
        }
    }

    // =====================================================================
    // Quái
    // =====================================================================
    private spawnDist(): number {
        return Math.sqrt(this.w * this.w + this.h * this.h) / 2 + 60;
    }

    private pickDef(pool: EnemyDef[]): EnemyDef {
        let total = 0;
        for (const d of pool) total += d.weight;
        let r = Math.random() * total;
        for (const d of pool) {
            r -= d.weight;
            if (r <= 0) return d;
        }
        return pool[0];
    }

    private currentPool(): EnemyDef[] {
        const t = this.time;
        return ENEMIES.filter(d => t >= d.minTime && (d.maxTime === undefined || t < d.maxTime));
    }

    private updateSpawner(dt: number) {
        if (this.arena) return; // trong trận Tâm Ma không có quái thường, Yêu Vương, thú triều
        const t = this.time;
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
            const B = BALANCE;
            this.spawnT = Math.max(B.spawnMin, B.spawnStart - (B.spawnStart - B.spawnMin) * t / B.spawnRamp) / B.spawnMul;
            if (this.arc === 1) this.spawnT *= 2; // đang độ kiếp: quái thưa hơn để còn né lôi
            const n = 1 + Math.floor(t / B.groupEvery);
            const pool = this.currentPool();
            for (let i = 0; i < n; i++) this.spawnEnemy(this.pickDef(pool), false, false);
        }
        if (t >= this.nextElite) {
            this.nextElite += BALANCE.eliteEvery;
            this.spawnEnemy(this.pickDef(this.currentPool()), true, false);
        }
        if (t >= this.nextTide) {
            this.nextTide += BALANCE.tideEvery;
            if (this.arc !== 1) this.beastTide();
        }
        if (!this.tribulation && t >= BALANCE.tribulationAt) {
            this.tribulation = true;
            this.showBanner('THIÊN KIẾP GIÁNG LÂM', 'Yêu thú cuồng bạo — trụ được bao lâu?', hex('#fff07a'));
            Audio.play('tribulation');
            Audio.playMusic('tribulation');
            this.flashT = 0.6;
            this.flashColor.set(255, 240, 150, 255);
            this.shake(10);
        }
        // Yêu Vương ra theo mốc cảnh giới: hàng đợi được nạp khi đột phá, cách nhau tối thiểu bossEvery
        if (this.bossQueue.length > 0 && t >= this.nextBoss) {
            if (this.arc === 0 || this.arc === 3) {
                this.spawnBoss(this.bossQueue.shift()!);
                this.nextBoss = t + BALANCE.bossEvery;
            }
        }
    }

    private makeEnemyParts(def: EnemyDef): EnemyParts {
        const node = mkNode('E_' + def.id, this.enemyLayer);
        const rg = mkGfx('Ring', node);
        const rr = def.radius * 1.25;
        rg.fillColor = rgba(255, 200, 60, 45);
        rg.circle(0, 0, rr); rg.fill();
        rg.lineWidth = 2;
        rg.strokeColor = rgba(255, 210, 80, 200);
        rg.circle(0, 0, rr); rg.stroke();
        if (def.sprite && Sprites.has(def.sprite)) {
            const s = def.size || def.radius * 3;
            Sprites.make(node, 'fx_shadow', s * 0.7, s * 0.7, 0, -s * 0.36).color = SHADOW_COL;
            const body = mkNode('Body', node);
            const sp = Sprites.make(body, def.sprite, s, s, 0, s * 0.1);
            const flash = mkNode('Flash', node);
            const bar = mkGfx('Bar', node);
            return { node, body, flash, ring: rg.node, bar, sprite: sp };
        }
        const body = mkNode('Body', node);
        Art.enemy(body.addComponent(Graphics), def.shape, hex(def.c1), hex(def.c2), def.radius);
        const fl = mkGfx('Flash', node);
        fl.fillColor = rgba(255, 255, 255, 150);
        fl.circle(0, 0, def.radius * 0.9);
        fl.fill();
        const bar = mkGfx('Bar', node);
        return { node, body, flash: fl.node, ring: rg.node, bar, sprite: null };
    }

    private spawnEnemy(def: EnemyDef, elite: boolean, boss: boolean, x?: number, y?: number): Enemy | null {
        if (!boss && !elite && this.enemies.length >= MAX_ENEMIES) return null;
        const pool = this.enemyPool[def.id] || (this.enemyPool[def.id] = []);
        const parts = pool.pop() || this.makeEnemyParts(def);
        parts.node.active = true;
        parts.flash.active = false;
        const tint = def.tint ? hex(def.tint) : undefined;
        if (parts.sprite) parts.sprite.color = elite ? ELITE_TINT : (tint || NORMAL_TINT);
        parts.ring.active = elite;
        parts.bar.node.active = elite || boss;
        parts.bar.clear();
        const sc = elite ? 1.45 : 1;
        parts.node.setScale(sc, sc, 1);
        if (x === undefined || y === undefined) {
            const d = this.spawnDist();
            for (let tries = 0; tries < 8; tries++) {
                const a = Math.random() * TAU;
                x = this.px + Math.cos(a) * d;
                y = this.py + Math.sin(a) * d;
                if (def.flying || !inDeepWater(x, y)) break; // quái đi bộ không mọc giữa sông
            }
        }
        const t = this.time;
        const B = BALANCE;
        const trib = t > B.tribulationAt ? 1 + Math.pow((t - B.tribulationAt) / B.tribulationRamp, 2) : 1;
        const hpScale = (1 + t / 60 * B.hpPerMin + Math.pow(t / B.hpQuadDiv, 2) * B.hpQuadMul) * trib;
        const dmgScale = (1 + t / 150 * B.dmgPer150s) * trib;
        let hp = def.hp * hpScale;
        if (elite) hp *= 7;
        if (boss) hp = def.bossKind === 'heart'
            ? def.hp * BALANCE.finalBossHp * (1 + t / 900) * (1 + this.bossKills * 0.25)
            : def.hp * BALANCE.bossHpMult * (1 + this.bossKills * 0.9) * (1 + t / 600);
        hp *= 1 + TIER_HP * this.tier; // luân hồi: quái dai hơn
        const e: Enemy = {
            id: this.enemyId++, def, node: parts.node, body: parts.body, flash: parts.flash, ring: parts.ring, bar: parts.bar, sprite: parts.sprite, tint,
            x, y, kx: 0, ky: 0, dir: 0, face: x < this.px ? 1 : -1, faceT: 0, animT: Math.random(),
            hp, maxHp: hp, dmg: def.dmg * dmgScale * (elite ? 1.5 : 1),
            speed: def.speed * (elite ? 0.9 : 1) * (0.92 + Math.random() * 0.16),
            radius: def.radius * sc,
            xp: Math.ceil(def.xp * (1 + t / B.xpTimeScale)) * (elite ? 10 : 1),
            alive: true, elite, boss,
            flashT: 0, slowT: 0, slowMul: 1, atkT: 0,
            shootT: 1 + Math.random() * 2, dashT: 0, dashCd: 3, dashX: 0, dashY: 0,
            hitT: {},
        };
        e.node.setPosition(x, y);
        this.dexSeen.add(def.id);
        if (elite || boss) this.drawBar(e);
        this.enemies.push(e);
        return e;
    }

    private drawBar(e: Enemy) {
        const g = e.bar;
        g.clear();
        const r = e.def.radius;
        const w = Math.max(30, r * 2), y = r + (e.boss ? 30 : 12);
        g.fillColor = rgba(0, 0, 0, 180);
        g.rect(-w / 2 - 1, y - 1, w + 2, 6);
        g.fill();
        g.fillColor = e.boss ? hex('#ff3b3b') : hex('#ffb020');
        g.rect(-w / 2, y, w * Math.max(0, e.hp / e.maxHp), 4);
        g.fill();
    }

    /** đưa Yêu Vương của cảnh giới vào hàng đợi; gọi đúng cấp Đại Viên Mãn */
    private queueRealmBoss(realm: number) {
        if (realm < 0 || realm >= REALM_BOSSES.length || this.bossRealmDone >= realm) return;
        this.bossRealmDone = realm;
        if (realm >= REALMS.length - 1) this.kiepPending = true; // Lôi Hống canh cửa Độ Kiếp
        this.bossQueue.push(realm);
        this.nextBoss = Math.max(this.nextBoss, this.time + 4);
    }

    private spawnBoss(realm: number) {
        // Yêu Vương của đúng cảnh giới vừa đột phá
        const def = REALM_BOSSES[Math.max(0, Math.min(REALM_BOSSES.length - 1, realm))];
        this.bossSpawns++;
        const e = this.spawnEnemy(def, false, true);
        if (!e) return;
        this.showBanner('YÊU VƯƠNG XUẤT HIỆN', def.name + ' giáng lâm!', hex(def.c1));
        Audio.play('boss');
        if (!this.tribulation) Audio.playMusic('boss');
        this.shake(8);
    }

    private orbRing(e: Enemy, n: number, off: number, speed: number) {
        for (let i = 0; i < n; i++) {
            this.spawnProjectile({ kind: 'bossorb', x: e.x, y: e.y, angle: off + i * TAU / n, speed, dmg: e.dmg * BALANCE.bossOrbDmg, pierce: 0, life: 5, radius: 9, hostile: true });
        }
    }

    /** cảnh báo đường lao (vạch sáng đậm dần) rồi lao theo hướng người chơi lúc hết giờ */
    private chargeAt(e: Enemy, warn: number, dur: number, col: Color) {
        e.hitT['_root'] = this.time + warn;
        this.fx.add(warn, (g, k) => {
            const tx = this.px - e.x, ty = this.py - e.y, d = Math.hypot(tx, ty) || 1;
            g.lineWidth = 4 + 8 * k;
            g.strokeColor = this.fx.col(col, 70 + 150 * k);
            g.moveTo(e.x, e.y);
            g.lineTo(e.x + tx / d * 460, e.y + ty / d * 460);
            g.stroke();
        }, () => {
            if (!e.alive || this.state !== 'play') return;
            const tx = this.px - e.x, ty = this.py - e.y, d = Math.hypot(tx, ty) || 1;
            e.dashT = dur; e.dashX = tx / d; e.dashY = ty / d;
            this.fx.ring(e.x, e.y, 10, 90, col, 0.4, 5);
            Audio.play('slash');
        });
    }

    /** vũng độc: đứng trong vũng thì mất máu theo nhịp */
    private addPool(x: number, y: number, r: number, life: number, dmg: number, col: Color) {
        let next = 0;
        this.fx.add(life, (g, k) => {
            const a = k < 0.1 ? k / 0.1 : k > 0.85 ? (1 - k) / 0.15 : 1;
            g.fillColor = this.fx.col(col, 70 * a);
            g.circle(x, y, r); g.fill();
            g.lineWidth = 3;
            g.strokeColor = this.fx.col(col, 170 * a);
            g.circle(x, y, r * (0.92 + 0.08 * Math.sin(this.time * 6))); g.stroke();
            if (Math.random() < 0.25) this.fx.particle(x + (Math.random() - 0.5) * r * 1.4, y + (Math.random() - 0.5) * r, 0, 30, 0.6, 3, col, 0);
            if (this.time >= next && Math.hypot(this.px - x, this.py - y) < r + PLAYER_R * 0.5) {
                next = this.time + 0.5;
                this.hurt(dmg);
            }
        });
    }

    /** sau `t` giây (theo nhịp trận) chạy f, nếu Yêu Vương còn sống và trận đang đánh */
    private later(e: Enemy, t: number, f: () => void) {
        this.fx.add(t, () => { }, () => { if (e.alive && this.state === 'play') f(); });
    }

    /** một chiêu của Yêu Vương: hiện tên chiêu trên đầu rồi thi triển (dx, dy: hướng tới người chơi) */
    private bossSkill(e: Enemy, sk: string, dx: number, dy: number) {
        const col = hex(e.def.c1), t = this.time, n = BALANCE.bossOrbs + this.bossKills * 2;
        const aim = Math.atan2(dy, dx);
        this.floatText(e.x, e.y + e.radius + 64, BOSS_SKILL_NAME[sk] || sk, col, 24);
        switch (sk) {
            case 'fireRing': // vòng hoả châu toả ra
                this.orbRing(e, n, Math.random() * TAU, 150);
                Audio.play('orb');
                break;
            case 'hellCircle': { // vòng lửa bao quanh người chơi, chỉ giữa vòng là an toàn
                const cx = this.px, cy = this.py, m = 10;
                for (let i = 0; i < m; i++) {
                    const a = i * TAU / m;
                    this.addStrike(cx + Math.cos(a) * 165, cy + Math.sin(a) * 165, 56, 1.1, e.dmg * 1.2, false, col, 'boom');
                }
                break;
            }
            case 'breath': { // phun lửa hình nón về phía người chơi, đứng tại chỗ khi phun
                e.hitT['_root'] = t + 1.5;
                this.fx.add(0.35, (g, k) => { // báo trước: hình nón đỏ nhạt
                    g.fillColor = this.fx.col(col, 30 + 60 * k);
                    g.moveTo(e.x, e.y);
                    g.lineTo(e.x + Math.cos(aim - 0.45) * 420, e.y + Math.sin(aim - 0.45) * 420);
                    g.lineTo(e.x + Math.cos(aim + 0.45) * 420, e.y + Math.sin(aim + 0.45) * 420);
                    g.close(); g.fill();
                });
                for (let i = 0; i < 16; i++) {
                    this.later(e, 0.35 + i * 0.065, () => {
                        for (let j = 0; j < 2; j++) {
                            const a = aim + (Math.random() * 2 - 1) * 0.45;
                            this.spawnProjectile({ kind: 'bossorb', x: e.x, y: e.y, angle: a, speed: 230 + Math.random() * 60, dmg: e.dmg * BALANCE.bossOrbDmg, pierce: 0, life: 2.2, radius: 9, hostile: true });
                        }
                        if (i % 4 === 0) Audio.play('orb', 0.5);
                    });
                }
                break;
            }
            case 'meteor': // thiên hoả rơi vào chỗ người chơi đang đứng và quanh đó
                for (let i = 0; i < 5; i++) {
                    const a = Math.random() * TAU, d = i === 0 ? 0 : 70 + Math.random() * 110;
                    this.addStrike(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d, 74, 0.95 + i * 0.18, e.dmg * 1.3, false, col, 'boom');
                }
                break;
            case 'scythe': // lưỡi hái quét hình quạt 5 nhát
                e.hitT['_root'] = t + 1.05;
                for (let i = -2; i <= 2; i++) this.addSlash(e.x, e.y, aim + i * 0.3, 380, 26, 0.8, e.dmg * 1.3, col);
                break;
            case 'shadowStep': { // tan vào khói, hiện ra cạnh người chơi rồi lao tới
                this.fx.spr(SMOKE, e.x, e.y, 192, 0.6);
                const a = Math.random() * TAU;
                e.x = this.px + Math.cos(a) * 230; e.y = this.py + Math.sin(a) * 230;
                e.node.setPosition(e.x, e.y);
                this.fx.spr(SMOKE, e.x, e.y, 192, 0.6);
                this.fx.ring(e.x, e.y, 10, 140, col, 0.45, 6);
                Audio.play('impact');
                this.chargeAt(e, 0.55, 0.5, col);
                break;
            }
            case 'raiseDead': // gọi Cương Thi đội đất chui lên quanh người chơi
                for (let i = 0; i < 4; i++) {
                    const a = i * TAU / 4 + Math.random() * 0.5;
                    const x = this.px + Math.cos(a) * 250, y = this.py + Math.sin(a) * 250;
                    this.fx.spr(SMOKE, x, y, 128, 0.6);
                    this.fx.ring(x, y, 6, 70, col, 0.4, 4);
                    const m = this.spawnEnemy(ENEMIES[2], false, false, x, y);
                    if (m) m.noLoot = true;
                }
                Audio.play('boss', 0.5);
                break;
            case 'soulSpiral': { // 3 vòng huyết châu lệch góc nối nhau thành xoắn ốc
                const off = Math.random() * TAU;
                for (let k = 0; k < 3; k++) this.later(e, 0.01 + k * 0.22, () => this.orbRing(e, Math.max(8, n - 2), off + k * 0.22, 165));
                break;
            }
            case 'stomp': // dậm chân: cả vùng quanh Ngưu Ma rung chuyển
                e.hitT['_root'] = t + 1.2;
                this.addStrike(e.x, e.y, 210, 1.0, e.dmg * 1.4, false, col, 'boom');
                this.later(e, 1.0, () => { this.shake(14); this.fx.ring(e.x, e.y, 30, 340, col, 0.6, 8); });
                break;
            case 'charge3': // ba lần húc liên tiếp, mỗi lần ngắm lại
                for (let i = 0; i < 3; i++) this.later(e, 0.01 + i * 1.0, () => this.chargeAt(e, 0.45, 0.45, col));
                e.shootT += 2; // chiêu dài, nghỉ thêm
                break;
            case 'venom': // phun 3 cục độc, rơi xuống thành vũng độc
                for (let i = 0; i < 3; i++) {
                    const a = Math.random() * TAU, d = i === 0 ? 0 : 80 + Math.random() * 90;
                    const x = this.px + Math.cos(a) * d, y = this.py + Math.sin(a) * d;
                    this.fx.add(0.9, (g, k) => {
                        g.lineWidth = 2;
                        g.strokeColor = this.fx.col(VENOM_COL, 120 + 120 * k);
                        g.circle(x, y, 72); g.stroke();
                        g.fillColor = this.fx.col(VENOM_COL, 30 + 50 * k);
                        g.circle(x, y, 72 * k); g.fill();
                        // cục độc bay vòng cung từ miệng rắn
                        const bx = e.x + (x - e.x) * k, by = e.y + (y - e.y) * k + Math.sin(k * Math.PI) * 140;
                        g.fillColor = this.fx.col(VENOM_COL, 255);
                        g.circle(bx, by, 10); g.fill();
                    }, () => {
                        if (this.state !== 'play') return;
                        this.fx.burst(x, y, VENOM_COL, 14, 200, 4, 0.5);
                        this.addPool(x, y, 72, 5, e.dmg * 0.5, VENOM_COL);
                    });
                }
                Audio.play('orb');
                break;
            case 'fangs': // 3 loạt độc nha bắn thẳng vào người chơi
                for (let v = 0; v < 3; v++) {
                    this.later(e, 0.01 + v * 0.35, () => {
                        const a0 = Math.atan2(this.py - e.y, this.px - e.x);
                        for (let j = -2; j <= 2; j++) this.spawnProjectile({ kind: 'bossorb', x: e.x, y: e.y, angle: a0 + j * 0.12, speed: 330, dmg: e.dmg * BALANCE.bossOrbDmg, pierce: 0, life: 3, radius: 8, hostile: true });
                        Audio.play('orb', 0.6);
                    });
                }
                break;
            case 'twinSpin': { // hai đầu rồng xoay vòng phun châu theo 4 tay xoắn
                e.hitT['_root'] = t + 2.5;
                const a0 = Math.random() * TAU;
                for (let i = 0; i < 16; i++) {
                    this.later(e, 0.01 + i * 0.15, () => {
                        for (let j = 0; j < 4; j++) this.spawnProjectile({ kind: 'bossorb', x: e.x, y: e.y, angle: a0 + i * 0.26 + j * Math.PI / 2, speed: 150, dmg: e.dmg * BALANCE.bossOrbDmg, pierce: 0, life: 5, radius: 9, hostile: true });
                        if (i % 3 === 0) Audio.play('orb', 0.4);
                    });
                }
                e.shootT += 1;
                break;
            }
            case 'tideCross': // sóng nước chém hình chữ thập, rồi chữ X
                e.hitT['_root'] = t + 1.9;
                for (let k = 0; k < 4; k++) this.addSlash(e.x, e.y, k * Math.PI / 2, 700, 30, 0.9, e.dmg * 1.3, col);
                this.later(e, 0.7, () => { for (let k = 0; k < 4; k++) this.addSlash(e.x, e.y, Math.PI / 4 + k * Math.PI / 2, 700, 30, 0.9, e.dmg * 1.3, col); });
                break;
            case 'boneSpikes': // 3 hàng gai xương trồi lên nối tiếp từ chân rồng về phía người chơi
                e.hitT['_root'] = t + 1.4;
                for (const da of [-0.5, 0, 0.5]) {
                    for (let j = 1; j <= 7; j++) {
                        const r = j * 70;
                        this.addStrike(e.x + Math.cos(aim + da) * r, e.y + Math.sin(aim + da) * r, 40, 0.6 + j * 0.08, e.dmg * 1.2, false, col, 'spike');
                    }
                }
                break;
            case 'thunderChain': { // bốn đạo thiên lôi nối tiếp, đạo đầu đánh vào chỗ người chơi đang đứng
                e.hitT['_root'] = t + 1.6;
                const lc = new Color(200, 150, 255, 255);
                for (let i = 0; i < 4; i++) {
                    const a = Math.random() * TAU, d = i === 0 ? 0 : 60 + Math.random() * 120;
                    this.addStrike(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d, 64, 0.9 + i * 0.35, e.dmg * 1.1, false, lc, 'kiep');
                }
                break;
            }
            case 'thunderRing': { // vòng lôi thu hẹp quanh Yêu Vương, chừa 3 khe để người chơi đứng vào né
                e.hitT['_root'] = t + 1.8;
                const lc = new Color(200, 150, 255, 255), gaps = 3, n = 12;
                for (let i = 0; i < n; i++) {
                    const a = i * TAU / n;
                    if (i % Math.floor(n / gaps) === 0) continue;
                    this.addStrike(e.x + Math.cos(a) * 220, e.y + Math.sin(a) * 220, 56, 1.2, e.dmg * 1.2, false, lc, 'kiep');
                }
                break;
            }
            case 'soulVortex': // xoáy tử khí hút người chơi về phía rồng, hết xoáy thì nổ vòng cốt châu
                e.hitT['_root'] = t + 2.8;
                this.pullE = e; this.pullT = 2.5;
                this.fx.add(2.5, (g, k) => {
                    for (let i = 0; i < 3; i++) {
                        const a = this.time * 3 + i * TAU / 3;
                        g.lineWidth = 5;
                        g.strokeColor = this.fx.col(VORTEX_COL, 160 * (1 - k * 0.5));
                        arcPath(g, e.x, e.y, 120 + 60 * Math.sin(this.time * 2 + i), a, a + 1.6, 12);
                        g.stroke();
                    }
                    if (Math.random() < 0.6) {
                        const a = Math.random() * TAU, r = 260 + Math.random() * 120;
                        this.fx.particle(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, -Math.cos(a) * r * 1.6, -Math.sin(a) * r * 1.6, 0.5, 3, VORTEX_COL, 0);
                    }
                }, () => {
                    if (!e.alive || this.state !== 'play') return;
                    this.orbRing(e, n + 4, Math.random() * TAU, 190);
                    this.fx.ring(e.x, e.y, 20, 260, VORTEX_COL, 0.5, 8);
                    this.shake(8);
                });
                Audio.play('thunder', 0.6);
                e.shootT += 1;
                break;
        }
    }

    /**
     * Tâm Ma: 3 giai đoạn theo máu. Mỗi lần sang giai đoạn mới thì bất tử một lúc, phát sóng chấn và đổi bộ chiêu.
     * Chiêu dùng luân phiên (HEART_ROT), mỗi chiêu hiện tên trên đầu và có báo trước trên mặt đất.
     */
    private heartAI(e: Enemy) {
        const t = this.time;
        const ratio = e.hp / e.maxHp;
        const phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
        if (!(e.hitT['_ph'] > 0)) {
            // mới vào trận (hoặc vừa tải lại): giai đoạn theo máu hiện tại, không diễn lại cảnh chuyển giai đoạn
            e.hitT['_ph'] = phase; e.hitT['_si'] = 0; e.hitT['_sk'] = t + 2.5;
        }
        if (phase > e.hitT['_ph']) {
            e.hitT['_ph'] = phase;
            e.hitT['_inv'] = t + BALANCE.finalBossInvuln;
            e.hitT['_sk'] = t + BALANCE.finalBossInvuln + 0.6;
            e.hitT['_si'] = 0;
            this.showBanner(phase === 2 ? 'TÂM MA CUỒNG HOÁ' : 'TÂM MA NHẬP MA',
                phase === 2 ? 'Giai đoạn 2/3: Ma Vực mở ra' : 'Giai đoạn 3/3: một mất một còn', HEART_COL);
            this.spawnPickup('heal', 0, e.x + 30, e.y); // mỗi giai đoạn mới rơi 1 bình hồi máu
            Audio.play('boss');
            this.shake(12);
            this.flashT = 0.5;
            this.flashColor.set(HEART_COL.r, HEART_COL.g, HEART_COL.b, 255);
            this.fx.ring(e.x, e.y, 30, 380, HEART_COL, 0.7, 10);
            this.fx.spr(RUNEBURST, e.x, e.y, 256, 0.9, { s1: 1.6, tint: HEART_COL });
            // sóng chấn: đứng gần thì bị hất văng và mất máu
            const dx = this.px - e.x, dy = this.py - e.y, d = Math.hypot(dx, dy) || 1;
            if (d < 220) { this.hurt(e.dmg); this.px += dx / d * 120; this.py += dy / d * 120; }
        }
        if (e.hitT['_inv'] > t && !(e.hitT['_ifx'] > t)) { // vầng bất tử
            e.hitT['_ifx'] = t + 0.25;
            this.fx.ring(e.x, e.y, e.radius, e.radius + 50, ASCEND_COL, 0.3, 4);
        }
        if (t < e.hitT['_sk'] || e.dashT > 0 || e.hitT['_root'] > t) return;
        const rot = HEART_ROT[phase - 1];
        let sk = rot[e.hitT['_si'] % rot.length];
        e.hitT['_si']++;
        if (sk === 'domain' && (this.domain || !this.arena)) sk = 'lightning';
        e.hitT['_sk'] = t + HEART_GAP[phase - 1];
        this.heartSkill(e, sk, phase);
    }

    private heartSkill(e: Enemy, sk: string, phase: number) {
        this.floatText(e.x, e.y + e.radius + 64, HEART_SKILL[sk], HEART_COL, 26);
        const aim = Math.atan2(this.py - e.y, this.px - e.x);
        if (sk === 'slash' || sk === 'cross') {
            // song đao: 2 nhát chéo về phía người chơi; bát phương: 8 nhát toả quanh thân
            const rays: number[] = [];
            if (sk === 'cross') for (let k = 0; k < 8; k++) rays.push(aim + k * Math.PI / 4);
            else rays.push(aim - 0.22, aim + 0.22);
            const warn = phase === 3 ? 0.7 : 0.9;
            e.hitT['_root'] = this.time + warn + 0.25;
            for (const a of rays) this.addSlash(e.x, e.y, a, 640, 36, warn, e.dmg * 1.5);
        } else if (sk === 'lightning') {
            const n = 2 + phase * 2;
            for (let i = 0; i < n; i++) {
                const a = Math.random() * TAU, d = i === 0 ? 0 : 60 + Math.random() * 160;
                this.addStrike(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d, 64, 1.0 + i * 0.12, e.dmg * 1.2, false, HEART_COL);
            }
        } else if (sk === 'summon') {
            // phân thân: yêu thú tinh anh, chết không rớt gì (tránh thành nguồn đan dược / vàng)
            const n = 2 + phase, pool = this.currentPool();
            for (let i = 0; i < n; i++) {
                const a = i * TAU / n;
                const m = this.spawnEnemy(this.pickDef(pool), true, false, e.x + Math.cos(a) * 110, e.y + Math.sin(a) * 110);
                if (m) m.noLoot = true;
            }
            this.fx.ring(e.x, e.y, 20, 160, HEART_COL, 0.5, 6);
        } else if (sk === 'domain') {
            this.startDomain(phase === 3 ? 6.5 : 5.5, e.dmg * 0.7);
        } else if (sk === 'blink') {
            // tan vào khói, hiện ra cạnh người chơi, khựng lại một nhịp rồi lao tới
            this.fx.spr(SMOKE, e.x, e.y, 192, 0.6);
            const a = Math.random() * TAU;
            let nx = this.px + Math.cos(a) * 240, ny = this.py + Math.sin(a) * 240;
            const A = this.arena;
            if (A) {
                const dx = nx - A.cx, dy = ny - A.cy, d = Math.hypot(dx, dy), m = A.r - e.radius;
                if (d > m) { nx = A.cx + dx / d * m; ny = A.cy + dy / d * m; }
            }
            e.x = nx; e.y = ny;
            e.node.setPosition(nx, ny);
            this.fx.spr(SMOKE, nx, ny, 192, 0.6);
            this.fx.ring(nx, ny, 10, 140, HEART_COL, 0.45, 6);
            Audio.play('impact');
            const warn = phase === 3 ? 0.4 : 0.55;
            e.hitT['_root'] = this.time + warn;
            this.fx.add(warn, (g, k) => {
                const tx = this.px - e.x, ty = this.py - e.y, d = Math.hypot(tx, ty) || 1;
                g.lineWidth = 3 + 5 * k;
                g.strokeColor = this.fx.col(HEART_COL, 80 + 150 * k);
                g.moveTo(e.x, e.y);
                g.lineTo(e.x + tx / d * 420, e.y + ty / d * 420);
                g.stroke();
            }, () => {
                if (!e.alive || this.state !== 'play') return;
                const tx = this.px - e.x, ty = this.py - e.y, d = Math.hypot(tx, ty) || 1;
                e.dashT = 0.5; e.dashX = tx / d; e.dashY = ty / d;
                Audio.play('slash');
                if (phase === 3) this.orbRing(e, 12, Math.random() * TAU, 170);
            });
        }
    }

    /** nhát đao dài: dải đỏ báo trước đậm dần, hết giờ thì chém; người chơi đứng trong dải thì trúng */
    private addSlash(x: number, y: number, a: number, len: number, hw: number, warn: number, dmg: number, col: Color = HEART_COL) {
        const cx = Math.cos(a), cy = Math.sin(a), nx = -cy, ny = cx;
        const quad = (g: Graphics, w: number) => {
            g.moveTo(x + nx * w, y + ny * w);
            g.lineTo(x + cx * len + nx * w, y + cy * len + ny * w);
            g.lineTo(x + cx * len - nx * w, y + cy * len - ny * w);
            g.lineTo(x - nx * w, y - ny * w);
            g.close();
        };
        const fx = this.fx;
        fx.add(warn, (g, k) => {
            g.fillColor = fx.col(col, 35 + 50 * k);
            quad(g, hw); g.fill();
            g.fillColor = fx.col(col, 140 + 90 * k);
            quad(g, Math.max(1, hw * k)); g.fill();
        }, () => {
            if (this.state === 'over' || this.dying) return;
            Audio.play('slash');
            this.shake(5);
            fx.add(0.3, (g, k) => {
                g.fillColor = fx.col(col, 200 * (1 - k));
                quad(g, hw * 1.6 * (1 - k) + 1); g.fill();
                g.fillColor = fx.col(WHITE, 255 * (1 - k));
                quad(g, hw * 0.5 * (1 - k) + 1); g.fill();
            });
            const px = this.px - x, py = this.py - y;
            const along = px * cx + py * cy, side = Math.abs(px * nx + py * ny);
            if (along > -PLAYER_R && along < len && side < hw + PLAYER_R * 0.5) this.hurt(dmg);
        });
    }

    /** Ma Vực: bóng tối ép từ mép đấu trường vào còn nửa bán kính, giữ một lúc rồi rút; đứng ngoài vòng sáng thì mất máu */
    private startDomain(life: number, dmg: number) {
        const A = this.arena;
        if (!A) return;
        this.domain = { t: 0, life, dmg, hurtT: 0.6 };
        Audio.play('thunder');
        this.fx.add(life, (g, k) => {
            const rr = this.domainR(k * life, life);
            g.lineWidth = A.r - rr + 90;
            g.strokeColor = this.fx.col(DOMAIN_COL, 200);
            g.circle(A.cx, A.cy, (A.r + 90 + rr) / 2);
            g.stroke();
            g.lineWidth = 5;
            g.strokeColor = this.fx.col(HEART_COL, 230);
            g.circle(A.cx, A.cy, rr);
            g.stroke();
        });
    }

    /** bán kính vùng an toàn của Ma Vực tại thời điểm t (thu vào 1,5 giây, giữ, nhả ra 0,6 giây cuối) */
    private domainR(t: number, life: number): number {
        const A = this.arena!;
        const k = t < 1.5 ? t / 1.5 : t > life - 0.6 ? Math.max(0, (life - t) / 0.6) : 1;
        return A.r * (1 - 0.5 * k);
    }

    /**
     * Lôi kích có báo trước: vòng sáng trên mặt đất lớn dần, hết giờ thì thiên lôi đánh xuống.
     * Người chơi đứng trong vòng thì mất máu; hitEnemies = lôi kiếp cũng đánh cả yêu thú.
     */
    private addStrike(x: number, y: number, r: number, delay: number, dmg: number, hitEnemies: boolean, col: Color, style: 'bolt' | 'boom' | 'spike' | 'kiep' = 'bolt') {
        const fx = this.fx;
        // Độ Kiếp: vùng sét chỉ có viền mỏng, không tô nền
        const kiep = style === 'kiep';
        fx.add(delay, (gr, k) => {
            if (!kiep) {
                gr.fillColor = fx.col(col, 25 + 70 * k);
                gr.circle(x, y, r * k);
                gr.fill();
            }
            gr.lineWidth = kiep ? 3.5 : 2;
            gr.strokeColor = fx.col(col, kiep ? 70 + 130 * k : 110 + 120 * k);
            gr.circle(x, y, r);
            gr.stroke();
        }, () => {
            if (this.state === 'over') return;
            if (style === 'kiep') {
                // cột sét tím dày, lõi trắng, bụi pixel sét nổ quanh chân và màn chớp tím
                fx.bolt([x + (Math.random() - 0.5) * 70, y + 560, x + (Math.random() - 0.5) * 40, y + 280, x, y], col, 0.42, 9);
                fx.bolt([x + (Math.random() - 0.5) * 50, y + 560, x, y], KIEP_HOT, 0.34, 3);
                fx.spr(['fx_thunder_4', 'fx_thunder_5', 'fx_thunder_6', 'fx_thunder_7'], x, y + 30, 150, 0.4, { tint: col });
                this.flashT = 0.18;
                this.flashColor.set(col.r, col.g, col.b, 255);
                Audio.play('lightning');
            } else if (style === 'bolt') {
                fx.bolt([x + (Math.random() - 0.5) * 60, y + 520, x + (Math.random() - 0.5) * 40, y + 240, x, y], WHITE, 0.3, 5);
                fx.bolt([x + (Math.random() - 0.5) * 60, y + 520, x, y], col, 0.25, 3);
                Audio.play('lightning');
            } else if (style === 'boom') {
                fx.spr(ROCK, x, y, Math.max(96, r * 1.6), 0.6);
                Audio.play('impact', 0.7);
            } else { // gai xương trồi lên
                fx.spr('proj_sword', x, y + 16, 56, 0.4, { s1: 1.2, tint: col });
                if (Math.random() < 0.4) Audio.play('impact', 0.4);
            }
            fx.flash(x, y + 4, r * 0.8, col, 0.25);
            fx.ring(x, y, 8, r * 1.2, col, 0.35, 5);
            fx.burst(x, y, col, 10, 240, 3, 0.4);
            this.shake(style === 'kiep' ? 5 : style === 'spike' ? 1.5 : 3);
            const dx = this.px - x, dy = this.py - y;
            if (dx * dx + dy * dy < (r + PLAYER_R * 0.5) * (r + PLAYER_R * 0.5)) this.hurt(dmg + this.stats.armor);
            if (hitEnemies) for (const en of this.enemiesInRadius(x, y, r)) if (!en.boss) this.damageEnemy(en, 400);
        });
    }

    // =====================================================================
    // Cốt truyện Độ Kiếp: Cửu Trọng Thiên Kiếp -> Tâm Ma -> Phi Thăng
    // =====================================================================
    private startKiep() {
        this.arc = 1;
        this.kiepWave = 0;
        this.kiepT = 3;
        this.showBanner('CỬU TRỌNG THIÊN KIẾP', 'Chín đạo thiên lôi sắp giáng xuống', KIEP_COL);
        Audio.play('tribulation');
        Audio.playMusic('tribulation');
        this.flashT = 0.6;
        this.flashColor.set(255, 240, 150, 255);
        this.shake(10);
    }

    private updateKiep(dt: number) {
        this.kiepT -= dt;
        if (this.kiepT > 0) return;
        if (this.kiepWave >= KIEP_WAVES) {
            // đạo lôi cuối đã tan -> Tâm Ma hiện hình
            this.arc = 2;
            this.storyPending = 'tamma';
            return;
        }
        this.kiepWave++;
        const w = this.kiepWave;
        this.kiepT = w >= KIEP_WAVES ? 3.0 : 3.6;
        this.showBanner('ĐẠO THIÊN LÔI THỨ ' + w + ' / ' + KIEP_WAVES, w >= KIEP_WAVES ? 'Đạo cuối cùng' : '', KIEP_COL);
        const dmg = this.stats.maxHp * (0.08 + 0.012 * w);
        const n = 3 + w * 2;
        // đạo nhắm thẳng (từ đạo 5 có 2 đạo) ngắm trước theo hướng đang chạy, còn lại rải xung quanh; đạo sau dày hơn, báo trước ngắn hơn
        const direct = w >= 5 ? 2 : 1;
        for (let i = 0; i < n; i++) {
            const a = Math.random() * TAU, isDirect = i < direct;
            const d = isDirect ? 0 : 50 + Math.random() * 230;
            const delay = Math.max(0.6, 1.1 - w * 0.05) + (i % 3) * 0.3;
            const lead = isDirect ? 0.9 * delay : 0; // lôi giáng xuống sau delay giây, người chơi đang chạy sẽ tới đó
            const x = this.px + this.pvx * lead + Math.cos(a) * d, y = this.py + this.pvy * lead + Math.sin(a) * d;
            this.addStrike(x, y, 58 + w * 3, delay, dmg, true, kiepColor(w), 'kiep');
        }
    }

    /** vào trận Tâm Ma: đấu trường tròn quanh chỗ đứng hiện tại, ẩn bản đồ thường */
    private enterArena() {
        const R = 460;
        this.arena = { cx: this.px, cy: this.py, r: R };
        // trận Tâm Ma không có vật phẩm: dọn sạch đồ còn nằm trên đất
        for (const p of this.pickups) if (p.alive) { p.alive = false; p.node.active = false; this.pickupPool[p.kind].push(p.node); }
        this.obstacles.clear();
        for (const n of [this.groundLayer, this.detailLayer, this.decorLayer, this.frontLayer]) if (n) n.active = false;
        const g = this.groundG;
        g.clear();
        g.fillColor = hex('#120e1c');
        g.circle(this.px, this.py, R + 80); g.fill();
        g.fillColor = hex('#2b2140');
        g.circle(this.px, this.py, R); g.fill();
        g.lineWidth = 6;
        g.strokeColor = hex('#ffe9a8');
        g.circle(this.px, this.py, R); g.stroke();
    }

    /** trong đấu trường: người chơi và quái không ra khỏi vòng; Ma Vực của Tâm Ma gây sát thương ngoài vòng sáng */
    private updateArena(dt: number) {
        const A = this.arena!;
        const inside = (x: number, y: number, pad: number): [number, number] => {
            const dx = x - A.cx, dy = y - A.cy, d = Math.hypot(dx, dy), m = A.r - pad;
            return d > m ? [A.cx + dx / d * m, A.cy + dy / d * m] : [x, y];
        };
        [this.px, this.py] = inside(this.px, this.py, PLAYER_R + 4);
        for (const e of this.enemies) {
            if (!e.alive) continue;
            [e.x, e.y] = inside(e.x, e.y, e.radius);
        }
        if (this.domain) {
            const D = this.domain;
            D.t += dt;
            if (D.t >= D.life) this.domain = null;
            else if (Math.hypot(this.px - A.cx, this.py - A.cy) > this.domainR(D.t, D.life)) {
                D.hurtT -= dt;
                if (D.hurtT <= 0) { D.hurtT = 0.5; this.hurt(D.dmg); }
            } else D.hurtT = Math.min(D.hurtT, 0.25);
        }
    }

    private spawnFinalBoss() {
        // trong đấu trường: Tâm Ma đứng cách tâm một đoạn; ngoài ra như cũ
        const a = Math.random() * TAU;
        const cx = this.arena ? this.arena.cx : this.px, cy = this.arena ? this.arena.cy : this.py;
        const d = this.arena ? this.arena.r * 0.45 : this.spawnDist() * 0.6;
        const e = this.spawnEnemy(FINAL_BOSS, false, true, cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        if (!e) return;
        this.showBanner('TÂM MA HIỆN HÌNH', 'Tâm Ma ' + FINAL_BOSS.name, HEART_COL);
        Audio.play('boss');
        this.flashT = 0.6;
        this.flashColor.set(HEART_COL.r, HEART_COL.g, HEART_COL.b, 255);
        this.shake(12);
    }

    private storyText(id: StoryId): { title: string; lines: string[]; color: Color; btn: string } {
        const name = this.char.name;
        if (id === 'dokiep') return {
            title: 'ĐỘ KIẾP', color: KIEP_COL, btn: 'Nghênh đón thiên kiếp',
            lines: [
                'Linh khí trong đan điền đã viên mãn. Trời đất bỗng tối sầm, mây kiếp đen kịt cuộn xoáy trên đầu ' + name + '.',
                'Thiên đạo không dung kẻ nghịch thiên. Cửu Trọng Thiên Kiếp sắp giáng xuống.',
                'Trụ qua chín đạo lôi kiếp mới có tư cách phi thăng.',
            ],
        };
        if (id === 'tamma') return {
            title: 'TÂM MA HIỆN HÌNH', color: HEART_COL, btn: 'Trảm tâm ma',
            lines: [
                'Đạo thiên lôi thứ chín tan đi. Trong làn khói kiếp, một quỷ tướng khổng lồ cầm song đao chậm rãi bước ra, đôi mắt giống hệt ' + name + '.',
                '"Ta là tham niệm, sân hận và sợ hãi của ngươi suốt con đường tu đạo. Muốn phi thăng ư? Trước hết hãy giết chính mình."',
            ],
        };
        if (id === 'kiemdao') {
            const t = this.kiemTier, nxt = KIEM_DAO_AT[t];
            return {
                title: 'KIẾM ĐẠO TẦNG ' + t + ': ' + KIEM_DAO_NAMES[t].toUpperCase(), color: hex('#9fd8ff'), btn: 'Tiếp tục tu luyện',
                lines: [
                    'Tầng ' + t + ': ' + KIEM_DAO_DESC[t] + '.',
                    nxt === undefined ? 'Kiếm đạo đã đạt tầng tối đa.' : 'Đã hạ ' + this.kiemDao + ' quái bằng Phi Kiếm. Hạ đủ ' + nxt + ' quái để lên tầng ' + (t + 1) + ': ' + KIEM_DAO_NAMES[t + 1] + '.',
                ],
            };
        }
        return {
            title: 'PHI THĂNG', color: hex('#ffe9a8'), btn: 'Phi thăng tiên giới',
            lines: [
                'Tâm Ma gào lên một tiếng rồi tan thành tro bụi. Mây kiếp tách đôi, một cột tiên quang từ Cửu Thiên rọi xuống.',
                'Thân thể ' + name + ' nhẹ bẫng, phàm cốt hoá thành tiên cốt. Vạn yêu quỳ rạp, không dám ngẩng đầu.',
                'Từ hôm nay, nhân gian bớt một tu sĩ, tiên giới thêm một vị tiên nhân.',
            ],
        };
    }

    private openStory(id: StoryId) {
        if (this.state !== 'play') { this.storyPending = id; return; }
        this.state = 'story';
        this.storyId = id;
        this.joyActive = false;
        this.joyG.clear();
        const st = this.storyText(id);
        const w = this.w, h = this.h;
        const ov = mkNode('Story', this.overlay, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(4, 4, 10, 215);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, () => { }, this);
        // khung cao vừa khít nội dung (đo chiều cao thật của từng đoạn), không chừa khoảng trống cố định
        const P = this.portrait;
        const pw = Math.min(760, w - 40);
        const fsz = P ? 15 : 19, tw = pw - (P ? 60 : 80), minLine = P ? 24 : 30, gap = P ? 12 : 14;
        const bottomPad = P ? 22 : 38; // màn ngang chừa chỗ cho gợi ý phím dưới nút
        const heights = st.lines.map((line) => {
            const tmp = mkLabel(ov, line, fsz, WHITE, 0, 0, { width: tw, anchorY: 1 });
            const lh = Math.max(minLine, labelHeight(tmp));
            tmp.node.destroy();
            return lh;
        });
        const textH = heights.reduce((a, b) => a + b, 0) + gap * Math.max(0, heights.length - 1);
        // lên tầng Kiếm Đạo: thêm khung xem trước hoạt ảnh của tầng đó giữa tiêu đề và lời dẫn
        const prevH = id === 'kiemdao' && this.char.id === 'kiem_tu' && this.kiemTier > 0 ? (P ? 130 : 150) : 0;
        const prevGap = prevH ? 16 : 0;
        const need = 100 + prevH + prevGap + textH + 28 + 56 + bottomPad;
        const ph = Math.min(h * 0.92, Math.max(P ? 240 : 260, need));
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 18, 32, 250), st.color, 3);
        mkLabel(ov, st.title, P ? 26 : 40, st.color, 0, ph / 2 - 48, { bold: true, outline: true, width: pw - 40 });
        let y = ph / 2 - 100;
        if (prevH) {
            const bw = pw - (P ? 40 : 80);
            const box = mkNode('KiemPreview', ov, 0, y + 8 - prevH / 2, bw, prevH);
            this.kiemPrev = new KiemPreview(box, this.kiemTier, this.realm, bw, prevH);
            y -= prevH + prevGap;
        }
        st.lines.forEach((line, i) => {
            mkLabel(ov, line, fsz, rgba(230, 232, 245), 0, y, { width: tw, anchorY: 1 });
            y -= heights[i] + gap;
        });
        mkButton(ov, st.btn, 0, -ph / 2 + bottomPad + 28, Math.min(320, pw - 40), 56, '#5a4a20', () => this.closeStory(), P ? 17 : 21);
        if (!P) mkLabel(ov, 'Enter / Space', 14, rgba(150, 150, 170), 0, -ph / 2 + 16); // màn dọc: không có bàn phím nên bỏ gợi ý
        this.panelNode = ov;
        this.saveRun();
    }

    private closeStory() {
        if (this.state !== 'story') return;
        const id = this.storyId;
        this.storyId = null;
        this.kiemPrev = null;
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        this.state = 'play';
        Audio.play('pick');
        if (id === 'dokiep') this.startKiep();
        else if (id === 'tamma') { this.enterArena(); this.spawnFinalBoss(); }
        else if (id === 'phithang') { this.finish('ascend'); return; }
        this.levelUpDelay = 0.6;
        this.saveRun();
    }

    private beastTide() {
        const n = Math.round(Math.min(60, 24 + Math.floor(this.time / 20)) * BALANCE.spawnMul);
        const d = this.spawnDist() * 0.85;
        const def = this.time > 360 ? ENEMIES[5] : ENEMIES[1];
        for (let i = 0; i < n; i++) {
            const a = i * TAU / n;
            this.spawnEnemy(def, false, false, this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
        }
        this.showBanner('THÚ TRIỀU KÉO ĐẾN!', 'Yêu thú bao vây tứ phía', hex('#ff8a6a'));
        Audio.play('tide');
    }

    private rebuildGrid() {
        this.grid.clear();
        for (const e of this.enemies) if (e.alive) this.grid.insert(e);
    }

    private updateEnemies(dt: number) {
        const px = this.px, py = this.py;
        const despawn = this.spawnDist() * 1.6;
        const near = this.scratch;
        const kDecay = Math.exp(-7 * dt);
        for (const e of this.enemies) {
            if (!e.alive) continue;
            let dx = px - e.x, dy = py - e.y;
            const d = Math.sqrt(dx * dx + dy * dy) || 1;
            dx /= d; dy /= d;
            if (e.slowT > 0) e.slowT -= dt;
            let spd = e.speed * (e.slowT > 0 ? e.slowMul : 1);
            let mx = dx, my = dy;

            if (e.def.ranged) {
                if (d < 120) { mx = -dx; my = -dy; spd *= 0.6; }
                else if (d < 170) { mx = 0; my = 0; }
                e.shootT -= dt;
                if (e.shootT <= 0 && d < 420) {
                    e.shootT = BALANCE.rangedCd * (0.85 + Math.random() * 0.3);
                    this.spawnProjectile({ kind: 'orb', x: e.x, y: e.y + 6, angle: Math.atan2(dy, dx), speed: BALANCE.rangedSpeed, dmg: e.dmg * BALANCE.rangedDmg, pierce: 0, life: 3.5, radius: 7, hostile: true });
                    Audio.play('orb');
                }
            }
            if (e.boss) {
                e.dashCd -= dt;
                e.shootT -= dt;
                if (e.dashT > 0) {
                    e.dashT -= dt;
                    mx = e.dashX; my = e.dashY; spd *= BALANCE.bossDash;
                }
                if (e.def.bossKind !== 'heart') {
                    // Yêu Vương: 2 chiêu riêng dùng luân phiên
                    if (e.shootT <= 0 && e.dashT <= 0 && d < 640) {
                        e.shootT = BALANCE.bossShootCd;
                        const list = BOSS_SKILLS[e.def.id] || ['fireRing', 'soulSpiral'];
                        const i = e.hitT['_bi'] || 0;
                        e.hitT['_bi'] = i + 1;
                        this.bossSkill(e, list[i % list.length], dx, dy);
                    }
                } else if (e.shootT <= 0) {
                    e.shootT = BALANCE.bossShootCd;
                    const n = BALANCE.bossOrbs + this.bossKills * 2;
                    const off = Math.random() * TAU;
                    { // Tâm Ma: ma châu xoắn ốc, 4 vòng lệch góc nối tiếp nhau
                        for (let k = 0; k < 4; k++) {
                            this.fx.add(0.01 + k * 0.22, () => { }, () => {
                                if (e.alive && this.state === 'play') this.orbRing(e, Math.max(8, n - 2), off + k * 0.22, 165);
                            });
                        }
                    }
                }
                if (e.def.bossKind === 'heart') this.heartAI(e);
                if (e.hitT['_root'] > this.time && e.dashT <= 0) { mx = 0; my = 0; }
            }

            // tách quái khỏi nhau
            let sx = 0, sy = 0;
            this.grid.query(e.x, e.y, e.radius * 2, near);
            for (let i = 0; i < near.length; i++) {
                const o = near[i];
                if (o === e) continue;
                const ox = e.x - o.x, oy = e.y - o.y;
                const min = e.radius + o.radius;
                const dd2 = ox * ox + oy * oy;
                if (dd2 < min * min && dd2 > 0.0001) {
                    const dd = Math.sqrt(dd2);
                    const push = (min - dd) / min;
                    sx += ox / dd * push;
                    sy += oy / dd * push;
                }
            }
            const sep = e.boss ? 0 : spd * 1.2;
            const eox = e.x, eoy = e.y;
            e.x += (mx * spd + sx * sep + e.kx) * dt;
            e.y += (my * spd + sy * sep + e.ky) * dt;
            // quái đi bộ bị cây / đá chặn; quái bay thì bay qua
            if (!e.def.flying && this.obstacles.count > 0 && this.obstacles.resolve(e.x, e.y, e.radius * 0.85)) {
                e.x = this.obstacles.rx;
                e.y = this.obstacles.ry;
                // lách quanh vật cản để không kẹt sau thân cây
                this.obstacles.slide(e.x, e.y, mx, my);
                e.x += this.obstacles.rx * spd * 0.9 * dt;
                e.y += this.obstacles.ry * spd * 0.9 * dt;
            }
            // quái đi bộ không lội qua nước sâu: trượt dọc bờ
            if (!e.def.flying && inDeepWater(e.x, e.y)) {
                if (!inDeepWater(e.x, eoy)) e.y = eoy;
                else if (!inDeepWater(eox, e.y)) e.x = eox;
                else { e.x = eox; e.y = eoy; }
            }
            e.kx *= kDecay;
            e.ky *= kDecay;

            if (e.atkT > 0) e.atkT -= dt;
            if (d < e.radius + PLAYER_R && e.atkT <= 0) {
                e.atkT = BALANCE.contactCd;
                this.hurt(e.dmg);
            }
            if (e.flashT > 0) {
                e.flashT -= dt;
                if (e.flashT <= 0) {
                    e.flash.active = false;
                    if (e.sprite) e.sprite.color = e.elite ? ELITE_TINT : (e.tint || NORMAL_TINT);
                }
            }
            // quái quá xa -> dịch chuyển lên phía trước người chơi
            if (!e.boss && d > despawn) {
                const a = Math.random() * TAU;
                const sd = this.spawnDist();
                e.x = px + Math.cos(a) * sd;
                e.y = py + Math.sin(a) * sd;
            }
            e.node.setPosition(e.x, e.y);
            // Yêu Vương: bám hướng đuổi / hướng lao, không bám độ dời thật.
            // Độ dời còn cộng knockback mỗi lần trúng đòn nên hình quay trái/phải liên tục.
            this.animateEnemy(e, mx, my, dt);
        }
    }

    /** hoạt ảnh quái: 4 hướng nếu có, dải khung (boss) nếu có, không thì lật trái/phải */
    private animateEnemy(e: Enemy, mx: number, my: number, dt: number) {
        e.animT += dt * (e.slowT > 0 ? 0.6 : 1);
        this.faceEnemy(e, mx, dt);
        const da = e.def.sprite ? Sprites.dirAnim(e.def.sprite) : null;
        if (e.sprite && e.def.sprite) {
            if (da) {
                const d = Sprites.dirOf(mx, my, e.dir);
                // trái/phải lấy theo hướng nhìn đã có trễ, khỏi rung khi mục tiêu gần trục dọc
                e.dir = d === 2 || d === 3 ? (e.face < 0 ? 2 : 3) : d;
                // Yêu Vương: các khung "đi" do AI vẽ không phải một chu kỳ bước sạch
                // (thân xoay qua lại giữa các khung) -> giữ 1 khung mỗi hướng, cho lắc lư bằng code
                const fi = e.boss ? 0 : Math.floor(e.animT * WALK_FPS) % 4;
                Sprites.set(e.sprite, da[e.dir][fi]);
            } else {
                const st = Sprites.strip(e.def.sprite);
                if (st) Sprites.set(e.sprite, st[Math.floor(e.animT * 10) % st.length]);
            }
        }
        if (e.boss) this.animateBoss(e, mx, my, !!da);
        else if (!da) e.body.setScale(e.def.facesLeft ? -e.face : e.face, 1, 1);
    }

    /**
     * Lật trái/phải có trễ: khi mục tiêu gần như thẳng trên/dưới, mx dao động quanh 0 làm quái
     * quay qua quay lại mỗi khung hình. Chỉ đổi hướng khi lệch rõ và giữ đủ lâu.
     */
    private faceEnemy(e: Enemy, mx: number, dt: number) {
        if (Math.abs(mx) < 0.12) { e.faceT = 0; return; }
        const want = mx > 0 ? 1 : -1;
        if (want === e.face) { e.faceT = 0; return; }
        e.faceT += dt;
        // Yêu Vương to xác: giữ hướng lâu hơn để không giật trái/phải khi người chơi lách quanh
        if (e.faceT >= (e.boss ? 0.4 : 0.15)) { e.face = want; e.faceT = 0; }
    }

    /**
     * Hoạt ảnh dựng bằng code cho boss (hình boss chỉ có 1 khung): thở phập phồng, bước đi nặng nề lắc lư,
     * gồng người trước khi bắn rồi bật lên lúc nhả chiêu, chồm người khi lao tới, giật lùi khi trúng đòn.
     * Co giãn lấy chân làm gốc để boss không bị "trôi" khỏi mặt đất.
     */
    private animateBoss(e: Enemy, mx: number, my: number, walks: boolean) {
        const t = e.animT, mv = Math.min(1, Math.sqrt(mx * mx + my * my));
        // boss có hoạt ảnh đi 4 hướng thì hình đã tự quay mặt và tự bước: không lật, không lắc lư giả
        const face = walks ? 1 : e.def.facesLeft ? -e.face : e.face;
        // thở: phồng lên thì hẹp lại
        const br = Math.sin(t * 2.2);
        let sx = 1 - 0.025 * br, sy = 1 + 0.04 * br;
        let y = Math.sin(t * 2.5) * 3, ang = 0;
        if (e.dashT > 0) {
            // lao tới: chồm người về phía trước, kéo dài thân
            ang = -13 * e.face;
            sx *= 1.14; sy *= 0.9;
        } else if (mv > 0.1 && !walks) {
            // bước đi nặng nề: nhún, nén thân xuống; không lắc ngang để khỏi bị coi là quay trái/phải
            const step = t * 6.5;
            y += Math.abs(Math.sin(step)) * 7 * mv;
            sy *= 1 - 0.06 * mv * (1 - Math.abs(Math.sin(step)));
        }
        // gồng người trước khi bắn châu, rồi bật lên lúc nhả
        const cd = BALANCE.bossShootCd;
        if (e.shootT > 0 && e.shootT < 0.5) {
            const k = 1 - e.shootT / 0.5;
            sy *= 1 - 0.14 * k; sx *= 1 + 0.1 * k;
            ang += Math.sin(t * 60) * 2 * k; // run lên vì gồng sức
        } else if (cd - e.shootT < 0.22) {
            const k = 1 - (cd - e.shootT) / 0.22;
            sy *= 1 + 0.16 * k; sx *= 1 - 0.06 * k;
        }
        if (e.flashT > 0) { sx *= 0.95; sy *= 0.95; } // giật lùi khi trúng đòn
        y += (sy - 1) * e.def.size * 0.5; // giữ chân chạm đất khi co giãn
        e.body.setScale(face * sx, sy, 1);
        e.body.angle = ang;
        e.body.setPosition(0, y, 0);
    }

    private compactEnemies() {
        const arr = this.enemies;
        let j = 0;
        for (let i = 0; i < arr.length; i++) if (arr[i].alive) arr[j++] = arr[i];
        arr.length = j;
    }

    private killEnemy(e: Enemy) {
        this.dexKills[e.def.id] = (this.dexKills[e.def.id] || 0) + 1;
        this.gainUlt(e.boss ? 0.25 : e.elite ? 0.05 : 0.004);
        if (e.boss && e.def.bossKind === 'heart') { this.kills++; this.startDeath(e); return; }
        e.alive = false;
        e.node.active = false;
        this.enemyPool[e.def.id].push({ node: e.node, body: e.body, flash: e.flash, ring: e.ring, bar: e.bar, sprite: e.sprite });
        this.kills++;
        Audio.play('kill');
        // hạ Lôi Hống Ma Tôn canh cửa Độ Kiếp -> mở Cửu Trọng Thiên Kiếp
        if (this.kiepPending && e.def.id === REALM_BOSSES[REALM_BOSSES.length - 1].id) {
            this.kiepPending = false;
            this.storyPending = 'dokiep';
        }
        this.fx.burst(e.x, e.y, hex(e.def.c1), e.boss ? 40 : 7, e.boss ? 300 : 140, e.boss ? 5 : 3, 0.5);
        if (e.boss || e.elite) {
            this.fx.spr(ROCK, e.x, e.y, e.boss ? 256 : 128, e.boss ? 0.8 : 0.5);
            this.fx.spr(CIRCLE, e.x, e.y, e.boss ? 192 : 96, 0.4, { s1: 2 });
        } else {
            this.fx.spr(SMOKE, e.x, e.y + 4, 64, 0.45, { vy: 25 });
        }

        if (e.noLoot || this.arena) return; // trận Tâm Ma (đấu trường) không rơi vật phẩm
        const xp = e.xp;
        this.spawnPickup(xp >= 20 ? 'xp3' : xp >= 5 ? 'xp2' : 'xp1', xp, e.x, e.y);
        const coin = 1 + Math.floor(this.time / 300);
        if (e.boss) {
            this.bossKills++;
            Audio.play('bossdie');
            if (!this.tribulation && !this.enemies.some((o) => o.alive && o.boss)) Audio.playMusic('battle');
            for (let i = 0; i < 12; i++) this.spawnPickup('gold', coin, e.x + (Math.random() - 0.5) * 90, e.y + (Math.random() - 0.5) * 90);
            this.spawnPickup('heal', 0, e.x + 30, e.y);
            this.spawnPickup('magnet', 0, e.x - 30, e.y);
            this.showBanner('ĐÃ TRẢM YÊU VƯƠNG', '+40 vàng thưởng cuối trận', hex('#ffd34d'));
            this.shake(12);
        } else if (e.elite) {
            Audio.play('elitedie');
            for (let i = 0; i < 3; i++) this.spawnPickup('gold', coin, e.x + (Math.random() - 0.5) * 40, e.y + (Math.random() - 0.5) * 40);
            if (Math.random() < 0.3) this.spawnPickup('heal', 0, e.x + 20, e.y);
            if (Math.random() < 0.15) this.spawnPickup('magnet', 0, e.x - 20, e.y);
        } else {
            const r = Math.random();
            // xu rơi thưa dần khi đã giết nhiều (tránh lạm phát vàng ở ván dài)
            const coinChance = BALANCE.coinChance / (1 + this.kills / BALANCE.coinDecayKills);
            if (r < coinChance) this.spawnPickup('gold', coin, e.x + 8, e.y);
            else if (r < coinChance + 0.006) this.spawnPickup('heal', 0, e.x + 8, e.y);
            else if (r < coinChance + 0.0065) this.spawnPickup('magnet', 0, e.x + 8, e.y);
        }
    }

    /** đòn kết liễu Tâm Ma: không ai bị thương nữa, quái còn lại tan biến (không rớt đồ), bắt đầu cảnh chết */
    private startDeath(e: Enemy) {
        this.endUlt(); // đang thi triển Tuyệt Kỹ thì dừng để vào cảnh chết
        this.arc = 3;
        e.alive = false; // còn hiện trên màn để diễn cảnh chết
        e.bar.clear();
        this.domain = null;
        if (this.bossBarL) this.bossBarL.node.active = false;
        const g = mkGfx('Cinematic', this.hud);
        g.node.setSiblingIndex(0); // dưới lớp chớp màn hình và chữ HUD
        const motes: number[] = [];
        for (let i = 0; i < 70; i++) motes.push(Math.random(), Math.random(), 0.4 + Math.random() * 0.6);
        this.dying = { t: 0, e, popT: 0, rayT: 0, waveT: 0, boom: false, beam: false, titled: false, bx: e.x, by: e.y, lx: this.px, ly: this.py, g, motes, title: [] };
        for (const o of this.enemies) if (o.alive && !o.boss) { o.noLoot = true; this.damageEnemy(o, 1e6); }
        for (const p of this.projectiles) if (p.alive && p.hostile) p.life = 0;
        Audio.play('impact');
        Audio.play('thunder');
        this.shake(14);
        this.flashT = 0.6;
        this.flashColor.set(255, 255, 255, 255);
        this.fx.ring(e.x, e.y, 10, 260, WHITE, 0.5, 8);
        this.floatText(e.x, e.y + e.radius + 70, 'KHÔNG... KHÔNG THỂ NÀO!', HEART_COL, 30);
    }

    /** nhịp thời gian thế giới trong cảnh chết: khựng hình -> quay chậm -> khựng lúc nổ -> bình thường */
    private deathTimeScale(T: number): number {
        if (T < 0.3) return 0.04;
        if (T < 2.9) return 0.35;
        if (T < 3.05) return 0.05;
        if (T < 3.8) return 0.5;
        return 1;
    }

    /**
     * Cảnh Tâm Ma chết (~9 giây, giờ thật). Khung điện ảnh trượt vào, camera dí sát Tâm Ma đang quằn quại:
     * rung, chớp trắng dần, tia tiên quang xé thân, sóng xung kích. 3,0s nổ tung (khựng hình, loé trắng,
     * hồn ma phình ra rồi tan, đá vụn), camera lùi ra. Sau đó mây kiếp tách đôi, tia nắng thần thánh,
     * cột tiên quang giáng xuống, người chơi bay lên, kim quang rơi khắp màn hình, chữ PHI THĂNG hiện ra.
     */
    private updateDeath(dt: number) {
        const D = this.dying!;
        D.t += dt;
        const e = D.e, T = D.t;
        this.px = D.lx; this.py = D.ly; // nhân vật đứng yên suốt cảnh kết
        if (!D.boom) {
            const amp = 3 + T * 7;
            e.body.setPosition((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp, 0);
            const sc = 1 + 0.25 * Math.min(1, T / 2.9);
            e.node.setScale(sc, sc, 1);
            if (e.sprite) {
                // chớp đỏ nhanh dần, gần nổ thì trắng loá
                const wk = Math.min(1, Math.max(0, (T - 1.6) / 1.2));
                if (Math.floor(T * (10 + T * 8)) % 2) e.sprite.color = HIT_TINT;
                else { this.tmpC.set(255, 255 - 20 * wk, 255 - 70 * wk, 255); e.sprite.color = this.tmpC; }
            }
            D.popT -= dt;
            if (D.popT <= 0 && T > 0.3) {
                D.popT = Math.max(0.05, 0.25 - T * 0.07);
                const x = e.x + (Math.random() - 0.5) * e.radius * 2.6, y = e.y + (Math.random() - 0.5) * e.radius * 2.6;
                this.fx.burst(x, y, Math.random() < 0.5 ? HEART_COL : ASCEND_COL, 10, 240, 3, 0.5);
                this.fx.spr(SPARK, x, y, 96, 0.35, { tint: ASCEND_COL });
                this.fx.flash(x, y, 40, ASCEND_COL, 0.2);
                Audio.play('hit');
                this.shake(2 + T * 2.5);
            }
            D.rayT -= dt;
            if (D.rayT <= 0 && T > 0.3) {
                // tia tiên quang xé ra từ thân Tâm Ma, càng về sau càng dày
                D.rayT = Math.max(0.08, 0.35 - T * 0.1);
                const a = Math.random() * TAU, L = 300 + Math.random() * 260, x = e.x, y = e.y;
                this.fx.add(1.2, (g, k) => {
                    const l = L * Math.min(1, k * 5);
                    g.lineWidth = 14 * (1 - k) + 2;
                    g.strokeColor = this.fx.col(ASCEND_COL, 120 * (1 - k));
                    g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
                    g.lineWidth = 4 * (1 - k) + 1;
                    g.strokeColor = this.fx.col(WHITE, 255 * (1 - k));
                    g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
                });
            }
            D.waveT -= dt;
            if (D.waveT <= 0 && T > 0.8) {
                D.waveT = 0.7;
                this.fx.ring(e.x, e.y, e.radius, e.radius * 4, HEART_COL, 0.6, 5);
                Audio.play('thunder', 0.6);
            }
            if (T >= 2.9) {
                D.boom = true;
                Audio.play('bossdie');
                Audio.play('lightning');
                Audio.play('impact');
                this.flashT = 1.2;
                this.flashColor.set(255, 250, 235, 255);
                this.shake(26);
                const x = e.x, y = e.y;
                // 3 lớp sóng xung kích nối tiếp
                this.fx.ring(x, y, 20, 900, ASCEND_COL, 1.4, 16);
                this.fx.ring(x, y, 10, 600, WHITE, 0.9, 10);
                this.fx.add(0.25, () => { }, () => this.fx.ring(x, y, 10, 1100, HEART_COL, 1.6, 8));
                this.fx.burst(x, y, HEART_COL, 90, 520, 6, 1.4);
                this.fx.burst(x, y, ASCEND_COL, 90, 380, 5, 1.8);
                this.fx.burst(x, y, WHITE, 40, 640, 4, 0.9);
                this.fx.spr(RUNEBURST, x, y, 384, 1.2, { s1: 2.4, tint: ASCEND_COL });
                this.fx.spr(CIRCLE, x, y, 256, 1.0, { s1: 4, tint: HEART_COL });
                for (let i = 0; i < 6; i++) this.fx.spr(ROCK, x + (Math.random() - 0.5) * 200, y + (Math.random() - 0.5) * 200, 192, 1.0);
                // hồn Tâm Ma phình ra rồi tan vào hư không
                const da = e.def.sprite ? Sprites.dirAnim(e.def.sprite) : null;
                const frames = da ? [da[e.dir][0]] : Sprites.strip(e.def.sprite || '');
                if (frames) this.fx.spr(frames[0], x, y + e.def.size * 0.1, e.def.size * 1.25, 1.4, { s1: 2.6, tint: HEART_COL });
                // trả hình Tâm Ma về kho
                e.node.active = false;
                e.node.setScale(1, 1, 1);
                e.body.setPosition(0, 0, 0);
                if (e.sprite) e.sprite.color = NORMAL_TINT;
                this.enemyPool[e.def.id].push({ node: e.node, body: e.body, flash: e.flash, ring: e.ring, bar: e.bar, sprite: e.sprite });
            }
        }
        if (T >= 4.0 && !D.beam) {
            D.beam = true;
            Audio.play('breakthrough');
            Audio.play('levelup');
            const bx = this.px, by = this.py, top = by + this.h / this.zoom;
            this.fx.add(5.0, (g, k) => {
                const w = 14 + 120 * Math.min(1, k * 4);
                const a = k < 0.85 ? 1 : (1 - k) / 0.15;
                const pulse = 1 + 0.15 * Math.sin(k * 40);
                g.fillColor = this.fx.col(ASCEND_COL, 60 * a);
                g.rect(bx - w * 1.6 * pulse, by - 50, w * 3.2 * pulse, top - by + 50); g.fill();
                g.fillColor = this.fx.col(ASCEND_COL, 110 * a);
                g.rect(bx - w, by - 40, w * 2, top - by + 40); g.fill();
                g.fillColor = this.fx.col(WHITE, 220 * a);
                g.rect(bx - w * 0.3, by - 30, w * 0.6, top - by + 30); g.fill();
            });
            this.fx.ring(bx, by, 10, 300, ASCEND_COL, 1.2, 8);
            this.fx.burst(bx, by, ASCEND_COL, 60, 300, 4, 2.0);
            this.fx.spr(RUNEBURST, bx, by, 256, 1.4, { s1: 1.8, tint: ASCEND_COL });
        }
        if (D.beam) {
            // người chơi được tiên quang nâng lên, vầng sáng toả theo nhịp
            const lift = 50 * Math.min(1, (T - 4.0) / 1.5) + 6 * Math.sin(T * 3);
            this.playerNode.setPosition(this.px, this.py + lift);
            this.aura.setPosition(this.px, this.py + lift);
            D.waveT -= dt;
            if (D.waveT <= 0) {
                D.waveT = 0.45;
                this.fx.ring(this.px, this.py + lift, 20, 160, ASCEND_COL, 0.8, 4);
                this.fx.burst(this.px, this.py + lift, ASCEND_COL, 8, 160, 3, 1.0);
            }
        }
        if (T >= 5.0 && !D.titled) {
            D.titled = true;
            const P = this.portrait;
            const t1 = mkLabel(this.hud, 'PHI THĂNG', P ? 56 : 84, ASCEND_COL, 0, this.h * 0.12, { bold: true, outline: true });
            const t2 = mkLabel(this.hud, 'Phàm cốt hoá tiên cốt, nhân gian bớt một tu sĩ', P ? 16 : 22, WHITE, 0, this.h * 0.12 - (P ? 52 : 74), { outline: true, width: P ? this.w - 40 : 0 });
            D.title.push(t1, t2);
            Audio.play('breakthrough');
        }
        for (let i = 0; i < D.title.length; i++) {
            // chữ to dần từ lớn về đúng cỡ và hiện dần
            const k = Math.min(1, (T - 5.0 - i * 0.4) / 0.6);
            const l = D.title[i];
            const sc = i === 0 ? 1 + 1.2 * (1 - k) * (1 - k) : 1;
            l.node.setScale(sc, sc, 1);
            const c = l.color;
            this.tmpC.set(c.r, c.g, c.b, 255 * Math.max(0, k));
            l.color = this.tmpC;
        }
        this.drawCinematic(D, dt);
        if (T >= 9.0) {
            for (const l of D.title) l.node.destroy();
            D.g.node.destroy();
            this.dying = null;
            this.storyPending = 'phithang';
        }
    }

    /** lớp điện ảnh trên màn hình: viền tối, khung đen trên dưới, mây kiếp tách đôi, tia nắng thần thánh, kim quang rơi */
    private drawCinematic(D: NonNullable<Game['dying']>, dt: number) {
        const g = D.g, w = this.w, h = this.h, T = D.t;
        g.clear();
        // viền tối dày dần quanh Tâm Ma lúc hấp hối
        if (T < 3.2) {
            const k = Math.min(1, T / 1.2) * (T > 2.9 ? (3.2 - T) / 0.3 : 1);
            const R = Math.hypot(w, h) / 2;
            for (let i = 0; i < 6; i++) {
                g.lineWidth = R * 0.18;
                g.strokeColor = this.fx.col(DOMAIN_COL, 230 * k * (i + 1) / 6);
                g.circle(0, 0, R * (0.5 + i * 0.12));
                g.stroke();
            }
        }
        // sau khi nổ: mây kiếp đen che nửa trên tách đôi sang hai bên, lộ ra trời vàng và tia nắng
        if (D.boom) {
            const k = Math.min(1, Math.max(0, (T - 3.4) / 1.6));
            const open = k * k * (3 - 2 * k);
            const glow = Math.min(1, Math.max(0, (T - 3.2) / 0.8));
            g.fillColor = this.fx.col(ASCEND_COL, 70 * glow);
            g.rect(-w / 2, 0, w, h / 2); g.fill();
            // tia nắng toả từ đỉnh màn hình, xoay chậm
            const sx = 0, sy = h / 2 + 60;
            for (let i = 0; i < 14; i++) {
                const a = -Math.PI / 2 + (i - 6.5) * 0.17 + Math.sin(T * 0.6 + i) * 0.03;
                const L = h * 1.3, wd = 0.035 + 0.02 * (i % 3);
                g.fillColor = this.fx.col(i % 2 ? WHITE : ASCEND_COL, (i % 2 ? 40 : 60) * glow);
                g.moveTo(sx, sy);
                g.lineTo(sx + Math.cos(a - wd) * L, sy + Math.sin(a - wd) * L);
                g.lineTo(sx + Math.cos(a + wd) * L, sy + Math.sin(a + wd) * L);
                g.close(); g.fill();
            }
            if (open < 1) {
                const off = open * w * 0.6;
                g.fillColor = this.fx.col(DOMAIN_COL, 240);
                g.rect(-w / 2 - off, 0, w / 2, h / 2); g.fill();
                g.rect(off, 0, w / 2, h / 2); g.fill();
                g.fillColor = this.fx.col(HEART_COL, 90);
                g.rect(-off - 6, 0, 6, h / 2); g.fill();
                g.rect(off, 0, 6, h / 2); g.fill();
            }
            // kim quang rơi khắp màn hình
            const m = D.motes;
            for (let i = 0; i < m.length; i += 3) {
                m[i + 1] -= dt * 0.12 * m[i + 2];
                if (m[i + 1] < 0) { m[i + 1] += 1; m[i] = Math.random(); }
                const x = (m[i] - 0.5) * w + Math.sin(T * 2 + i) * 12, y = (m[i + 1] - 0.5) * h;
                const sz = 2 + 4 * m[i + 2];
                g.fillColor = this.fx.col(i % 2 ? WHITE : ASCEND_COL, 230 * glow);
                g.rect(x - sz / 2, y - sz / 2, sz, sz); g.fill();
            }
        }
        // khung đen điện ảnh trên và dưới
        const lb = h * 0.1 * Math.min(1, T / 0.5);
        g.fillColor = rgba(0, 0, 0, 255);
        g.rect(-w / 2, h / 2 - lb, w, lb); g.fill();
        g.rect(-w / 2, -h / 2, w, lb); g.fill();
    }

    /** thanh máu lớn của Tâm Ma trên đầu màn hình, có vạch chia 3 giai đoạn */
    private drawBossBar() {
        let fb: Enemy | null = null;
        if (this.arc === 2) for (const o of this.enemies) if (o.alive && o.boss && o.def.bossKind === 'heart') { fb = o; break; }
        if (!fb) {
            if (this.bossBarL) this.bossBarL.node.active = false;
            return;
        }
        const P = this.portrait, T = this.h / 2;
        const bw = Math.min(560, this.w - 60), bh = P ? 12 : 14, y = T - (P ? 250 : 132);
        if (!this.bossBarL) this.bossBarL = mkLabel(this.hud, '', this.fs(16), HEART_COL, 0, y + bh + 14, { outline: true, bold: true });
        this.bossBarL.node.active = true;
        setText(this.bossBarL, 'Tâm Ma ' + FINAL_BOSS.name + ' (giai đoạn ' + (fb.hitT['_ph'] || 1) + '/3)');
        const g = this.hudG;
        g.fillColor = rgba(0, 0, 0, 190);
        g.rect(-bw / 2 - 3, y - 3, bw + 6, bh + 6); g.fill();
        g.fillColor = fb.hitT['_inv'] > this.time ? ASCEND_COL : HEART_COL;
        g.rect(-bw / 2, y, bw * Math.max(0, fb.hp / fb.maxHp), bh); g.fill();
        g.fillColor = rgba(255, 255, 255, 210);
        for (const m of [0.33, 0.66]) { g.rect(-bw / 2 + bw * m - 1, y - 3, 2, bh + 6); g.fill(); }
    }

    // ---- GameApi ----
    /** quái nằm trong khung hình (thế giới phóng viewZoom, camera bám người chơi), chừa mép 8px */
    visible(e: Enemy): boolean {
        const z = this.zoom;
        return Math.abs(e.x - this.px) < this.w / 2 / z - 8 && Math.abs(e.y - this.py) < this.h / 2 / z - 8;
    }

    /**
     * Vùng tự nhắm mục tiêu của chiêu: khung giữa màn hình (REACH = 78% nửa khung nhìn mỗi chiều),
     * để quái lấp ló ở mép màn hình không bị chiêu tự động bắn trúng.
     */
    inReach(e: Enemy, k = 1): boolean {
        const z = this.zoom, r = REACH * k;
        return Math.abs(e.x - this.px) < this.w / 2 / z * r && Math.abs(e.y - this.py) < this.h / 2 / z * r;
    }

    nearestEnemy(x: number, y: number, maxR: number): Enemy | null {
        let best: Enemy | null = null;
        let bd = maxR * maxR;
        for (const e of this.enemies) {
            if (!e.alive || !this.inReach(e)) continue;
            const dx = e.x - x, dy = e.y - y;
            const d = dx * dx + dy * dy;
            if (d < bd) { bd = d; best = e; }
        }
        return best;
    }

    enemiesInRadius(x: number, y: number, r: number): Enemy[] {
        const out: Enemy[] = [];
        this.grid.query(x, y, r + 50, this.scratch);
        for (const e of this.scratch) {
            if (!e.alive) continue;
            const dx = e.x - x, dy = e.y - y;
            const rr = r + e.radius;
            if (dx * dx + dy * dy <= rr * rr) out.push(e);
        }
        return out;
    }

    randomEnemyNear(x: number, y: number, r: number): Enemy | null {
        const list = this.enemiesInRadius(x, y, r).filter(e => this.inReach(e));
        if (list.length === 0) return null;
        return list[Math.floor(Math.random() * list.length)];
    }

    damageEnemy(e: Enemy, base: number, kx = 0, ky = 0) {
        if (!e.alive) return;
        if (e.boss && e.hitT['_inv'] > this.time) {
            if (Math.random() < 0.06) this.floatText(e.x, e.y + e.radius + 6, 'Miễn thương', ASCEND_COL, 16);
            return;
        }
        // Kiếm Đạo: mọi chiêu kiếm đều được hệ số sát thương và chuỗi trúng
        let dmg = base * this.stats.dmgMult * this.swordMult();
        const crit = Math.random() < this.stats.crit;
        if (crit) dmg *= 2;
        dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2)));
        e.hp -= dmg;
        if (this.kiemTier >= 3) this.swordStreak++;
        e.flashT = 0.08;
        Audio.play('hit');
        e.flash.active = true;
        if (e.sprite) e.sprite.color = HIT_TINT;
        // tia sáng pixel lúc trúng đòn
        this.fx.spr(SPARK, e.x + (Math.random() - 0.5) * e.radius, e.y + (Math.random() - 0.5) * e.radius,
            crit ? 64 : 32, 0.2, crit ? { tint: CRIT_TINT } : undefined);
        const kb = e.boss ? 0.05 : e.elite ? 0.35 : 1;
        e.kx += kx * kb;
        e.ky += ky * kb;
        this.floatText(e.x, e.y + e.radius + 6, '' + dmg, crit ? hex('#ffd34d') : WHITE, crit ? 24 : 17);
        if (e.elite || e.boss) this.drawBar(e);
        if (e.hp <= 0) this.killEnemy(e);
    }

    heal(v: number) {
        this.hp = Math.min(this.stats.maxHp, this.hp + v);
        this.floatText(this.px, this.py + 30, '+' + Math.round(v), hex('#7fff9a'), 16);
    }

    shake(a: number) {
        this.shakeAmt = Math.max(this.shakeAmt, a);
    }

    // =====================================================================
    // Đạn / phi kiếm
    // =====================================================================
    /** hệ số sát thương mọi chiêu kiếm từ Kiếm Đạo (tầng hiện tại + chuỗi trúng) */
    private swordMult(): number {
        let m = 1;
        if (this.kiemTier >= 1) m *= 1.1;
        if (this.kiemTier >= 3) m *= 1 + Math.min(0.15, 0.03 * this.swordStreak);
        return m;
    }

    private kiemTierOf(pts: number): number {
        let t = 0;
        for (const a of KIEM_DAO_AT) if (pts >= a) t++;
        return t;
    }

    /** màu Phi Kiếm hiện tại: theo tầng; tầng Kiếm Thế thì càng nhiều chuỗi trúng càng ngả vàng rực */
    private swordTint(): Color {
        const t = this.kiemTier;
        if (t < 3) return SWORD_TINT[t];
        const k = Math.min(1, this.swordStreak / STREAK_MAX);
        const a = SWORD_TINT[2], b = SWORD_TINT[Math.min(t, 5)];
        this.tmpSword.set(a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k, 255);
        return this.tmpSword;
    }
    private tmpSword = new Color();

    /**
     * Hiệu ứng Kiếm Đạo mỗi khung hình (chỉ Kiếm Tu):
     * tầng 3 hiện số chuỗi trúng trên đầu nhân vật, tầng 4 có vòng kiếm khí xoay quanh người,
     * và bảng chỉ số Kiếm Đạo trên HUD.
     */
    private updateKiemFx(dt: number) {
        if (this.char.id !== 'kiem_tu') return;
        // nộ Tuyệt Kỹ tự hồi theo thời gian; diệt quái chỉ rút ngắn thêm có trần
        this.fillUlt(dt / this.ultCooldown());
        const t = this.kiemTier;
        // chuỗi trúng (Kiếm Thế)
        if (t >= 3 && this.swordStreak > 0) {
            if (!this.streakL) this.streakL = mkLabel(this.playerNode, '', 16, WHITE, 0, 62, { bold: true, outline: true });
            const n = Math.min(this.swordStreak, STREAK_MAX), full = this.swordStreak >= STREAK_MAX;
            this.streakL.node.active = true;
            setText(this.streakL, full ? 'KIẾM THẾ +15%' : 'Chuỗi ×' + n + ' (+' + n * 3 + '%)');
            this.streakL.color = full ? STREAK_GOLD : WHITE;
            const sc = full ? 1 + 0.08 * Math.sin(this.time * 10) : 1;
            this.streakL.node.setScale(sc, sc, 1);
        } else if (this.streakL) this.streakL.node.active = false;
        // vòng kiếm khí (Kiếm Tâm): 3 cung sáng xoay quanh người + 6 điểm kiếm khí
        if (t >= 4) {
            if (!this.kiemRing) {
                this.kiemRing = mkGfx('KiemRing', this.playerNode);
                this.kiemRing.node.setSiblingIndex(0); // nằm dưới nhân vật
            }
            const g = this.kiemRing, a0 = this.time * 1.6, R = 44;
            g.clear();
            g.lineWidth = 3;
            for (let i = 0; i < 3; i++) {
                const a = a0 + i * TAU / 3;
                g.strokeColor = this.fx.col(KIEM_COL, 150);
                arcPath(g, 0, 4, R, a, a + 1.2, 10);
                g.stroke();
            }
            for (let i = 0; i < 6; i++) {
                const a = -a0 * 0.7 + i * TAU / 6;
                g.fillColor = this.fx.col(WHITE, 170 + 60 * Math.sin(this.time * 6 + i));
                g.circle(Math.cos(a) * (R + 8), 4 + Math.sin(a) * (R + 8) * 0.9, 2.5);
                g.fill();
            }
        } else if (this.kiemRing) this.kiemRing.clear();
        // Nhân Kiếm Hợp Nhất: bóng kiếm vàng lơ lửng sau vai, đung đưa theo nhịp thở
        if (t >= 5 && Sprites.has('proj_bigsword')) {
            if (!this.heartSword) {
                this.heartSword = Sprites.make(this.playerNode, 'proj_bigsword', 72, 72);
                this.heartSword.node.setSiblingIndex(1); // sau thân nhân vật
            }
            const hs = this.heartSword, lift = this.avatar ? this.avatar.lift : 0;
            hs.node.active = !this.ultCast || this.ultCast.t > ULT_IMPACT;
            hs.node.setPosition(30 + Math.sin(this.time * 1.3) * 3, 46 + lift + Math.sin(this.time * 2.1) * 4);
            hs.node.angle = -12 + Math.sin(this.time * 1.7) * 6;
            this.tmpC.set(255, 220, 120, 150 + 50 * Math.sin(this.time * 3));
            hs.color = this.tmpC;
        } else if (this.heartSword) this.heartSword.node.active = false;
        // bảng chỉ số Kiếm Đạo
        const lines: string[] = [];
        const total = Math.round((this.swordMult() - 1) * 100);
        const nxt = KIEM_DAO_AT[t];
        if (nxt !== undefined) lines.push('Lên ' + KIEM_DAO_NAMES[t + 1] + ': hạ ' + this.kiemDao + '/' + nxt + ' quái bằng Phi Kiếm');
        if (t >= 1) lines.push('• Chiêu kiếm +' + total + '% sát thương');
        if (t >= 2) lines.push('• Chiêu kiếm +10% phạm vi', '• Phi Kiếm xuyên thêm 1 mục tiêu');
        if (t >= 3) lines.push('• Chuỗi trúng ' + Math.min(this.swordStreak, STREAK_MAX) + '/' + STREAK_MAX + ' (+' + Math.round(Math.min(0.15, 0.03 * this.swordStreak) * 100) + '%)');
        if (t >= 4) lines.push('• Hồi chiêu -15%');
        if (t >= 5) lines.push('• Kết liễu tách 2 kiếm ảnh', '• Tuyệt Kỹ hồi nhanh hơn 15%');
        setText(this.kiemStatsL, lines.join('\n'));
    }

    /** Nhân Kiếm Hợp Nhất: Phi Kiếm kết liễu quái thì tách 2 kiếm ảnh (nửa sát thương) bay sang 2 quái gần nhất */
    private splitSword(dead: Enemy, p: Projectile) {
        const near = this.enemiesInRadius(dead.x, dead.y, 260).filter(o => o.alive && o !== dead && !p.hit.has(o.id));
        near.sort((a, b) => ((a.x - dead.x) ** 2 + (a.y - dead.y) ** 2) - ((b.x - dead.x) ** 2 + (b.y - dead.y) ** 2));
        const base = Math.atan2(p.vy, p.vx);
        for (let i = 0; i < 2; i++) {
            const o = near[i];
            const a = o ? Math.atan2(o.y - dead.y, o.x - dead.x) : base + (i ? 0.6 : -0.6);
            this.spawnProjectile({ kind: 'sword', x: dead.x, y: dead.y, angle: a, speed: 620, dmg: p.dmg * 0.5, pierce: 0, life: 0.6, radius: 8, child: true });
        }
        this.fx.spr(SPARK, dead.x, dead.y, 56, 0.25, { tint: SWORD_TINT[5] });
    }

    /** thời gian hồi đầy Tuyệt Kỹ hiện tại; Kiếm Đạo chỉ giảm nhẹ, cảnh giới không còn nhân theo tốc độ diệt quái */
    private ultCooldown(): number {
        const t = this.kiemTier;
        let cd = ULT_CD_BASE - ULT_CD_PER_TIER * t;
        if (t >= 5) cd *= 0.85; // Nhân Kiếm Hợp Nhất: hồi nhanh hơn 15%
        return Math.max(ULT_CD_MIN, cd);
    }

    /** nộ tự hồi theo thời gian; diệt quái chỉ góp thêm phần có trần nên nhịp hồi ổn định */
    private fillUlt(v: number) {
        if (this.char.id !== 'kiem_tu' || this.ultCast || this.ult >= 1 || this.dying) return;
        this.ult = Math.min(1, this.ult + v);
        if (this.ult >= 1) this.ultReady();
    }

    private ultReady() {
        if (this.ult < 1) return;
        this.ult = 1;
        this.ultReadyT = 0;
        Audio.play('magnet');
        this.floatText(this.px, this.py + 70, 'TUYỆT KỸ SẴN SÀNG' + (this.portrait ? '' : ', nhấn Space'), ULT_GOLD, 22);
    }

    /** v là lượng nộ gốc của một lần diệt quái (yêu thú thường, tinh anh, Yêu Vương) */
    private gainUlt(v: number) {
        if (this.char.id !== 'kiem_tu' || this.ultCast || this.ult >= 1 || this.dying) return;
        // diệt quái nhanh chỉ giúp chạm trần sớm hơn, không thể vượt quá ULT_KILL_CAP
        const add = Math.min(v * (1 + 0.1 * this.kiemTier), ULT_KILL_CAP - this.ultKill);
        if (add <= 0) return;
        this.ult = Math.min(1, this.ult + add);
        this.ultKill = Math.min(ULT_KILL_CAP, this.ultKill + add);
        this.ultPulseT = 0.4; // nút Tuyệt Kỹ lóe sáng và hút các luồng linh khí về tâm
        const n = this.portrait ? 6 : 8, R = this.portrait ? 38 : 44;
        if (this.ultMotes.length < 480) for (let i = 0; i < n; i++) this.ultMotes.push(Math.random() * TAU, R + 40 + Math.random() * 60, 60 + Math.random() * 60, i % 3);
        if (this.ult >= 1) this.ultReady();
    }

    /** nhịp thời gian thế giới lúc thi triển: gần như đứng lại khi vận công, khựng hình lúc phóng kiếm và lúc cự kiếm giáng */
    private ultTimeScale(T: number): number {
        if (T < ULT_LAUNCH) return 0.12;
        if (T < ULT_LAUNCH + 0.12) return 0.03;
        if (T >= ULT_IMPACT && T < ULT_IMPACT + 0.14) return 0.04;
        return 1;
    }

    /** sát thương gốc một thanh kiếm rơi, tăng theo thời gian như máu quái để Tuyệt Kỹ không bị lỗi thời */
    private ultDmg(): number {
        const B = BALANCE, t = this.time;
        return 34 * (1 + t / 60 * B.hpPerMin + Math.pow(t / B.hpQuadDiv, 2) * B.hpQuadMul);
    }

    /**
     * Thiên Kiếm Phá Không (Kiếm Tu): nhún người lấy đà -> bay lên, giơ cự kiếm lên trời, trời tối sầm, chữ hiện ra
     * -> phóng kiếm lên trời (khựng hình, loé sáng) -> vạn kiếm mưa xuống khắp màn hình (nhiều hơn theo Kiếm Đạo)
     * -> vút lên rồi bổ xuống, cự kiếm giáng vào mục tiêu mạnh nhất, sóng xung kích quét mọi kẻ địch trong tầm nhìn.
     * Bất tử suốt lúc thi triển.
     */
    private castUlt() {
        if (this.char.id !== 'kiem_tu' || this.state !== 'play' || this.dying || this.ultCast) return;
        if (this.ult < 1) {
            this.floatText(this.px, this.py + 60, 'Tuyệt Kỹ chưa đầy, ' + Math.floor(this.ult * 100) + '%', rgba(200, 210, 225), 16);
            return;
        }
        this.ult = 0;
        this.ultKill = 0;
        const g = mkGfx('UltCinematic', this.hud);
        g.node.setSiblingIndex(0); // dưới lớp chớp màn hình và chữ HUD
        const P = this.portrait;
        const title = mkLabel(this.hud, 'THIÊN KIẾM PHÁ KHÔNG', P ? 30 : 52, ULT_GOLD, 0, this.h * (P ? 0.2 : 0.22), { bold: true, outline: true, width: P ? this.w - 30 : 0 });
        const sub = mkLabel(this.hud, 'Tuyệt kỹ của Kiếm Tu', P ? 15 : 20, KIEM_COL, 0, this.h * (P ? 0.2 : 0.22) - (P ? 34 : 50), { outline: true });
        title.node.active = sub.node.active = false;
        this.playerLayerIdx = this.playerLayer.getSiblingIndex();
        this.ultCast = { t: 0, g, drops: [], spawned: 0, total: 60 + 30 * this.kiemTier, held: null, title, sub, tx: this.px, ty: this.py, dove: false, hit: false };
        this.playerDir = 0; // quay mặt ra màn hình
        this.endPress();
        this.joyActive = false;
        this.joyG.clear();
        this.bannerT = 0; // dọn banner (vd. Thú triều) để khỏi đè lên tên chiêu
        Audio.play('breakthrough');
        this.fx.ring(this.px, this.py, 10, 120, KIEM_COL, 0.4, 5);
    }

    private updateUlt(dt: number) {
        const U = this.ultCast!;
        const T0 = U.t;
        U.t += dt;
        const T = U.t, px = this.px, py = this.py;
        const passed = (m: number) => T0 < m && T >= m;
        const ease = (k: number) => k * k * (3 - 2 * k);
        this.iframe = Math.max(this.iframe, 0.6);
        const av = this.avatar;
        // ---- động tác nhân vật ----
        let lift = 0;
        if (T < ULT_RAISE) {
            av?.act('jmp', 0.1); // nhún người lấy đà
            lift = -3 * Math.sin(T / ULT_RAISE * Math.PI);
        } else if (T < ULT_DIVE) {
            av?.act('raise', 0.1); // hai tay giơ kiếm lên trời
            lift = 34 * ease(Math.min(1, (T - ULT_RAISE) / 0.5)) + Math.sin(T * 3) * 3;
        } else if (T < ULT_IMPACT) {
            const k = (T - ULT_DIVE) / (ULT_IMPACT - ULT_DIVE);
            this.playerDir = 0;
            if (k < 0.45) { av?.act('jmp', 0.1); lift = 34 + 40 * ease(k / 0.45); } // vút lên
            else { av?.act('atk', 0.1); lift = 74 * (1 - ease((k - 0.45) / 0.55)); } // bổ xuống
        } else if (T < ULT_END - 0.3) {
            av?.act('atk', 0.1); // giữ thế chém sau cú giáng
        }
        if (av) av.lift = lift;
        // nhân vật nổi lên trên cây, tượng, kiếm rơi... và phóng to để thấy rõ động tác
        const top = this.world.children.length - 1;
        if (this.playerLayer.getSiblingIndex() !== top) this.playerLayer.setSiblingIndex(top);
        const big = 1 + 0.4 * ease(Math.min(1, T / 0.3)) * (T > ULT_END - 0.4 ? Math.max(0, (ULT_END - T) / 0.4) : 1);
        this.playerNode.setScale(big, big, 1);
        // ---- cự kiếm trên tay: hiện khi giơ lên, toả sáng dần, phóng đi lúc ULT_LAUNCH ----
        if (T >= ULT_RAISE && T < ULT_LAUNCH) {
            if (!U.held && Sprites.has('proj_bigsword')) {
                U.held = Sprites.make(this.playerNode, 'proj_bigsword', 128, 128);
            }
            if (U.held) {
                const k = ease(Math.min(1, (T - ULT_RAISE) / 0.4));
                U.held.node.setPosition(0, 8 + lift + 50 + 34 * k);
                U.held.node.setScale(0.4 + 0.6 * k, 0.4 + 0.6 * k, 1);
                const zap = 0.5 + 0.5 * Math.sin(T * 30);
                this.tmpC.set(255, 236 + 19 * zap, 160 + 95 * zap, 255); // kim quang chớp nháy
                U.held.color = this.tmpC;
                if (Math.random() < 0.5) this.fx.spr(SPARK, px + (Math.random() - 0.5) * 30, py + 8 + lift + 60 + Math.random() * 70, 40, 0.18, { tint: ULT_GOLD });
            }
            // linh khí tụ về thân kiếm
            if (Math.random() < 0.7) {
                const a = Math.random() * TAU, r = 120 + Math.random() * 80;
                const hx = px, hy = py + 8 + lift + 80;
                this.fx.particle(hx + Math.cos(a) * r, hy + Math.sin(a) * r, -Math.cos(a) * r * 6, -Math.sin(a) * r * 6, 0.16, 3, Math.random() < 0.5 ? KIEM_COL : ULT_GOLD, 0);
            }
        }
        if (passed(ULT_RAISE + 0.25)) {
            U.title.node.active = U.sub.node.active = true;
            Audio.play('slash');
            this.shake(5);
        }
        if (passed(ULT_LAUNCH)) {
            if (U.held) { U.held.node.destroy(); U.held = null; }
            const hy = py + 8 + lift + 70;
            if (Sprites.has('proj_bigsword')) this.fx.spr('proj_bigsword', px, hy, 144, 0.3, { vy: 2600, tint: ULT_GOLD });
            this.fx.streak(px, hy, px, hy + this.h / this.zoom, WHITE, 0.35, 10);
            this.fx.ring(px, hy, 10, 200, ULT_GOLD, 0.45, 6);
            this.flashT = 0.25;
            this.flashColor.set(255, 245, 210, 255);
            this.shake(10);
            Audio.play('lightning');
        }
        // ---- mưa kiếm ----
        if (T >= ULT_RAIN0 && T < ULT_RAIN1) {
            const want = Math.min(U.total, Math.floor(U.total * (T - ULT_RAIN0) / (ULT_RAIN1 - ULT_RAIN0)) + 1);
            const z = this.zoom, hw = this.w / 2 / z - 20, hh = this.h / 2 / z - 20;
            const tint = this.swordTint();
            while (U.spawned < want) {
                U.spawned++;
                let x = px + (Math.random() * 2 - 1) * hw, y = py + (Math.random() * 2 - 1) * hh;
                // 45%: nhắm thẳng vào yêu thú trong tầm nhìn
                if (Math.random() < 0.45) {
                    const e = this.randomEnemyNear(px, py, Math.max(hw, hh) * 1.5);
                    if (e) { x = e.x + (Math.random() - 0.5) * 16; y = e.y + (Math.random() - 0.5) * 16; }
                }
                if (Math.abs(x - px) < 70 && Math.abs(y - py) < 90) x += x < px ? -90 : 90; // chừa chỗ quanh nhân vật
                const V = 1500, big = Math.random() < 0.2;
                this.fx.spr('proj_sword', x, y + V * ULT_FALL + 20, big ? 84 : 60, ULT_FALL, { rot: 180, vy: -V, tint: big ? ULT_GOLD : tint });
                this.fx.streak(x, y + 340, x, y + 40, KIEM_COL, ULT_FALL + 0.08, big ? 4 : 2);
                U.drops.push(x, y, T + ULT_FALL);
            }
        }
        // kiếm chạm đất: sát thương vùng nhỏ, kiếm cắm lại chốc lát
        const base = this.ultDmg();
        for (let i = 0; i < U.drops.length;) {
            if (U.drops[i + 2] > T) { i += 3; continue; }
            const x = U.drops[i], y = U.drops[i + 1];
            U.drops.splice(i, 3);
            for (const e of this.enemiesInRadius(x, y, 46)) this.damageEnemy(e, base * (e.boss ? 0.3 : 1), 0, 0);
            this.fx.spr('proj_sword', x, y + 22, 52, 0.45, { rot: 180, tint: this.swordTint() });
            this.fx.spr(SPARK, x, y, 48, 0.2);
            this.fx.ring(x, y, 4, 40, KIEM_COL, 0.25, 2);
            if (Math.random() < 0.25) { this.shake(3); Audio.play('impact', 0.5); }
        }
        // ---- cự kiếm giáng: nhắm boss / yêu thú mạnh nhất trong tầm nhìn ----
        if (passed(ULT_DIVE)) {
            let best: Enemy | null = null;
            for (const e of this.enemies) {
                if (!e.alive || !this.inReach(e)) continue;
                const sc = e.boss ? 1e9 : e.elite ? 1e6 : e.hp;
                if (!best || sc > (best.boss ? 1e9 : best.elite ? 1e6 : best.hp)) best = e;
            }
            U.tx = best ? best.x : px;
            U.ty = best ? best.y : py + 90;
            const V = 2600, fall = ULT_IMPACT - ULT_DIVE;
            if (Sprites.has('proj_bigsword')) this.fx.spr('proj_bigsword', U.tx, U.ty + 64 + V * fall, 288, fall, { rot: 180, vy: -V, tint: ULT_GOLD });
            this.fx.streak(U.tx, U.ty + this.h / this.zoom, U.tx, U.ty + 80, ULT_GOLD, fall + 0.1, 14);
            Audio.play('slash');
        }
        if (passed(ULT_IMPACT)) {
            const tx = U.tx, ty = U.ty;
            this.flashT = 0.35;
            this.flashColor.set(255, 250, 225, 255);
            this.shake(18);
            Audio.play('bossdie');
            Audio.play('thunder');
            if (Sprites.has('proj_bigsword')) this.fx.spr('proj_bigsword', tx, ty + 120, 288, 1.4, { rot: 180, tint: ULT_GOLD });
            this.fx.ring(tx, ty, 20, 520, ULT_GOLD, 0.7, 10);
            this.fx.ring(tx, ty, 10, 320, WHITE, 0.45, 6);
            this.fx.burst(tx, ty, ULT_GOLD, 60, 520, 5, 0.9);
            this.fx.spr(RUNEBURST, tx, ty, 320, 0.9, { s1: 1.8, tint: ULT_GOLD });
            this.fx.spr(ROCK, tx, ty, 320, 0.9);
            this.fx.spr(CIRCLE, tx, ty, 256, 0.5, { s1: 2.2 });
            // Nhân Kiếm Hợp Nhất: thêm 4 cự kiếm phụ cắm quanh tâm, mỗi thanh nổ một vòng
            if (this.kiemTier >= 5 && Sprites.has('proj_bigsword')) {
                for (let i = 0; i < 4; i++) {
                    const a = i * TAU / 4 + Math.PI / 4, sx = tx + Math.cos(a) * 170, sy = ty + Math.sin(a) * 120;
                    this.fx.spr('proj_bigsword', sx, sy + 60, 168, 1.1, { rot: 180, tint: SWORD_TINT[5] });
                    this.fx.ring(sx, sy, 10, 160, ULT_GOLD, 0.5, 5);
                    for (const e of this.enemiesInRadius(sx, sy, 130)) this.damageEnemy(e, base * 1.5 * (e.boss ? 0.35 : 1));
                }
            }
            // sóng xung kích: mọi kẻ địch trong tầm nhìn, gần tâm thì đau hơn
            for (const e of this.enemies) {
                if (!e.alive || !this.visible(e)) continue;
                const d = Math.hypot(e.x - tx, e.y - ty), near = Math.max(0, 1 - d / 400);
                const a = Math.atan2(e.y - ty, e.x - tx);
                this.damageEnemy(e, base * (2.5 + 3.5 * near) * (e.boss ? 0.35 : 1), Math.cos(a) * 700, Math.sin(a) * 700);
            }
            for (const p of this.projectiles) if (p.alive && p.hostile) p.life = 0; // đánh tan đạn địch
        }
        this.drawUltCinematic(U);
        if (T >= ULT_END) this.endUlt();
    }

    /** trời tối sầm + khung điện ảnh + chữ tên chiêu (toạ độ màn hình) */
    private drawUltCinematic(U: NonNullable<Game['ultCast']>) {
        const g = U.g, w = this.w, h = this.h, T = U.t;
        g.clear();
        const inK = Math.min(1, T / 0.5), outK = T > ULT_IMPACT ? Math.max(0, 1 - (T - ULT_IMPACT) / (ULT_END - ULT_IMPACT)) : 1;
        const k = inK * outK;
        // trời tối sầm nhưng chừa vùng sáng quanh nhân vật (vòng đen dày dần ra ngoài)
        const z = this.zoom, sc = this.playerNode.scale.x, cy = (8 + (this.avatar ? this.avatar.lift : 0)) * z * sc;
        const R = Math.hypot(w, h) / 2 + 60, r0 = 105 * z * sc, N = 12, step = (R - r0) / N;
        for (let i = 0; i < N; i++) {
            g.lineWidth = step + 1;
            g.strokeColor = this.fx.col(ULT_DARK, 170 * k * Math.min(1, (i + 1) / 5));
            g.circle(0, cy, r0 + step * (i + 0.5));
            g.stroke();
        }
        // khung điện ảnh
        const bar = h * (this.portrait ? 0.06 : 0.09) * ease01(Math.min(1, T / 0.35)) * outK;
        g.fillColor = rgba(0, 0, 0, 255);
        g.rect(-w / 2, h / 2 - bar, w, bar); g.fill();
        g.rect(-w / 2, -h / 2, w, bar); g.fill();
        // chữ: phóng to rồi thu về, mờ dần trước cú giáng
        if (U.title.node.active) {
            const tk = T - (ULT_RAISE + 0.25);
            const sc = 1 + 0.6 * Math.max(0, 1 - tk / 0.18);
            U.title.node.setScale(sc, sc, 1);
            const a = 255 * Math.max(0, Math.min(1, (ULT_DIVE - T) / 0.4));
            this.tmpC.set(ULT_GOLD.r, ULT_GOLD.g, ULT_GOLD.b, a);
            U.title.color = this.tmpC;
            this.tmpC.set(KIEM_COL.r, KIEM_COL.g, KIEM_COL.b, a);
            U.sub.color = this.tmpC;
        }
    }

    private endUlt() {
        const U = this.ultCast;
        if (!U) return;
        U.g.node.destroy();
        U.title.node.destroy();
        U.sub.node.destroy();
        if (U.held) U.held.node.destroy();
        if (this.avatar) this.avatar.lift = 0;
        this.playerNode.setScale(1, 1, 1);
        this.playerLayer.setSiblingIndex(this.playerLayerIdx); // trả lớp nhân vật về dưới lớp cây
        this.ultCast = null;
        this.iframe = Math.max(this.iframe, 0.8); // vừa đáp đất: bất tử thêm chốc lát
    }

    private addKiemDao(n: number) {
        this.kiemDao += n;
        const t = this.kiemTierOf(this.kiemDao);
        if (t > this.kiemTier) {
            this.kiemTier = t;
            this.recalcStats();
            this.flashT = 0.5;
            this.flashColor.set(159, 216, 255, 255);
            Audio.play('breakthrough');
            this.fx.ring(this.px, this.py, 20, 260, KIEM_COL, 0.7, 8);
            this.fx.burst(this.px, this.py, KIEM_COL, 40, 300, 4, 0.8);
            this.fx.spr(RUNEBURST, this.px, this.py, 192, 0.8, { s1: 1.6, tint: KIEM_COL });
            this.floatText(this.px, this.py + 80, 'KIẾM ĐẠO TẦNG ' + t + ': ' + KIEM_DAO_NAMES[t].toUpperCase(), KIEM_COL, 26);
            this.openStory('kiemdao'); // dừng trận để người chơi đọc rõ tầng mới và lợi ích
        }
    }

    spawnProjectile(s: ProjectileSpec) {
        if (s.kind === 'sword' && !s.hostile && !s.child && this.avatar && !this.ultCast && !this.avatar.acting) {
            // ngắm về phía mục tiêu; chỉ đổi khi hết khoá hoặc cùng hướng để khỏi quay đầu mỗi phát
            const nd = Sprites.dirOf(Math.cos(s.angle), Math.sin(s.angle), this.playerDir);
            if (this.aimT <= 0 || nd === this.aimDir) {
                this.aimDir = nd;
                this.aimT = 1.1;
            }
            this.avatar.act('atk', 0.14);
        }
        const pool = this.projPool[s.kind] || (this.projPool[s.kind] = []);
        let node = pool.pop();
        if (!node) {
            node = mkNode('P_' + s.kind, this.projLayer);
            if (Sprites.has('proj_' + s.kind)) {
                const sz = PROJ_SIZE[s.kind] || 40;
                Sprites.make(node, 'proj_' + s.kind, sz, sz);
            } else {
                Art.projectile(node.addComponent(Graphics), s.kind);
            }
        }
        node.active = true;
        if (s.kind === 'sword' && !s.hostile) {
            const sp = node.getComponentInChildren(Sprite);
            if (sp) sp.color = this.swordTint();
        }
        node.angle = s.angle * 180 / Math.PI + (Sprites.ready ? (PROJ_ANGLE[s.kind] || 0) : 0);
        node.setPosition(s.x, s.y);
        this.projectiles.push({
            node, kind: s.kind, x: s.x, y: s.y,
            vx: Math.cos(s.angle) * s.speed, vy: Math.sin(s.angle) * s.speed,
            dmg: s.dmg, pierce: s.kind === 'sword' && this.kiemTier >= 2 ? s.pierce + 1 : s.pierce, life: s.life, radius: s.radius,
            hostile: !!s.hostile, hit: new Set<number>(), alive: true, child: !!s.child,
        });
    }

    private updateProjectiles(dt: number) {
        const arr = this.projectiles;
        const near = this.scratch;
        for (const p of arr) {
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.node.setPosition(p.x, p.y);
            if (p.kind === 'sword' && !p.hostile && this.kiemTier > 0) {
                p.trailT = (p.trailT || 0) - dt;
                if (p.trailT <= 0) {
                    p.trailT = 0.03;
                    const tint = this.swordTint();
                    this.fx.spr('proj_sword', p.x, p.y, PROJ_SIZE.sword, SWORD_TRAIL[this.kiemTier], { rot: p.node.angle, s1: 0.5, tint });
                }
            }
            if (p.hostile) {
                const dx = p.x - this.px, dy = p.y - (this.py + 4);
                const rr = p.radius + PLAYER_R - 2;
                if (dx * dx + dy * dy < rr * rr) {
                    this.hurt(p.dmg);
                    p.life = 0;
                }
            } else {
                this.grid.query(p.x, p.y, p.radius + 50, near);
                for (let i = 0; i < near.length; i++) {
                    const e = near[i];
                    if (!e.alive || p.hit.has(e.id)) continue;
                    const dx = e.x - p.x, dy = e.y - p.y;
                    const rr = p.radius + e.radius;
                    if (dx * dx + dy * dy < rr * rr) {
                        p.hit.add(e.id);
                        const sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1;
                        const sword = p.kind === 'sword';
                        this.damageEnemy(e, p.dmg, p.vx / sp * 110, p.vy / sp * 110);
                        if (sword) {
                            if (!e.alive) {
                                this.addKiemDao(1);
                                if (this.kiemTier >= 5 && !p.child) this.splitSword(e, p);
                            }
                        }
                        p.pierce--;
                        if (p.pierce < 0) { p.life = 0; break; }
                    }
                }
            }
            if (p.life <= 0) {
                p.alive = false;
                p.node.active = false;
                this.projPool[p.kind].push(p.node);
            }
        }
        let j = 0;
        for (let i = 0; i < arr.length; i++) if (arr[i].alive) arr[j++] = arr[i];
        arr.length = j;
    }

    // =====================================================================
    // Vật phẩm rơi
    // =====================================================================
    private spawnPickup(kind: string, value: number, x: number, y: number) {
        // quá nhiều vật phẩm trên đất -> bỏ qua linh thạch nhỏ để giữ hiệu năng
        if (kind === 'xp1' && this.pickups.length > 300) return;
        const pool = this.pickupPool[kind] || (this.pickupPool[kind] = []);
        let node = pool.pop();
        if (!node) {
            node = mkNode('I_' + kind, this.pickupLayer);
            if (Sprites.has('item_' + kind)) {
                const sz = PICKUP_SIZE[kind] || 40;
                Sprites.make(node, 'item_' + kind, sz, sz);
            } else {
                Art.pickup(node.addComponent(Graphics), kind);
            }
        }
        node.active = true;
        // rơi trúng gốc cây (quái bay chết trên cây) -> đẩy ra chỗ nhặt được
        if (this.obstacles.resolve(x, y, 16)) { x = this.obstacles.rx; y = this.obstacles.ry; }
        // rơi xuống nước (quái bay chết trên sông) -> dạt vào bờ phía người chơi
        for (let i = 0; i < 24 && inDeepWater(x, y); i++) {
            const dx = this.px - x, dy = this.py - y, dl = Math.sqrt(dx * dx + dy * dy) || 1;
            x += dx / dl * 24; y += dy / dl * 24;
        }
        node.setPosition(x, y);
        this.pickups.push({ node, kind, x, y, value, magnet: false, spd: 0, alive: true });
    }

    private updatePickups(dt: number) {
        const arr = this.pickups;
        const r = this.stats.pickup;
        const r2 = r * r;
        const bob = Math.sin(this.time * 4) * 2;
        const far = this.spawnDist() * 2.5;
        for (const p of arr) {
            const dx = this.px - p.x, dy = this.py - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > far * far && !p.magnet) {
                // vật phẩm bị bỏ lại quá xa -> tan biến
                p.alive = false;
                p.node.active = false;
                this.pickupPool[p.kind].push(p.node);
                continue;
            }
            if (!p.magnet && d2 < r2) p.magnet = true;
            if (p.magnet) {
                p.spd += 1100 * dt;
                const d = Math.sqrt(d2) || 1;
                const step = Math.min(d, (200 + p.spd) * dt);
                p.x += dx / d * step;
                p.y += dy / d * step;
                if (d < 18) {
                    this.collect(p);
                    continue;
                }
            }
            p.node.setPosition(p.x, p.y + (p.kind === 'gold' || p.kind === 'heal' || p.kind === 'magnet' ? bob : 0));
        }
        let j = 0;
        for (let i = 0; i < arr.length; i++) if (arr[i].alive) arr[j++] = arr[i];
        arr.length = j;
    }

    private collect(p: Pickup) {
        p.alive = false;
        p.node.active = false;
        this.pickupPool[p.kind].push(p.node);
        switch (p.kind) {
            case 'gold':
                Audio.play('gold');
                this.goldRun += p.value;
                this.floatText(this.px, this.py + 36, '+' + p.value + ' vàng', hex('#ffd34d'), 16);
                break;
            case 'heal': {
                Audio.play('heal');
                const v = Math.round(this.stats.maxHp * 0.3);
                this.hp = Math.min(this.stats.maxHp, this.hp + v);
                this.floatText(this.px, this.py + 36, '+' + v, hex('#6fe39a'), 22);
                this.fx.ring(this.px, this.py, 10, 60, hex('#6fe39a'), 0.4, 4);
                break;
            }
            case 'magnet':
                Audio.play('magnet');
                for (const q of this.pickups) if (q.kind.charAt(0) === 'x') q.magnet = true;
                this.fx.ring(this.px, this.py, 20, 500, hex('#ffe066'), 0.6, 5);
                break;
            default:
                Audio.play('gem');
                this.addXp(p.value);
        }
    }

    // =====================================================================
    // Chữ nổi (sát thương)
    // =====================================================================
    private floatText(x: number, y: number, s: string, color: Color, size: number) {
        let t: FloatText;
        if (this.texts.length >= MAX_TEXTS) {
            t = this.texts.shift()!;
        } else if (this.textPool.length > 0) {
            t = this.textPool.pop()!;
        } else {
            const l = mkLabel(this.textLayer, '', size, WHITE, 0, 0, { bold: true });
            l.cacheMode = Label.CacheMode.CHAR;
            t = { node: l.node, label: l, color: new Color(), life: 0, x: 0, y: 0 };
        }
        t.label.string = s;
        applyFontSize(t.label, size);
        t.color.set(color);
        t.label.color = t.color;
        t.life = 0.65;
        t.x = x + (Math.random() - 0.5) * 16;
        t.y = y;
        t.node.active = true;
        t.node.setPosition(t.x, t.y);
        this.texts.push(t);
    }

    private updateTexts(dt: number) {
        const arr = this.texts;
        for (let i = arr.length - 1; i >= 0; i--) {
            const t = arr[i];
            t.life -= dt;
            if (t.life <= 0) {
                t.node.active = false;
                arr.splice(i, 1);
                this.textPool.push(t);
                continue;
            }
            t.y += 45 * dt;
            t.node.setPosition(t.x, t.y);
            this.tmpC.set(t.color.r, t.color.g, t.color.b, 255 * Math.min(1, t.life / 0.3));
            t.label.color = this.tmpC;
        }
    }

    // =====================================================================
    // Camera & nền đất
    // =====================================================================
    private updateCamera(dt: number) {
        this.shakeAmt *= Math.exp(-9 * dt);
        const s = this.shakeAmt > 0.2 ? this.shakeAmt : 0;
        let z = this.zoom, fx = this.px, fy = this.py;
        const D = this.dying;
        if (D) {
            const T = D.t, ease = (k: number) => k * k * (3 - 2 * k);
            const focus = T < 2.9 ? ease(Math.min(1, T / 1.4)) : Math.max(0, 1 - (T - 2.9) / 0.5);
            fx += (D.bx - fx) * focus;
            fy += (D.by - fy) * focus;
            z *= T < 2.9 ? 1 + 0.6 * ease(Math.min(1, T / 2.6)) : T < 4.2 ? 0.85 + 0.15 * Math.max(0, (T - 3.4) / 0.8) : 1;
        }
        this.world.setScale(z, z, 1);
        this.world.setPosition(-fx * z + (Math.random() - 0.5) * s * 2, -fy * z + (Math.random() - 0.5) * s * 2);
    }

    private groundTiles: Sprite[] = [];
    private decorTiles: Sprite[] = [];
    private groundLayer: Node | null = null;
    private decorLayer: Node | null = null;
    private frontLayer: Node;
    private frontTiles: Sprite[] = [];
    private frontInfo: { foot: number; size: number; a: number }[] = [];
    private fadeCol = new Color(255, 255, 255, 255);
    private detailLayer: Node | null = null;
    private detailTiles: Sprite[] = [];
    private obstacles = new Obstacles();
    private ambient: Ambient;

    /**
     * Nền pixel: lưới tile cỏ 64px tái sử dụng, bãi cỏ hoa theo nhiễu, rừng trúc / anh đào / cây xanh mọc thành cụm,
     * và di tích tu tiên (cổng, tượng Phật, cột đá, cờ phướn) rải theo ô lớn. Mọi thứ cố định theo toạ độ thế giới.
     * Cây, đá, tượng, cột... là vật cản: dựng lại lưới va chạm mỗi khi người chơi sang ô mới.
     */
    private updateGroundSprites() {
        if (this.arena) return; // đấu trường có nền riêng
        const ts = 64;
        const cx = Math.floor(this.px / ts), cy = Math.floor(this.py / ts);
        if (cx === this.gcx && cy === this.gcy) return;
        this.gcx = cx;
        this.gcy = cy;
        // bước sang vùng đất mới -> báo tên
        const biome = biomeAt(cx, cy);
        // chỉ báo khi đã vào hẳn vùng mới (viền biome răng cưa, tránh báo liên tục)
        if (biome !== this.curBiome && biomeAt(cx + 3, cy) === biome && biomeAt(cx - 3, cy) === biome
            && biomeAt(cx, cy + 3) === biome && biomeAt(cx, cy - 3) === biome) {
            if (this.curBiome >= 0) this.floatText(this.px, this.py + 70, '— ' + BIOME_NAMES[biome] + ' —', BIOME_COLS[biome], 26);
            this.curBiome = biome;
        }
        if (!this.groundLayer) {
            this.groundLayer = mkNode('GroundTiles', this.world);
            this.groundLayer.setSiblingIndex(1);
            this.detailLayer = mkNode('GroundDetail', this.world);
            this.detailLayer.setSiblingIndex(2);
            this.decorLayer = mkNode('Decor', this.world);
            this.decorLayer.setSiblingIndex(3);
        }
        // màn dọc thu nhỏ thế giới (zoom 0.6): phủ theo nửa khung nhìn quy về toạ độ thế giới, không phải nửa màn hình
        const nx = Math.ceil(this.w / 2 / this.zoom / ts) + 2, ny = Math.ceil(this.h / 2 / this.zoom / ts) + 2;
        let i = 0, k = 0;
        for (let iy = cy + ny; iy >= cy - ny; iy--) {
            for (let ix = cx - nx; ix <= cx + nx; ix++) {
                // --- nền: nước (ghép bờ) / cỏ / cát / đất đá / tuyết theo biome ---
                let sp = this.groundTiles[i];
                if (!sp) {
                    sp = Sprites.make(this.groundLayer, 'ground_0', ts, ts);
                    this.groundTiles.push(sp);
                }
                const b = biomeAt(ix, iy);
                const wt = waterTile(ix, iy);
                Sprites.set(sp, wt || groundTile(ix, iy, b));
                sp.node.setPosition(ix * ts + ts / 2, iy * ts + ts / 2);
                i++;
                // --- cỏ / hoa lấm tấm phủ lên (chỉ ở Thanh Lâm) ---
                if (wt || b !== BIOME_FOREST) continue;
                const meadow = meadowAt(ix, iy);
                const hd2 = hash2(ix * 3 + 11, iy * 5 + 7);
                if (hd2 < 0.05 + 0.35 * meadow) {
                    let dp = this.detailTiles[k];
                    if (!dp) {
                        dp = Sprites.make(this.detailLayer!, 'detail_0', ts, ts);
                        this.detailTiles.push(dp);
                    }
                    const flower = meadow > 0.3 && hash2(ix + 77, iy) < 0.35;
                    Sprites.set(dp, flower ? 'detail_5' : DETAIL[Math.floor(hash2(ix - 5, iy + 3) * DETAIL.length)]);
                    dp.node.active = true;
                    dp.node.setPosition(ix * ts + 8 + hash2(ix, iy + 31) * (ts - 16), iy * ts + 8 + hash2(ix + 19, iy) * (ts - 16));
                    k++;
                }
            }
        }
        for (; k < this.detailTiles.length; k++) this.detailTiles[k].node.active = false;

        // --- cây cối + di tích (vẽ và va chạm dùng chung một danh sách) ---
        const list = collectDecor(cx - nx - 4, cx + nx + 4, cy - ny - 4, cy + ny + 4, this.px, this.py);
        let j = 0, f = 0;
        this.obstacles.clear();
        for (const d of list) {
            if (isSolid(d.kind)) {
                this.placeFront(f++, d.kind, d.size, d.x, d.y);
                this.obstacles.addSprite(d.kind, d.x, d.y, d.size);
            } else {
                this.placeDecor(j++, d.kind, d.size, d.x, d.y);
            }
        }
        for (; j < this.decorTiles.length; j++) this.decorTiles[j].node.active = false;
        for (; f < this.frontTiles.length; f++) this.frontTiles[f].node.active = false;
    }

    private placeFront(f: number, kind: string, size: number, x: number, y: number) {
        let sp = this.frontTiles[f];
        if (!sp) {
            sp = Sprites.make(this.frontLayer, 'decor_tree1', 64, 64);
            this.frontTiles.push(sp);
            this.frontInfo.push({ foot: 0, size: 0, a: 255 });
        }
        Sprites.set(sp, kind);
        sp.node.getComponent(UITransform)!.setContentSize(size, size);
        sp.node.active = true;
        if (sp.node.parent !== this.frontLayer) sp.node.parent = this.frontLayer;
        sp.node.setPosition(x, y);
        sp.node.setSiblingIndex(f);
        const inf = this.frontInfo[f];
        inf.foot = y - size / 2; // sprite căn chân ở đáy ô
        inf.size = size;
        inf.a = -1; // buộc cập nhật độ mờ
    }

    /** vật cao đang che nhân vật (nhân vật đứng phía sau) thì mờ đi để vẫn thấy người */
    private updateCanopyFade(dt: number) {
        const px = this.px, py = this.py;
        const pf = py - PLAYER_FOOT; // chân nhân vật
        for (let f = 0; f < this.frontTiles.length; f++) {
            const sp = this.frontTiles[f];
            if (!sp.node.active) continue;
            const inf = this.frontInfo[f];
            const p = sp.node.position;
            const half = inf.size / 2;
            // thân nhân vật (≈ 40 x 64) có chồng lên sprite không
            const overlap = Math.abs(px - p.x) < half * 0.8 + 16 && pf < p.y + half - 10 && py + 44 > inf.foot;
            const behind = overlap && pf > inf.foot; // đứng phía sau -> vật che người: làm mờ
            // đứng phía trước -> người phải đè lên vật: tạm chuyển vật xuống lớp dưới nhân vật
            const parent = overlap && !behind ? this.decorLayer! : this.frontLayer;
            if (sp.node.parent !== parent) sp.node.parent = parent;
            const target = behind ? 110 : 255;
            if (inf.a === target) continue;
            inf.a = inf.a < 0 ? target : inf.a + Math.sign(target - inf.a) * Math.min(Math.abs(target - inf.a), 900 * dt);
            this.fadeCol.set(255, 255, 255, inf.a);
            sp.color = this.fadeCol;
        }
    }

    private placeDecor(j: number, kind: string, size: number, x: number, y: number) {
        let dp = this.decorTiles[j];
        if (!dp) {
            dp = Sprites.make(this.decorLayer!, 'decor_bush1', 64, 64);
            this.decorTiles.push(dp);
        }
        Sprites.set(dp, kind);
        dp.node.getComponent(UITransform)!.setContentSize(size, size);
        dp.node.active = true;
        dp.node.setPosition(x, y);
        dp.node.setSiblingIndex(j);
    }

    private updateGround() {
        if (this.arena) return;
        if (Sprites.ready) { this.updateGroundSprites(); return; }
        const cs = 96;
        const cx = Math.floor(this.px / cs), cy = Math.floor(this.py / cs);
        if (cx === this.gcx && cy === this.gcy) return;
        this.gcx = cx;
        this.gcy = cy;
        const g = this.groundG;
        g.clear();
        const nx = Math.ceil(this.w / 2 / this.zoom / cs) + 2, ny = Math.ceil(this.h / 2 / this.zoom / cs) + 2;
        g.fillColor = hex('#22331d');
        g.rect((cx - nx) * cs, (cy - ny) * cs, (2 * nx + 1) * cs, (2 * ny + 1) * cs);
        g.fill();
        const c = this.tmpC;
        for (let ix = cx - nx; ix <= cx + nx; ix++) {
            for (let iy = cy - ny; iy <= cy + ny; iy++) {
                const h1 = hash2(ix, iy);
                const bx = ix * cs, by = iy * cs;
                // mảng đất/cỏ loang
                if (h1 < 0.45) {
                    const dark = h1 < 0.22;
                    c.set(dark ? 26 : 44, dark ? 38 : 60, dark ? 22 : 36, 110);
                    g.fillColor = c;
                    g.ellipse(bx + h1 * 200 % cs, by + (h1 * 377) % cs, 30 + h1 * 80, 18 + h1 * 50);
                    g.fill();
                }
                const h2 = hash2(ix + 1013, iy - 77);
                const ox = bx + 10 + hash2(ix, iy + 5) * (cs - 20);
                const oy = by + 10 + hash2(ix + 9, iy) * (cs - 20);
                if (h2 < 0.45) {
                    // bụi cỏ
                    c.set(70, 110, 52, 255);
                    g.strokeColor = c;
                    g.lineWidth = 2;
                    g.moveTo(ox, oy); g.lineTo(ox - 4, oy + 9);
                    g.moveTo(ox + 3, oy); g.lineTo(ox + 3, oy + 11);
                    g.moveTo(ox + 6, oy); g.lineTo(ox + 10, oy + 8);
                    g.stroke();
                } else if (h2 < 0.53) {
                    // đá
                    c.set(78, 82, 88, 255);
                    g.fillColor = c;
                    g.ellipse(ox, oy, 9 + h2 * 8, 6 + h2 * 4);
                    g.fill();
                    c.set(105, 110, 116, 255);
                    g.fillColor = c;
                    g.ellipse(ox - 2, oy + 2, 5, 3);
                    g.fill();
                } else if (h2 < 0.57) {
                    // hoa dại
                    c.set(220, 120, 160, 255);
                    g.fillColor = c;
                    g.circle(ox, oy, 2.5); g.fill();
                    g.circle(ox + 6, oy + 3, 2.5); g.fill();
                    c.set(255, 230, 120, 255);
                    g.fillColor = c;
                    g.circle(ox + 3, oy - 3, 2); g.fill();
                } else if (h2 < 0.585) {
                    // linh thảo phát sáng
                    c.set(120, 255, 210, 60);
                    g.fillColor = c;
                    g.circle(ox, oy, 12); g.fill();
                    c.set(150, 255, 220, 255);
                    g.strokeColor = c;
                    g.lineWidth = 2;
                    g.moveTo(ox, oy - 6); g.lineTo(ox, oy + 6);
                    g.moveTo(ox, oy); g.lineTo(ox + 5, oy + 4);
                    g.moveTo(ox, oy - 2); g.lineTo(ox - 5, oy + 2);
                    g.stroke();
                }
            }
        }
    }

    // =====================================================================
    // Input
    // =====================================================================
    private bindInput() {
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
        // chuyển tab / thu nhỏ / đóng trình duyệt: tự tạm dừng và lưu ván
        ccGame.on(CCGame.EVENT_HIDE, this.onHide, this);
        if (typeof window !== 'undefined') {
            this.unloadFn = () => this.saveRun();
            window.addEventListener('beforeunload', this.unloadFn);
        }
        const tn = this.touchNode;
        tn.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            if (this.state !== 'play') return;
            const p = e.getUILocation();
            this.joyActive = true;
            this.joyOX = p.x; this.joyOY = p.y;
            this.joyX = 0; this.joyY = 0;
        }, this);
        tn.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (!this.joyActive) return;
            const p = e.getUILocation();
            const max = 60;
            let dx = p.x - this.joyOX, dy = p.y - this.joyOY;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d > max) {
                // kéo tâm joystick theo ngón tay
                this.joyOX += dx / d * (d - max);
                this.joyOY += dy / d * (d - max);
                dx = p.x - this.joyOX; dy = p.y - this.joyOY;
            }
            this.joyX = dx / max;
            this.joyY = dy / max;
        }, this);
        const end = () => { this.joyActive = false; this.joyX = 0; this.joyY = 0; };
        tn.on(Node.EventType.TOUCH_END, end, this);
        tn.on(Node.EventType.TOUCH_CANCEL, end, this);
    }

    private onKeyDown(e: EventKeyboard) {
        this.keys[e.keyCode] = true;
        const k = e.keyCode;
        if (this.state === 'offer') {
            if (k === KeyCode.ENTER || k === KeyCode.NUM_ENTER) this.closeLifeOffer(Save.data.gold >= BALANCE.lifePrice);
            else if (k === KeyCode.ESCAPE || k === KeyCode.SPACE) this.closeLifeOffer(false);
        } else if (this.codex) {
            if (k === KeyCode.ESCAPE || k === KeyCode.KEY_P) this.closeCodex();
        } else if (this.state === 'story') {
            if (k === KeyCode.ENTER || k === KeyCode.SPACE) this.closeStory();
        } else if (this.state === 'levelup') {
            if (k === KeyCode.DIGIT_1 || k === KeyCode.NUM_1) this.choose(0);
            else if (k === KeyCode.DIGIT_2 || k === KeyCode.NUM_2) this.choose(1);
            else if (k === KeyCode.DIGIT_3 || k === KeyCode.NUM_3) this.choose(2);
            else if (k === KeyCode.DIGIT_4 || k === KeyCode.NUM_4) this.choose(3);
            else if (k === KeyCode.ESCAPE) this.skipLevelUp();
        } else if (k === KeyCode.KEY_M) {
            const on = Audio.toggleMusic();
            this.floatText(this.px, this.py + 50, on ? 'Nhạc nền: ' + Math.round(Save.data.musicVol * 100) + '%' : 'Nhạc nền: TẮT', WHITE, 18);
        } else if (k === KeyCode.KEY_N) {
            const on = Audio.toggleSfx();
            this.floatText(this.px, this.py + 50, on ? 'Hiệu ứng: ' + Math.round(Save.data.sfxVol * 100) + '%' : 'Hiệu ứng: TẮT', WHITE, 18);
        } else if (k === KeyCode.ESCAPE || k === KeyCode.KEY_P) {
            this.togglePause();
        } else if (this.state === 'play' && k === KeyCode.SPACE) {
            this.castUlt();
        } else if (this.state === 'over' && (k === KeyCode.ENTER || k === KeyCode.SPACE)) {
            this.exit('retry');
        }
    }

    private onHide() {
        if (this.state === 'play') this.togglePause(); // togglePause cũng lưu ván
        else this.saveRun();
        this.keys = {};
    }

    private onKeyUp(e: EventKeyboard) {
        this.keys[e.keyCode] = false;
    }

    private exit(a: ExitAction) {
        const cb = this.onExit;
        this.onExit = () => { };
        cb(a);
    }

    // =====================================================================
    // HUD
    // =====================================================================
    private buildHud() {
        const w = this.w, h = this.h, L = -w / 2, T = h / 2;
        this.flashG = mkGfx('Flash', this.hud);
        this.hudG = mkGfx('Bars', this.hud);
        this.joyG = mkGfx('Joystick', this.hud);
        this.lvLabel = mkLabel(this.hud, '', this.fs(14), WHITE, 0, this.portrait ? T - 18 : T - 8, { outline: true, bold: true });
        this.hpLabel = mkLabel(this.hud, '', this.fs(15), WHITE, L + 20 + 130, T - 41, { outline: true, bold: true });
        this.lifeL = mkLabel(this.hud, '', this.fs(14), hex('#ff9aa8'), L + 20 + 260 + 12, T - 41, { anchorX: 0, outline: true, bold: true }); // mạng phụ
        // màn hình dọc: chữ lớn gấp đôi nên các dòng được xếp cách xa hơn để không đè nhau
        this.realmLabel = mkLabel(this.hud, '', this.portrait ? this.fs(14) : this.fs(22), WHITE, L + (this.portrait ? 28 : 20), this.portrait ? T - 84 : T - 74, { anchorX: 0, outline: true, bold: true });
        this.kiemLabel = mkLabel(this.hud, '', this.portrait ? this.fs(12) : this.fs(16), hex('#9fd8ff'), L + (this.portrait ? 28 : 20), this.portrait ? T - 120 : T - 102, { anchorX: 0, outline: true, bold: true });
        this.kiemLabel.node.active = this.char.id === 'kiem_tu';
        // bảng chỉ số Kiếm Đạo ngay dưới dòng Kiếm Đạo (neo mép trên, thêm dòng thì mọc xuống)
        this.kiemStatsL = mkLabel(this.hud, '', this.portrait ? this.fs(11) : this.fs(14), rgba(200, 230, 255), L + (this.portrait ? 28 : 20), this.portrait ? T - 134 : T - 118, { anchorX: 0, anchorY: 1, outline: true });
        this.kiemStatsL.node.active = this.char.id === 'kiem_tu';
        this.timeLabel = this.portrait
            ? mkLabel(this.hud, '00:00', this.fs(26), WHITE, w / 2 - 14, T - 41, { anchorX: 1, outline: true, bold: true }) // màn dọc: cùng hàng thanh máu, bên phải
            : mkLabel(this.hud, '00:00', this.fs(30), WHITE, 0, T - 46, { outline: true, bold: true });
        // màn hình dọc: thống kê xuống dưới nút tạm dừng để không đè lên nhau
        const P = this.portrait;
        this.killLabel = mkLabel(this.hud, '', this.fs(18), WHITE, w / 2 - (P ? 28 : 20), P ? T - 84 : T - 38, { anchorX: 1, outline: true });
        this.goldLabel = mkLabel(this.hud, '', this.fs(18), hex('#ffd34d'), w / 2 - (P ? 28 : 20), P ? T - 120 : T - 62, { anchorX: 1, outline: true });
        this.bannerLabel = mkLabel(this.hud, '', P ? 26 : 40, WHITE, 0, h * 0.24, { outline: true, bold: true, width: P ? w - 40 : 0 });
        this.bannerSub = mkLabel(this.hud, '', P ? 14 : 20, WHITE, 0, h * 0.24 - (P ? 30 : 40), { outline: true, width: P ? w - 40 : 0 });
        this.skillBar = mkNode('SkillBar', this.hud, L + 16, -h / 2 + (P ? 20 : 16));
        // nút tạm dừng: icon hai vạch
        // màn hình dọc: hai nút cùng cỡ, xếp thành một cột căn giữa theo cùng một trục
        const pauseBtn = P
            ? mkButton(this.hud, '', w / 2 - 58, -h / 2 + 40, 84, 40, '#2a3448', () => this.togglePause(), 20)
            : mkButton(this.hud, '', w / 2 - 36, -h / 2 + 36, 50, 50, '#2a3448', () => this.togglePause(), 20);
        const pg = mkNode('PauseIcon', pauseBtn).addComponent(Graphics);
        pg.fillColor = WHITE;
        const bw = P ? 8 : 6, bh = P ? 22 : 22, bx = P ? 5 : 3;
        pg.roundRect(-bx - bw, -bh / 2, bw, bh, 2); pg.fill();
        pg.roundRect(bx, -bh / 2, bw, bh, 2); pg.fill();
        // Đồ Giám: tự tạm dừng rồi mở bảng tra cứu vật phẩm / yêu thú
        this.codexBtn = P ? mkButton(this.hud, 'Đồ Giám', w / 2 - 58, -h / 2 + 85, 84, 40, '#6a4a1a', () => {
            this.codexFromPlay = this.state === 'play';
            if (this.state === 'play') this.togglePause();
            this.openCodex();
        }, 16) : mkButton(this.hud, 'Đồ Giám', w / 2 - 136, -h / 2 + 36, 130, 50, '#6a4a1a', () => {
            this.codexFromPlay = this.state === 'play';
            if (this.state === 'play') this.togglePause();
            this.openCodex();
        }, 17);
    }

    /** nút tròn Tuyệt Kỹ góc dưới phải (Kiếm Tu): vòng ngoài là thanh nộ, đầy thì phát sáng */
    private buildUltButton() {
        if (this.char.id !== 'kiem_tu') return;
        const P = this.portrait, w = this.w, h = this.h;
        const R = P ? 38 : 44;
        const n = mkNode('UltBtn', this.hud, P ? w / 2 - 58 : w / 2 - 70, P ? -h / 2 + 170 : -h / 2 + 140, R * 2 + 8, R * 2 + 8);
        this.ultBtn = n;
        this.ultG = mkGfx('Ring', n); // vòng tiến độ, vẽ trong drawUltButton
        if (Sprites.has('fx_runes_0')) Sprites.make(n, 'fx_runes_0', R * 1.4, R * 1.4); // phù văn Tuyệt Kỹ
        this.ultHint = mkLabel(n, P ? 'TUYỆT KỸ' : 'SPACE', this.fs(P ? 11 : 13), WHITE, 0, -R - 12, { bold: true, outline: true });
        n.on(Node.EventType.TOUCH_START, (e: EventTouch) => { e.propagationStopped = true; this.castUlt(); }, this);
    }

    private drawUltButton(dt: number) {
        const g = this.ultG;
        if (!g || !this.ultBtn) return;
        const P = this.portrait, R = P ? 38 : 44, full = this.ult >= 1;
        this.ultBtn.active = this.state === 'play' || this.state === 'pause';
        g.clear();
        g.fillColor = rgba(15, 20, 32, full ? 235 : 190);
        g.circle(0, 0, R); g.fill();
        // vòng ngoài: tiến độ (quét từ đỉnh theo chiều kim đồng hồ)
        g.lineWidth = 5;
        g.strokeColor = rgba(255, 255, 255, 40);
        g.circle(0, 0, R); g.stroke();
        if (this.ult > 0) {
            g.strokeColor = full ? WHITE : KIEM_COL;
            arcPath(g, 0, 0, R, Math.PI / 2, Math.PI / 2 - this.ult * Math.PI * 2, 40);
            g.stroke();
        }
        // kiếm khí cầu giữa nút: lớn dần theo thanh nộ, lóe lên mỗi lần nạp (kiểu cầu nguyên khí)
        const T = this.time, pulse = this.ultPulseT / 0.4;
        this.ultPulseT = Math.max(0, this.ultPulseT - dt);
        if (full) this.ultReadyT += dt;
        const br = R * (0.12 + 0.5 * this.ult) * (1 + 0.15 * pulse) + (full ? Math.sin(this.ultReadyT * 6) * 2 : Math.sin(T * 8) * 0.8);
        if (this.ult > 0) {
            for (let i = 3; i >= 1; i--) {
                g.fillColor = this.fx.col(i > 1 ? ORB_BLUE : KIEM_COL, (i === 3 ? 45 : 90) * (0.7 + 0.3 * pulse) + (full ? 30 : 0));
                g.circle(0, 0, br * (0.7 + i * 0.3)); g.fill();
            }
            g.fillColor = this.fx.col(WHITE, 220 + 35 * pulse);
            g.circle(0, 0, br * 0.65); g.fill();
        }
        // luồng linh khí: từ xa xoáy vào tâm, nhanh dần; đầy thì linh khí vẫn tụ về liên tục
        const M = this.ultMotes;
        if (full && Math.random() < dt * 10) M.push(Math.random() * TAU, R + 40 + Math.random() * 50, 50, Math.floor(Math.random() * 3));
        const cols = [KIEM_COL, ORB_BLUE, WHITE];
        g.lineWidth = 2;
        for (let i = 0; i < M.length;) {
            M[i + 2] += 500 * dt;
            M[i + 1] -= M[i + 2] * dt;
            M[i] += dt * 2.5 * (40 / Math.max(15, M[i + 1])); // gần tâm thì xoáy nhanh hơn
            const d = M[i + 1];
            if (d <= br * 0.6) { M.splice(i, 4); continue; }
            const ca = Math.cos(M[i]), sa = Math.sin(M[i]), tail = Math.min(18, M[i + 2] * 0.04);
            const c = cols[M[i + 3]], a = 255 * Math.min(1, (R + 100 - d) / 30); // hiện dần khi mới sinh
            g.strokeColor = this.fx.col(c, a * 0.7);
            g.moveTo(ca * d, sa * d); g.lineTo(ca * (d + tail), sa * (d + tail)); g.stroke();
            g.fillColor = this.fx.col(c, a);
            g.circle(ca * d, sa * d, 2); g.fill();
            i += 4;
        }
        if (full) {
            const k = 0.5 + 0.5 * Math.sin(this.ultReadyT * 6);
            g.lineWidth = 3;
            g.strokeColor = this.fx.col(KIEM_COL, 90 + 120 * k);
            g.circle(0, 0, R + 6 + 3 * k); g.stroke();
        }
        if (this.ultHint) {
            // đang tích: hiện phần trăm; đầy: hiện phím tắt
            if (full) setText(this.ultHint, P ? 'TUYỆT KỸ' : 'SPACE');
            else setText(this.ultHint, Math.floor(this.ult * 100) + '%');
            this.ultHint.color = full ? ULT_GOLD : rgba(200, 210, 225);
        }
    }

    private endPress() {
        this.pressSkill = null;
        this.pressT = 0;
        if (this.tipNode) { this.tipNode.destroy(); this.tipNode = null; }
    }

    /** khung chi tiết chiêu: tên, bậc, mô tả cấp hiện tại và cấp tiếp theo */
    private showSkillTip(s: Skill) {
        const W = 340, PAD = 16, GAP = 6;
        const d = s.def, c = hex(d.color), lv = s.level, max = lv >= d.maxLevel;
        const n = mkNode('SkillTip', this.hud, -this.w / 2 + 16, -this.h / 2 + 110);
        this.tipNode = n;
        const bg = mkGfx('Bg', n); // vẽ trước để nằm dưới chữ
        const rows: [string, number, Color, boolean][] = [
            [d.name, 20, c, true],
            ['Chiêu ' + (d.kind === 'active' ? 'chủ động' : 'bị động') + ', cấp ' + lv + '/' + d.maxLevel, 13, hex(d.kind === 'active' ? '#9fd8ff' : '#b9e6a0'), true],
            ['HIỆN TẠI', 12, rgba(160, 170, 190), true],
            [d.desc[lv - 1] || '', 15, WHITE, false],
        ];
        if (max) rows.push(['Đã đạt cấp tối đa', 13, hex('#ffd76a'), true]);
        else rows.push(['CẤP TIẾP THEO', 12, rgba(160, 170, 190), true], [d.desc[lv] || '', 15, rgba(220, 226, 240), false]);
        let cursor = 0;
        for (const [text, size, col, bold] of rows) {
            const l = mkLabel(n, text, size, col, PAD, -cursor, { anchorX: 0, anchorY: 1, bold, outline: bold, width: W - 2 * PAD });
            cursor += labelHeight(l) + GAP;
        }
        const H = cursor + 2 * PAD - GAP;
        // đẩy các dòng chữ xuống để khớp khung (chữ tính từ mép trên)
        for (const ch of n.children) if (ch !== bg.node) ch.setPosition(ch.position.x, ch.position.y + H - PAD);
        panel(bg, 0, 0, W, H, 12, rgba(15, 20, 32, 240), c, 2);
    }

    private refreshSkillBar() {
        this.endPress(); // ô bị vẽ lại thì bỏ nhấn giữ đang dở
        this.skillBar.destroyAllChildren();
        this.cdSlots.length = 0;
        // ô trống hiện trước để biết còn chọn được bao nhiêu: chủ động = đánh thường (1) + MAX_ACTIVE, bị động = MAX_PASSIVE
        const activeSlots = Math.max(MAX_ACTIVE + 1, this.actives.length);
        const passiveSlots = Math.max(MAX_PASSIVE, this.passives.length);
        // màn hình dọc: mỗi nhóm một hàng ngang, co ô lại nếu màn hình hẹp
        const size = this.portrait ? Math.min(48, Math.floor((this.w - (this.portrait ? 124 : 32) + 6) / Math.max(activeSlots, passiveSlots)) - 6) : 48, step = size + 6;
        // tính vị trí tâm từng ô (gốc toạ độ là góc dưới trái của thanh)
        const cells: { s: Skill | null; cx: number; cy: number }[] = [];
        const caps: { text: string; color: string; x: number; y: number }[] = [];
        let divX = -999;
        const skillAt = (i: number) => i < activeSlots ? (this.actives[i] || null) : (this.passives[i - activeSlots] || null);
        if (!this.portrait) {
            // màn hình ngang: một hàng, chủ động bên trái, bị động bên phải
            let x = 0, passiveX = 0;
            for (let i = 0; i < activeSlots + passiveSlots; i++) {
                if (i === activeSlots) { x += 14; passiveX = x; }
                cells.push({ s: skillAt(i), cx: x + size / 2, cy: size / 2 });
                x += step;
            }
            caps.push({ text: 'CHỦ ĐỘNG', color: '#9fd8ff', x: 0, y: size + 12 });
            caps.push({ text: 'BỊ ĐỘNG', color: '#b9e6a0', x: passiveX, y: size + 12 });
            divX = passiveX - 7;
        } else {
            // màn hình dọc: mỗi nhóm một khối nhiều hàng, bị động ở dưới, chủ động ở trên
            const perRow = Math.max(activeSlots, passiveSlots); // mỗi nhóm một hàng ngang
            let cursor = 0;
            const block = (from: number, count: number, text: string, color: string) => {
                const rows = Math.ceil(count / perRow);
                for (let k = 0; k < count; k++) {
                    const r = Math.floor(k / perRow), c = k % perRow;
                    cells.push({ s: skillAt(from + k), cx: c * step + size / 2, cy: cursor + r * step + size / 2 });
                }
                caps.push({ text, color, x: 0, y: cursor + rows * step + 10 });
                cursor += rows * step + 22;
            };
            block(activeSlots, passiveSlots, 'BỊ ĐỘNG', '#b9e6a0');
            block(0, activeSlots, 'CHỦ ĐỘNG', '#9fd8ff');
        }
        for (const c of cells) {
            const s = c.s;
            if (!s) {
                const e = mkNode('EmptySlot', this.skillBar, c.cx, c.cy, size, size);
                const eg = e.addComponent(Graphics);
                panel(eg, -size / 2, -size / 2, size, size, 8, rgba(15, 20, 32, 120), rgba(255, 255, 255, 60), 1);
                continue;
            }
            const n = mkNode('Slot', this.skillBar, c.cx, c.cy, size, size);
            const col = hex(s.def.color);
            const icon = 'icon_' + s.def.id;
            if (Sprites.has(icon)) {
                Sprites.make(n, icon, size, size); // 24px gốc x2
            } else {
                const g = n.addComponent(Graphics);
                panel(g, -size / 2, -size / 2, size, size, 8, rgba(15, 20, 32, 220), col, 2);
                if (this.portrait) skillGlyph(n, s.def.id, col, size * 0.36);
                else mkLabel(n, s.def.short, 17, lighten(col, 0.4), 0, 5, { bold: true });
            }
            // nhấn giữ để xem chi tiết chiêu
            n.on(Node.EventType.TOUCH_START, () => { this.pressSkill = s; this.pressT = 0; }, this);
            n.on(Node.EventType.TOUCH_END, () => this.endPress(), this);
            n.on(Node.EventType.TOUCH_CANCEL, () => this.endPress(), this);
            // cấp ở góc dưới phải
            const max = s.level >= s.def.maxLevel;
            // vòng hồi chiêu (chỉ chiêu chủ động; chiêu duy trì liên tục có cd = 0 thì không hiện)
            if (s.def.kind === 'active') this.cdSlots.push({ g: mkGfx('Cooldown', n), s, size });
            mkLabel(n, max ? 'MAX' : '' + s.level, max ? this.fs(11) : this.fs(14), max ? hex('#ffd76a') : WHITE, size / 2 - 3, -size / 2 + 8, { bold: true, outline: true, anchorX: 1 });
        }
        // nhãn nhóm
        for (const c of caps) mkLabel(this.skillBar, c.text, this.fs(13), hex(c.color), c.x, c.y, { anchorX: 0, bold: true, outline: true });
        // vạch ngăn giữa chủ động và bị động (màn hình ngang)
        if (divX > -999) {
            const div = mkNode('Divider', this.skillBar, divX, size / 2).addComponent(Graphics);
            div.strokeColor = rgba(255, 255, 255, 70);
            div.lineWidth = 2;
            div.moveTo(0, -size / 2 - 4); div.lineTo(0, size / 2 + 4); div.stroke();
        }
    }

    private showBanner(title: string, sub: string, c: Color) {
        this.bannerLabel.string = title;
        this.bannerSub.string = sub;
        this.bannerColor.set(c);
        this.bannerT = 2.6;
    }

    private updateHud(dt: number) {
        const w = this.w, h = this.h, L = -w / 2, T = h / 2;
        const g = this.hudG;
        g.clear();
        const rc = this.realmCols[this.realm];
        // thanh tu vi
        const xpH = this.portrait ? 8 : 16; // màn dọc: thanh tu vi mỏng hơn để bớt khoảng đen trên đầu
        g.fillColor = rgba(10, 12, 20, 210);
        g.rect(L, T - xpH, w, xpH);
        g.fill();
        g.fillColor = rc;
        g.rect(L, T - xpH, w * Math.min(1, this.xp / this.xpNeed), xpH);
        g.fill();
        // thanh máu
        const bx = L + 20, by = T - 52, bw = 260, bh = 22;
        panel(g, bx - 3, by - 3, bw + 6, bh + 6, 7, rgba(10, 12, 20, 220), rgba(255, 255, 255, 60), 1);
        const ratio = Math.max(0, this.hp / this.stats.maxHp);
        g.fillColor = ratio > 0.3 ? hex('#d63a3a') : hex('#ff2020');
        g.rect(bx, by, bw * ratio, bh);
        g.fill();
        g.fillColor = rgba(255, 255, 255, 40);
        g.rect(bx, by + bh * 0.55, bw * ratio, bh * 0.45);
        g.fill();

        setText(this.lvLabel, 'Tu vi cấp ' + this.level);
        setText(this.hpLabel, Math.ceil(this.hp) + ' / ' + Math.round(this.stats.maxHp));
        setText(this.lifeL, this.extraLife > 0 ? '+1 mạng' : '');
        setText(this.realmLabel, REALMS[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)]);
        const kName = this.kiemTier ? KIEM_DAO_NAMES[this.kiemTier] : 'Chưa lĩnh ngộ';
        setText(this.kiemLabel, this.kiemTier ? 'Kiếm Đạo tầng ' + this.kiemTier + '/' + KIEM_DAO_AT.length + ': ' + kName : 'Kiếm Đạo: ' + kName.toLowerCase());
        this.realmLabel.color = rc;
        setText(this.timeLabel, fmtTime(this.time));
        setText(this.killLabel, 'Diệt yêu: ' + this.kills);
        setText(this.goldLabel, 'Vàng: ' + this.goldRun);

        // banner
        if (this.bannerT > 0) {
            this.bannerT -= dt;
            const a = 255 * Math.min(1, this.bannerT / 0.6) * Math.min(1, (2.6 - this.bannerT) / 0.2);
            const bc = this.bannerColor;
            this.tmpC.set(bc.r, bc.g, bc.b, a);
            this.bannerLabel.color = this.tmpC;
            this.tmpC.set(255, 255, 255, a);
            this.bannerSub.color = this.tmpC;
        } else if (this.bannerLabel.string !== '') {
            this.bannerLabel.string = '';
            this.bannerSub.string = '';
        }
        // chớp sáng khi đột phá
        const fg = this.flashG;
        fg.clear();
        if (this.flashT > 0) {
            this.flashT -= dt;
            const fc = this.flashColor;
            this.tmpC.set(fc.r, fc.g, fc.b, 170 * Math.max(0, Math.min(1.4, this.flashT / 0.6)));
            fg.fillColor = this.tmpC;
            fg.rect(-w / 2, -h / 2, w, h);
            fg.fill();
        }
        this.updateCooldowns();
        this.updateJoystickGfx();
        this.drawUltButton(dt);
    }

    /**
     * Hồi chiêu dạng khung vuông theo icon: phủ tối phần icon chưa hồi xong (quét như kim đồng hồ từ đỉnh)
     * + viền xám chạy dọc mép icon, ngắn dần đến khi hồi xong.
     */
    private updateCooldowns() {
        for (const c of this.cdSlots) {
            const g = c.g;
            g.clear();
            const s = c.s;
            if (s.cd <= 0 || s.timer <= 0.05) continue;
            const k = Math.min(1, s.timer / s.cd);
            const half = c.size / 2;
            const pts = this.squareSweep(half, k);
            // phủ tối
            g.fillColor = rgba(0, 0, 0, 130);
            g.moveTo(0, 0);
            for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
            g.close();
            g.fill();
            // viền xám dọc mép icon
            g.lineWidth = 3;
            g.strokeColor = rgba(200, 200, 210, 240);
            g.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
            g.stroke();
        }
    }

    /** các điểm trên mép hình vuông (nửa cạnh h) từ đỉnh giữa, đi theo chiều kim đồng hồ hết phần k của một vòng */
    private squareSweep(h: number, k: number): number[] {
        const a0 = Math.PI / 2, a1 = a0 - k * TAU;
        const angles = [a0];
        // góc vuông nằm giữa đường quét
        for (let c = Math.PI / 4; c > a1; c -= Math.PI / 2) if (c < a0) angles.push(c);
        angles.push(a1);
        const out: number[] = [];
        for (const a of angles) {
            const ca = Math.cos(a), sa = Math.sin(a);
            const t = h / Math.max(Math.abs(ca), Math.abs(sa));
            out.push(ca * t, sa * t);
        }
        return out;
    }

    private updateJoystickGfx() {
        const g = this.joyG;
        g.clear();
        if (!this.joyActive || this.state !== 'play') return;
        const ox = this.joyOX - this.w / 2, oy = this.joyOY - this.h / 2;
        g.fillColor = rgba(255, 255, 255, 30);
        g.circle(ox, oy, 60); g.fill();
        g.lineWidth = 2;
        g.strokeColor = rgba(255, 255, 255, 90);
        g.circle(ox, oy, 60); g.stroke();
        g.fillColor = rgba(255, 255, 255, 120);
        g.circle(ox + this.joyX * 60, oy + this.joyY * 60, 24); g.fill();
    }

    // =====================================================================
    // Lên cấp: chọn 1 trong 3
    // =====================================================================
    /** dựng lại 1 lựa chọn từ key (dùng khi tải ván đang chọn công pháp dở) */
    private choiceFromKey(key: string): Choice | null {
        const i = key.indexOf(':');
        const type = key.substring(0, i), id = key.substring(i + 1);
        if (type === 'item') return this.itemChoice(parseInt(id, 10));
        const def = getSkillDef(id);
        if (!def) return null;
        if (type === 'start') return { key: 'start:' + id, title: def.name, tag: 'CHIÊU KHỞI ĐẦU', desc: def.desc[0], color: def.color, kind: def.kind, icon: 'icon_' + def.id, apply: () => this.addSkill(def.id) };
        if (type === 'swap') return this.swapChoice(def);
        const owned = this.findSkill(id);
        if (owned) {
            if (owned.level >= def.maxLevel) return null;
            const nl = owned.level + 1;
            return {
                key: 'up:' + id, title: def.name, tag: 'Cấp ' + owned.level + ' > ' + nl, desc: def.desc[nl - 1] || '', color: def.color, kind: def.kind, icon: 'icon_' + def.id,
                apply: () => this.levelSkill(owned),
            };
        }
        const full = def.kind === 'active' ? this.chosenActives().length >= MAX_ACTIVE : this.passives.length >= MAX_PASSIVE;
        if (full) return def.kind === 'active' ? this.swapChoice(def) : null;
        return {
            key: 'new:' + id, title: def.name, tag: 'MỚI LĨNH NGỘ', desc: def.desc[0], color: def.color, kind: def.kind, icon: 'icon_' + def.id,
            apply: () => this.addSkill(def.id),
        };
    }

    private itemChoice(i: number): Choice | null {
        const items: Choice[] = [
            { key: 'item:0', title: 'Hồi Nguyên Đan', tag: 'Đan dược', desc: 'Hồi 40% sinh lực.', color: '#ff7a5a', kind: 'item', icon: 'icon_item_heal', apply: () => { this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.4); } },
            { key: 'item:1', title: 'Túi Linh Thạch', tag: 'Tài nguyên', desc: '+15 vàng.', color: '#ffd34d', kind: 'item', icon: 'icon_item_gold', apply: () => { this.goldRun += 15; } },
            { key: 'item:2', title: 'Tụ Linh Đan', tag: 'Đan dược', desc: 'Tăng vĩnh viễn 10 sinh lực tối đa trong ván này.', color: '#6fe39a', kind: 'item', icon: 'icon_item_hp', apply: () => { this.bonusHp += 10; this.recalcStats(); } },
        ];
        return items[i] || null;
    }

    private rollChoices(): Choice[] {
        const grow: Choice[] = [];
        const swaps: Choice[] = [];
        for (const def of SKILLS) {
            if (def.chars && def.chars.indexOf(this.char.id) < 0) continue;
            const c = this.choiceFromKey('x:' + def.id);
            if (!c) continue;
            if (c.tag === 'ĐỔI CHIÊU') swaps.push(c);
            else grow.push(c);
        }
        this.shuffleChoices(grow);
        this.shuffleChoices(swaps);

        // đã đầy ô công pháp: 2 thẻ nâng cấp + 1 thẻ thưởng ngẫu nhiên (đổi chiêu hoặc vật phẩm)
        if (this.chosenActives().length >= MAX_ACTIVE && this.passives.length >= MAX_PASSIVE) {
            const res = grow.slice(0, 2);
            const used = res.map(o => o.key);
            let guard = 0;
            while (res.length < 3 && guard++ < 8) {
                const c = this.bonusChoice(swaps);
                if (used.indexOf(c.key) >= 0) continue;
                used.push(c.key);
                res.push(c);
            }
            let fi = 0;
            while (res.length < 3 && fi < 3) res.push(this.itemChoice(fi++)!);
            return res;
        }

        const opts = grow.concat(swaps);
        this.shuffleChoices(opts);
        // 4 cấp đầu luôn có ít nhất 1 chiêu chủ động mới (để mở khoá skill sớm)
        if (this.level <= 5) {
            const idx = opts.findIndex(o => o.kind === 'active' && o.tag === 'MỚI LĨNH NGỘ');
            if (idx > 2) { const t = opts[0]; opts[0] = opts[idx]; opts[idx] = t; }
        }
        const res = opts.slice(0, 3);
        let fi = 0;
        while (res.length < 3 && fi < 3) res.push(this.itemChoice(fi++)!);
        return res;
    }

    /** 40% ĐỔI CHIÊU, còn lại chia đều 3 vật phẩm — dùng cho thẻ thưởng khi đã đầy ô công pháp */
    private bonusChoice(swaps: Choice[]): Choice {
        if (swaps.length > 0 && Math.random() < 0.4) return swaps.splice(Math.floor(Math.random() * swaps.length), 1)[0];
        return this.itemChoice(Math.floor(Math.random() * 3))!;
    }

    private shuffleChoices(a: Choice[]) {
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = a[i]; a[i] = a[j]; a[j] = t;
        }
    }

    /** keys: lựa chọn đã lưu (tải ván) -> không cho đóng / mở lại trình duyệt để đổi lựa chọn */
    private openLevelUp(keys?: string[]) {
        if (this.state !== 'play' || this.pendingLevels <= 0) return;
        this.state = 'levelup';
        this.startPick = false;
        Audio.play('levelup');
        this.joyActive = false;
        this.joyG.clear();
        this.swapMode = false;
        this.mainChoices = null;
        this.choices = [];
        if (keys) for (const k of keys) { const c = this.choiceFromKey(k); if (c) this.choices.push(c); }
        if (this.choices.length === 0) this.choices = this.rollChoices();
        this.renderCards();
        this.saveRun();
    }

    /** Đầu ván: chọn 1 trong 2 chiêu khởi đầu (keys: lựa chọn đã lưu khi tải ván) */
    private openStartPick(keys?: string[]) {
        this.state = 'levelup';
        this.startPick = true;
        this.joyActive = false;
        this.joyG.clear();
        this.swapMode = false;
        this.mainChoices = null;
        this.choices = [];
        if (keys) for (const k of keys) { const c = this.choiceFromKey(k); if (c) this.choices.push(c); }
        if (this.choices.length === 0) {
            const pool = SKILLS.filter(d => d.kind === 'active' && d.make && d.id !== this.char.startSkills[0] && (!d.chars || d.chars.indexOf(this.char.id) >= 0));
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
            }
            this.choices = pool.slice(0, 2).map(d => this.choiceFromKey('start:' + d.id)!);
        }
        this.renderCards();
        this.saveRun();
    }

    /** Dựng bảng chọn từ this.choices: lên cấp, chiêu khởi đầu, hoặc bảng chọn chiêu bị thay */
    private renderCards() {
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        const w = this.w, h = this.h;
        const ov = mkNode('LevelUp', this.overlay, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 195);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, () => { }, this);
        const n = this.choices.length;
        const P = this.portrait; // màn hình dọc: tiêu đề và thẻ xếp từ trên xuống
        // màn hình dọc: các thẻ nằm ngang một hàng ở nửa dưới màn hình (ngón cái với tới)
        const cardsBottom = -h / 2 + 20;
        // màn ngang: thẻ co theo bề rộng màn hình (bảng đổi chiêu có tới 5 thẻ: 5 x 262 + khe > 1280 thì bị cắt 2 mép)
        const gap = P ? 8 : n > 3 ? 16 : 30;
        const cw = P ? Math.floor((w - 24 - (n - 1) * gap) / n) : Math.min(n > 3 ? 262 : 290, Math.floor((w - 48 - (n - 1) * gap) / n));
        let ch = P ? 400 : 390;
        if (P) {
            // màn hình dọc: đo chữ thật của từng thẻ để thẻ đủ cao, chữ không đè lên nhau
            const tw = cw - 12;
            const measure = (text: string, size: number, bold = false) => {
                const l = mkLabel(ov, text, this.fs(size), WHITE, 0, 0, { anchorY: 1, width: tw, bold });
                const hh = labelHeight(l);
                l.node.destroy();
                return hh;
            };
            let need = 0;
            for (const c of this.choices) {
                need = Math.max(need, 132 + measure(c.title, 14, true) + 8 + measure(c.tag, 10, true) + 8 + measure(c.desc, 11) + 36);
            }
            ch = Math.min(Math.ceil(need), Math.floor(h * 0.62));
        }
        const cardsTop = cardsBottom + ch;
        const hy = P ? cardsTop + 58 : 225, hy2 = P ? cardsTop + 26 : 182, hb = P ? h / 2 - 60 : -300;
        if (this.startPick) {
            mkLabel(ov, 'CHIÊU KHỞI ĐẦU', 40, hex('#ffd76a'), 0, hy, { bold: true, outline: true });
            mkLabel(ov, P ? 'Chọn 1 trong 2' : 'Chọn 1 trong 2 (nhấn chuột hoặc phím 1 / 2)', P ? 13 : 18, rgba(220, 225, 240), 0, hy2);
        } else if (this.swapMode) {
            mkLabel(ov, 'ĐỔI CHIÊU', 40, hex('#ffd76a'), 0, hy, { bold: true, outline: true });
            mkLabel(ov, 'Chọn chiêu sẽ bị thay thế', 18, rgba(220, 225, 240), 0, hy2);
            mkButton(ov, '← Quay lại', 0, hb, 220, 48, '#2a3448', () => this.swapBack(), 18);
        } else {
            mkLabel(ov, 'LĨNH NGỘ CÔNG PHÁP', P ? 26 : 40, hex('#ffd76a'), 0, hy, { bold: true, outline: true });
            mkLabel(ov, 'Cấp ' + this.level + ': chọn 1 trong ' + n + ' thẻ' + (P ? '' : ' (nhấn chuột hoặc phím số · Esc bỏ qua)'), P ? 13 : 18, rgba(220, 225, 240), 0, hy2);
        }

        for (let i = 0; i < n; i++) {
            const c = this.choices[i];
            const x = (i - (n - 1) / 2) * (cw + gap);
            const y = P ? cardsBottom + ch / 2 : -40;
            const card = mkNode('Card', ov, x, y, cw, ch);
            const g = card.addComponent(Graphics);
            const col = hex(c.color);
            const draw = (hover: boolean) => {
                g.clear();
                panel(g, -cw / 2, -ch / 2, cw, ch, 14, hover ? rgba(38, 46, 70, 250) : rgba(24, 30, 48, 245), hover ? hex('#ffe9a8') : col, hover ? 3 : 2);
                g.fillColor = new Color(col.r, col.g, col.b, 50);
                if (P) g.roundRect(-cw / 2 + 4, ch / 2 - 120, cw - 8, 116, 11);
                else g.roundRect(-cw / 2 + 4, ch / 2 - 70, cw - 8, 66, 11);
                g.fill();
            };
            draw(false);
            const kindTxt = c.kind === 'active' ? 'CHỦ ĐỘNG' : c.kind === 'passive' ? 'BỊ ĐỘNG' : 'VẬT PHẨM';
            if (P) {
                // màn hình dọc: thẻ đứng, icon ở đầu, chữ xếp từ trên xuống
                const iy = ch / 2 - 72;
                const ig = mkGfx('IconGlow', card, 0, iy);
                ig.fillColor = new Color(col.r, col.g, col.b, 45);
                ig.circle(0, 0, 32);
                ig.fill();
                if (Sprites.has(c.icon)) {
                    Sprites.make(card, c.icon, 56, 56, 0, iy);
                } else {
                    // chưa có icon: hiện chữ viết tắt tên chiêu trên nền màu của chiêu
                    skillGlyph(card, c.icon.replace('icon_', ''), col, 30, iy);
                }
                const tw = cw - 12;
                mkLabel(card, kindTxt, this.fs(10), lighten(col, 0.3), 0, ch / 2 - 12, { bold: true, anchorY: 1, width: tw });
                // xếp chữ theo chiều cao thật của từng đoạn (tên có thể xuống 2 dòng), không dùng toạ độ cố định
                let ty = ch / 2 - 132;
                const tl = mkLabel(card, c.title, this.fs(14), WHITE, 0, ty, { bold: true, outline: true, anchorY: 1, width: tw });
                ty -= labelHeight(tl) + 8;
                const tg = mkLabel(card, c.tag, this.fs(10), c.tag === 'MỚI LĨNH NGỘ' ? hex('#7dff9a') : hex('#ffd76a'), 0, ty, { bold: true, anchorY: 1, width: tw });
                ty -= labelHeight(tg) + 8;
                mkLabel(card, c.desc, this.fs(11), rgba(225, 230, 245), 0, ty, { anchorY: 1, width: tw });
            } else {
                mkLabel(card, kindTxt, 13, lighten(col, 0.3), 0, ch / 2 - 18, { bold: true });
                const tl = mkLabel(card, c.title, 24, WHITE, 0, ch / 2 - 46, { bold: true, outline: true });
                // tên dài trong thẻ hẹp: thu nhỏ chữ cho vừa một dòng thay vì tràn ra ngoài thẻ
                tl.overflow = Label.Overflow.SHRINK;
                tl.enableWrapText = false;
                tl.node.getComponent(UITransform)!.setContentSize(cw - 24, 40);
                // icon công pháp (24px gốc x4)
                if (Sprites.has(c.icon)) {
                    const ig = mkGfx('IconGlow', card, 0, ch / 2 - 130);
                    ig.fillColor = new Color(col.r, col.g, col.b, 45);
                    ig.circle(0, 0, 62);
                    ig.fill();
                    Sprites.make(card, c.icon, 96, 96, 0, ch / 2 - 130);
                }
                mkLabel(card, c.tag, 18, c.tag === 'MỚI LĨNH NGỘ' ? hex('#7dff9a') : hex('#ffd76a'), 0, ch / 2 - 200, { bold: true });
                mkLabel(card, c.desc, 18, rgba(225, 230, 245), 0, -70, { width: cw - 40 });
                mkLabel(card, '[' + (i + 1) + ']', 18, rgba(160, 170, 200), 0, -ch / 2 + 24, { bold: true });
            }
            card.on(Node.EventType.TOUCH_END, () => this.choose(i), this);
            card.on(Node.EventType.MOUSE_ENTER, () => draw(true), this);
            card.on(Node.EventType.MOUSE_LEAVE, () => draw(false), this);
        }
        // bỏ qua lượt lên cấp/đột phá hiện tại, không bắt buộc phải nhận 1 trong 3
        if (!this.startPick && !this.swapMode) {
            const bw = P ? 132 : 160, bh = P ? 40 : 46;
            mkButton(ov, 'Bỏ qua', w / 2 - bw / 2 - (P ? 12 : 20), h / 2 - bh / 2 - (P ? 12 : 18), bw, bh, '#3a4466', () => this.skipLevelUp(), P ? 14 : 18);
        }
        this.panelNode = ov;
    }

    /** bỏ qua lựa chọn lên cấp hiện tại; cảnh giới đã đột phá thì vẫn giữ nguyên */
    private skipLevelUp() {
        if (this.state !== 'levelup' || this.startPick || this.swapMode) return;
        this.pendingLevels = Math.max(0, this.pendingLevels - 1);
        this.swapMode = false;
        this.mainChoices = null;
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        this.state = 'play';
        this.levelUpDelay = 0.15;
        this.refreshSkillBar();
        Audio.play('pick');
        this.saveRun();
    }

    private swapBack() {
        this.choices = this.mainChoices || this.choices;
        this.mainChoices = null;
        this.swapMode = false;
        this.renderCards();
    }

    /** danh sách lựa chọn để lưu ván (luôn là bảng lên cấp gốc, không lưu bảng đổi chiêu) */
    private listKeys(): string[] {
        return (this.swapMode && this.mainChoices ? this.mainChoices : this.choices).map(c => c.key);
    }

    private choose(i: number) {
        if (this.state !== 'levelup') return;
        const c = this.choices[i];
        if (!c) return;
        if (c.sub) { // đổi chiêu: mở bảng chọn chiêu bị thay, chưa tốn lượt lên cấp
            this.mainChoices = this.choices;
            this.swapMode = true;
            this.choices = c.sub();
            this.renderCards();
            return;
        }
        c.apply();
        Audio.play('pick');
        if (this.startPick) this.startPick = false;
        else this.pendingLevels--;
        this.swapMode = false;
        this.mainChoices = null;
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        this.state = 'play';
        this.levelUpDelay = 0.15;
        this.refreshSkillBar();
        this.saveRun();
    }

    /** thẻ "đổi chiêu": chiêu mới def sẽ thay 1 trong các chiêu đang có */
    private swapChoice(def: SkillDef): Choice {
        return {
            key: 'swap:' + def.id, title: def.name, tag: 'ĐỔI CHIÊU', desc: def.desc[0], color: def.color, kind: def.kind, icon: 'icon_' + def.id,
            apply: () => { }, sub: () => this.replaceOptions(def),
        };
    }

    private replaceOptions(def: SkillDef): Choice[] {
        return this.chosenActives().map(sk => ({
            key: 'repl:' + def.id + ':' + sk.def.id, title: sk.def.name, tag: 'BỊ THAY (cấp ' + sk.level + ')', desc: 'Thay bằng ' + def.name + '.',
            color: sk.def.color, kind: 'active', icon: 'icon_' + sk.def.id,
            apply: () => this.replaceSkill(sk, def.id),
        }));
    }

    private replaceSkill(old: Skill, newId: string) {
        const def = getSkillDef(newId);
        const i = this.actives.indexOf(old);
        if (!def || !def.make || i < 0) return;
        old.destroy();
        this.actives[i] = def.make(def);
    }

    /** chiêu chủ động tính vào giới hạn 4 (không gồm Phi Kiếm đánh thường) */
    private chosenActives(): Skill[] {
        return this.actives.filter(s => s.def.id !== this.char.startSkills[0]);
    }

    // =====================================================================
    // Tạm dừng & kết thúc
    // =====================================================================
    /** cài đặt trong lúc tạm dừng: thanh trượt âm lượng nhạc nền và hiệu ứng */
    private showPauseSettings(ov: Node) {
        const w = this.w, h = this.h;
        const st = mkNode('PauseSettings', ov, 0, 0, w, h);
        const dim = st.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        st.on(Node.EventType.TOUCH_END, (e: any) => { e.propagationStopped = true; }, this);
        const pw = Math.min(460, w - 40), ph = 300;
        panel(mkGfx('Panel', st), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(st, 'CÀI ĐẶT', 30, hex('#ffd76a'), 0, ph / 2 - 44, { bold: true, outline: true });
        const ww = Math.min(340, pw - 60);
        mkVolumeRow(st, 54, ww, 'Nhạc nền', Save.data.musicVol, (v) => Audio.setMusicVol(v));
        mkVolumeRow(st, -22, ww, 'Hiệu ứng', Save.data.sfxVol, (v) => Audio.setSfxVol(v));
        mkButton(st, 'Đóng', 0, -ph / 2 + 40, 160, 46, '#3a4466', () => st.destroy(), 18);
    }

    /** hỏi lại trước khi kết thúc ván từ màn tạm nghỉ */
    private showQuitConfirm(ov: Node) {
        const w = this.w, h = this.h, P = this.portrait;
        const st = mkNode('QuitConfirm', ov, 0, 0, w, h);
        const dim = st.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        st.on(Node.EventType.TOUCH_END, (e: any) => { e.propagationStopped = true; }, this);
        const pw = Math.min(480, w - 40), ph = 270, bw = Math.min(190, (pw - 60) / 2);
        panel(mkGfx('Panel', st), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ff8a7a'), 3);
        mkLabel(st, 'KẾT THÚC VÁN NÀY?', P ? 24 : 30, hex('#ff8a7a'), 0, ph / 2 - 44, { bold: true, outline: true });
        mkLabel(st, 'Vàng đã thu được vẫn được cộng, nhưng ván này sẽ không thể tu luyện tiếp.', P ? 15 : 18, WHITE, 0, 10, { width: pw - 48 });
        mkButton(st, 'Ở lại', -bw / 2 - 10, -ph / 2 + 48, bw, 50, '#2f6b4a', () => st.destroy(), P ? 16 : 20);
        mkButton(st, 'Kết thúc', bw / 2 + 10, -ph / 2 + 48, bw, 50, '#7a2f2f', () => {
            if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
            this.state = 'play';
            this.finish('quit');
        }, P ? 16 : 20);
    }

    private togglePause() {
        Audio.play('pause');
        if (this.state === 'play') {
            this.state = 'pause';
            this.codexBtn.active = false;
            this.joyActive = false;
            this.joyG.clear();
            const w = this.w, h = this.h;
            const ov = mkNode('Pause', this.overlay, 0, 0, w, h);
            const dim = ov.addComponent(Graphics);
            dim.fillColor = rgba(5, 8, 15, 190);
            dim.rect(-w / 2, -h / 2, w, h);
            dim.fill();
            ov.on(Node.EventType.TOUCH_END, () => { }, this);
            // màn hình dọc: chữ và nút co theo chiều rộng màn hình, không tràn ra ngoài
            const P = this.portrait, pw = P ? Math.min(300, w - 60) : 300, tw = P ? w - 40 : 0;
            mkLabel(ov, 'BẾ QUAN TẠM NGHỈ', P ? 30 : 42, hex('#ffd76a'), 0, 150, { bold: true, outline: true, width: tw });
            const info = REALMS[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)] + ', đã sống ' + fmtTime(this.time) + ', diệt ' + this.kills + ' yêu thú';
            mkLabel(ov, info, P ? 15 : 20, WHITE, 0, 95, { width: tw });
            mkButton(ov, 'Tiếp tục', 0, 30, pw, 54, '#2f6b4a', () => this.togglePause(), P ? 18 : 22);
            mkButton(ov, 'Kết thúc ván', 0, -110, pw, 54, '#7a2f2f', () => this.showQuitConfirm(ov), P ? 16 : 20);
            mkButton(ov, 'Cài đặt', 0, -34, pw, 54, '#2a3448', () => this.showPauseSettings(ov), P ? 16 : 20);
            mkLabel(ov, P ? 'Chạm "Tiếp tục" để quay lại' : 'P hoặc ESC: tiếp tục.   M: bật/tắt nhạc.   N: bật/tắt âm thanh.', P ? 12 : 16, rgba(170, 180, 200), 0, -186, { width: tw });
            this.panelNode = ov;
            this.saveRun();
        } else if (this.state === 'pause') {
            if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
            this.codexBtn.active = true;
            this.state = 'play';
        }
    }

    // =====================================================================
    // Lưu / tải ván đang chơi dở (cả quái, đạn Yêu Vương, vật phẩm rơi, lựa chọn công pháp đang mở)
    // =====================================================================
    private saveRun() {
        this.saveT = RUN_SAVE_EVERY;
        // đang diễn cảnh Tâm Ma chết thì không lưu: tắt game giữa chừng sẽ quay về trước đòn kết liễu
        if (this.state === 'over' || this.dev || this.dying) return;
        const r = (v: number) => Math.round(v * 10) / 10;
        const enemies: any[] = [];
        for (const e of this.enemies) {
            if (!e.alive) continue;
            enemies.push({ d: e.def.id, x: r(e.x), y: r(e.y), hp: r(e.hp), mh: r(e.maxHp), dm: r(e.dmg), sp: r(e.speed), el: e.elite ? 1 : 0, bo: e.boss ? 1 : 0, sh: r(e.shootT), dc: r(e.dashCd), xp: e.xp });
        }
        const pickups: any[] = [];
        for (const p of this.pickups) if (p.alive) pickups.push({ k: p.kind, x: r(p.x), y: r(p.y), v: p.value });
        const shots: any[] = [];
        for (const p of this.projectiles) {
            if (!p.alive || !p.hostile) continue;
            shots.push({ k: p.kind, x: r(p.x), y: r(p.y), a: Math.atan2(p.vy, p.vx), s: r(Math.sqrt(p.vx * p.vx + p.vy * p.vy)), d: r(p.dmg), l: r(p.life), rd: p.radius });
        }
        const skills = this.actives.concat(this.passives).map(sk => ({ id: sk.def.id, lv: sk.level, t: r(sk.timer), cd: r(sk.cd) }));
        Save.saveRun({
            v: 1, char: this.char.id, seed: this.seed, weekly: this.weekly, kiemDao: this.kiemDao, ult: Math.round(this.ult * 1000) / 1000, life: this.extraLife,
            time: this.time, px: r(this.px), py: r(this.py), hp: r(this.hp),
            level: this.level, xp: this.xp, xpNeed: this.xpNeed, realm: this.realm,
            kills: this.kills, bossKills: this.bossKills, bossSpawns: this.bossSpawns, goldRun: this.goldRun,
            pendingLevels: this.pendingLevels, bonusHp: this.bonusHp,
            spawnT: this.spawnT, nextElite: this.nextElite, nextTide: this.nextTide, nextBoss: this.nextBoss, bossQueue: this.bossQueue.slice(), bossRealmDone: this.bossRealmDone, tribulation: this.tribulation,
            arc: this.arc, kiepWave: this.kiepWave, kiepT: this.kiepT, kiepPending: this.kiepPending,
            story: this.storyId || this.storyPending,
            choices: this.state === 'levelup' ? this.listKeys() : null, pick: this.startPick ? 'start' : null,
            skills, enemies, pickups, shots,
        });
    }

    private restore(d: any) {
        const num = (v: any, def: number) => (typeof v === 'number' && isFinite(v) ? v : def);
        this.time = num(d.time, 0);
        this.px = num(d.px, 0);
        this.py = num(d.py, 0);
        this.level = num(d.level, 1);
        this.xp = num(d.xp, 0);
        this.xpNeed = num(d.xpNeed, xpForLevel(this.level));
        this.realm = num(d.realm, realmOfLevel(this.level));
        this.kiemDao = num(d.kiemDao, 0);
        this.kiemTier = this.kiemTierOf(this.kiemDao);
        this.ult = Math.max(0, Math.min(1, num(d.ult, 0)));
        this.ultKill = Math.min(ULT_KILL_CAP, this.ult);
        this.extraLife = num(d.life, 0) > 0 ? 1 : 0;
        this.kills = num(d.kills, 0);
        this.bossKills = num(d.bossKills, 0);
        this.bossSpawns = num(d.bossSpawns, this.bossKills);
        this.goldRun = num(d.goldRun, 0);
        this.pendingLevels = num(d.pendingLevels, 0);
        this.bonusHp = num(d.bonusHp, 0);
        this.spawnT = num(d.spawnT, 0.5);
        this.nextElite = num(d.nextElite, BALANCE.eliteEvery);
        this.nextTide = num(d.nextTide, BALANCE.tideEvery);
        this.nextBoss = num(d.nextBoss, 0);
        this.bossRealmDone = Math.max(-1, Math.min(REALM_BOSSES.length - 1, num(d.bossRealmDone, Math.floor(this.level / LEVELS_PER_REALM) - 1)));
        if (Array.isArray(d.bossQueue)) {
            this.bossQueue = d.bossQueue.filter((v: any) => typeof v === 'number' && v >= 0 && v < REALM_BOSSES.length).map((v: number) => Math.floor(v));
        } else {
            // save cũ chưa có hàng đợi: dựng lại các mốc Đại Viên Mãn đã qua mà chưa ra Yêu Vương
            const done = Math.min(REALM_BOSSES.length - 1, Math.floor(this.level / LEVELS_PER_REALM) - 1);
            this.bossRealmDone = done;
            this.bossQueue = [];
            for (let r = Math.min(this.bossSpawns, done + 1); r <= done; r++) this.bossQueue.push(r);
            if (this.bossQueue.length) this.nextBoss = Math.min(this.nextBoss, this.time + 8);
        }
        this.tribulation = !!d.tribulation;
        this.arc = num(d.arc, 0);
        this.kiepWave = num(d.kiepWave, 0);
        this.kiepT = num(d.kiepT, 3);
        this.kiepPending = !!d.kiepPending;
        // save cũ: đã tới Độ Kiếp Đại Viên Mãn mà chưa có cờ chờ hạ Lôi Hống thì bật lại
        if (!Array.isArray(d.bossQueue) && this.level >= REALMS.length * LEVELS_PER_REALM && this.arc === 0) this.kiepPending = true;

        // công pháp: bỏ bộ khởi đầu, dựng lại đúng thứ tự + cấp + thời gian hồi chiêu
        if (Array.isArray(d.skills) && d.skills.length > 0) {
            for (const sk of this.actives) sk.destroy();
            this.actives.length = 0;
            this.passives.length = 0;
            for (const it of d.skills) {
                this.addSkill(it.id);
                const sk = this.findSkill(it.id);
                if (!sk) continue;
                sk.level = Math.max(1, Math.min(sk.def.maxLevel, num(it.lv, 1)));
                sk.timer = num(it.t, 0);
                sk.cd = num(it.cd, 0);
            }
        }
        if (this.avatar) this.avatar.setRealm(this.realm);
        this.recalcStats();
        this.hp = Math.max(1, Math.min(this.stats.maxHp, num(d.hp, this.stats.maxHp)));

        // quái (kể cả tinh anh / Yêu Vương) đứng đúng chỗ cũ với lượng máu cũ
        let bossAlive = false;
        if (Array.isArray(d.enemies)) {
            for (const it of d.enemies) {
                const def = findEnemyDef(it.d);
                if (!def) continue;
                const e = this.spawnEnemy(def, !!it.el, !!it.bo, num(it.x, this.px), num(it.y, this.py));
                if (!e) continue;
                e.maxHp = num(it.mh, e.maxHp);
                e.hp = Math.min(e.maxHp, num(it.hp, e.hp));
                e.dmg = num(it.dm, e.dmg);
                e.speed = num(it.sp, e.speed);
                e.xp = num(it.xp, e.xp);
                e.shootT = num(it.sh, e.shootT);
                e.dashCd = num(it.dc, e.dashCd);
                if (e.elite || e.boss) this.drawBar(e);
                if (e.boss) bossAlive = true;
            }
        }
        if (Array.isArray(d.pickups)) for (const it of d.pickups) this.spawnPickup(it.k, num(it.v, 0), num(it.x, 0), num(it.y, 0));
        if (Array.isArray(d.shots)) {
            for (const it of d.shots) {
                this.spawnProjectile({ kind: it.k, x: num(it.x, 0), y: num(it.y, 0), angle: num(it.a, 0), speed: num(it.s, 150), dmg: num(it.d, 1), pierce: 0, life: num(it.l, 1), radius: num(it.rd, 8), hostile: true });
            }
        }

        if (this.arc === 2) this.enterArena(); // tải lại giữa trận Tâm Ma: dựng lại đấu trường
        // nhạc nền đúng hoàn cảnh
        if (this.arc === 1 || this.arc === 2 || this.tribulation) Audio.playMusic('tribulation');
        else if (bossAlive) Audio.playMusic('boss');

        // vẽ lại thế giới quanh chỗ đứng cũ trước khi hiện bảng
        this.playerNode.setPosition(this.px, this.py);
        this.aura.setPosition(this.px, this.py);
        this.aura.update(0, this.realm, this.time);
        if (this.avatar) this.avatar.update(0, this.time, false, this.playerDir, 0);
        this.updateCamera(0);
        this.updateGround();
        this.refreshSkillBar();
        this.updateHud(0);

        // mở lại đúng bảng đang dở: cốt truyện / chọn công pháp / tạm dừng
        const story = d.story as StoryId | null;
        if (story === 'dokiep' || story === 'tamma' || story === 'phithang' || story === 'kiemdao') this.openStory(story);
        else if (d.pick === 'start') this.openStartPick(Array.isArray(d.choices) ? d.choices : undefined);
        else if (this.pendingLevels > 0) this.openLevelUp(Array.isArray(d.choices) ? d.choices : undefined);
        else this.togglePause();
    }

    private openCodex() {
        if (this.codex || this.state !== 'pause') return;
        this.codex = new CodexScreen(this.overlay, this.w, this.h, this.realm, () => this.closeCodex());
    }

    private closeCodex() {
        if (this.codex) this.codex.destroy();
        this.codex = null;
        // mở từ gameplay thì đóng Đồ Giám là chơi tiếp luôn
        if (this.codexFromPlay && this.state === 'pause') this.togglePause();
        this.codexFromPlay = false;
    }

    private finish(kind: 'dead' | 'quit' | 'ascend') {
        if (this.state === 'over') return;
        const quit = kind === 'quit', ascend = kind === 'ascend';
        this.state = 'over';
        Save.clearRun(); // ván đã kết thúc -> không còn gì để chơi tiếp
        Audio.playMusic('');
        Audio.play(ascend ? 'breakthrough' : 'gameover');
        this.joyActive = false;
        this.joyG.clear();
        this.hurtNode.active = false;
        if (ascend) {
            this.fx.ring(this.px, this.py, 10, 500, hex('#ffe9a8'), 1.4, 10);
            this.fx.burst(this.px, this.py, hex('#ffe9a8'), 50, 300, 4, 1.4);
        } else {
            this.playerNode.active = false;
            this.aura.clear();
            this.fx.burst(this.px, this.py, hex('#ff5050'), 30, 260, 4, 0.9);
            this.fx.burst(this.px, this.py, this.realmCols[this.realm], 30, 200, 3, 1.2);
        }

        const timeGold = Math.floor(this.time / 10);
        const killGold = Math.floor(Math.sqrt(this.kills) * 3);
        const realmGold = this.realm * 25;
        const bossGold = this.bossKills * 40;
        const ascendGold = ascend ? ASCEND_GOLD : 0;
        const baseGold = this.goldRun + timeGold + killGold + realmGold + bossGold + ascendGold;
        const tierGold = Math.floor(baseGold * TIER_GOLD * this.tier);
        const total = baseGold + tierGold;
        // chế độ dev: ghi vào bản sao để không làm sai kỷ lục, vàng thật
        const sd = this.dev ? { ...Save.data, weekly: { ...Save.data.weekly } } : Save.data;
        sd.gold += total;
        if (ascend) sd.ascended = (sd.ascended || 0) + 1;
        sd.runs++;
        sd.totalKills += this.kills;
        let record = false;
        if (this.time > sd.bestTime) { sd.bestTime = this.time; record = true; }
        if (this.level > sd.bestLevel) { sd.bestLevel = this.level; sd.bestRealm = this.realm; }
        let weeklyRecord = false;
        if (this.weekly) {
            const wk = weekIndex();
            if (sd.weekly.week !== wk) sd.weekly = { week: wk, time: this.time };
            else if (this.time > sd.weekly.time) sd.weekly.time = this.time;
            weeklyRecord = sd.weekly.week === wk && sd.weekly.time === this.time;
        }
        if (!this.dev) {
            const dx = sd.dex;
            for (const id of this.dexSeen) (dx[id] || (dx[id] = { seen: false, kills: 0 })).seen = true;
            for (const id in this.dexKills) (dx[id] || (dx[id] = { seen: true, kills: 0 })).kills += this.dexKills[id];
        }
        Save.save();

        const w = this.w, h = this.h;
        const ov = mkNode('GameOver', this.overlay, 0, 0, w, h);
        const dim = ov.addComponent(Graphics);
        dim.fillColor = rgba(8, 4, 6, 205);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        ov.on(Node.EventType.TOUCH_END, () => { }, this);
        const extraRows = (this.tier > 0 ? 1 : 0) + (this.weekly ? 1 : 0);
        const pw = Math.min(640, w - 40), ph = (ascend ? 572 : 540) + 32 * extraRows;
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, rgba(24, 20, 30, 250), ascend ? hex('#ffe9a8') : hex('#a0453a'), 3);
        const title = ascend ? 'PHI THĂNG TIÊN GIỚI' : quit ? 'XUẤT QUAN' : 'THÂN TỬ ĐẠO TIÊU';
        const P = this.portrait; // màn hình dọc: chữ và nút co theo chiều rộng màn hình
        mkLabel(ov, title, P ? 26 : 40, ascend ? hex('#ffe9a8') : quit ? hex('#ffd76a') : hex('#ff6a5a'), 0, ph / 2 - 45, { bold: true, outline: true, width: P ? pw - 30 : 0 });
        if (record) mkLabel(ov, '* KỶ LỤC MỚI *', 18, hex('#ffd34d'), 0, ph / 2 - 82, { bold: true });

        const rows: [string, string][] = [
            ['Thời gian sống sót', fmtTime(this.time)],
            ['Cảnh giới đạt được', REALMS[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)] + ' (cấp ' + this.level + ')'],
            ['Yêu thú đã diệt', '' + this.kills],
            ['Vàng nhặt được', '+' + this.goldRun],
            ['Thưởng thời gian', '+' + timeGold],
            ['Thưởng diệt yêu', '+' + killGold],
            ['Thưởng cảnh giới', '+' + realmGold],
            ['Thưởng trảm yêu vương', '+' + bossGold],
        ];
        if (ascend) rows.push(['Thưởng phi thăng', '+' + ascendGold]);
        if (this.tier > 0) rows.push(['Thưởng luân hồi bậc ' + this.tier, '+' + tierGold]);
        if (this.weekly) rows.push(['Thử thách tuần' + (weeklyRecord ? ' (kỷ lục mới)' : ''), 'kỷ lục ' + fmtTime(sd.weekly.time)]);
        let y = ph / 2 - 120;
        const colW = (pw - 80) * (P ? 0.56 : 1);
        for (const r of rows) {
            mkLabel(ov, r[0], P ? 14 : 19, rgba(200, 205, 220), -pw / 2 + 40, y, { anchorX: 0, width: P ? colW : 0 });
            mkLabel(ov, r[1], P ? 14 : 19, WHITE, pw / 2 - 40, y, { anchorX: 1, bold: true, width: P ? (pw - 80) * 0.42 : 0, align: 'right' });
            y -= P ? 36 : 32;
        }
        mkLabel(ov, 'TỔNG VÀNG: +' + total, P ? 20 : 28, hex('#ffd34d'), 0, y - 12, { bold: true, outline: true });
        if (!P) mkLabel(ov, 'Kho vàng hiện có: ' + sd.gold, 17, rgba(220, 200, 150), 0, y - 46); // màn dọc: bỏ dòng kho vàng cho gọn
        const bw = P ? Math.floor((pw - 60) / 2) : 230, bx = bw / 2 + 10;
        mkButton(ov, 'Tu luyện lại', -bx, -ph / 2 + 50, bw, 56, '#2f6b4a', () => this.exit('retry'), P ? 16 : 21);
        mkButton(ov, 'Về sơn môn', bx, -ph / 2 + 50, bw, 56, '#3a4466', () => this.exit('menu'), P ? 16 : 21);
        this.panelNode = ov;
    }
}

/**
 * Khung xem trước tầng Kiếm Đạo (trong bảng thông báo lên tầng): Kiếm Tu đứng bên trái vung tay phóng Phi Kiếm
 * vào 3 yêu lang bên phải, lặp mãi. Hiện đúng hiệu ứng của tầng vừa đạt (cộng dồn các tầng trước):
 *  1 kiếm ngả lam + vệt sáng · 2 xuyên thêm 1 mục tiêu · 3 chuỗi trúng tăng dần, kiếm ngả vàng
 *  4 vòng kiếm khí quanh người, phóng nhanh hơn · 5 kết liễu thì tách 2 kiếm ảnh, bóng cự kiếm vàng sau vai.
 */
class KiemPreview {
    private T = 0;
    private cyc = -1;
    private player: Sprite;
    private idle: string;
    private atk: string;
    private ex: number[] = [];
    private foes: Sprite[] = [];
    private flash: number[] = [];
    private dead: number[] = []; // > 0: đang tan biến (giây còn lại), < 0: đã chết chờ hồi sinh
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
                // trúng mục tiêu thứ i (theo thứ tự từ gần đến xa)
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
        // kiếm ảnh (tầng 5)
        for (let i = this.kids.length - 1; i >= 0; i--) {
            const k = this.kids[i];
            k.t -= dt;
            if (k.t <= 0) { k.sp.node.destroy(); this.kids.splice(i, 1); continue; }
            const p = k.sp.node.position;
            k.sp.node.setPosition(p.x + k.vx * dt, p.y + k.vy * dt);
            this.c.set(255, 214, 110, 255 * Math.min(1, k.t / 0.15));
            k.sp.color = this.c;
        }
        // chuỗi trúng (tầng 3+)
        if (this.streakL) {
            const n = Math.min(this.streak, STREAK_MAX), full = this.streak >= STREAK_MAX;
            setText(this.streakL, n === 0 ? '' : full ? 'KIẾM THẾ +15%' : 'Chuỗi ×' + n + ' (+' + n * 3 + '%)');
            this.streakL.color = full ? STREAK_GOLD : WHITE;
        }
        // vòng kiếm khí (tầng 4+)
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
