import { Node, Graphics, Color, Label, Sprite, UITransform, input, Input, EventKeyboard, KeyCode, EventTouch, game as ccGame, Game as CCGame } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, setText, fmtTime, lighten, applyFontSize, labelHeight, WHITE } from '../core/UI';
import { Save, tierOf, weekIndex, weekSeed, TIER_HP, TIER_DMG, TIER_GOLD } from '../core/Save';
import { SpatialGrid } from '../core/SpatialGrid';
import { REALMS, STAGES, realmOfLevel, stageOfLevel, xpForLevel } from '../data/Realms';
import type { CharacterDef } from '../data/Characters';
import { ENEMIES, REALM_BOSSES, FINAL_BOSS, findEnemyDef } from '../data/Enemies';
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
import { SKILLS, Skill, SkillDef, getSkillDef } from './Skills';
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

type State = 'play' | 'levelup' | 'pause' | 'story' | 'over';
type StoryId = 'dokiep' | 'tamma' | 'phithang' | 'kiemdao';
const RUN_SAVE_EVERY = 3; // giây giữa 2 lần tự lưu ván
const KIEP_WAVES = 9; // Cửu Trọng Thiên Kiếp
// Kiếm Đạo (chỉ Kiếm Tu): điểm tích từ kill bằng Phi Kiếm, mỗi mốc mở một tầng
const KIEM_DAO_NAMES = ['', 'Kiếm Khí', 'Kiếm Ý', 'Kiếm Thế', 'Kiếm Tâm'];
const KIEM_DAO_AT = [50, 150, 300, 600]; // điểm cần để lên tầng 1..4
const KIEM_DAO_DESC = ['', 'Phi Kiếm +10% sát thương', 'Phi Kiếm xuyên thêm 1 mục tiêu', 'Trúng liên tiếp tăng sát thương Phi Kiếm, tối đa +15%', 'Hồi chiêu -15%'];
const KIEM_DAO_BEST = 0.02; // bonus vĩnh viễn mỗi tầng đã từng đạt
const ASCEND_GOLD = 500;
const LIGHTNING_COL = new Color(255, 240, 150, 255);
const HEART_COL = new Color(255, 90, 74, 255); // đỏ quỷ tướng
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
    private moving = false;
    private walkT = 0;
    private iframe = 0;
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
    private nextBoss = BALANCE.firstBoss;
    private tribulation = false;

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
    private tier = 0; // bậc luân hồi (0 = chưa phi thăng lần nào)
    private saveT = RUN_SAVE_EVERY;
    private bossSpawns = 0;
    // ---- cốt truyện Độ Kiếp: 0 chưa, 1 Cửu Trọng Thiên Kiếp, 2 đánh Tâm Ma, 3 đã phi thăng ----
    private arc = 0;
    // trận Tâm Ma: đấu trường tròn riêng (tâm, bán kính, đếm giờ rơi hồi máu); null = đang ở bản đồ thường
    private arena: { cx: number; cy: number; r: number; healT: number } | null = null;
    private kiepWave = 0;
    private kiepT = 0;
    private storyPending: StoryId | null = null;
    private storyId: StoryId | null = null;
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
        this.refreshSkillBar();
        this.bindInput();
        if (resume) this.restore(resume);
        else {
            this.showBanner(REALMS[this.realm].name + ' · ' + STAGES[stageOfLevel(this.level)], this.dev ? 'Chế độ dev: chiêu ngẫu nhiên' : 'Diệt yêu thú, thu linh thạch để tu luyện!', this.realmCols[this.realm]);
            this.saveRun(); // Phi Kiếm đánh thường đã có sẵn; chiêu mới chỉ mở khi lên cấp
        }
    }

    // =====================================================================
    // Vòng lặp
    // =====================================================================
    update(rawDt: number) {
        const dt = Math.min(rawDt, 1 / 30);
        if (this.state === 'over') {
            this.fx.update(dt);
            return;
        }
        if (this.pressSkill && this.state !== 'play') this.endPress(); // mở bảng khác thì bỏ khung chi tiết
        if (this.pressSkill && !this.tipNode) {
            this.pressT += dt;
            if (this.pressT >= 0.35) this.showSkillTip(this.pressSkill);
        }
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
        this.aura.setPosition(this.px, this.py);
        this.aura.update(dt, this.realm, this.time);
        this.updateTexts(dt);
        this.updateCamera(dt);
        this.updateGround();
        this.updateCanopyFade(dt);
        this.updateHud(dt);
        this.ambient.setLowHp(this.hp / this.stats.maxHp, dt);
        if (this.arc === 1 && this.state === 'play') this.updateKiep(dt);

        if (this.storyPending && this.state === 'play') {
            const id = this.storyPending;
            this.storyPending = null;
            this.openStory(id);
        }
        if (this.state === 'play') {
            this.saveT -= dt;
            if (this.saveT <= 0) this.saveRun();
        }
        if (this.pendingLevels > 0 && this.state === 'play') {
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
            areaMult: b.areaMult * (1 + 0.03 * r),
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
        const len = Math.sqrt(mx * mx + my * my);
        if (len > 1) { mx /= len; my /= len; }
        this.moving = len > 0.08;
        const ox = this.px, oy = this.py;
        this.px += mx * this.stats.speed * dt;
        this.py += my * this.stats.speed * dt;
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
        if (this.avatar) {
            // hoạt ảnh bước đi 4 hướng; đứng yên = khung 0
            if (this.moving) this.playerDir = Sprites.dirOf(mx, my, this.playerDir);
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
        if (this.iframe > 0 || this.state !== 'play') return;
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
        this.showBanner('ĐỘT PHÁ · ' + R.name.toUpperCase(), R.desc, c);
        Audio.play('breakthrough');
        if (this.realm >= 2) Audio.play('lightning');
        this.flashT = 0.6;
        this.flashColor.set(c.r, c.g, c.b, 255);
        this.levelUpDelay = 1.1;
        this.shake(10);
        const px = this.px, py = this.py;
        this.fx.ring(px, py, 20, 360, c, 0.8, 10);
        this.fx.ring(px, py, 10, 220, WHITE, 0.6, 6);
        this.fx.burst(px, py, c, 40, 380, 4, 1.0);
        this.fx.spr(CIRCLE, px, py + 4, 160, 0.7, { s1: 4, tint: c });
        this.fx.spr(RUNEBURST, px, py + 8, 192, 1.0, { s1: 1.5 });
        this.fx.spr(AURA_UP, px, py + 30, 160, 0.9, { tint: c });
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
        // cảnh giới cuối -> mở màn cốt truyện Độ Kiếp
        if (this.realm >= REALMS.length - 1 && this.arc === 0) this.storyPending = 'dokiep';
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
            this.spawnT = Math.max(B.spawnMin, B.spawnStart - (B.spawnStart - B.spawnMin) * t / B.spawnRamp);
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
        if (t >= this.nextBoss) {
            this.nextBoss += BALANCE.bossEvery;
            if (this.arc === 0 || this.arc === 3) this.spawnBoss(); // đang độ kiếp thì không có Yêu Vương thường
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
            ? def.hp * (1 + t / 900) * (1 + this.bossKills * 0.25)
            : def.hp * (1 + this.bossKills * 0.9) * (1 + t / 600);
        hp *= 1 + TIER_HP * this.tier; // luân hồi: quái dai hơn
        const e: Enemy = {
            id: this.enemyId++, def, node: parts.node, body: parts.body, flash: parts.flash, ring: parts.ring, bar: parts.bar, sprite: parts.sprite, tint,
            x, y, kx: 0, ky: 0, dir: 0, animT: Math.random(),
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

    private spawnBoss() {
        // mỗi cảnh giới có một Yêu Vương riêng, xuất hiện theo nhịp Yêu Vương khi đang ở cảnh giới đó
        const def = REALM_BOSSES[Math.min(this.realm, REALM_BOSSES.length - 1)];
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

    /** chiêu riêng của Huyết Nhãn Ma Vương (gọi Huyết Bức) và Tâm Ma (thiên lôi + gọi yêu thú tinh anh) */
    private bossSpecial(e: Enemy) {
        const t = this.time;
        const heart = e.def.bossKind === 'heart';
        const rage = heart && e.hp < e.maxHp * 0.5; // dưới nửa máu: cuồng hoá
        if (!(e.hitT['_sum'] > 0)) e.hitT['_sum'] = t + 6;
        if (!(e.hitT['_st'] > 0)) e.hitT['_st'] = t + 3;
        if (t >= e.hitT['_sum']) {
            e.hitT['_sum'] = t + (heart ? (rage ? 10 : 14) : 10);
            const n = heart ? 4 : 8;
            const pool = this.currentPool();
            for (let i = 0; i < n; i++) {
                const a = i * TAU / n;
                const def = heart ? this.pickDef(pool) : ENEMIES[1];
                this.spawnEnemy(def, heart, false, e.x + Math.cos(a) * 110, e.y + Math.sin(a) * 110);
            }
            this.fx.ring(e.x, e.y, 20, 160, hex(e.def.c1), 0.5, 6);
            this.floatText(e.x, e.y + e.radius + 40, heart ? 'Tâm Ma phân thân!' : 'Huyết Bức hộ giá!', hex(e.def.c1), 22);
        }
        if (heart && t >= e.hitT['_st']) {
            e.hitT['_st'] = t + (rage ? 2.2 : 3.4);
            const n = rage ? 5 : 3;
            for (let i = 0; i < n; i++) {
                const a = Math.random() * TAU, d = i === 0 ? 0 : 60 + Math.random() * 140;
                this.addStrike(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d, 64, 1.0 + i * 0.12, e.dmg * 1.2, false, HEART_COL);
            }
        }
    }

    /**
     * Lôi kích có báo trước: vòng sáng trên mặt đất lớn dần, hết giờ thì thiên lôi đánh xuống.
     * Người chơi đứng trong vòng thì mất máu; hitEnemies = lôi kiếp cũng đánh cả yêu thú.
     */
    private addStrike(x: number, y: number, r: number, delay: number, dmg: number, hitEnemies: boolean, col: Color) {
        const fx = this.fx;
        fx.add(delay, (gr, k) => {
            gr.fillColor = fx.col(col, 25 + 70 * k);
            gr.circle(x, y, r * k);
            gr.fill();
            gr.lineWidth = 2;
            gr.strokeColor = fx.col(col, 110 + 120 * k);
            gr.circle(x, y, r);
            gr.stroke();
        }, () => {
            if (this.state === 'over') return;
            fx.bolt([x + (Math.random() - 0.5) * 60, y + 520, x + (Math.random() - 0.5) * 40, y + 240, x, y], WHITE, 0.3, 5);
            fx.bolt([x + (Math.random() - 0.5) * 60, y + 520, x, y], col, 0.25, 3);
            fx.flash(x, y + 4, r * 0.8, col, 0.25);
            fx.ring(x, y, 8, r * 1.2, col, 0.35, 5);
            fx.burst(x, y, col, 10, 240, 3, 0.4);
            Audio.play('lightning');
            this.shake(3);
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
        this.showBanner('CỬU TRỌNG THIÊN KIẾP', 'Né vòng sáng trên mặt đất — 9 đạo thiên lôi!', LIGHTNING_COL);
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
        this.kiepT = w >= KIEP_WAVES ? 3.5 : 4.2;
        this.showBanner('ĐẠO THIÊN LÔI THỨ ' + w + ' / ' + KIEP_WAVES, w >= KIEP_WAVES ? 'Đạo cuối cùng — mạnh nhất!' : 'Đạo sau mạnh hơn đạo trước', LIGHTNING_COL);
        const dmg = this.stats.maxHp * (0.08 + 0.012 * w);
        const n = 3 + w * 2;
        // 1 đạo nhắm thẳng vào người, số còn lại rải xung quanh (đạo sau dày hơn, báo trước ngắn hơn)
        for (let i = 0; i < n; i++) {
            const a = Math.random() * TAU, d = i === 0 ? 0 : 50 + Math.random() * 280;
            const delay = Math.max(0.75, 1.3 - w * 0.05) + (i % 3) * 0.35;
            this.addStrike(this.px + Math.cos(a) * d, this.py + Math.sin(a) * d, 58 + w * 3, delay, dmg, true, LIGHTNING_COL);
        }
    }

    /** vào trận Tâm Ma: đấu trường tròn quanh chỗ đứng hiện tại, ẩn bản đồ thường */
    private enterArena() {
        const R = 460;
        this.arena = { cx: this.px, cy: this.py, r: R, healT: 8 };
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

    /** trong đấu trường: người chơi và quái không ra khỏi vòng; cứ mỗi 12 giây rơi một Hồi Nguyên Đan */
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
        A.healT -= dt;
        if (A.healT <= 0 && this.state === 'play') {
            A.healT = 12;
            const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * A.r * 0.6;
            this.spawnPickup('heal', 0, A.cx + Math.cos(a) * d, A.cy + Math.sin(a) * d);
        }
    }

    private spawnFinalBoss() {
        // trong đấu trường: Tâm Ma đứng cách tâm một đoạn; ngoài ra như cũ
        const a = Math.random() * TAU;
        const cx = this.arena ? this.arena.cx : this.px, cy = this.arena ? this.arena.cy : this.py;
        const d = this.arena ? this.arena.r * 0.45 : this.spawnDist() * 0.6;
        const e = this.spawnEnemy(FINAL_BOSS, false, true, cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        if (!e) return;
        this.showBanner('TÂM MA HIỆN HÌNH', FINAL_BOSS.name, HEART_COL);
        Audio.play('boss');
        this.flashT = 0.6;
        this.flashColor.set(HEART_COL.r, HEART_COL.g, HEART_COL.b, 255);
        this.shake(12);
    }

    private storyText(id: StoryId): { title: string; lines: string[]; color: Color; btn: string } {
        const name = this.char.name;
        if (id === 'dokiep') return {
            title: 'ĐỘ KIẾP', color: LIGHTNING_COL, btn: 'Nghênh đón thiên kiếp',
            lines: [
                'Linh khí trong đan điền đã viên mãn. Trời đất bỗng tối sầm, mây kiếp đen kịt cuộn xoáy trên đầu ' + name + '.',
                'Thiên đạo không dung kẻ nghịch thiên. Cửu Trọng Thiên Kiếp sắp giáng xuống: chín đạo thiên lôi, đạo sau mạnh hơn đạo trước.',
                'Hãy né những vòng sáng trên mặt đất. Trụ qua chín đạo lôi kiếp mới có tư cách phi thăng.',
            ],
        };
        if (id === 'tamma') return {
            title: 'TÂM MA HIỆN HÌNH', color: HEART_COL, btn: 'Trảm tâm ma',
            lines: [
                'Đạo thiên lôi thứ chín tan đi. Trong làn khói kiếp, một quỷ tướng khổng lồ cầm song đao chậm rãi bước ra, đôi mắt giống hệt ' + name + '.',
                '"Ta là tham niệm, sân hận và sợ hãi của ngươi suốt con đường tu đạo. Muốn phi thăng ư? Trước hết hãy giết chính mình."',
                'Tâm Ma gọi thiên lôi, bắn ma châu và phân thân. Dưới nửa máu nó sẽ cuồng hoá.',
            ],
        };
        if (id === 'kiemdao') {
            const t = this.kiemTier, nxt = KIEM_DAO_AT[t];
            return {
                title: 'KIẾM ĐẠO · ' + KIEM_DAO_NAMES[t].toUpperCase(), color: hex('#9fd8ff'), btn: 'Tiếp tục tu luyện',
                lines: [
                    'Tầng ' + t + ': ' + KIEM_DAO_DESC[t] + '.',
                    nxt === undefined ? 'Kiếm đạo đã đạt tầng tối đa.' : 'Điểm hiện tại ' + this.kiemDao + ', tầng kế ' + KIEM_DAO_NAMES[t + 1] + ' cần ' + nxt + ' điểm.',
                    'Ván sau: Phi Kiếm thêm +' + Math.round(KIEM_DAO_BEST * 100 * Math.max(t, Save.data.kiemDaoBest)) + '% sát thương từ bonus vĩnh viễn.',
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
        // màn hình dọc: chữ và khung co theo chiều rộng, khung cao thêm nếu nội dung dài
        const P = this.portrait;
        const pw = Math.min(760, w - 40);
        let ph = 440;
        if (P) {
            let need = 150;
            for (const line of st.lines) {
                const tmp = mkLabel(ov, line, 15, rgba(230, 232, 245), 0, 0, { width: pw - 60, anchorY: 1 });
                need += Math.max(24, labelHeight(tmp)) + 12;
                tmp.node.destroy();
            }
            ph = Math.max(360, Math.min(h * 0.9, need));
        }
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 18, 32, 250), st.color, 3);
        mkLabel(ov, st.title, P ? 26 : 40, st.color, 0, ph / 2 - 48, { bold: true, outline: true, width: pw - 40 });
        let y = ph / 2 - 100;
        for (const line of st.lines) {
            const l = mkLabel(ov, line, P ? 15 : 19, rgba(230, 232, 245), 0, y, { width: pw - (P ? 60 : 80), anchorY: 1 });
            y -= Math.max(P ? 24 : 30, labelHeight(l)) + (P ? 12 : 14);
        }
        mkButton(ov, st.btn, 0, -ph / 2 + 46, Math.min(320, pw - 40), 56, '#5a4a20', () => this.closeStory(), P ? 17 : 21);
        if (!P) mkLabel(ov, 'Enter / Space', 14, rgba(150, 150, 170), 0, -ph / 2 + 10); // màn dọc: không có bàn phím nên bỏ gợi ý
        this.panelNode = ov;
        this.saveRun();
    }

    private closeStory() {
        if (this.state !== 'story') return;
        const id = this.storyId;
        this.storyId = null;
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
        const n = Math.min(60, 24 + Math.floor(this.time / 20));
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
                } else if (e.dashCd <= 0 && d < 520) {
                    e.dashCd = BALANCE.bossDashCd;
                    e.dashT = 0.55;
                    e.dashX = dx; e.dashY = dy;
                    this.fx.ring(e.x, e.y, 10, 80, hex('#ff5a3a'), 0.4, 5);
                }
                if (e.shootT <= 0) {
                    e.shootT = BALANCE.bossShootCd;
                    const n = BALANCE.bossOrbs + this.bossKills * 2;
                    const off = Math.random() * TAU;
                    if (e.def.bossKind === 'beast') this.orbRing(e, n, off, 150);
                    else {
                        // huyết châu / ma châu xoắn ốc: 3 vòng lệch góc nối tiếp nhau
                        const rings = e.def.bossKind === 'heart' ? 4 : 3;
                        for (let k = 0; k < rings; k++) {
                            this.fx.add(0.01 + k * 0.22, () => { }, () => {
                                if (e.alive && this.state === 'play') this.orbRing(e, Math.max(8, n - 2), off + k * 0.22, 165);
                            });
                        }
                    }
                }
                if (e.def.bossKind !== 'beast') this.bossSpecial(e);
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
            this.animateEnemy(e, mx, my, dt);
        }
    }

    /** hoạt ảnh quái: 4 hướng nếu có, dải khung (boss) nếu có, không thì lật trái/phải */
    private animateEnemy(e: Enemy, mx: number, my: number, dt: number) {
        e.animT += dt * (e.slowT > 0 ? 0.6 : 1);
        if (e.boss) e.body.setPosition(0, Math.sin(e.animT * 2.5) * 3, 0); // Yêu Vương lơ lửng nhẹ
        if (e.sprite && e.def.sprite) {
            const da = Sprites.dirAnim(e.def.sprite);
            if (da) {
                e.dir = Sprites.dirOf(mx, my, e.dir);
                Sprites.set(e.sprite, da[e.dir][Math.floor(e.animT * WALK_FPS) % 4]);
                return;
            }
            const st = Sprites.strip(e.def.sprite);
            if (st) Sprites.set(e.sprite, st[Math.floor(e.animT * 10) % st.length]);
        }
        if (Math.abs(mx) > 0.05) {
            const right = mx > 0 ? 1 : -1;
            e.body.setScale(e.def.facesLeft ? -right : right, 1, 1);
        }
    }

    private compactEnemies() {
        const arr = this.enemies;
        let j = 0;
        for (let i = 0; i < arr.length; i++) if (arr[i].alive) arr[j++] = arr[i];
        arr.length = j;
    }

    private killEnemy(e: Enemy) {
        this.dexKills[e.def.id] = (this.dexKills[e.def.id] || 0) + 1;
        e.alive = false;
        e.node.active = false;
        this.enemyPool[e.def.id].push({ node: e.node, body: e.body, flash: e.flash, ring: e.ring, bar: e.bar, sprite: e.sprite });
        this.kills++;
        Audio.play('kill');
        this.fx.burst(e.x, e.y, hex(e.def.c1), e.boss ? 40 : 7, e.boss ? 300 : 140, e.boss ? 5 : 3, 0.5);
        if (e.boss || e.elite) {
            this.fx.spr(ROCK, e.x, e.y, e.boss ? 256 : 128, e.boss ? 0.8 : 0.5);
            this.fx.spr(CIRCLE, e.x, e.y, e.boss ? 192 : 96, 0.4, { s1: 2 });
        } else {
            this.fx.spr(SMOKE, e.x, e.y + 4, 64, 0.45, { vy: 25 });
        }

        const xp = e.xp;
        this.spawnPickup(xp >= 20 ? 'xp3' : xp >= 5 ? 'xp2' : 'xp1', xp, e.x, e.y);
        const coin = 1 + Math.floor(this.time / 300);
        if (e.boss && e.def.bossKind === 'heart') {
            // trảm Tâm Ma -> phi thăng
            this.arc = 3;
            Audio.play('bossdie');
            this.fx.ring(e.x, e.y, 20, 600, hex('#ffe9a8'), 1.2, 10);
            this.fx.burst(e.x, e.y, HEART_COL, 60, 400, 5, 1.2);
            this.flashT = 0.6;
            this.flashColor.set(255, 240, 200, 255);
            this.shake(14);
            for (const o of this.enemies) if (o.alive && !o.boss) this.damageEnemy(o, 1e6); // tiên quang quét sạch yêu thú
            this.storyPending = 'phithang';
        } else if (e.boss) {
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

    // ---- GameApi ----
    /** quái nằm trong khung hình (thế giới phóng viewZoom, camera bám người chơi), chừa mép 8px */
    visible(e: Enemy): boolean {
        const z = this.zoom;
        return Math.abs(e.x - this.px) < this.w / 2 / z - 8 && Math.abs(e.y - this.py) < this.h / 2 / z - 8;
    }

    nearestEnemy(x: number, y: number, maxR: number): Enemy | null {
        let best: Enemy | null = null;
        let bd = maxR * maxR;
        for (const e of this.enemies) {
            if (!e.alive || !this.visible(e)) continue;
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
        const list = this.enemiesInRadius(x, y, r).filter(e => this.visible(e));
        if (list.length === 0) return null;
        return list[Math.floor(Math.random() * list.length)];
    }

    damageEnemy(e: Enemy, base: number, kx = 0, ky = 0) {
        if (!e.alive) return;
        let dmg = base * this.stats.dmgMult;
        const crit = Math.random() < this.stats.crit;
        if (crit) dmg *= 2;
        dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2)));
        e.hp -= dmg;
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
    /** hệ số sát thương Phi Kiếm từ Kiếm Đạo (bonus vĩnh viễn + tầng hiện tại + chuỗi trúng) */
    private swordMult(): number {
        let m = 1 + KIEM_DAO_BEST * Save.data.kiemDaoBest;
        if (this.kiemTier >= 1) m *= 1.1;
        if (this.kiemTier >= 3) m *= 1 + Math.min(0.15, 0.03 * this.swordStreak);
        return m;
    }

    private kiemTierOf(pts: number): number {
        let t = 0;
        for (const a of KIEM_DAO_AT) if (pts >= a) t++;
        return t;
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
            this.openStory('kiemdao'); // dừng trận để người chơi đọc rõ tầng mới và lợi ích
        }
    }

    spawnProjectile(s: ProjectileSpec) {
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
        node.angle = s.angle * 180 / Math.PI + (Sprites.ready ? (PROJ_ANGLE[s.kind] || 0) : 0);
        node.setPosition(s.x, s.y);
        this.projectiles.push({
            node, kind: s.kind, x: s.x, y: s.y,
            vx: Math.cos(s.angle) * s.speed, vy: Math.sin(s.angle) * s.speed,
            dmg: s.dmg, pierce: s.kind === 'sword' && this.kiemTier >= 2 ? s.pierce + 1 : s.pierce, life: s.life, radius: s.radius,
            hostile: !!s.hostile, hit: new Set<number>(), alive: true,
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
                        this.damageEnemy(e, sword ? p.dmg * this.swordMult() : p.dmg, p.vx / sp * 110, p.vy / sp * 110);
                        if (sword) {
                            this.swordStreak++;
                            if (!e.alive) this.addKiemDao(1);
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
        const z = this.zoom;
        this.world.setPosition(-this.px * z + (Math.random() - 0.5) * s * 2, -this.py * z + (Math.random() - 0.5) * s * 2);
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
        if (this.codex) {
            if (k === KeyCode.ESCAPE || k === KeyCode.KEY_P) this.closeCodex();
        } else if (this.state === 'story') {
            if (k === KeyCode.ENTER || k === KeyCode.SPACE) this.closeStory();
        } else if (this.state === 'levelup') {
            if (k === KeyCode.DIGIT_1 || k === KeyCode.NUM_1) this.choose(0);
            else if (k === KeyCode.DIGIT_2 || k === KeyCode.NUM_2) this.choose(1);
            else if (k === KeyCode.DIGIT_3 || k === KeyCode.NUM_3) this.choose(2);
            else if (k === KeyCode.DIGIT_4 || k === KeyCode.NUM_4) this.choose(3);
        } else if (k === KeyCode.KEY_M) {
            this.floatText(this.px, this.py + 50, Audio.toggleMusic() ? 'Nhạc: BẬT' : 'Nhạc: TẮT', WHITE, 18);
        } else if (k === KeyCode.KEY_N) {
            this.floatText(this.px, this.py + 50, Audio.toggleSfx() ? 'Âm thanh: BẬT' : 'Âm thanh: TẮT', WHITE, 18);
        } else if (k === KeyCode.ESCAPE || k === KeyCode.KEY_P) {
            this.togglePause();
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
        // màn hình dọc: chữ lớn gấp đôi nên các dòng được xếp cách xa hơn để không đè nhau
        this.realmLabel = mkLabel(this.hud, '', this.portrait ? this.fs(14) : this.fs(22), WHITE, L + (this.portrait ? 28 : 20), this.portrait ? T - 84 : T - 74, { anchorX: 0, outline: true, bold: true });
        this.kiemLabel = mkLabel(this.hud, '', this.portrait ? this.fs(12) : this.fs(16), hex('#9fd8ff'), L + (this.portrait ? 28 : 20), this.portrait ? T - 120 : T - 102, { anchorX: 0, outline: true, bold: true });
        this.kiemLabel.node.active = this.char.id === 'kiem_tu';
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

    /** biểu tượng vẽ bằng Graphics cho chiêu chưa có icon trong atlas (chỉ dùng màn hình dọc) */
    private skillGlyph(parent: Node, id: string, col: Color, r: number, y = 0) {
        const g = mkGfx('Glyph', parent, 0, y);
        const k = r / 32;
        g.fillColor = new Color(col.r, col.g, col.b, 70);
        g.circle(0, 0, r); g.fill();
        g.fillColor = new Color(col.r, col.g, col.b, 255);
        g.strokeColor = new Color(col.r, col.g, col.b, 255);
        g.lineWidth = Math.max(2, 3 * k);
        if (id === 'kiem_ha') { // Kiếm Hà: ba ngọn lửa trên mũi kiếm
            for (const x of [-10, 0, 10]) {
                const hh = (x === 0 ? 22 : 16) * k;
                g.moveTo((x - 6) * k, -4 * k); g.lineTo(x * k, -4 * k + hh); g.lineTo((x + 6) * k, -4 * k); g.close(); g.fill();
            }
            g.rect(-12 * k, -10 * k, 24 * k, 4 * k); g.fill();
        } else if (id === 'huyet_kiem') { // Huyết Kiếm: giọt máu
            g.moveTo(0, 20 * k); g.lineTo(-9 * k, 2 * k); g.lineTo(9 * k, 2 * k); g.close(); g.fill();
            g.circle(0, 3 * k, 9 * k); g.fill();
        } else if (id === 'doan_hon') { // Đoạn Hồn: vòng xoắn linh hồn
            g.arc(0, 0, 12 * k, 0, Math.PI * 1.7, false); g.stroke();
            g.arc(0, 0, 6 * k, Math.PI, Math.PI * 2.7, false); g.stroke();
        } else if (id === 'thoi_khong') { // Thời Không: đồng hồ
            g.circle(0, 0, 15 * k); g.stroke();
            g.moveTo(0, 0); g.lineTo(0, 9 * k); g.stroke();
            g.moveTo(0, 0); g.lineTo(7 * k, -4 * k); g.stroke();
        } else {
            g.circle(0, 0, 8 * k); g.fill();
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
            [(d.kind === 'active' ? 'CHỦ ĐỘNG' : 'BỊ ĐỘNG') + '   ·   Cấp ' + lv + ' / ' + d.maxLevel, 13, hex(d.kind === 'active' ? '#9fd8ff' : '#b9e6a0'), true],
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
                if (this.portrait) this.skillGlyph(n, s.def.id, col, size * 0.36);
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

        setText(this.lvLabel, 'Tu vi · Cấp ' + this.level);
        setText(this.hpLabel, Math.ceil(this.hp) + ' / ' + Math.round(this.stats.maxHp));
        setText(this.realmLabel, REALMS[this.realm].name + ' · ' + STAGES[stageOfLevel(this.level)]);
        const kNext = KIEM_DAO_AT[this.kiemTier];
        const kName = this.kiemTier ? KIEM_DAO_NAMES[this.kiemTier] : 'Chưa lĩnh ngộ';
        setText(this.kiemLabel, kNext === undefined ? 'Kiếm Đạo · ' + kName + ' · tối đa' : 'Kiếm Đạo · ' + kName + ' · ' + this.kiemDao + ' / ' + kNext);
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
            this.tmpC.set(fc.r, fc.g, fc.b, 170 * Math.max(0, this.flashT / 0.6));
            fg.fillColor = this.tmpC;
            fg.rect(-w / 2, -h / 2, w, h);
            fg.fill();
        }
        this.updateCooldowns();
        this.updateJoystickGfx();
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
        const opts: Choice[] = [];
        for (const def of SKILLS) {
            if (def.chars && def.chars.indexOf(this.char.id) < 0) continue;
            const c = this.choiceFromKey('x:' + def.id);
            if (c) opts.push(c);
        }
        // xáo trộn
        for (let i = opts.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = opts[i]; opts[i] = opts[j]; opts[j] = t;
        }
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
        const gap = P ? 8 : 30;
        const cw = P ? Math.floor((w - 24 - (n - 1) * gap) / n) : (n > 3 ? 262 : 290);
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
            mkLabel(ov, 'Cấp ' + this.level + ' · Chọn 1 trong ' + n + (P ? '' : ' (nhấn chuột hoặc phím số)'), P ? 13 : 18, rgba(220, 225, 240), 0, hy2);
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
                    this.skillGlyph(card, c.icon.replace('icon_', ''), col, 30, iy);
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
                mkLabel(card, c.title, 24, WHITE, 0, ch / 2 - 46, { bold: true, outline: true });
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
        this.panelNode = ov;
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
            key: 'repl:' + def.id + ':' + sk.def.id, title: sk.def.name, tag: 'BỊ THAY · Cấp ' + sk.level, desc: 'Thay bằng ' + def.name + '.',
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
    /** cài đặt trong lúc tạm dừng: bật / tắt nhạc và âm thanh */
    private showPauseSettings(ov: Node) {
        const w = this.w, h = this.h;
        const st = mkNode('PauseSettings', ov, 0, 0, w, h);
        const dim = st.addComponent(Graphics);
        dim.fillColor = rgba(5, 8, 15, 200);
        dim.rect(-w / 2, -h / 2, w, h);
        dim.fill();
        st.on(Node.EventType.TOUCH_END, (e: any) => { e.propagationStopped = true; }, this);
        const pw = Math.min(460, w - 40), ph = 280;
        panel(mkGfx('Panel', st), -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 24, 38, 250), hex('#ffd76a'), 3);
        mkLabel(st, 'CÀI ĐẶT', 30, hex('#ffd76a'), 0, ph / 2 - 44, { bold: true, outline: true });
        const mus = mkButton(st, '', 0, 30, 300, 50, '#2a3448', () => {
            Audio.toggleMusic();
            setText(mus.getComponentInChildren(Label)!, 'Nhạc: ' + (Save.data.musicOn ? 'Bật' : 'Tắt'));
        }, 20);
        setText(mus.getComponentInChildren(Label)!, 'Nhạc: ' + (Save.data.musicOn ? 'Bật' : 'Tắt'));
        const sfx = mkButton(st, '', 0, -36, 300, 50, '#2a3448', () => {
            Audio.toggleSfx();
            setText(sfx.getComponentInChildren(Label)!, 'Âm thanh: ' + (Save.data.sfxOn ? 'Bật' : 'Tắt'));
        }, 20);
        setText(sfx.getComponentInChildren(Label)!, 'Âm thanh: ' + (Save.data.sfxOn ? 'Bật' : 'Tắt'));
        mkButton(st, 'Đóng', 0, -ph / 2 + 40, 160, 46, '#3a4466', () => st.destroy(), 18);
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
            const info = REALMS[this.realm].name + ' · ' + STAGES[stageOfLevel(this.level)] + '   |   ' + fmtTime(this.time) + '   |   Diệt ' + this.kills;
            mkLabel(ov, info, P ? 15 : 20, WHITE, 0, 95, { width: tw });
            mkButton(ov, 'Tiếp tục tu luyện', 0, 30, pw, 54, '#2f6b4a', () => this.togglePause(), P ? 18 : 22);
            mkButton(ov, 'Kết thúc ván (nhận vàng)', 0, -110, pw, 54, '#7a2f2f', () => {
                if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
                this.state = 'play';
                this.finish('quit');
            }, P ? 16 : 20);
            mkButton(ov, 'Cài đặt', 0, -34, pw, 54, '#2a3448', () => this.showPauseSettings(ov), P ? 16 : 20);
            mkLabel(ov, P ? 'Chạm "Tiếp tục" để quay lại' : 'P / ESC: tiếp tục   ·   M: bật/tắt nhạc   ·   N: bật/tắt âm thanh', P ? 12 : 16, rgba(170, 180, 200), 0, -186, { width: tw });
            mkLabel(ov, 'Ván tự động lưu: đóng trình duyệt, mở lại vẫn tu luyện tiếp được.', P ? 12 : 15, rgba(140, 200, 160), 0, -214, { width: tw });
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
        if (this.state === 'over' || this.dev) return;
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
            v: 1, char: this.char.id, seed: this.seed, weekly: this.weekly, kiemDao: this.kiemDao,
            time: this.time, px: r(this.px), py: r(this.py), hp: r(this.hp),
            level: this.level, xp: this.xp, xpNeed: this.xpNeed, realm: this.realm,
            kills: this.kills, bossKills: this.bossKills, bossSpawns: this.bossSpawns, goldRun: this.goldRun,
            pendingLevels: this.pendingLevels, bonusHp: this.bonusHp,
            spawnT: this.spawnT, nextElite: this.nextElite, nextTide: this.nextTide, nextBoss: this.nextBoss, tribulation: this.tribulation,
            arc: this.arc, kiepWave: this.kiepWave, kiepT: this.kiepT,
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
        this.kills = num(d.kills, 0);
        this.bossKills = num(d.bossKills, 0);
        this.bossSpawns = num(d.bossSpawns, this.bossKills);
        this.goldRun = num(d.goldRun, 0);
        this.pendingLevels = num(d.pendingLevels, 0);
        this.bonusHp = num(d.bonusHp, 0);
        this.spawnT = num(d.spawnT, 0.5);
        this.nextElite = num(d.nextElite, BALANCE.eliteEvery);
        this.nextTide = num(d.nextTide, BALANCE.tideEvery);
        this.nextBoss = num(d.nextBoss, BALANCE.firstBoss);
        this.tribulation = !!d.tribulation;
        this.arc = num(d.arc, 0);
        this.kiepWave = num(d.kiepWave, 0);
        this.kiepT = num(d.kiepT, 3);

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
        if (this.kiemTier > (sd.kiemDaoBest || 0)) sd.kiemDaoBest = this.kiemTier;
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
            ['Cảnh giới đạt được', REALMS[this.realm].name + ' · ' + STAGES[stageOfLevel(this.level)] + ' (cấp ' + this.level + ')'],
            ['Yêu thú đã diệt', '' + this.kills],
            ['Vàng nhặt được', '+' + this.goldRun],
            ['Thưởng thời gian', '+' + timeGold],
            ['Thưởng diệt yêu', '+' + killGold],
            ['Thưởng cảnh giới', '+' + realmGold],
            ['Thưởng trảm yêu vương', '+' + bossGold],
        ];
        if (ascend) rows.push(['Thưởng phi thăng', '+' + ascendGold]);
        if (this.tier > 0) rows.push(['Thưởng luân hồi bậc ' + this.tier, '+' + tierGold]);
        if (this.weekly) rows.push(['Thử thách tuần' + (weeklyRecord ? ' · kỷ lục mới' : ''), 'kỷ lục ' + fmtTime(sd.weekly.time)]);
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
