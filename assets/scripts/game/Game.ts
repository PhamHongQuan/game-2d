import { Node, Graphics, Color, Label, Sprite, tween, input, Input, KeyCode, game as ccGame, Game as CCGame } from 'cc';
import { mkNode, mkGfx, hex, rgba, WHITE, PAL } from '../core/UI';
import { Save, tierOf, weekIndex, weekSeed, ASCEND_BONUS } from '../core/Save';
import { SpatialGrid } from '../core/SpatialGrid';
import { REALMS, STAGES, LEVELS_PER_REALM, realmOfLevel, stageOfLevel, xpForLevel, realmPower, auraStyleOf } from '../data/Realms';
import type { AuraStyle } from '../data/Realms';
import type { Realm } from '../data/Realms';
import type { Character, CharHost, StoryPreview } from './characters/Character';
import { REALM_BOSSES } from '../data/Enemies';
import { BALANCE, TONG_MON } from '../data/Balance';
import { Art, makePalette } from './Art';
import { Fx, Perf } from './Fx';
import { Aura } from './Aura';
import { Sprites } from './Sprites';
import { THUNDER, NO_LUA, NO_LUA_LON, NO_BANG, PHEP_BANG, NO_VANG, PHEP_THANH, KIM_QUANG, NO_SAO, LONG_LOI, HO_TRAO, TUOC_HOA, TUOC_NO, LAN_NO, HUYEN_VU, boltSprites } from './SkillBase';
import { Ambient } from './Ambient';
import { Audio } from '../core/Audio';
import { realmSfx } from './Breakthrough';
import { Obstacles } from './Obstacles';
import { Avatar } from './Avatar';
import { setWorldSeed, inDeepWater } from './World';
import { SKILLS, Skill, getSkillDef, rollDamage } from './Skills';
import type { Enemy, Projectile, ProjectileSpec, PlayerStats, GameApi } from './Types';
import { CodexScreen } from '../ui/CodexScreen';
import { TAU, PLAYER_R, PLAYER_FOOT, MAX_ACTIVE, MAX_PASSIVE, Pickup, FloatText, EnemyParts, SMOKE, ROCK, WALK_FPS, CRIT_TINT, CRIT_TEXT, HIT_TINT, NORMAL_TINT, PICKUP_SIZE, PROJ_SIZE, PROJ_ANGLE, Choice, State, StoryId, RUN_SAVE_EVERY, REACH, ASCEND_COL, CIRCLE, SPARK, DMG_TEXT_GAP } from './GameShared';
import { BossMethods } from './GameBoss';
import { DeathMethods } from './GameDeath';
import { WorldMethods } from './GameWorld';
import { HudMethods } from './GameHud';
import { CardMethods } from './GameCards';
import { SaveMethods } from './GameSave';
import { FlowMethods } from './GameFlow';
import { EnemyMethods } from './GameEnemy';
import { CoopMethods } from './GameCoop';
import type { CoopState } from './GameCoop';
import { Net } from '../core/Net';
import { beastOf } from '../data/Beasts';
import type { BeastDef } from '../data/Beasts';
import { beastView } from './BeastView';
import type { BeastView } from './BeastView';

export type { StoryId } from './GameShared';

// Game: các nhóm method tách sang Game*.ts, khai báo kiểu trong từng file, gộp vào prototype ở cuối file

export type ExitAction = 'menu' | 'retry';

export class Game implements GameApi, CharHost {
    // ---- GameApi ----
    time = 0;
    /** thời gian trong game của mốc Thiên Bảng kế tiếp; 0 để ván chơi tiếp gửi ngay */
    cpNext = 0;
    px = 0;
    py = 0;
    stats: PlayerStats = null!;
    fx: Fx;
    projLayer: Node;
    underLayer: Node;

    root: Node;
    // field để public vì các file Game*.ts và lớp Character cùng đọc/ghi
    w: number;
    h: number;
    char: Character;
    onExit: (a: ExitAction) => void;

    world: Node;
    groundG: Graphics;
    auraLayer: Node;
    pickupLayer: Node;
    enemyLayer: Node;
    playerLayer: Node;
    textLayer: Node;
    touchNode: Node;
    hud: Node;
    overlay: Node;

    state: State = 'play';
    aura: Aura;
    playerNode: Node;
    playerBody: Node;
    curBiome = -1;
    /** hình nhân vật + ngoại hình theo cảnh giới (y phục, viền linh quang, lơ lửng, kiếm sau lưng) */
    avatar: Avatar | null = null;
    playerSprite: Sprite | null = null;
    hurtNode: Node;
    facing = 1;
    playerDir = 0;
    dirHoldT = 0; // giữ hướng đi một nhịp ngắn, tránh quay đầu liên tục khi input đổi trục
    /** hướng phóng kiếm gần nhất: chỉ dùng khi đứng yên, tránh quay đầu khi đang chạy ngang */
    aimDir = 0;
    aimT = 0; // khoá hướng ngắm; hết khoá mới đổi sang hướng ngược lại
    moving = false;
    walkT = 0;
    iframe = 0;
    pullE: Enemy | null = null; pullT = 0; // Tử Khí Hấp Hồn: bị hút về phía Yêu Vương
    hurtT = 0;

    hp = 0;
    level = 1;
    xp = 0;
    xpNeed = 10;
    realm = 0;
    kills = 0;
    bossKills = 0;
    goldRun = 0;
    /** nguồn sát thương đang chạy: id kỹ năng, 'ult', rỗng = hiệu ứng khác */
    dmgSrc = '';
    /** tổng sát thương theo nguồn trong ván, cho bảng thống kê cuối ván */
    dmgBy: { [src: string]: number } = {};
    pendingLevels = 0;
    bonusHp = 0;
    levelUpDelay = 0;

    actives: Skill[] = [];
    passives: Skill[] = [];

    enemies: Enemy[] = [];
    enemyPool: { [id: string]: EnemyParts[] } = {};
    enemyId = 1;
    grid = new SpatialGrid<Enemy>(80);
    scratch: Enemy[] = [];

    projectiles: Projectile[] = [];
    projPool: { [kind: string]: Node[] } = {};
    pickups: Pickup[] = [];
    pickupPool: { [kind: string]: Node[] } = {};
    texts: FloatText[] = [];
    textPool: FloatText[] = [];

    spawnT = 0.5;
    nextElite = BALANCE.eliteEvery;
    nextTide = BALANCE.tideEvery;
    nextBoss = 0;
    tribulation = false;
    /** đã lên Độ Kiếp, chờ hạ Lôi Hống Ma Tôn để mở Cửu Trọng Thiên Kiếp */
    kiepPending = false;

    keys: { [code: number]: boolean } = {};
    joyActive = false;
    /** id ngón đang giữ joystick */
    joyId = -1;
    joyOX = 0;
    joyOY = 0;
    joyX = 0;
    joyY = 0;

    shakeAmt = 0;
    /** khựng hình khi đánh mạnh: thời gian còn lại, và mốc sớm nhất được khựng lại vì chí mạng */
    hitStopT = 0;
    critStopAt = 0;
    camX = NaN;
    camY = NaN;
    sparkT = 0;
    gcx = 1e9;
    gcy = 1e9;

    // HUD
    hudG: Graphics = null!;
    flashG: Graphics = null!;
    joyG: Graphics = null!;
    lvLabel: Label = null!;
    hpLabel: Label = null!;
    realmLabel: Label = null!;
    /** tầng cảnh giới "Sơ Kỳ → Đại Viên Mãn", cỡ nhỏ đứng cạnh tên cảnh giới */
    stageLabel: Label = null!;
    /** huy hiệu cảnh giới: khung tối + 5 chấm tầng, thay cho dòng chữ trần đè lên nền bản đồ */
    realmBox = { x: 0, y: 0, w: 0, h: 0, pad: 0, pipR: 0, pipStep: 0, nameX: 0 };
    realmNameW = 0; realmNameS = '';
    stageNameW = 0; stageNameS = '';
    /** cột phải: chip đếm diệt yêu / vàng */
    infoBox = { right: 0, killY: 0, goldY: 0, h: 0, pad: 0 };
    killW = 0; killStr = '';
    goldW = 0; goldStr = '';
    timeLabel: Label = null!;
    killLabel: Label = null!;
    goldLabel: Label = null!;
    bannerLabel: Label = null!;
    bannerSub: Label = null!;
    bannerT = 0;
    bannerColor = new Color(255, 220, 120, 255);
    flashT = 0;
    flashColor = new Color(255, 255, 255, 255);
    skillBar: Node = null!;
    /** nút Đồ Giám trên HUD: ẩn khi đang tạm dừng */
    /** bảng chỉ số đang mở trên HUD, null là đang thu gọn */
    statHud: Node | null = null;
    statChip: Node | null = null;
    statKey = '';
    statT = 0;
    codexBtn: Node = null!;
    panelNode: Node | null = null;
    choices: Choice[] = [];
    startPick = false; // đang chọn chiêu khởi đầu (1 trong 2)
    swapMode = false; // đang chọn chiêu bị thay (sau khi chọn "đổi chiêu")
    mainChoices: Choice[] | null = null; // danh sách lên cấp gốc, để quay lại từ bảng đổi chiêu

    realmCols: Color[] = [];
    /** hệ cảnh giới của nhân vật đang chơi: cả 3 hệ đều 9 bậc chuẩn */
    realms: Realm[] = REALMS;
    auraStyle: AuraStyle = 'kiem';
    tmpC = new Color();

    // ---- lưu ván ----
    seed = 0;
    weekly = false; // đang chơi thử thách tuần
    coop: CoopState | null = null; // Đấu Đội, xem GameCoop.ts
    coopDowned = false; // Đấu Đội: đang ngã chờ đồng đội cứu
    /** chế độ dev: bắt đầu ở cấp này, chiêu ngẫu nhiên; không ghi kỷ lục, vàng, ván lưu */
    dev = false;
    /** mạng phụ (Hồi Sinh Đan) mua bằng vàng trước khi vào trận, tối đa 1 mỗi ván */
    extraLife = 0;
    lifeL: Label = null!;
    /** linh thú nhân vật mang vào ván, cố định suốt ván */
    beast: BeastDef | null = null;
    /** linh thú bay theo người trong trận: node nằm sau người, hình null tới khi dải khung nạp xong */
    petNode: Node = null!;
    pet: BeastView | null = null;
    petX = 0; petY = 0; petT = 0; petFace = 1;
    /** đòn đánh thường của linh thú: hồi chiêu, thời gian còn chồm tới */
    petCd = 0; petLunge = 0;
    /** linh thú cận chiến đang lao tới con này, hết giờ thì đánh luôn tại chỗ */
    petDash: Enemy | null = null; petDashT = 0;
    tier = 0; // bậc luân hồi riêng của nhân vật đang chơi (0 = chưa phi thăng lần nào)
    saveT = RUN_SAVE_EVERY;
    /** đo FPS để tự bật chế độ máy yếu */
    perfT = 0;
    perfN = 0;
    /** bảng chỉ số góc phải màn chơi: nhãn giá trị từng dòng, đếm giờ cập nhật thưa */
    /** đếm ngược trước khi chơi tiếp sau tạm dừng, lên cấp, thông báo */
    resumeT = 0;
    resumeL: Label | null = null;
    bossSpawns = 0;
    /** hàng đợi cảnh giới Yêu Vương sẽ xuất hiện: mỗi cảnh giới một con, ra ở cấp Đại Viên Mãn */
    bossQueue: number[] = [];
    /** cảnh giới cao nhất đã đưa Yêu Vương vào hàng đợi, chặn đưa trùng */
    bossRealmDone = -1;
    // ---- cốt truyện Độ Kiếp: 0 chưa, 1 Cửu Trọng Thiên Kiếp, 2 đánh Tâm Ma, 3 đã phi thăng ----
    arc = 0;
    // trận Tâm Ma: đấu trường tròn riêng (tâm, bán kính, đếm giờ rơi hồi máu); null = đang ở bản đồ thường
    arena: { cx: number; cy: number; r: number } | null = null;
    /** Ma Vực của Tâm Ma: bóng tối ép từ mép đấu trường vào, đứng ngoài vòng sáng là mất máu */
    domain: { t: number; life: number; dmg: number; hurtT: number } | null = null;
    /** Tâm Ma hấp hối -> nổ tan -> tiên quang giáng xuống, xong mới hiện bảng Phi Thăng */
    dying: {
        t: number; e: Enemy; popT: number; rayT: number; waveT: number; boom: boolean; beam: boolean; titled: boolean;
        bx: number; by: number; lx: number; ly: number; g: Graphics; motes: number[]; title: Label[];
    } | null = null;
    bossBarL: Label | null = null;
    kiepWave = 0;
    kiepT = 0;
    pvx = 0; pvy = 0; // vận tốc người chơi (px/giây)
    storyPending: StoryId | null = null;
    storyId: StoryId | null = null;
    storyPrev: StoryPreview | null = null; // khung hoạt ảnh xem trước trong bảng thông báo của nhân vật
    // ---- vòng hồi chiêu trên thanh kỹ năng ----
    cdSlots: { g: Graphics; s: Skill; size: number }[] = [];
    /** nhấn giữ ô chiêu để xem chi tiết: chiêu đang giữ, thời gian đã giữ, khung chi tiết đang hiện */
    pressSkill: Skill | null = null;
    pressT = 0;
    tipNode: Node | null = null;
    unloadFn: (() => void) | null = null;
    /** Đồ Giám mở trong lúc tạm dừng */
    codex: CodexScreen | null = null;
    codexFromPlay = false; // Đồ Giám mở từ lúc đang chơi: đóng lại thì về gameplay, không về pause
    /** màn hình dọc (điện thoại): HUD, thanh kỹ năng và thẻ công pháp xếp lại */
    portrait = false;
    /** phóng camera: màn hình dọc (điện thoại) thu nhỏ còn 0.6 lần để nhìn được xa hơn */
    get zoom(): number { return BALANCE.viewZoom * (this.portrait ? 0.6 : 1); }

    /** cỡ chữ: màn hình dọc đã đặt kích thước logic = pixel thật (xem GameRoot), nên không cần nhân thêm */
    fs(base: number): number { return base; }
    /** Yêu Quái Đồ Giám trong ván: đã gặp và số lần diệt, gộp vào Save khi kết thúc */
    dexSeen = new Set<string>();
    dexKills: { [id: string]: number } = {};
    // ---- nền bản đồ ----
    groundTiles: Sprite[] = [];
    decorTiles: Sprite[] = [];
    groundLayer: Node | null = null;
    decorLayer: Node | null = null;
    frontLayer: Node;
    frontTiles: Sprite[] = [];
    frontInfo: { foot: number; size: number; a: number }[] = [];
    fadeCol = new Color(255, 255, 255, 255);
    detailLayer: Node | null = null;
    detailTiles: Sprite[] = [];
    obstacles = new Obstacles();
    ambient: Ambient;

    /** resume: dữ liệu ván đã lưu (Save.loadRun) để chơi tiếp đúng chỗ cũ */
    constructor(parent: Node, w: number, h: number, char: Character, onExit: (a: ExitAction) => void, resume?: any, weekly = false, devLevel = 0, devStory = '', coop = false) {
        this.w = w;
        this.h = h;
        this.portrait = h > w;
        this.char = char;
        char.attach(this);
        this.onExit = onExit;
        this.tier = tierOf(char.id);
        this.beast = beastOf(char.id);
        this.weekly = weekly || !!(resume && resume.weekly);
        this.realms = char.realms;
        this.auraStyle = auraStyleOf(char.id);
        for (const r of this.realms) this.realmCols.push(hex(r.c1));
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
        // linh thú: con đầu tiên của lớp aura, dựng trước aura nên nằm sau cả aura lẫn người
        this.petNode = mkNode('Pet', this.auraLayer);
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

        this.aura = new Aura(this.auraLayer, char.realms, this.auraStyle);
        this.fx.ground.parent = this.auraLayer; // hiệu ứng nằm trên mặt đất (trận đột phá dưới chân): dưới nhân vật
        if (this.beast) Sprites.loadBeasts(['beast_' + this.beast.id]);
        this.playerNode = mkNode('Player', this.playerLayer);
        this.aura.front.parent = this.playerLayer; // mây kiếp, sét, nửa trước vòng lửa: thêm SAU nhân vật để đè lên
        this.avatar = Avatar.create(this.playerNode, char.id, char.weapon, char.realms);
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
            this.realm = realmOfLevel(devLevel, this.realms);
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
        this.char.buildUltButton();
        this.refreshSkillBar();
        this.bindInput();
        if (coop) this.coopBegin();
        if (resume) this.restore(resume);
        else {
            if (this.dev) {
                this.devWarmup();
                this.bossQueue.push(this.realm); // dev vào thẳng cảnh giới cao: cho Yêu Vương của cảnh giới đó
                this.bossRealmDone = this.realm;
            } else {
                this.nextBoss = 0; // Yêu Vương đầu tiên chờ mốc Đại Viên Mãn Luyện Khí
            }
            this.showBanner(this.realms[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)], this.dev ? 'Chế độ dev: bất tử, chiêu ngẫu nhiên' : 'Diệt yêu, nhặt linh thạch để lên cấp', this.realmCols[this.realm]);
            this.saveRun(); // Phi Kiếm đánh thường đã có sẵn; chiêu mới chỉ mở khi lên cấp
            // bảng Hồi Sinh Đan dừng vòng lặp trước khung hình đầu: dựng sẵn camera và bản đồ để sau bảng không phải nền trơn
            this.updateCamera(0);
            this.updateGround();
            if (!this.dev) this.openLifeOffer();
        }
    }

    /**
     * Chế độ dev: đặt đồng hồ trận về thời điểm người chơi thật thường đạt tới cấp này
     * (Độ Kiếp Đại Viên Mãn ~ 19 phút, ngay trước thiên kiếp), để máu quái, nhịp sinh quái và loại quái giống thật;
     * rồi rải sẵn một bầy quái quanh màn hình như đang giữa trận, không phải chờ quái ra từng con.
     */
    devWarmup() {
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

    // =====================================================================
    // Vòng lặp
    // =====================================================================
    update(rawDt: number) {
        // máy yếu chạy khoảng 20-30 FPS: nới trần dt để game không bị chậm như quay chậm
        const realDt = Math.min(rawDt, Perf.low ? 1 / 24 : 1 / 30);
        // cảnh Tâm Ma chết: khựng hình rồi quay chậm (thế giới và hiệu ứng chạy chậm, cảnh quay vẫn theo giờ thật)
        let dt = this.dying ? realDt * this.deathTimeScale(this.dying.t) : this.char.casting ? realDt * this.char.ultTimeScale() : realDt;
        if (this.hitStopT > 0) { this.hitStopT -= realDt; dt *= 0.08; }
        if (this.state === 'over') {
            this.fx.update(dt);
            return;
        }
        if (this.pressSkill && this.state !== 'play') this.endPress(); // mở bảng khác thì bỏ khung chi tiết
        if (this.pressSkill && !this.tipNode) {
            this.pressT += dt;
            if (this.pressT >= 0.35) this.showSkillTip(this.pressSkill);
        }
        if (this.storyPrev) this.storyPrev.update(realDt);
        if (this.coop) this.coopTick(realDt);
        // Đấu Đội: tạm nghỉ chỉ mở bảng, trận vẫn chạy cho cả đội
        if (this.state !== 'play' && !(this.coop && this.state === 'pause')) {
            // Đấu Đội: một người mở bảng không làm trận của người khác đứng lại
            if (this.coop && this.coop.host) this.coopWorld(realDt);
            return;
        }
        if (this.resumeT > 0) {
            this.updateResume(realDt);
            if (this.coop && this.coop.host) this.coopWorld(realDt); // nhịp đứng hình sau khi đóng bảng chỉ của riêng máy này
            return;
        }

        this.time += dt;
        if (this.time >= this.cpNext && !this.dev) {
            this.cpNext = this.time + 30;
            if (!this.coop) Net.checkpoint(this.time, this.kills);
            Net.setStatus(this.char.id, this.realm, true);
        }
        this.checkPerf(rawDt);
        if (!this.coopDowned) this.updatePlayer(dt);
        this.updatePet(dt);
        this.rebuildGrid();
        if (this.coop && !this.coop.host) this.coopMirror(dt);
        else {
            this.updateSpawner(dt);
            this.updateEnemies(dt);
        }
        if (this.arena) this.updateArena(dt);
        if (!this.coopDowned) for (const s of this.actives) {
            this.dmgSrc = s.def.id;
            s.update(dt, this);
        }
        this.dmgSrc = '';
        this.updateProjectiles(dt);
        this.updatePickups(dt);
        this.compactEnemies();
        this.fx.update(dt);
        // Tuyệt Kỹ: nhân vật bay lên và phóng to -> aura bay và phóng to theo (bóng dưới đất vẫn ở lại)
        const casting = this.char.casting;
        const big = this.playerNode.scale.x;
        this.aura.setPosition(this.px, this.py + 20 * (big - 1) + (casting && this.avatar ? this.avatar.lift * big : 0));
        this.aura.setScale(big);
        this.aura.update(dt, this.realm, this.time);
        this.updateTexts(dt);
        this.updateCamera(dt);
        this.updateGround();
        this.updateCanopyFade(dt);
        this.updateHud(dt);
        this.char.update(dt);
        this.drawBossBar();
        // Đấu Đội ngã chờ cứu: không bật viền đỏ máu thấp, viền 96 lớp đập liên tục rất nặng mà lại kéo dài
        this.ambient.setLowHp(this.coopDowned ? 1 : this.hp / this.stats.maxHp, dt);
        this.ambient.updateMotes(dt, this.camX, this.camY, this.zoom);
        if (this.arc === 1 && this.state === 'play') this.updateKiep(dt);
        if (this.dying) this.updateDeath(realDt);
        if (this.char.casting && this.state === 'play') {
            this.dmgSrc = 'ult';
            this.char.updateUlt(realDt);
            this.dmgSrc = '';
        }

        if (this.storyPending && this.state === 'play' && !this.char.casting) {
            const id = this.storyPending;
            this.storyPending = null;
            this.openStory(id);
        }
        if (this.state === 'play') {
            this.saveT -= dt;
            if (this.saveT <= 0) this.saveRun();
        }
        if (this.pendingLevels > 0 && this.state === 'play' && !this.dying && !this.char.casting) {
            this.levelUpDelay -= dt;
            if (this.levelUpDelay <= 0) this.openLevelUp();
        }
    }

    /**
     * Mỗi 3 giây chơi: FPS dưới 40 thì bật chế độ máy yếu, bớt hiệu ứng.
     * Màn tần số quét cao mà máy không theo kịp thì khoá nửa tần số quét, ví dụ 144 Hz còn 72, để khung hình đều thay vì giật.
     */
    checkPerf(rawDt: number) {
        if (rawDt > 0.25) return; // khựng do chuyển tab, không tính
        this.perfT += rawDt;
        this.perfN++;
        if (this.perfT < 3) return;
        const fps = this.perfN / this.perfT, hz = Perf.hz;
        if (fps < 40) Perf.low = true;
        if (Number(ccGame.frameRate) > hz && hz > 75 && fps < hz * 0.85) ccGame.frameRate = Math.max(60, Math.round(hz / 2));
        this.perfT = 0;
        this.perfN = 0;
    }

    destroy() {
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
        ccGame.off(CCGame.EVENT_HIDE, this.onHide, this);
        if (this.unloadFn && typeof window !== 'undefined') window.removeEventListener('beforeunload', this.unloadFn);
        this.unloadFn = null;
        for (const s of this.actives) s.destroy();
        if (this.coop) this.coopEnd();
        if (this.root.isValid) this.root.destroy();
    }

    // =====================================================================
    // Nhân vật & chỉ số
    // =====================================================================
    recalcStats() {
        const b = this.char.base;
        const r = realmPower(this.realm, this.realms);
        // luân hồi: chỉ nhân vật đã phi thăng được cộng máu và sát thương
        const asc = 1 + ASCEND_BONUS * this.tier;
        const s: PlayerStats = {
            maxHp: (b.maxHp + this.bonusHp) * (1 + BALANCE.realmHp * r) * asc,
            speed: b.speed * (1 + 0.02 * r),
            armor: b.armor + Math.floor(r / 2),
            dmgMult: b.dmgMult * (1 + BALANCE.realmDmg * r) * asc,
            cdMult: b.cdMult,
            areaMult: b.areaMult * (1 + 0.03 * r),
            xpMult: b.xpMult,
            regen: b.regen + 0.12 * r,
            pickup: b.pickup,
            crit: b.crit + 0.01 * r,
            projBonus: 0,
        };
        this.char.modifyStats(s);
        for (const t of TONG_MON) { const lv = Save.data.tongMon[t.id] || 0; if (lv && t.apply) t.apply(s, lv); }
        if (this.beast) this.beast.apply(s);
        for (const p of this.passives) if (p.def.apply) p.def.apply(s, p.level);
        s.cdMult = Math.max(0.35, s.cdMult);
        const old = this.stats ? this.stats.maxHp : 0;
        this.stats = s;
        if (old > 0 && s.maxHp > old && !this.coopDowned) this.hp += s.maxHp - old;
        this.hp = Math.min(this.hp, s.maxHp);
    }

    findSkill(id: string): Skill | null {
        for (const s of this.actives) if (s.def.id === id) return s;
        for (const s of this.passives) if (s.def.id === id) return s;
        return null;
    }

    addSkill(id: string) {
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
    devRandomSkills() {
        const pool = SKILLS.filter(d => d.id !== this.char.startSkills[0] && (!d.chars || d.chars.indexOf(this.char.id) >= 0));
        const shuffled = pool.slice().sort(() => Math.random() - 0.5);
        const act = shuffled.filter(d => d.kind === 'active' && d.make).slice(0, 2 + Math.floor(Math.random() * (MAX_ACTIVE - 1)));
        const pas = shuffled.filter(d => d.kind === 'passive').slice(0, 1 + Math.floor(Math.random() * MAX_PASSIVE));
        for (const d of act) { this.addSkill(d.id); this.randLevel(this.actives[this.actives.length - 1]); }
        for (const d of pas) { this.addSkill(d.id); this.randLevel(this.passives[this.passives.length - 1]); }
    }

    randLevel(s: Skill) {
        const n = 1 + Math.floor(Math.random() * s.def.maxLevel);
        for (let i = 1; i < n; i++) this.levelSkill(s);
    }

    levelSkill(s: Skill) {
        s.level = Math.min(s.def.maxLevel, s.level + 1);
        if (s.def.kind === 'passive') this.recalcStats();
    }

    /** linh thú bay theo sau lưng người, lơ lửng trên bóng của nó; nằm dưới aura nên luôn sau aura và người */
    updatePet(dt: number) {
        const B = this.beast;
        if (!B) return;
        const S = 80, tx = this.px - 46 * this.facing, ty = this.py - PLAYER_FOOT + 6;
        if (!this.pet) {
            // vào thẳng trận từ ván đã lưu thì dải có thể chưa nạp xong: chờ tới khi có
            if (!Sprites.strip('beast_' + B.id)) return;
            this.pet = beastView(this.petNode, B, S);
            if (!this.pet) return;
            const sh = mkGfx('Shadow', this.petNode);
            sh.fillColor = rgba(0, 0, 0, 70);
            sh.ellipse(0, 0, S * 0.28, S * 0.08); sh.fill();
            sh.node.setSiblingIndex(0);
            this.petX = tx; this.petY = ty;
        }
        const ox = this.petX, oy = this.petY, k = 1 - Math.exp(-3.5 * dt), D = this.petDash;
        if (D) {
            // lao thẳng tới sát cạnh mục tiêu rồi cắn
            const gx = D.x - this.petFace * D.radius * 0.8, gy = D.y - 24;
            const dx = gx - ox, dy = gy - oy, d = Math.hypot(dx, dy), st = 1100 * dt;
            if (d <= st || !D.alive || (this.petDashT -= dt) <= 0) { if (d <= st) { this.petX = gx; this.petY = gy; } this.petDash = null; this.petStrike(D); }
            else { this.petX += dx / d * st; this.petY += dy / d * st; }
        }
        // xa quá như lúc dịch chuyển, vào đấu trường thì nhảy theo luôn
        else if (Math.abs(tx - ox) + Math.abs(ty - oy) > 600) { this.petX = tx; this.petY = ty; }
        else { this.petX += (tx - ox) * k; this.petY += (ty - oy) * k; }
        const vx = (this.petX - ox) / Math.max(dt, 1e-4), sp = Math.hypot(this.petX - ox, this.petY - oy) / Math.max(dt, 1e-4);
        // đang bay thì quay theo hướng bay, đứng yên thì nhìn về phía người
        this.petLunge = Math.max(0, this.petLunge - dt);
        // đang đánh thì giữ hướng nhìn về mục tiêu
        if (this.petLunge <= 0 && !this.petDash) {
            if (sp > 25) { if (Math.abs(vx) > 15) this.petFace = vx > 0 ? 1 : -1; }
            else if (Math.abs(this.px - this.petX) > 8) this.petFace = this.px > this.petX ? 1 : -1;
        }
        this.petT += dt * (sp > 25 ? 1 : 0.5);
        if (this.pet.walk) this.pet.walk(this.petT);
        this.petNode.setPosition(this.petX, this.petY);
        const lu = Math.sin(Math.PI * this.petLunge / 0.2) * 14;
        this.pet.node.setPosition(lu * this.petFace, S * 0.4 + Math.sin(this.time * 2.2) * 4);
        this.pet.node.setScale(this.petFace, 1, 1);
        this.petAttack(dt);
    }

    /** linh thú tự đánh kẻ gần người nhất trong tầm của nó: con cận chiến lao tới cắn, con đánh xa bắn từ chỗ đứng */
    petAttack(dt: number) {
        const B = this.beast!, A = B.atk;
        if (this.char.casting || this.petDash || (this.petCd -= dt) > 0) return;
        const t = this.nearestEnemy(this.px, this.py, A.range);
        if (!t) { this.petCd = 0.15; return; }
        this.petCd = A.cd * this.stats.cdMult;
        this.petFace = t.x > this.petX ? 1 : -1;
        // thỉnh thoảng gầm một tiếng cho nhận ra linh thú nào đang đánh
        if (Math.random() < 0.12) Audio.play('beast_' + B.id, 0.35);
        if (A.melee) { this.petDash = t; this.petDashT = 0.5; return; }
        this.petLunge = 0.2;
        const col = hex(B.color), x = this.petX + this.petFace * 20, y = this.petY + 40;
        if (B.id === 'thanh_long') {
            // sét nhảy từ mục tiêu đầu sang các con gần đó
            const hit = [t], pts = [x, y, t.x, t.y];
            for (const e of this.enemiesInRadius(t.x, t.y, 200)) {
                if (hit.length >= A.n) break;
                if (e !== t) { hit.push(e); pts.push(e.x, e.y); }
            }
            this.fx.flash(x, y, 26, col, 0.2);
            if (Sprites.has('skill_loi_tia_0')) boltSprites(this, pts, 0.28, 34);
            else this.fx.bolt(pts, col, 0.3, 6);
            this.dmgSrc = 'beast';
            const own = Sprites.has(LONG_LOI[0]);
            for (let i = 0; i < hit.length; i++) {
                const e = hit[i];
                this.damageEnemy(e, A.dmg);
                this.fx.flash(e.x, e.y, 34, col, 0.25);
                // dải sét bay từ trái sang, nổ thành nhánh ở khoảng 0,65 bề ngang: xoay theo hướng đánh, lùi tâm để chỗ nổ trùng mục tiêu
                const px = pts[i * 2], py = pts[i * 2 + 1], an = Math.atan2(e.y - py, e.x - px);
                if (own) this.fx.spr(LONG_LOI, e.x - Math.cos(an) * 24, e.y - Math.sin(an) * 24, 160, 0.4, { rot: an * 180 / Math.PI });
                else this.fx.spr(THUNDER, e.x, e.y + 40, 110, 0.3, { tint: col });
            }
            this.dmgSrc = '';
            Audio.play(A.hit, 0.6);
            return;
        }
        // cầu bay thẳng tới mục tiêu, trúng mới nổ: Chu Tước cầu lửa, Kỳ Lân cầu kim quang
        const dur = Math.max(0.15, Math.hypot(t.x - x, t.y - y) / 750), vx = (t.x - x) / dur, vy = (t.y - y) / dur;
        const fire = B.id === 'chu_tuoc', own = fire && Sprites.has(TUOC_HOA[0]);
        const orb = own ? TUOC_HOA : fire ? NO_LUA : KIM_QUANG;
        // cầu lửa vẽ đầu bên phải, đuôi bên trái: xoay theo hướng bay
        const o = { vx, vy, loop: true, fps: 18, fadeOut: 0.05, rot: own ? Math.atan2(vy, vx) * 180 / Math.PI : 0 };
        if (!Sprites.has(orb[0]) || !this.fx.spr(orb, x, y, own ? 96 : 52, dur, o)) {
            const fx = this.fx, cc = col.clone();
            fx.add(dur, (g, k) => {
                g.fillColor = fx.col(cc, 230);
                g.circle(x + vx * dur * k, y + vy * dur * k, 12); g.fill();
            });
        }
        this.after(() => this.petStrike(t), dur);
        Audio.play(A.cast, 0.5);
    }

    /** đòn linh thú trúng đích: nổ quanh mục tiêu, hình pixel từ atlas, thiếu hình thì chỉ còn vòng và hạt vẽ bằng code */
    petStrike(t: Enemy) {
        const B = this.beast!, A = B.atk, col = hex(B.color), R = A.r * this.stats.areaMult, tx = t.x, ty = t.y;
        const sx = this.petX, sy = this.petY + 32, fx = this.fx, D = Math.round(R * 2);
        this.petLunge = 0.2;
        fx.burst(tx, ty, col, 14, 220, 7, 0.45);
        if (B.id === 'bach_ho') {
            // vết vuốt có hình thì dùng hình, lật theo hướng linh thú nhìn; chưa có thì vẽ bằng code
            if (Sprites.has(HO_TRAO[0])) fx.spr(HO_TRAO, tx, ty + 10, Math.round(D * 1.6), 0.45, { flip: this.petFace < 0 });
            else this.petClaw(tx, ty, Math.atan2(ty - sy, tx - sx), col);
            fx.spr(NO_SAO, tx, ty, Math.round(D * 0.6), 0.3);
        } else if (B.id === 'huyen_vu') {
            if (Sprites.has(HUYEN_VU[0])) fx.spr(HUYEN_VU, tx, ty + 10, Math.round(D * 1.6), 0.6);
            else { fx.spr(PHEP_BANG, tx, ty - 20, Math.round(D * 1.3), 0.5, { ground: true }); fx.spr(NO_BANG, tx, ty, D, 0.45); }
            fx.ring(tx, ty - 20, 10, R * 1.2, col, 0.45, 8, true);
            this.shake(3);
        } else if (B.id === 'chu_tuoc') {
            if (Sprites.has(TUOC_NO[0])) fx.spr(TUOC_NO, tx, ty + 20, Math.round(D * 1.8), 0.6);
            else fx.spr(NO_LUA_LON, tx, ty + 10, Math.round(D * 1.2), 0.45);
        } else {
            fx.spr(PHEP_THANH, tx, ty - 10, Math.round(D * 1.4), 0.55, { ground: true });
            fx.spr(Sprites.has(LAN_NO[0]) ? LAN_NO : NO_VANG, tx, ty + 8, D, 0.45);
        }
        fx.ring(tx, ty, 8, R, col, 0.3, 4);
        // Huyền Vũ đánh bật lùi mạnh
        const kb = B.id === 'huyen_vu' ? 6 : 2;
        this.dmgSrc = 'beast';
        for (const e of this.enemiesInRadius(tx, ty, R)) this.damageEnemy(e, A.dmg, (e.x - sx) * kb, (e.y - sy) * kb);
        this.dmgSrc = '';
        Audio.play(A.hit, 0.6);
    }

    /** ba vết vuốt hổ cong, giữa dày hai đầu nhọn, quét nhanh rồi mờ */
    petClaw(x: number, y: number, ang: number, col: Color) {
        const fx = this.fx, cc = col.clone(), wc = new Color(255, 255, 255, 255);
        const a = ang + 0.7, cx = Math.cos(a), cy = Math.sin(a), nx = -cy, ny = cx, N = 10;
        fx.add(0.32, (g, k) => {
            const reach = Math.min(1, k / 0.3), fade = k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7;
            for (let c = -1; c <= 1; c++) {
                const L = c === 0 ? 70 : 58, W = c === 0 ? 11 : 8, ox = nx * c * 20, oy = ny * c * 20;
                for (let pass = 0; pass < 2; pass++) {
                    const w = pass ? W * 0.35 : W;
                    g.fillColor = pass ? fx.col(wc, 230 * fade) : fx.col(cc, 240 * fade);
                    // mép trái đi tới, mép phải đi về: bề dày theo sin nên hai đầu nhọn
                    for (let i = 0; i <= N; i++) {
                        const u = i / N * reach, d = (u - 0.5) * 2 * L, bend = Math.sin(Math.PI * u) * 10, ww = w * Math.sin(Math.PI * u);
                        const px = x + ox + cx * d + nx * (bend + ww), py = y + oy + cy * d + ny * (bend + ww);
                        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
                    }
                    for (let i = N; i >= 0; i--) {
                        const u = i / N * reach, d = (u - 0.5) * 2 * L, bend = Math.sin(Math.PI * u) * 10, ww = w * Math.sin(Math.PI * u);
                        g.lineTo(x + ox + cx * d + nx * (bend - ww), y + oy + cy * d + ny * (bend - ww));
                    }
                    g.close(); g.fill();
                }
            }
        });
    }

    updatePlayer(dt: number) {
        const k = this.keys;
        let mx = 0, my = 0;
        if (k[KeyCode.KEY_A] || k[KeyCode.ARROW_LEFT]) mx -= 1;
        if (k[KeyCode.KEY_D] || k[KeyCode.ARROW_RIGHT]) mx += 1;
        if (k[KeyCode.KEY_W] || k[KeyCode.ARROW_UP]) my += 1;
        if (k[KeyCode.KEY_S] || k[KeyCode.ARROW_DOWN]) my -= 1;
        if (this.joyActive) { mx += this.joyX; my += this.joyY; }
        if (this.char.casting) { mx = 0; my = 0; } // đứng yên vận công
        let len = Math.sqrt(mx * mx + my * my);
        if (len > 1) { mx /= len; my /= len; }
        // bị Tử Khí Hấp Hồn hút: kéo về phía Yêu Vương bằng 60% tốc chạy, chạy ngược chiều vẫn thoát được
        if (this.pullT > 0) {
            this.pullT -= dt;
            const e = this.pullE;
            if (e && e.alive && !this.char.casting) {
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
                if (this.aimT > 0 && !this.char.casting) this.playerDir = this.aimDir;
            }
            const f = this.moving ? Math.floor(this.walkT * WALK_FPS) % 4 : 0;
            this.avatar.update(dt, this.time, this.moving, this.playerDir, f);
        } else {
            const bob = this.moving ? Math.abs(Math.sin(this.walkT * 11)) * 3 : Math.sin(this.time * 2) * 0.8;
            this.playerBody.setPosition(0, bob);
            this.playerBody.setScale(this.facing, 1, 1);
        }
        // phóng to quanh bàn chân chứ không quanh tâm, để hóa ma / Tuyệt Kỹ không lún xuống đất
        this.playerNode.setPosition(this.px, this.py + 24 * (this.playerNode.scale.x - 1));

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

    hurt(d: number) {
        if (this.iframe > 0 || (this.state !== 'play' && !(this.coop && this.state === 'pause')) || this.dying || this.coopDowned) return;
        if (this.dev) { // chế độ dev: bất tử, chỉ hiện số sát thương để biết đòn có trúng
            const shown = Math.max(1, Math.round(d - this.stats.armor));
            if (Math.random() < 0.3) this.floatText(this.px, this.py + 30, '-' + shown + ' · bất tử', rgba(255, 160, 160), 16);
            this.iframe = BALANCE.iframe;
            return;
        }
        const dmg = Math.max(1, Math.round((d - this.stats.armor) * this.char.hurtMult()));
        this.hp -= dmg;
        this.char.onHurt();
        this.iframe = BALANCE.iframe;
        this.hurtT = 0.15;
        this.hurtNode.active = true;
        if (this.playerSprite) this.playerSprite.color = HIT_TINT;
        this.shake(4);
        if (dmg >= this.stats.maxHp * 0.15) this.hitStop(0.06); // đòn nặng: khựng cho người chơi kịp thấy
        Audio.play('hurt');
        this.floatText(this.px, this.py + 30, '-' + dmg, PAL.hot, 22);
        if (this.hp <= 0) {
            if (this.extraLife > 0) { this.revive(); return; }
            if (this.coop) { this.coopDown(); return; }
            this.hp = 0;
            this.finish('dead');
        }
    }

    // =====================================================================
    // Tu vi, cấp độ, đột phá
    // =====================================================================
    addXp(v: number) {
        if (this.coop && !this.coop.host) { this.coopXp(v); return; } // tu vi chung do máy chủ phòng giữ
        this.xp += v * this.stats.xpMult;
        while (this.xp >= this.xpNeed) {
            this.xp -= this.xpNeed;
            this.level++;
            this.xpNeed = xpForLevel(this.level);
            this.pendingLevels++;
            // Yêu Vương của cảnh giới ra đúng cấp Đại Viên Mãn, trước khi đột phá sang cảnh giới kế
            if (this.level % LEVELS_PER_REALM === 0) this.queueRealmBoss(realmOfLevel(this.level, this.realms));
            const nr = realmOfLevel(this.level, this.realms);
            if (nr > this.realm) {
                this.realm = nr;
                this.breakthrough();
                // củng cố cảnh giới: tu vi dư bị giới hạn -> mỗi lần chỉ đột phá 1 cảnh giới
                this.xp = Math.min(this.xp, this.xpNeed * 0.3);
                break;
            }
        }
    }

    /** Độ Kiếp: mây kiếp chồng lớp, sét dồn dập, chớp màn hình, sóng xung kích và nhát sét cuối */
    /** Game không phải Component nên không có scheduleOnce: hẹn giờ bằng tween trên root */
    after(f: () => void, delay: number) {
        const src = this.dmgSrc; // đòn hẹn giờ vẫn tính cho kỹ năng đã hẹn
        tween(this.root).delay(delay).call(() => { this.dmgSrc = src; f(); this.dmgSrc = ''; }).start();
    }

    breakthrough() {
        if (this.avatar) {
            this.avatar.setRealm(this.realm);
            this.avatar.lookFlash = 0.9;
        }
        this.recalcStats();
        if (!this.coopDowned) this.hp = this.stats.maxHp;
        const R = this.realms[this.realm];
        const c = this.realmCols[this.realm];
        this.showBanner('ĐỘT PHÁ ' + R.name.toUpperCase(), R.desc, c);
        realmSfx(this.realm);
        this.flashT = 0.6;
        this.flashColor.set(c.r, c.g, c.b, 255);
        this.levelUpDelay = 1.4;
        this.shake(10);
        const px = this.px, py = this.py;
        // đột phá chỉ dùng vòng tròn mở rộng, không dùng hình phóng to
        const r = this.realm;
        this.fx.ring(px, py, 16, 240 + r * 24, c, 0.7, 10);
        this.fx.ring(px, py, 10, 170 + r * 18, WHITE, 0.55, 5);
        this.after(() => {
            if (!this.root.isValid) return;
            this.fx.ring(px, py, 24, 340 + r * 26, c, 0.9, 4);
        }, 0.16);
        if (r === 8) { // Độ Kiếp: thiên quang giáng xuống, kiếp vân xoáy quanh thân, không sét
            this.fx.pillar(px, py, this.h / this.zoom, 90, c, 1.3);
            this.fx.vortex(px, py, 280, c, 1.5, 5);
            this.fx.ring(px, py, 20, 520, WHITE, 0.9, 8, true);
            this.levelUpDelay = 1.7;
        }
        this.fx.burst(px, py, c, 40, 380, 4, 1.0);
        // thiên kiếp giáng xuống từ Kết Đan trở lên; Độ Kiếp đột phá êm, không sét
        if (this.realm >= 2 && this.realm < 8) {
            const bc = hex('#e6f2ff'); // màu riêng: tia thiên lôi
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

    killEnemy(e: Enemy) {
        this.dexKills[e.def.id] = (this.dexKills[e.def.id] || 0) + 1;
        if (!this.coop || !this.coop.remote) this.char.onEnemyKilled(e); // quái đồng đội hạ không nạp Tuyệt Kỹ cho máy chủ phòng
        if (this.coop) { this.coopKilled(e); this.coopGhostKill(e); }
        if (e.boss && e.def.bossKind === 'heart') { this.kills++; this.startDeath(e); return; }
        e.alive = false;
        e.node.active = false;
        this.enemyPool[e.def.id].push({ node: e.node, body: e.body, flash: e.flash, ring: e.ring, bar: e.bar, sprite: e.sprite });
        this.kills++;
        // Đấu Đội: quái chết ngoài màn hình máy này thì bỏ hiệu ứng, tiếng. Đồng đội hạ thì không khựng, không rung máy này
        const show = !this.coop || this.visible(e), mine = !this.coop || !this.coop.remote;
        if (show) Audio.play('kill');
        // hạ Lôi Hống Ma Tôn canh cửa Độ Kiếp -> mở Cửu Trọng Thiên Kiếp
        if (this.kiepPending && e.def.id === REALM_BOSSES[REALM_BOSSES.length - 1].id) {
            this.kiepPending = false;
            this.storyPending = 'dokiep';
        }
        if (show) {
            this.fx.burst(e.x, e.y, hex(e.def.c1), e.boss ? 40 : 7, e.boss ? 300 : 140, e.boss ? 5 : 3, 0.5);
            if (e.boss || e.elite) {
                this.fx.spr(ROCK, e.x, e.y, e.boss ? 256 : 128, e.boss ? 0.8 : 0.5);
                this.fx.spr(CIRCLE, e.x, e.y, e.boss ? 192 : 96, 0.4, { s1: 2 });
            } else {
                this.fx.spr(SMOKE, e.x, e.y + 4, 64, 0.45, { vy: 25 });
            }
        }

        if (e.noLoot || this.arena) return; // trận Tâm Ma (đấu trường) không rơi vật phẩm
        if (this.coop && !this.coop.host) return; // Đấu Đội: vật phẩm do máy chủ phòng rơi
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
            this.showBanner('ĐÃ TRẢM YÊU VƯƠNG', '+40 vàng thưởng cuối trận', PAL.gold);
            if (mine) { this.hitStop(0.18); this.shake(12); }
        } else if (e.elite) {
            if (show) Audio.play('elitedie');
            if (mine && show) { this.hitStop(0.09); this.shake(6); }
            for (let i = 0; i < 3; i++) this.spawnPickup('gold', coin, e.x + (Math.random() - 0.5) * 40, e.y + (Math.random() - 0.5) * 40);
            if (Math.random() < 0.3) this.spawnPickup('heal', 0, e.x + 20, e.y);
            if (Math.random() < 0.15) this.spawnPickup('magnet', 0, e.x - 20, e.y);
        } else {
            const r = Math.random();
            // xu rơi thưa dần khi đã giết nhiều (tránh lạm phát vàng ở ván dài)
            const Q = BALANCE.foeQuality;
            const coinChance = BALANCE.coinChance * Q / (1 + this.kills / BALANCE.coinDecayKills);
            if (r < coinChance) this.spawnPickup('gold', coin, e.x + 8, e.y);
            else if (r < coinChance + 0.006 * Q) this.spawnPickup('heal', 0, e.x + 8, e.y);
            else if (r < coinChance + 0.0065 * Q) this.spawnPickup('magnet', 0, e.x + 8, e.y);
        }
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

    damageEnemy(e: Enemy, base: number, kx = 0, ky = 0, maxFrac?: number) {
        if (!e.alive) return;
        if (e.boss && e.hitT['_inv'] > this.time) {
            if (Math.random() < 0.06) this.floatText(e.x, e.y + e.radius + 6, 'Miễn thương', ASCEND_COL, 16);
            return;
        }
        const { dmg, crit } = rollDamage(this.stats, base, e, maxFrac, this.char.damageMult(e));
        this.dmgBy[this.dmgSrc] = (this.dmgBy[this.dmgSrc] || 0) + Math.min(dmg, Math.max(0, e.hp));
        e.hp -= dmg;
        if (this.coop) this.coopDealt(e, dmg);
        this.char.onDamageDealt(e);
        e.flashT = 0.08;
        Audio.play('hit');
        // chí mạng khựng rất ngắn, giãn cách để mưa chí mạng không làm game giật
        if (crit && this.time >= this.critStopAt) { this.hitStop(0.035); this.critStopAt = this.time + 0.3; this.shake(2); }
        e.flash.active = true;
        if (e.sprite) e.sprite.color = HIT_TINT;
        const minor = !crit && !e.elite && !e.boss;
        // tia sáng pixel lúc trúng đòn
        if (!(minor && this.fx.busy())) this.fx.spr(SPARK, e.x + (Math.random() - 0.5) * e.radius, e.y + (Math.random() - 0.5) * e.radius,
            crit ? 64 : 32, 0.2, crit ? { tint: CRIT_TINT } : undefined);
        const kb = e.boss ? 0.05 : e.elite ? 0.35 : 1;
        e.kx += kx * kb;
        e.ky += ky * kb;
        if (!minor || dmg >= e.maxHp * 0.25) this.floatText(e.x, e.y + e.radius + 6, '' + dmg, crit ? CRIT_TEXT : WHITE, crit ? 24 : 17);
        else {
            // đòn nhỏ: cộng dồn, mỗi quái hiện tối đa một số mỗi DMG_TEXT_GAP giây
            e.dmgAcc = (e.dmgAcc || 0) + dmg;
            if (e.hp <= 0 || this.time - (e.dmgAt || -1) >= DMG_TEXT_GAP) {
                this.floatText(e.x, e.y + e.radius + 6, '' + e.dmgAcc, WHITE, 17);
                e.dmgAcc = 0;
                e.dmgAt = this.time;
            }
        }
        if (e.elite || e.boss) this.drawBar(e);
        if (e.hp <= 0) this.killEnemy(e);
    }

    heal(v: number, silent = false) {
        if (this.coopDowned) return;
        this.hp = Math.min(this.stats.maxHp, this.hp + v);
        if (!silent) this.floatText(this.px, this.py + 30, '+' + Math.round(v), PAL.jade, 16);
    }

    selfDamage(v: number) {
        this.hp = Math.max(1, this.hp - v);
    }

    castPose(pose: 'atk' | 'cast' | 'jmp' | 'raise', dur: number) {
        this.avatar?.act(pose, dur);
    }

    shake(a: number) {
        this.shakeAmt = Math.max(this.shakeAmt, a);
    }

    hitStop(t: number) {
        this.hitStopT = Math.max(this.hitStopT, t);
    }


    /** màn hình chớp một màu trong t giây */
    screenFlash(t: number, r: number, g: number, b: number) {
        this.flashT = t;
        this.flashColor.set(r, g, b, 255);
    }

    /** trước cảnh tuyệt kỹ: bỏ nhấn giữ, joystick và banner để khỏi đè lên tên chiêu */
    clearForCinematic() {
        this.endPress();
        this.joyActive = false;
        this.joyG.clear();
        this.bannerT = 0;
    }

    /** đánh tan mọi đạn của địch đang bay */
    clearHostileShots() {
        for (const p of this.projectiles) if (p.alive && p.hostile) p.life = 0;
    }

    // =====================================================================
    // Đạn / phi kiếm
    // =====================================================================
    spawnProjectile(s: ProjectileSpec) {
        if (s.kind === 'sword' && !s.hostile && !s.child && this.avatar && !this.char.casting && !this.avatar.acting) {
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
        const tint = s.hostile ? null : this.char.projectileTint(s.kind);
        if (tint) {
            const sp = node.getComponentInChildren(Sprite);
            if (sp) sp.color = tint;
        }
        node.angle = s.angle * 180 / Math.PI + (Sprites.ready ? (PROJ_ANGLE[s.kind] || 0) : 0);
        node.setPosition(s.x, s.y);
        this.projectiles.push({
            node, kind: s.kind, x: s.x, y: s.y,
            vx: Math.cos(s.angle) * s.speed, vy: Math.sin(s.angle) * s.speed,
            dmg: s.dmg, pierce: s.hostile ? s.pierce : this.char.projectilePierce(s), life: s.life, radius: s.radius,
            hostile: !!s.hostile, hit: new Set<number>(), alive: true, child: !!s.child, src: this.dmgSrc,
        });
        if (this.coop) this.coopShot(s);
    }

    updateProjectiles(dt: number) {
        const arr = this.projectiles;
        const near = this.scratch;
        for (const p of arr) {
            this.dmgSrc = p.src || '';
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.node.setPosition(p.x, p.y);
            if (!p.hostile && !p.ghost) this.char.updateProjectile(p, dt);
            if (p.hostile) {
                const dx = p.x - this.px, dy = p.y - (this.py + 4);
                const rr = p.radius + PLAYER_R - 2;
                if (dx * dx + dy * dy < rr * rr) {
                    this.hurt(p.dmg);
                    p.life = 0;
                }
            } else if (!p.ghost) {
                this.grid.query(p.x, p.y, p.radius + 50, near);
                for (let i = 0; i < near.length; i++) {
                    const e = near[i];
                    if (!e.alive || p.hit.has(e.id)) continue;
                    const dx = e.x - p.x, dy = e.y - p.y;
                    const rr = p.radius + e.radius;
                    if (dx * dx + dy * dy < rr * rr) {
                        p.hit.add(e.id);
                        const sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1;
                        this.damageEnemy(e, p.dmg, p.vx / sp * 110, p.vy / sp * 110);
                        if (!e.alive) this.char.onProjectileKill(e, p);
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
        this.dmgSrc = '';
        let j = 0;
        for (let i = 0; i < arr.length; i++) if (arr[i].alive) arr[j++] = arr[i];
        arr.length = j;
    }

    // =====================================================================
    // Vật phẩm rơi
    // =====================================================================
    spawnPickup(kind: string, value: number, x: number, y: number) {
        // quá nhiều vật phẩm trên đất -> bỏ qua linh thạch nhỏ để giữ hiệu năng
        if (kind === 'xp1' && this.pickups.length > 300) return;
        if (this.coop && !this.coopMaySpawnPickup()) return;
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
        const id = this.coop ? this.coopPickId(kind, value, x, y) : 0;
        this.pickups.push({ node, kind, x, y, value, magnet: false, spd: 0, alive: true, born: this.time, id });
    }

    updatePickups(dt: number) {
        const arr = this.pickups;
        const r = this.stats.pickup;
        const r2 = r * r;
        const bob = Math.sin(this.time * 4) * 2;
        const far = this.spawnDist() * 2.5;
        // lấp lánh: mỗi nhịp chọn ngẫu nhiên một vật phẩm gần người chơi, dùng sprite fx có sẵn
        this.sparkT -= dt;
        if (this.sparkT <= 0 && arr.length) {
            this.sparkT = 0.09;
            const p = arr[Math.floor(Math.random() * arr.length)];
            const dx = p.x - this.px, dy = p.y - this.py;
            if (p.kind !== 'xp1' && dx * dx + dy * dy < 640000 && !this.fx.busy()) {
                this.fx.spr(SPARK, p.x + (Math.random() - 0.5) * 22, p.y + 4 + (Math.random() - 0.5) * 22, 20, 0.35);
            }
        }
        for (const p of arr) {
            const dx = this.px - p.x, dy = this.py - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > far * far && !p.magnet && !this.coop) {
                // vật phẩm bị bỏ lại quá xa -> tan biến
                p.alive = false;
                p.node.active = false;
                this.pickupPool[p.kind].push(p.node);
                continue;
            }
            if (!p.magnet && d2 < r2 && !this.coopDowned) p.magnet = true; // đang ngã không hút vật phẩm, để đồng đội nhặt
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
            let hop = 0;
            if (p.born >= 0) {
                // vừa rơi: bật lên thành vòng cung, phình nhẹ rồi về cỡ thường
                const u = Math.min(1, (this.time - p.born) / 0.3);
                const s = u + 0.45 * Math.sin(Math.PI * u);
                p.node.setScale(s, s, 1);
                hop = 22 * Math.sin(Math.PI * u);
                if (u >= 1) p.born = -1;
            }
            p.node.setPosition(p.x, p.y + hop + (p.kind === 'gold' || p.kind === 'heal' || p.kind === 'magnet' ? bob : 0));
        }
        let j = 0;
        for (let i = 0; i < arr.length; i++) if (arr[i].alive) arr[j++] = arr[i];
        arr.length = j;
    }

    collect(p: Pickup) {
        p.alive = false;
        p.node.active = false;
        this.pickupPool[p.kind].push(p.node);
        if (this.coop && !this.coopCollect(p)) return;
        this.applyPickup(p.kind, p.value);
    }

    applyPickup(kind: string, value: number) {
        switch (kind) {
            case 'gold':
                Audio.play('gold');
                this.goldRun += value;
                this.floatText(this.px, this.py + 36, '+' + value + ' vàng', PAL.gold, 16);
                break;
            case 'heal': {
                Audio.play('heal');
                const v = Math.round(this.stats.maxHp * 0.3);
                this.hp = Math.min(this.stats.maxHp, this.hp + v);
                this.floatText(this.px, this.py + 36, '+' + v, PAL.jade, 22);
                this.fx.ring(this.px, this.py, 10, 60, PAL.jade, 0.4, 4);
                break;
            }
            case 'magnet':
                Audio.play('magnet');
                for (const q of this.pickups) if (q.kind.charAt(0) === 'x') q.magnet = true;
                this.fx.ring(this.px, this.py, 20, 500, PAL.gold, 0.6, 5);
                break;
            default:
                Audio.play('gem');
                this.addXp(value);
        }
    }
}

Object.assign(Game.prototype, BossMethods, DeathMethods, WorldMethods, HudMethods, CardMethods, SaveMethods, FlowMethods, EnemyMethods, CoopMethods);
