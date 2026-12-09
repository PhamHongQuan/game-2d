import { Node, Graphics, Color, Label, Sprite, tween, input, Input, EventKeyboard, KeyCode, EventTouch, game as ccGame, Game as CCGame } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, fmtTime, applyFontSize, mkVolumeRow, WHITE } from '../core/UI';
import { Save, tierOf, weekIndex, weekSeed, TIER_HP, ASCEND_BONUS, MAX_TIER } from '../core/Save';
import { SpatialGrid } from '../core/SpatialGrid';
import { REALMS, STAGES, LEVELS_PER_REALM, realmOfLevel, stageOfLevel, xpForLevel, realmPower, auraStyleOf } from '../data/Realms';
import type { AuraStyle } from '../data/Realms';
import type { Realm } from '../data/Realms';
import type { Character, CharHost, StoryPreview } from './characters/Character';
import { ENEMIES, REALM_BOSSES, BOSS_SKILLS, realmBossIndex } from '../data/Enemies';
import { BALANCE, TONG_MON, TU_TAI_PCT } from '../data/Balance';
import type { EnemyDef } from '../data/Enemies';
import { Art, makePalette } from './Art';
import { Fx, Perf } from './Fx';
import { Aura } from './Aura';
import { Sprites } from './Sprites';
import { Ambient } from './Ambient';
import { Audio } from '../core/Audio';
import { Obstacles } from './Obstacles';
import { Avatar } from './Avatar';
import { setWorldSeed, inDeepWater } from './World';
import { SKILLS, Skill, getSkillDef, rollDamage } from './Skills';
import type { Enemy, Projectile, ProjectileSpec, PlayerStats, GameApi } from './Types';
import { CodexScreen } from '../ui/CodexScreen';
import { TAU, PLAYER_R, PLAYER_FOOT, MAX_ENEMIES, MAX_ACTIVE, MAX_PASSIVE, MAX_TEXTS, Pickup, FloatText, EnemyParts, SMOKE, ROCK, WALK_FPS, SHADOW_COL, CRIT_TINT, CRIT_TEXT, HIT_TINT, ELITE_TINT, NORMAL_TINT, PICKUP_SIZE, PROJ_SIZE, PROJ_ANGLE, Choice, State, StoryId, RUN_SAVE_EVERY, REACH, ASCEND_GOLD, KIEP_COL, KIEP_HOT, ASCEND_COL, RUNEBURST, CIRCLE, SPARK, DMG_TEXT_GAP, BASIC_FX_DIM } from './GameShared';
import { BossMethods } from './GameBoss';
import { DeathMethods } from './GameDeath';
import { WorldMethods } from './GameWorld';
import { HudMethods } from './GameHud';
import { CardMethods } from './GameCards';
import { SaveMethods } from './GameSave';

export type { StoryId } from './GameShared';

// Game: các nhóm method tách sang Game*.ts, khai báo kiểu trong từng file, gộp vào prototype ở cuối file

export type ExitAction = 'menu' | 'retry';

export class Game implements GameApi, CharHost {
    // ---- GameApi ----
    time = 0;
    px = 0;
    py = 0;
    stats: PlayerStats = null as any;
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
    /** lá phù hộ thân: hấp thụ sát thương trước khi trừ máu */
    shieldHp = 0;
    shieldT = 0;
    shieldNode: Node | null = null;
    level = 1;
    xp = 0;
    xpNeed = 10;
    realm = 0;
    kills = 0;
    bossKills = 0;
    goldRun = 0;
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
    joyOX = 0;
    joyOY = 0;
    joyX = 0;
    joyY = 0;

    shakeAmt = 0;
    gcx = 1e9;
    gcy = 1e9;

    // HUD
    hudG: Graphics = null as any;
    flashG: Graphics = null as any;
    joyG: Graphics = null as any;
    lvLabel: Label = null as any;
    hpLabel: Label = null as any;
    realmLabel: Label = null as any;
    /** tầng cảnh giới "Sơ Kỳ → Đại Viên Mãn", cỡ nhỏ đứng cạnh tên cảnh giới */
    stageLabel: Label = null as any;
    /** huy hiệu cảnh giới: khung tối + 5 chấm tầng, thay cho dòng chữ trần đè lên nền bản đồ */
    realmBox = { x: 0, y: 0, w: 0, h: 0, pad: 0, pipR: 0, pipStep: 0, nameX: 0 };
    realmNameW = 0; realmNameS = '';
    stageNameW = 0; stageNameS = '';
    /** cột phải: chip đếm diệt yêu / vàng */
    infoBox = { right: 0, killY: 0, goldY: 0, h: 0, pad: 0 };
    killW = 0; killStr = '';
    goldW = 0; goldStr = '';
    timeLabel: Label = null as any;
    killLabel: Label = null as any;
    goldLabel: Label = null as any;
    bannerLabel: Label = null as any;
    bannerSub: Label = null as any;
    bannerT = 0;
    bannerColor = new Color(255, 220, 120, 255);
    flashT = 0;
    flashColor = new Color(255, 255, 255, 255);
    skillBar: Node = null as any;
    /** nút Đồ Giám trên HUD: ẩn khi đang tạm dừng */
    codexBtn: Node = null as any;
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
    /** chế độ dev: bắt đầu ở cấp này, chiêu ngẫu nhiên; không ghi kỷ lục, vàng, ván lưu */
    dev = false;
    /** mạng phụ (Hồi Sinh Đan) mua bằng vàng trước khi vào trận, tối đa 1 mỗi ván */
    extraLife = 0;
    lifeL: Label = null as any;
    tier = 0; // bậc luân hồi riêng của nhân vật đang chơi (0 = chưa phi thăng lần nào)
    saveT = RUN_SAVE_EVERY;
    /** đo FPS để tự bật chế độ máy yếu */
    perfT = 0;
    perfN = 0;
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
    constructor(parent: Node, w: number, h: number, char: Character, onExit: (a: ExitAction) => void, resume?: any, weekly = false, devLevel = 0, devStory = '') {
        this.w = w;
        this.h = h;
        this.portrait = h > w;
        this.char = char;
        char.attach(this);
        this.onExit = onExit;
        this.tier = tierOf(char.id);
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
        // vòng phù hộ thân: hiện khi còn hiệu lực che chắn
        if (Sprites.has('fx_shield_0')) {
            const sh = Sprites.make(this.playerNode, 'fx_shield_0', 78, 78);
            sh.color = new Color(255, 231, 150, 210);
            this.shieldNode = sh.node;
            this.shieldNode.active = false;
        }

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
        if (resume) this.restore(resume);
        else {
            if (this.dev) {
                this.devWarmup();
                this.bossQueue.push(this.realm); // dev vào thẳng cảnh giới cao: cho Yêu Vương của cảnh giới đó
                this.bossRealmDone = this.realm;
            } else {
                this.nextBoss = 0; // Yêu Vương đầu tiên chờ mốc Đại Viên Mãn Luyện Khí
            }
            this.showBanner(this.realms[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)], this.dev ? 'Chế độ dev: bất tử, chiêu ngẫu nhiên' : 'Diệt yêu thú, thu linh thạch để tu luyện!', this.realmCols[this.realm]);
            this.saveRun(); // Phi Kiếm đánh thường đã có sẵn; chiêu mới chỉ mở khi lên cấp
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

    /** trước khi vào trận: hỏi có muốn dùng vàng mua 1 Hồi Sinh Đan (thêm 1 mạng) không — mỗi ván 1 lần */
    openLifeOffer() {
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
    drawLifeIcon(g: Graphics) {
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

    closeLifeOffer(buy: boolean) {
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
    revive() {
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
        // máy yếu chạy khoảng 20-30 FPS: nới trần dt để game không bị chậm như quay chậm
        const realDt = Math.min(rawDt, Perf.low ? 1 / 24 : 1 / 30);
        // cảnh Tâm Ma chết: khựng hình rồi quay chậm (thế giới và hiệu ứng chạy chậm, cảnh quay vẫn theo giờ thật)
        const dt = this.dying ? realDt * this.deathTimeScale(this.dying.t) : this.char.casting ? realDt * this.char.ultTimeScale() : realDt;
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
        if (this.state !== 'play') return;

        this.time += dt;
        this.checkPerf(rawDt);
        this.updatePlayer(dt);
        this.rebuildGrid();
        this.updateSpawner(dt);
        this.updateEnemies(dt);
        if (this.arena) this.updateArena(dt);
        const basic = this.char.startSkills[0];
        for (const s of this.actives) {
            this.fx.dim = s.def.id === basic ? BASIC_FX_DIM : 1;
            s.update(dt, this);
        }
        this.fx.dim = 1;
        this.updateProjectiles(dt);
        this.updatePickups(dt);
        this.compactEnemies();
        this.fx.update(dt);
        // Tuyệt Kỹ: nhân vật bay lên và phóng to -> aura bay và phóng to theo (bóng dưới đất vẫn ở lại)
        const casting = this.char.casting;
        const big = this.playerNode.scale.x;
        this.aura.setPosition(this.px, this.py + (casting && this.avatar ? this.avatar.lift * big : 0));
        this.aura.setScale(big);
        this.aura.update(dt, this.realm, this.time);
        this.updateTexts(dt);
        this.updateCamera(dt);
        this.updateGround();
        this.updateCanopyFade(dt);
        this.updateHud(dt);
        this.char.update(dt);
        this.drawBossBar();
        this.ambient.setLowHp(this.hp / this.stats.maxHp, dt);
        if (this.arc === 1 && this.state === 'play') this.updateKiep(dt);
        if (this.dying) this.updateDeath(realDt);
        if (this.char.casting && this.state === 'play') this.char.updateUlt(realDt);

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

    /** FPS trung bình dưới 40 suốt 3 giây chơi: bật chế độ máy yếu và khoá 30 FPS cho đều nhịp */
    checkPerf(rawDt: number) {
        if (Perf.low || rawDt > 0.25) return; // khựng do chuyển tab, không tính
        this.perfT += rawDt;
        this.perfN++;
        if (this.perfT < 3) return;
        if (this.perfN / this.perfT < 40) {
            Perf.low = true;
            ccGame.frameRate = 30;
        }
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
        for (const p of this.passives) if (p.def.apply) p.def.apply(s, p.level);
        s.cdMult = Math.max(0.35, s.cdMult);
        const old = this.stats ? this.stats.maxHp : 0;
        this.stats = s;
        if (old > 0 && s.maxHp > old) this.hp += s.maxHp - old;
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
        this.playerNode.setPosition(this.px, this.py);

        if (this.iframe > 0) this.iframe -= dt;
        if (this.hurtT > 0) {
            this.hurtT -= dt;
            if (this.hurtT <= 0) {
                this.hurtNode.active = false;
                if (this.playerSprite) this.playerSprite.color = NORMAL_TINT;
            }
        }
        if (this.shieldT > 0) {
            this.shieldT -= dt;
            if (this.shieldT <= 0) { this.shieldT = 0; this.shieldHp = 0; }
        }
        if (this.shieldNode) {
            const on = this.shieldT > 0 && this.shieldHp > 0;
            this.shieldNode.active = on;
            if (on) {
                const s = 1 + Math.sin(this.time * 6) * 0.06;
                this.shieldNode.setScale(s, s, 1);
                this.shieldNode.setPosition(0, 8 + (this.avatar ? this.avatar.lift : 0));
            }
        }
        if (this.hp < this.stats.maxHp) this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.regen * dt);
    }

    hurt(d: number) {
        if (this.iframe > 0 || this.state !== 'play' || this.dying) return;
        if (this.dev) { // chế độ dev: bất tử, chỉ hiện số sát thương để biết đòn có trúng
            const shown = Math.max(1, Math.round(d - this.stats.armor));
            if (Math.random() < 0.3) this.floatText(this.px, this.py + 30, '-' + shown + ' (bất tử)', rgba(255, 160, 160), 16);
            this.iframe = BALANCE.iframe;
            return;
        }
        let dmg = Math.max(1, Math.round(d - this.stats.armor));
        // lá phù hộ thân ăn đòn trước
        if (this.shieldHp > 0 && this.shieldT > 0) {
            const absorbed = Math.min(this.shieldHp, dmg);
            this.shieldHp -= absorbed;
            dmg -= absorbed;
            this.floatText(this.px, this.py + 34, 'CHẮN ' + absorbed, hex('#ffe08a'), 16);
            if (this.shieldHp <= 0) { this.shieldHp = 0; this.shieldT = 0; }
            if (dmg <= 0) {
                this.iframe = BALANCE.iframe;
                this.shake(2);
                Audio.play('magnet', 0.4);
                return;
            }
        }
        this.hp -= dmg;
        this.char.onHurt();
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
    addXp(v: number) {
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
        tween(this.root).delay(delay).call(f).start();
    }

    kiepBreakthrough(px: number, py: number) {
        const fx = this.fx;
        // các vòng kiếp quang mở rộng thay cho hình mây phóng to
        fx.ring(px, py, 30, 620, KIEP_COL, 0.85, 12);
        fx.ring(px, py, 60, 460, KIEP_HOT, 0.7, 8);
        // cột sét chính, quầng sáng và sóng xung kích
        fx.streak(px, py + 620, px, py, KIEP_HOT, 0.55, 14);
        fx.streak(px, py + 620, px, py, KIEP_COL, 0.8, 8);
        fx.ring(px, py, 30, 520, KIEP_COL, 0.9, 12);
        fx.ring(px, py, 10, 340, WHITE, 0.6, 6);
        fx.flash(px, py, 150, KIEP_HOT, 0.5);
        fx.burst(px, py, KIEP_COL, 70, 520, 5, 1.2);
        fx.burst(px, py, WHITE, 35, 380, 4, 0.9);
        this.screenFlash(0.85, 255, 245, 255);
        this.shake(20);
        Audio.play('thunder');

        // từng đợt sét dồn dập quanh nhân vật
        const strike = (delay: number, n: number) => {
            this.after(() => {
                if (!this.root.isValid) return;
                for (let i = 0; i < n; i++) {
                    const top = px + (Math.random() - 0.5) * 180;
                    const mid = px + (Math.random() - 0.5) * 120;
                    const hitX = px + (Math.random() - 0.5) * 120;
                    const hitY = py + (Math.random() - 0.5) * 60;
                    fx.bolt([top, py + 620, mid, py + 300, hitX, hitY], i % 2 ? KIEP_HOT : KIEP_COL, 0.3 + Math.random() * 0.15, 4 + Math.random() * 3);
                    fx.flash(hitX, hitY, 70 + Math.random() * 50, KIEP_HOT, 0.3);
                }
                fx.ring(px, py, 40, 300 + Math.random() * 160, KIEP_COL, 0.45, 6);
                this.screenFlash(0.16, 210, 170, 255);
                this.shake(10);
            }, delay);
        };
        strike(0.12, 4);
        strike(0.3, 5);
        strike(0.5, 4);
        strike(0.72, 6);
        strike(0.95, 5);

        // nhát cuối: sét trắng giáng thẳng, nổ lớn và sóng cuối
        this.after(() => {
            if (!this.root.isValid) return;
            fx.ring(px, py, 80, 820, KIEP_COL, 0.6, 10);
            fx.bolt([px, py + 700, px - 30, py + 360, px, py], KIEP_HOT, 0.4, 10);
            fx.bolt([px - 40, py + 700, px + 45, py + 320, px, py + 8], WHITE, 0.35, 6);
            fx.ring(px, py, 20, 640, WHITE, 0.7, 14);
            fx.flash(px, py, 240, WHITE, 0.5);
            fx.burst(px, py, KIEP_HOT, 90, 650, 6, 1.1);
            this.screenFlash(0.35, 255, 255, 255);
            this.shake(24);
            Audio.play('lightning');
        }, 1.12);
    }

    breakthrough() {
        if (this.avatar) {
            this.avatar.setRealm(this.realm);
            this.avatar.lookFlash = 0.9;
        }
        this.recalcStats();
        this.hp = this.stats.maxHp;
        const R = this.realms[this.realm];
        const c = this.realmCols[this.realm];
        this.showBanner('ĐỘT PHÁ ' + R.name.toUpperCase(), R.desc, c);
        Audio.play('breakthrough');
        if (this.realm >= 2) Audio.play('lightning');
        this.flashT = 0.6;
        this.flashColor.set(c.r, c.g, c.b, 255);
        this.levelUpDelay = 1.4;
        this.shake(10);
        const px = this.px, py = this.py;
        // đột phá chỉ dùng vòng tròn mở rộng, không dùng hình phóng to
        const r = this.realm;
        if (r === 8) { // Độ Kiếp: bão lôi nhiều lớp
            this.levelUpDelay = 1.7;
            this.kiepBreakthrough(px, py);
        } else {
            this.fx.ring(px, py, 16, 240 + r * 24, c, 0.7, 10);
            this.fx.ring(px, py, 10, 170 + r * 18, WHITE, 0.55, 5);
            this.after(() => {
                if (!this.root.isValid) return;
                this.fx.ring(px, py, 24, 340 + r * 26, c, 0.9, 4);
            }, 0.16);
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
    spawnDist(): number {
        return Math.sqrt(this.w * this.w + this.h * this.h) / 2 + 60;
    }

    pickDef(pool: EnemyDef[]): EnemyDef {
        let total = 0;
        for (const d of pool) total += d.weight;
        let r = Math.random() * total;
        for (const d of pool) {
            r -= d.weight;
            if (r <= 0) return d;
        }
        return pool[0];
    }

    currentPool(): EnemyDef[] {
        const t = this.time;
        return ENEMIES.filter(d => t >= d.minTime && (d.maxTime === undefined || t < d.maxTime));
    }

    updateSpawner(dt: number) {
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

    makeEnemyParts(def: EnemyDef): EnemyParts {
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

    spawnEnemy(def: EnemyDef, elite: boolean, boss: boolean, x?: number, y?: number): Enemy | null {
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
        hp *= 1 + TIER_HP * this.tier; // luân hồi: quái dai thêm 10% máu mỗi bậc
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

    drawBar(e: Enemy) {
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

    rebuildGrid() {
        this.grid.clear();
        for (const e of this.enemies) if (e.alive) this.grid.insert(e);
    }

    updateEnemies(dt: number) {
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
            if (e.curseT && e.curseT > 0) e.curseT -= dt;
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
            // quái ngoài màn hình: bỏ hoạt ảnh, đỡ đổi khung sprite vô ích
            if (e.boss || this.visible(e)) this.animateEnemy(e, mx, my, dt);
        }
    }

    /** hoạt ảnh quái: 4 hướng nếu có, dải khung (boss) nếu có, không thì lật trái/phải */
    animateEnemy(e: Enemy, mx: number, my: number, dt: number) {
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
    faceEnemy(e: Enemy, mx: number, dt: number) {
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
    animateBoss(e: Enemy, mx: number, my: number, walks: boolean) {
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

    compactEnemies() {
        const arr = this.enemies;
        let j = 0;
        for (let i = 0; i < arr.length; i++) if (arr[i].alive) arr[j++] = arr[i];
        arr.length = j;
    }

    killEnemy(e: Enemy) {
        this.dexKills[e.def.id] = (this.dexKills[e.def.id] || 0) + 1;
        this.char.onEnemyKilled(e);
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
        const { dmg, crit } = rollDamage(this.stats, base, e, maxFrac, this.char.damageMult());
        e.hp -= dmg;
        this.char.onDamageDealt(e);
        e.flashT = 0.08;
        Audio.play('hit');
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
        this.hp = Math.min(this.stats.maxHp, this.hp + v);
        if (!silent) this.floatText(this.px, this.py + 30, '+' + Math.round(v), hex('#7fff9a'), 16);
    }

    selfDamage(v: number) {
        this.hp = Math.max(1, this.hp - v);
    }

    addShield(v: number, dur: number) {
        this.shieldHp = Math.max(this.shieldHp, v);
        this.shieldT = Math.max(this.shieldT, dur);
        this.floatText(this.px, this.py + 46, 'HỘ MỆNH', hex('#ffe08a'), 17);
        this.fx.spr('fx_shield_0', this.px, this.py + 4, 92, 0.4, { tint: new Color(255, 236, 160, 230) });
        Audio.play('magnet', 0.6);
    }

    castPose(pose: 'atk' | 'jmp' | 'raise', dur: number) {
        this.avatar?.act(pose, dur);
    }

    shake(a: number) {
        this.shakeAmt = Math.max(this.shakeAmt, a);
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
            hostile: !!s.hostile, hit: new Set<number>(), alive: true, child: !!s.child,
        });
    }

    updateProjectiles(dt: number) {
        const arr = this.projectiles;
        const near = this.scratch;
        for (const p of arr) {
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.node.setPosition(p.x, p.y);
            if (!p.hostile) this.char.updateProjectile(p, dt);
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

    updatePickups(dt: number) {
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

    collect(p: Pickup) {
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
    floatText(x: number, y: number, s: string, color: Color, size: number) {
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

    updateTexts(dt: number) {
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
    // Input
    // =====================================================================
    bindInput() {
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

    onKeyDown(e: EventKeyboard) {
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
            this.char.castUlt();
        } else if (this.state === 'over' && (k === KeyCode.ENTER || k === KeyCode.SPACE)) {
            this.exit('retry');
        }
    }

    onHide() {
        if (this.state === 'play') this.togglePause(); // togglePause cũng lưu ván
        else this.saveRun();
        this.keys = {};
    }

    onKeyUp(e: EventKeyboard) {
        this.keys[e.keyCode] = false;
    }

    exit(a: ExitAction) {
        const cb = this.onExit;
        this.onExit = () => { };
        cb(a);
    }

    // =====================================================================
    // Tạm dừng & kết thúc
    // =====================================================================
    /** cài đặt trong lúc tạm dừng: thanh trượt âm lượng nhạc nền và hiệu ứng */
    showPauseSettings(ov: Node) {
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
    showQuitConfirm(ov: Node) {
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

    togglePause() {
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
            const info = this.realms[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)] + ', đã sống ' + fmtTime(this.time) + ', diệt ' + this.kills + ' yêu thú';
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

    openCodex() {
        if (this.codex || this.state !== 'pause') return;
        const prev = this.realm > 0 ? REALM_BOSSES[realmBossIndex(this.realms.length, this.realm - 1)] : null;
        const prevAlive = !!prev && !(this.dexKills[prev.id] > 0);
        this.codex = new CodexScreen(this.overlay, this.w, this.h, this.realm, this.realms, prevAlive, () => this.closeCodex());
    }

    closeCodex() {
        if (this.codex) this.codex.destroy();
        this.codex = null;
        // mở từ gameplay thì đóng Đồ Giám là chơi tiếp luôn
        if (this.codexFromPlay && this.state === 'pause') this.togglePause();
        this.codexFromPlay = false;
    }

    finish(kind: 'dead' | 'quit' | 'ascend') {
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
        const realmGold = Math.round(realmPower(this.realm, this.realms)) * 25;
        const bossGold = this.bossKills * 40;
        const ascendGold = ascend ? ASCEND_GOLD : 0;
        const baseGold = this.goldRun + timeGold + killGold + realmGold + bossGold + ascendGold;
        const tuTaiGold = Math.round(baseGold * TU_TAI_PCT * (Save.data.tongMon.tu_tai || 0));
        const total = baseGold + tuTaiGold;
        // chế độ dev: ghi vào bản sao để không làm sai kỷ lục, vàng thật
        const sd = this.dev ? { ...Save.data, weekly: { ...Save.data.weekly }, ascendedBy: { ...Save.data.ascendedBy }, bestBy: { ...Save.data.bestBy } } : Save.data;
        sd.gold += total;
        if (ascend) {
            sd.ascended = (sd.ascended || 0) + 1;
            // cộng dồn riêng cho nhân vật vừa phi thăng, chặn trần
            sd.ascendedBy[this.char.id] = Math.min(MAX_TIER, (sd.ascendedBy[this.char.id] || 0) + 1);
        }
        sd.runs++;
        sd.totalKills += this.kills;
        let record = false;
        if (this.time > sd.bestTime) { sd.bestTime = this.time; record = true; }
        if (this.level > sd.bestLevel) { sd.bestLevel = this.level; sd.bestRealm = this.realm; sd.bestRealmName = this.realms[this.realm].name; }
        const cb = sd.bestBy[this.char.id] = { ...(sd.bestBy[this.char.id] || { time: 0, level: 0, realmName: '', runs: 0 }) };
        cb.runs++;
        if (this.time > cb.time) cb.time = this.time;
        if (this.level > cb.level) { cb.level = this.level; cb.realmName = this.realms[this.realm].name; }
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
        const extraRows = (this.weekly ? 1 : 0) + (tuTaiGold > 0 ? 1 : 0);
        const pw = Math.min(640, w - 40), ph = (ascend ? 572 : 540) + 32 * extraRows;
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, rgba(24, 20, 30, 250), ascend ? hex('#ffe9a8') : hex('#a0453a'), 3);
        const title = ascend ? 'PHI THĂNG TIÊN GIỚI' : quit ? 'XUẤT QUAN' : 'THÂN TỬ ĐẠO TIÊU';
        const P = this.portrait; // màn hình dọc: chữ và nút co theo chiều rộng màn hình
        mkLabel(ov, title, P ? 26 : 40, ascend ? hex('#ffe9a8') : quit ? hex('#ffd76a') : hex('#ff6a5a'), 0, ph / 2 - 45, { bold: true, outline: true, width: P ? pw - 30 : 0 });
        if (record) mkLabel(ov, '* KỶ LỤC MỚI *', 18, hex('#ffd34d'), 0, ph / 2 - 82, { bold: true });

        const rows: [string, string][] = [
            ['Thời gian sống sót', fmtTime(this.time)],
            ['Cảnh giới đạt được', this.realms[this.realm].name + ' ' + STAGES[stageOfLevel(this.level)] + ' (cấp ' + this.level + ')'],
            ['Yêu thú đã diệt', '' + this.kills],
            ['Vàng nhặt được', '+' + this.goldRun],
            ['Thưởng thời gian', '+' + timeGold],
            ['Thưởng diệt yêu', '+' + killGold],
            ['Thưởng cảnh giới', '+' + realmGold],
            ['Thưởng trảm yêu vương', '+' + bossGold],
        ];
        if (ascend) rows.push(['Thưởng phi thăng', '+' + ascendGold]);
        if (tuTaiGold > 0) rows.push(['Tụ Tài', '+' + tuTaiGold]);
        if (this.weekly) rows.push(['Thí luyện tuần' + (weeklyRecord ? ' · kỷ lục mới' : ''), 'kỷ lục ' + fmtTime(sd.weekly.time)]);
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

Object.assign(Game.prototype, BossMethods, DeathMethods, WorldMethods, HudMethods, CardMethods, SaveMethods);
