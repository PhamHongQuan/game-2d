import { Node, Graphics, Label, Color, EditBox } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, panel, setText, rgba, hex, WHITE, PAL, BTN, FS, RAD } from '../core/UI';
import { Room } from '../core/Room';
import type { GMsg } from '../core/Room';
import { ENEMIES, REALM_BOSSES, FINAL_BOSS } from '../data/Enemies';
import type { EnemyDef } from '../data/Enemies';
import { BALANCE } from '../data/Balance';
import { getCharacter } from '../data/Characters';
import { MateKit } from './CoopHost';
import { realmOfLevel, xpForLevel } from '../data/Realms';
import { Audio } from '../core/Audio';
import { Avatar } from './Avatar';
import { Art, makePalette } from './Art';
import { Sprites } from './Sprites';
import { beastView } from './BeastView';
import type { BeastView } from './BeastView';
import { BEASTS } from '../data/Beasts';
import type { Enemy, ProjectileSpec } from './Types';
import { PLAYER_R, PLAYER_FOOT, WALK_FPS, ELITE_TINT, NORMAL_TINT, SMOKE, MAX_ENEMIES } from './GameShared';
import type { Pickup } from './GameShared';
import { mkInput } from '../ui/OnlineScreen';
import type { Game } from './Game';

/**
 * Đấu Đội: máy chủ phòng chạy quái, sinh quái, rơi vật phẩm, tu vi chung; máy khác chỉ chạy nhân vật của mình
 * và gửi sát thương, vật phẩm muốn nhặt về máy chủ phòng. Tin trong trận, trường k:
 *  p  mọi người gửi cả phòng: vị trí, máu, hướng, ngã, tiến độ được cứu, đạn để vẽ, linh thú, số lần Tuyệt Kỹ,
 *     kèm dm [id quái, sát thương...], pk [id vật phẩm muốn nhặt], xp tu vi nhặt được, xm hệ số tu vi
 *  w  máy chủ phòng gửi: thời gian, cấp, tu vi, số quái diệt, quái [id, loại, cờ, x, y, máu, máu tối đa...],
 *     vật phẩm mới pu [id, loại, giá trị, x, y...], vật phẩm đã mất pk, phần thưởng g [người, loại, giá trị...], đạn địch hs
 */
const SEND_EVERY = 0.1;
const REVIVE_R = 70;
const REVIVE_TIME = 5;
const PX_PER_M = 32;
const KILLED_KEEP = 3; // quái máy mình đã hạ: chờ máy chủ phòng xác nhận trong ngần này giây
const PICK_KINDS = ['xp1', 'xp2', 'xp3', 'gold', 'heal', 'magnet'];
const QUICK = ['Cứu ta', 'Tới đây', 'Cẩn thận', 'Đa tạ'];
const DEFS: EnemyDef[] = [...ENEMIES, ...REALM_BOSSES, FINAL_BOSS];
const DEF_IDX = new Map<string, number>();
DEFS.forEach((d, i) => { if (!DEF_IDX.has(d.id)) DEF_IDX.set(d.id, i); });
const DOWN_TINT = new Color(110, 110, 130, 170);
const PET_SIZE = 80;
const CULL_EVERY = 0.2; // giây giữa hai lần tắt / bật node quái và vật phẩm ngoài màn hình
const CULL_PAD = 160; // chừa mép để quái đi vào màn hình không hiện muộn

export interface Mate {
    id: number; name: string; char: string;
    x: number; y: number; tx: number; ty: number; seen: boolean;
    hp: number; mhp: number; dir: number; moving: boolean; down: boolean; rv: number; realm: number;
    walkT: number; face: number;
    /** aura, nhân vật, chiêu thật của đồng đội diễn lại trên máy này; ultN đếm số lần đã thi triển Tuyệt Kỹ */
    kit: MateKit | null; ultN: number;
    barK: number; markDown: boolean; // đã vẽ thanh máu / màu tên ở giá trị này, khỏi vẽ lại mỗi khung hình
    /** linh thú của đồng đội: chỉ bay theo cho đẹp, đòn cắn tính ở máy người đó */
    beast: string; pet: BeastView | null; petNode: Node; petX: number; petY: number; petFace: number; petT: number;
    node: Node; avatar: Avatar | null; bar: Graphics;
    mark: Node; arrow: Graphics; markL: Label; markAv: Avatar | null;
}

export interface CoopState {
    host: boolean; me: number; mates: Mate[];
    down: boolean; downX: number; downY: number; reviveT: number;
    sendT: number;
    byNid: Map<number, Enemy>; killed: Map<number, number>;
    /** sát thương gom theo quái trong một nhịp gửi: id quái -> tổng, để tin không phình theo số đòn */
    dmg: Map<number, number>; claims: number[]; xp: number;
    shots: (string | number)[]; hshots: (string | number)[];
    pu: number[]; pk: number[]; grants: number[];
    pickId: number; netPick: number; netSpawn: boolean; replay: boolean; remote: boolean;
    tx: number; ty: number; tself: boolean;
    ringKey: string; cullT: number; infoDown: boolean; casting: boolean; ultN: number;
    /** chiêu, tầng gửi lần trước, gửi lại khi đổi hoặc mỗi 2 giây cho người mới vào */
    skKey: string; skT: number;
    ringG: Graphics; infoL: Label; chatL: Label; chatT: number; chatPanel: Node | null; chatBtn: Node;
    offs: (() => void)[];
}

declare module './Game' {
    interface Game {
        coopBegin(): void;
        coopEnd(): void;
        coopMakeMate(id: number, name: string, char: string): Mate;
        coopDropMate(m: Mate): void;
        coopSyncMembers(): void;
        coopPromote(): void;
        coopTick(dt: number): void;
        coopWorld(dt: number): void;
        coopDemote(): void;
        coopRead(f: number, d: GMsg): void;
        coopSnapshot(d: GMsg): void;
        coopFromMate(f: number, d: GMsg): void;
        coopSend(): void;
        coopLevelTo(lv: number, xp: number, xn: number): void;
        coopTarget(e: Enemy): void;
        coopCenter(): void;
        coopCountMul(): number;
        coopAlive(): number;
        coopCap(): number;
        coopTrim(): void;
        coopHpMul(): number;
        coopMirror(dt: number): void;
        coopVanish(e: Enemy): void;
        coopDealt(e: Enemy, dmg: number): void;
        coopKilled(e: Enemy): void;
        coopMaySpawnPickup(): boolean;
        coopPickId(kind: string, value: number, x: number, y: number): number;
        coopCollect(p: Pickup): boolean;
        coopXp(v: number): void;
        coopShot(s: ProjectileSpec): void;
        coopDown(): void;
        coopRise(): void;
        coopRevive(dt: number): void;
        coopDraw(dt: number): void;
        coopCull(): void;
        coopMatePet(m: Mate, near: boolean, dt: number): void;
        coopNear(x: number, y: number, pad: number): boolean;
        coopGhostKill(e: Enemy): void;
        coopLose(): void;
        coopOver(kind: string): void;
        coopChat(): void;
        coopToggleChat(): void;
    }
}

function n(v: unknown): number { return typeof v === 'number' && isFinite(v) ? v : 0; }
function arr(v: unknown): (number | string)[] { return Array.isArray(v) ? v as (number | string)[] : []; }
function r1(v: number): number { return Math.round(v * 10) / 10; }
function r2(v: number): number { return Math.round(v * 100) / 100; }
function nidOf(e: Enemy): number { return e.nid !== undefined ? e.nid : e.id; }

/** Game: Đấu Đội. Gắn vào Game.prototype trong Game.ts */
export const CoopMethods = {
    coopBegin(this: Game): void {
        const P = this.portrait, w = this.w, h = this.h;
        const ringG = mkGfx('CoopRings', this.underLayer);
        const infoL = mkLabel(this.hud, '', FS.body, PAL.textDim, 0, h / 2 - (P ? 190 : 150), { bold: true, outline: true, width: w - 40 });
        const chatL = mkLabel(this.hud, '', FS.note, WHITE, -w / 2 + 16, P ? -h / 2 + 330 : -60, { anchorX: 0, anchorY: 0, outline: true, width: P ? w - 120 : 380 });
        const chatBtn = P ? mkButton(this.hud, 'Nhắn', w / 2 - 58, -h / 2 + 130, 84, 40, BTN.social, () => this.coopToggleChat(), 16)
            : mkButton(this.hud, 'Nhắn', w / 2 - 374, -h / 2 + 36, 100, 50, BTN.social, () => this.coopToggleChat(), 17);
        this.coop = {
            host: Room.isHost, me: Room.me, mates: [],
            down: false, downX: 0, downY: 0, reviveT: 0,
            sendT: 0,
            byNid: new Map(), killed: new Map(),
            dmg: new Map(), claims: [], xp: 0, shots: [], hshots: [], pu: [], pk: [], grants: [],
            pickId: 1, netPick: 0, netSpawn: false, replay: false, remote: false,
            tx: 0, ty: 0, tself: true,
            ringKey: '', cullT: 0, infoDown: false, casting: false, ultN: 0, skKey: '', skT: 0,
            ringG, infoL, chatL, chatT: 0, chatPanel: null, chatBtn,
            offs: [],
        };
        this.coopSyncMembers();
        const c = this.coop;
        c.offs.push(Room.on('room', () => this.coopSyncMembers()));
        c.offs.push(Room.on('chat', () => this.coopChat()));
        // mất kết nối máy chủ: chơi tiếp một mình, máy này giữ quái
        c.offs.push(Room.on('left', () => { for (const m of c.mates.slice()) this.coopDropMate(m); if (!c.host) this.coopPromote(); }));
    },

    coopEnd(this: Game): void {
        const c = this.coop;
        if (!c) return;
        for (const o of c.offs) o();
        c.offs.length = 0;
    },

    coopMakeMate(this: Game, id: number, name: string, char: string): Mate {
        const ch = getCharacter(char);
        const node = mkNode('Mate', this.playerLayer, this.px, this.py);
        const petNode = mkNode('MatePet', this.auraLayer, this.px, this.py);
        petNode.setSiblingIndex(0); // như linh thú của mình: nằm sau aura và người
        const avatar = Avatar.create(node, ch.id, ch.weapon, ch.realms);
        if (!avatar) Art.cultivator(mkNode('Body', node).addComponent(Graphics), makePalette(ch.robe, ch.robe2, ch.hair, ch.accent, ch.weapon));
        mkLabel(node, name, FS.note, PAL.sky, 0, 52, { bold: true, outline: true });
        const bar = mkGfx('Bar', node, 0, 40);
        // chỉ báo ở mép màn hình khi đồng đội ngoài khung nhìn: chân dung, mũi tên, tên và khoảng cách
        const mark = mkNode('Mark', this.hud);
        const bg = mkGfx('Bg', mark);
        bg.fillColor = PAL.panel;
        bg.circle(0, 0, 28);
        bg.fill();
        bg.lineWidth = 2;
        bg.strokeColor = PAL.sky;
        bg.circle(0, 0, 28);
        bg.stroke();
        const arrow = mkGfx('Arrow', mark);
        arrow.fillColor = PAL.sky;
        arrow.moveTo(44, 0); arrow.lineTo(32, 8); arrow.lineTo(32, -8); arrow.close();
        arrow.fill();
        const face = mkNode('Face', mark, 0, -14);
        face.setScale(0.7, 0.7, 1);
        const markAv = Avatar.create(face, ch.id, ch.weapon, ch.realms);
        const markL = mkLabel(mark, name, FS.note, WHITE, 0, -42, { bold: true, outline: true });
        mark.active = false;
        const m: Mate = {
            id, name, char, x: this.px, y: this.py, tx: this.px, ty: this.py, seen: false,
            hp: 1, mhp: 1, dir: 0, moving: false, down: false, rv: 0, realm: 0, walkT: 0, face: 1, barK: -1, markDown: false, kit: null, ultN: -1,
            beast: '', pet: null, petNode, petX: this.px, petY: this.py, petFace: 1, petT: 0,
            node, avatar, bar, mark, arrow, markL, markAv,
        };
        m.kit = new MateKit(this, m, char, null);
        return m;
    },

    coopDropMate(this: Game, m: Mate): void {
        const c = this.coop!;
        const i = c.mates.indexOf(m);
        if (i >= 0) c.mates.splice(i, 1);
        if (m.kit) m.kit.destroy(); // dọn aura, node chiêu, Tuyệt Kỹ trước khi xoá nhân vật
        if (m.node.isValid) m.node.destroy();
        if (m.petNode.isValid) m.petNode.destroy();
        if (m.mark.isValid) m.mark.destroy();
    },

    /** danh sách phòng đổi: thêm / bớt đồng đội, chủ phòng rời thì người kế làm chủ */
    coopSyncMembers(this: Game): void {
        const c = this.coop!;
        if (!Room.code) return;
        const ids = new Set(Room.members.map((m) => m.id));
        for (const m of c.mates.slice()) if (!ids.has(m.id)) this.coopDropMate(m);
        for (const r of Room.members) {
            if (r.id === c.me || c.mates.some((m) => m.id === r.id)) continue;
            c.mates.push(this.coopMakeMate(r.id, r.name, r.char));
        }
        if (Room.isHost && !c.host) this.coopPromote();
        else if (!Room.isHost && c.host) this.coopDemote();
    },

    /** máy này thành máy chủ phòng: quái, vật phẩm đang thấy trở thành bản gốc, hẹn giờ sinh quái tính lại từ giờ */
    coopPromote(this: Game): void {
        const c = this.coop!;
        c.host = true;
        let maxN = 0, maxP = 0;
        for (const e of this.enemies) if (e.nid !== undefined) maxN = Math.max(maxN, e.nid);
        for (const p of this.pickups) maxP = Math.max(maxP, p.id);
        this.enemyId = Math.max(this.enemyId, maxN + 1);
        c.pickId = Math.max(c.pickId, maxP + 1);
        const t = this.time, B = BALANCE;
        this.spawnT = 0;
        this.nextElite = t + B.eliteEvery;
        this.nextTide = t + B.tideEvery;
        this.nextBoss = t + B.bossEvery;
        this.tribulation = t >= B.tribulationAt;
        c.killed.clear();
    },

    /**
     * Máy chủ phòng đang mở bảng chọn thẻ, Hồi Sinh Đan, thông báo: trận của đồng đội vẫn chạy.
     * Người chọn đứng yên và không trúng đòn, vì hurt chỉ nhận khi đang chơi
     */
    coopWorld(this: Game, dt: number): void {
        this.time += dt;
        this.rebuildGrid();
        this.updateSpawner(dt);
        this.updateEnemies(dt);
        this.updateProjectiles(dt);
        this.compactEnemies();
        this.fx.update(dt);
    },

    /** vào lại phòng sau khi rớt mạng mà đã có người khác giữ quái: bỏ vai máy chủ phòng, quái đang thấy theo id chung */
    coopDemote(this: Game): void {
        const c = this.coop!;
        c.host = false;
        c.byNid.clear();
        for (const e of this.enemies) {
            if (!e.alive) continue;
            e.nid = nidOf(e);
            c.byNid.set(e.nid, e);
        }
        c.pu = []; c.pk = []; c.grants = []; c.hshots = [];
    },

    /** mỗi khung hình, cả lúc đang mở bảng: đọc tin, gửi tin, vẽ đồng đội, cứu người */
    coopTick(this: Game, dt: number): void {
        const c = this.coop!;
        const inbox = Room.inbox.splice(0, Room.inbox.length);
        // hết ván: bỏ tin còn tới, không để tin máy chủ phòng cộng cấp, đột phá trên bảng kết quả
        if (this.state === 'over') return;
        // coopLose có thể kết thúc ván giữa vòng: dừng đọc ngay
        for (const it of inbox) { if ((this.state as string) === 'over') return; this.coopRead(it.f, it.d); }
        // đang ngã: đột phá, thẻ hồi máu, tăng sinh lực tối đa đều không làm sống lại, chỉ đồng đội cứu được
        if (c.down) this.hp = 0;
        if (this.char.casting && !c.casting) c.ultN++;
        c.casting = this.char.casting;
        c.sendT -= dt;
        if (c.sendT <= 0) {
            c.sendT = SEND_EVERY;
            this.coopSend();
        }
        if (!c.host && !this.tribulation && this.time >= BALANCE.tribulationAt) {
            this.tribulation = true;
            this.showBanner('THIÊN KIẾP GIÁNG LÂM', 'Yêu thú cuồng bạo. Trụ được bao lâu?', PAL.gold);
            Audio.play('tribulation');
            Audio.playMusic('tribulation');
        }
        if (c.down) this.coopRevive(dt);
        this.coopDraw(dt);
        const info = c.down ? 'Chờ đồng đội tới cứu' : '';
        setText(c.infoL, info);
        if (c.infoDown !== c.down) { c.infoDown = c.down; c.infoL.color = c.down ? PAL.soft : PAL.textDim; }
        c.cullT -= dt;
        if (c.cullT <= 0) { c.cullT = CULL_EVERY; this.coopCull(); }
        if (c.chatT > 0) { c.chatT -= dt; if (c.chatT <= 0) setText(c.chatL, ''); }
        // cả đội cùng ngã: hết ván, kể cả lúc đang mở bảng chọn thẻ
        if (c.down && c.mates.every((m) => m.down)) this.coopLose();
    },

    coopRead(this: Game, f: number, d: GMsg): void {
        const c = this.coop!;
        if (d.k === 'w') { if (!c.host && f === Room.host) this.coopSnapshot(d); return; }
        if (d.k === 'p') this.coopFromMate(f, d);
        // người ngã cuối cùng báo hết ván: máy đó dừng ngay nên không kịp gửi tin ngã thường
        else if (d.k === 'end' && c.down) this.coopLose();
    },

    coopLose(this: Game): void {
        if (this.state === 'over') return;
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        this.resumeT = 0;
        this.finish('dead');
    },

    coopFromMate(this: Game, f: number, d: GMsg): void {
        const c = this.coop!;
        const m = c.mates.find((o) => o.id === f);
        if (!m) return;
        m.tx = n(d.x); m.ty = n(d.y);
        if (!m.seen) { m.x = m.tx; m.y = m.ty; m.seen = true; }
        m.hp = n(d.hp); m.mhp = Math.max(1, n(d.mh));
        m.dir = n(d.d); m.moving = d.m === 1; m.rv = n(d.rv);
        if (m.down !== (d.dn === 1)) {
            m.down = d.dn === 1;
            if (m.avatar && m.avatar.sprite) m.avatar.sprite.color = m.down ? DOWN_TINT : NORMAL_TINT;
        }
        const bt = typeof d.bt === 'string' ? d.bt : '';
        if (bt !== m.beast) {
            m.beast = bt;
            m.petNode.destroyAllChildren();
            m.pet = null;
            if (bt) Sprites.loadBeasts(['beast_' + bt]);
            if (m.kit) m.kit.host.beast = BEASTS.find((b) => b.id === bt) || null;
        }
        if (m.kit && typeof d.sk === 'string') m.kit.sync(n(d.tr), d.sk, arr(d.ss).map((v) => +v || 0));
        // số lần thi triển tăng: diễn Tuyệt Kỹ của đồng đội. Tin đầu tiên chỉ ghi nhận, không diễn lại chiêu cũ
        const u = n(d.u);
        if (m.ultN < 0) m.ultN = u;
        else if (u > m.ultN) { m.ultN = u; if (m.kit && m.seen && this.coopNear(m.x, m.y, 200)) m.kit.ult(); }
        const realm = n(d.r);
        if (realm !== m.realm) {
            // đột phá: chớp sáng và vòng sóng tại chỗ đồng đội, như của mình nhưng không rung màn hình
            if (realm > m.realm && m.seen && this.coopNear(m.x, m.y, 200)) {
                const col = this.realmCols[realm] || WHITE;
                if (m.avatar) m.avatar.lookFlash = 0.9;
                this.fx.ring(m.x, m.y, 16, 240 + realm * 24, col, 0.7, 10);
                this.fx.ring(m.x, m.y, 10, 170 + realm * 18, WHITE, 0.55, 5);
                this.fx.burst(m.x, m.y, col, 40, 380, 4, 1.0);
            }
            m.realm = realm;
            if (m.avatar) m.avatar.setRealm(realm);
        }
        // đạn của đồng đội: chỉ để nhìn, không gây sát thương. Đồng đội ở xa thì bỏ, khỏi vẽ đạn ngoài màn hình
        const s = this.coopNear(m.tx, m.ty, 400) ? arr(d.s) : [];
        c.replay = true;
        for (let i = 0; i + 5 < s.length; i += 6) {
            this.spawnProjectile({ kind: String(s[i]), x: +s[i + 1], y: +s[i + 2], angle: +s[i + 3], speed: +s[i + 4], life: +s[i + 5], dmg: 0, pierce: 0, radius: 1, child: true });
            this.projectiles[this.projectiles.length - 1].ghost = true;
            // đòn kiếm thường: vung tay như nhân vật của mình
            if (s[i] === 'sword' && m.avatar && !m.avatar.acting && !(m.kit && m.kit.ch.casting)) m.avatar.act('atk', 0.14);
        }
        c.replay = false;
        if (!c.host) return;
        // máy chủ phòng: nhận sát thương, vật phẩm, tu vi đồng đội gửi về
        const dm = arr(d.dm);
        if (dm.length) {
            const map = new Map<number, Enemy>();
            for (const e of this.enemies) if (e.alive) map.set(nidOf(e), e);
            c.remote = true;
            for (let i = 0; i + 1 < dm.length; i += 2) {
                const e = map.get(+dm[i]);
                if (!e || !e.alive) continue;
                e.hp -= +dm[i + 1];
                e.flashT = 0.08;
                e.flash.active = true;
                if (e.elite || e.boss) this.drawBar(e);
                if (e.hp <= 0) this.killEnemy(e);
            }
            c.remote = false;
        }
        const pk = arr(d.pk);
        const xm = Math.max(0.1, n(d.xm) || 1);
        for (const id of pk) {
            const p = this.pickups.find((q) => q.alive && q.id === +id);
            if (!p) continue;
            p.alive = false;
            p.node.active = false;
            this.pickupPool[p.kind].push(p.node);
            c.pk.push(p.id);
            if (p.kind.charAt(0) === 'x') this.addXp(p.value * xm / this.stats.xpMult);
            else c.grants.push(f, PICK_KINDS.indexOf(p.kind), p.value);
        }
        if (n(d.xp) > 0) this.addXp(n(d.xp) / this.stats.xpMult);
    },

    coopSnapshot(this: Game, d: GMsg): void {
        const c = this.coop!;
        const t = n(d.t);
        if (Math.abs(this.time - t) > 0.25) this.time = t;
        this.kills = n(d.kl);
        this.coopLevelTo(n(d.lv), n(d.xp), n(d.xn));
        const e = arr(d.e), seen = new Set<number>();
        for (let i = 0; i + 6 < e.length; i += 7) {
            const nid = +e[i];
            const k = c.killed.get(nid);
            if (k !== undefined && this.time - k < KILLED_KEEP) continue;
            let en = c.byNid.get(nid);
            if (!en || !en.alive) {
                const def = DEFS[+e[i + 1]];
                if (!def) continue;
                const fl = +e[i + 2];
                c.netSpawn = true;
                en = this.spawnEnemy(def, (fl & 1) !== 0, (fl & 2) !== 0, +e[i + 3], +e[i + 4]) || undefined;
                c.netSpawn = false;
                if (!en) continue;
                en.nid = nid;
                en.hp = +e[i + 5];
                en.node.active = this.coopNear(en.x, en.y, CULL_PAD);
                c.byNid.set(nid, en);
                if (en.boss) {
                    this.showBanner('YÊU VƯƠNG XUẤT HIỆN', def.name + ' giáng lâm!', hex(def.c1));
                    Audio.play('boss');
                    if (!this.tribulation) Audio.playMusic('boss');
                }
            }
            seen.add(nid);
            en.nx = +e[i + 3];
            en.ny = +e[i + 4];
            en.maxHp = +e[i + 6];
            // sát thương máy mình vừa gửi có thể chưa tới máy chủ phòng: giữ số máu thấp hơn
            en.hp = Math.min(en.hp, +e[i + 5]);
            if (en.elite || en.boss) this.drawBar(en);
        }
        for (const [nid, en] of c.byNid) {
            if (seen.has(nid)) continue;
            c.byNid.delete(nid);
            if (en.alive) this.coopVanish(en);
        }
        for (const [nid, at] of c.killed) if (this.time - at > KILLED_KEEP) c.killed.delete(nid);
        const pu = arr(d.pu);
        for (let i = 0; i + 4 < pu.length; i += 5) {
            const kind = PICK_KINDS[+pu[i + 1]];
            if (!kind) continue;
            c.netPick = +pu[i];
            this.spawnPickup(kind, +pu[i + 2], +pu[i + 3], +pu[i + 4]);
            c.netPick = 0;
        }
        const pk = arr(d.pk);
        if (pk.length) {
            const gone = new Set(pk.map((v) => +v));
            for (const p of this.pickups) {
                if (!p.alive || !gone.has(p.id)) continue;
                p.alive = false;
                p.node.active = false;
                this.pickupPool[p.kind].push(p.node);
            }
        }
        const g = arr(d.g);
        for (let i = 0; i + 2 < g.length; i += 3) {
            const kind = PICK_KINDS[+g[i + 1]];
            if (+g[i] === c.me && kind) this.applyPickup(kind, +g[i + 2]);
        }
        const hs = arr(d.hs);
        c.replay = true;
        for (let i = 0; i + 7 < hs.length; i += 8) {
            if (!this.coopNear(+hs[i + 1], +hs[i + 2], 700)) continue; // đạn địch bắn đồng đội ở xa, không bay tới được đây
            this.spawnProjectile({ kind: String(hs[i]), x: +hs[i + 1], y: +hs[i + 2], angle: +hs[i + 3], speed: +hs[i + 4], dmg: +hs[i + 5], life: +hs[i + 6], radius: +hs[i + 7], pierce: 0, hostile: true });
        }
        c.replay = false;
    },

    coopSend(this: Game): void {
        const c = this.coop!;
        const p: GMsg = {
            k: 'p', x: Math.round(this.px), y: Math.round(this.py), hp: Math.ceil(this.hp), mh: Math.round(this.stats.maxHp),
            d: this.playerDir, m: this.moving && !c.down ? 1 : 0, dn: c.down ? 1 : 0, rv: r1(c.reviveT / REVIVE_TIME), r: this.realm,
            bt: this.beast ? this.beast.id : '', u: c.ultN,
        };
        const sk = this.char.tierNow + '|' + this.actives.map((a) => a.def.id + ':' + a.level).join(',');
        c.skT -= SEND_EVERY;
        if (sk !== c.skKey || c.skT <= 0) {
            const st = this.stats;
            c.skKey = sk;
            c.skT = 2;
            p.tr = this.char.tierNow;
            p.sk = sk.slice(sk.indexOf('|') + 1);
            p.ss = [r2(st.areaMult), r2(st.cdMult), st.projBonus, r2(st.dmgMult), st.bellCut || 0, r2(st.thiGuard || 0)];
        }
        if (c.shots.length) { p.s = c.shots; c.shots = []; }
        if (!c.host) {
            if (c.dmg.size) {
                const dm: number[] = [];
                for (const [id, v] of c.dmg) dm.push(id, v);
                p.dm = dm;
                c.dmg.clear();
            }
            if (c.claims.length) { p.pk = c.claims; c.claims = []; p.xm = r1(this.stats.xpMult); }
            if (c.xp > 0) { p.xp = Math.round(c.xp); c.xp = 0; }
        }
        Room.g(p);
        if (!c.host) return;
        const e: number[] = [];
        for (const en of this.enemies) {
            if (!en.alive) continue;
            const idx = DEF_IDX.get(en.def.id);
            if (idx === undefined) continue;
            e.push(nidOf(en), idx, (en.elite ? 1 : 0) | (en.boss ? 2 : 0), Math.round(en.x), Math.round(en.y), Math.ceil(en.hp), Math.round(en.maxHp));
        }
        const w: GMsg = { k: 'w', t: Math.round(this.time * 100) / 100, lv: this.level, xp: Math.round(this.xp), xn: this.xpNeed, kl: this.kills, e };
        if (c.pu.length) { w.pu = c.pu; c.pu = []; }
        if (c.pk.length) { w.pk = c.pk; c.pk = []; }
        if (c.grants.length) { w.g = c.grants; c.grants = []; }
        if (c.hshots.length) { w.hs = c.hshots; c.hshots = []; }
        Room.g(w);
    },

    /** tu vi chung: lên cấp, đột phá theo cấp của máy chủ phòng; Yêu Vương do máy chủ phòng gọi */
    coopLevelTo(this: Game, lv: number, xp: number, xn: number): void {
        if (lv <= 0) return;
        while (this.level < lv) {
            this.level++;
            this.pendingLevels++;
            const nr = realmOfLevel(this.level, this.realms);
            if (nr > this.realm) { this.realm = nr; this.breakthrough(); }
        }
        this.xp = xp;
        this.xpNeed = xn || xpForLevel(this.level);
    },

    /** quái đuổi người gần nhất còn đứng */
    coopTarget(this: Game, e: Enemy): void {
        const c = this.coop!;
        let best = c.down ? Infinity : (e.x - this.px) ** 2 + (e.y - this.py) ** 2;
        c.tx = this.px; c.ty = this.py; c.tself = true;
        for (const m of c.mates) {
            if (m.down || !m.seen) continue;
            const d = (e.x - m.x) ** 2 + (e.y - m.y) ** 2;
            if (d < best) { best = d; c.tx = m.x; c.ty = m.y; c.tself = false; }
        }
    },

    /** tâm sinh quái: một người còn đứng bất kỳ */
    coopCenter(this: Game): void {
        const c = this.coop!;
        const list: { x: number; y: number }[] = c.down ? [] : [{ x: this.px, y: this.py }];
        for (const m of c.mates) if (!m.down && m.seen) list.push(m);
        const p = list.length ? list[Math.floor(Math.random() * list.length)] : { x: this.px, y: this.py };
        c.tx = p.x; c.ty = p.y;
    },

    /** số người còn đứng, người ngã không đánh được nên không tính vào số quái và máu quái */
    coopAlive(this: Game): number {
        const c = this.coop;
        if (!c) return 1;
        let n = c.down ? 0 : 1;
        for (const m of c.mates) if (!m.down) n++;
        return Math.max(1, n);
    },

    coopCountMul(this: Game): number {
        return this.coop ? 1 + BALANCE.coopCount * (this.coopAlive() - 1) : 1;
    },

    coopCap(this: Game): number {
        return Math.min(MAX_ENEMIES, BALANCE.coopCap * this.coopAlive());
    },

    /**
     * Có người ngã thì quái của người đó kéo hết về người còn đứng, dồn kín màn hình làm tụt khung hình.
     * Máy chủ phòng bỏ bớt quái thường ở xa mọi người còn đứng cho về trần
     */
    coopTrim(this: Game): void {
        const c = this.coop!;
        let over = this.enemies.length - this.coopCap();
        if (over <= 0) return;
        const pts: { x: number; y: number }[] = c.down ? [] : [{ x: this.px, y: this.py }];
        for (const m of c.mates) if (!m.down && m.seen) pts.push(m);
        const keep = this.spawnDist() * 1.2, keep2 = keep * keep;
        for (const e of this.enemies) {
            if (over <= 0) break;
            if (!e.alive || e.boss || e.elite) continue;
            let near = false;
            for (const p of pts) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < keep2) { near = true; break; }
            if (near) continue;
            e.alive = false;
            e.node.active = false;
            this.enemyPool[e.def.id].push({ node: e.node, body: e.body, flash: e.flash, ring: e.ring, bar: e.bar, sprite: e.sprite });
            over--;
        }
    },

    coopHpMul(this: Game): number {
        return this.coop ? 1 + BALANCE.coopHp * (this.coopAlive() - 1) : 1;
    },

    /** máy không giữ quái: quái trượt về vị trí máy chủ phòng gửi, cắn người của máy này khi chạm */
    coopMirror(this: Game, dt: number): void {
        const c = this.coop!;
        const k = 1 - Math.exp(-10 * dt);
        for (const e of this.enemies) {
            if (!e.alive) continue;
            const tx = e.nx !== undefined ? e.nx : e.x, ty = e.ny !== undefined ? e.ny : e.y;
            const mx = tx - e.x, my = ty - e.y;
            e.x += mx * k;
            e.y += my * k;
            e.node.setPosition(e.x, e.y);
            const dx = this.px - e.x, dy = this.py - e.y;
            if (e.atkT > 0) e.atkT -= dt;
            if (!c.down && dx * dx + dy * dy < (e.radius + PLAYER_R) ** 2 && e.atkT <= 0) {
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
            const len = Math.hypot(mx, my);
            if (e.boss || this.visible(e)) this.animateEnemy(e, len > 1 ? mx / len : 0, len > 1 ? my / len : 0, dt);
        }
    },

    /** quái máy chủ phòng không còn gửi: bị đồng đội hạ */
    coopVanish(this: Game, e: Enemy): void {
        e.alive = false;
        e.node.active = false;
        this.enemyPool[e.def.id].push({ node: e.node, body: e.body, flash: e.flash, ring: e.ring, bar: e.bar, sprite: e.sprite });
        if (this.visible(e)) this.fx.spr(SMOKE, e.x, e.y + 4, 64, 0.45, { vy: 25 });
        this.coopGhostKill(e);
        if (e.boss) {
            Audio.play('bossdie');
            if (!this.tribulation && !this.enemies.some((o) => o.alive && o.boss)) Audio.playMusic('battle');
        }
    },

    coopDealt(this: Game, e: Enemy, dmg: number): void {
        const c = this.coop!;
        if (c.host || e.nid === undefined) return;
        c.dmg.set(e.nid, (c.dmg.get(e.nid) || 0) + Math.ceil(dmg));
    },

    coopKilled(this: Game, e: Enemy): void {
        const c = this.coop!;
        if (c.host || e.nid === undefined) return;
        c.killed.set(e.nid, this.time);
        c.byNid.delete(e.nid);
    },

    coopMaySpawnPickup(this: Game): boolean {
        const c = this.coop!;
        return c.host || c.netPick > 0;
    },

    coopPickId(this: Game, kind: string, value: number, x: number, y: number): number {
        const c = this.coop!;
        if (!c.host) return c.netPick;
        const id = c.pickId++;
        c.pu.push(id, PICK_KINDS.indexOf(kind), value, Math.round(x), Math.round(y));
        return id;
    },

    /** nhặt vật phẩm: máy chủ phòng nhận ngay, máy khác xin máy chủ phòng rồi chờ phần thưởng */
    coopCollect(this: Game, p: Pickup): boolean {
        const c = this.coop!;
        if (c.host) { c.pk.push(p.id); return true; }
        c.claims.push(p.id);
        return false;
    },

    coopXp(this: Game, v: number): void {
        this.coop!.xp += v * this.stats.xpMult;
    },

    coopShot(this: Game, s: ProjectileSpec): void {
        const c = this.coop!;
        // chiêu và Tuyệt Kỹ đã chạy thật trên máy đồng đội, chỉ gửi đòn thường, linh thú, đạn địch
        if (c.replay || (!s.hostile && this.dmgSrc && this.dmgSrc !== 'beast')) return;
        const ang = Math.round(s.angle * 100) / 100;
        if (s.hostile) {
            if (c.host && c.hshots.length < 8 * 60) c.hshots.push(s.kind, Math.round(s.x), Math.round(s.y), ang, Math.round(s.speed), Math.round(s.dmg), r1(s.life), s.radius);
        } else if (!s.child && c.shots.length < 6 * 12) {
            c.shots.push(s.kind, Math.round(s.x), Math.round(s.y), ang, Math.round(s.speed), r1(s.life));
        }
    },

    /** hết máu trong Đấu Đội: ngã tại chỗ chờ đồng đội cứu */
    coopDown(this: Game): void {
        const c = this.coop!;
        c.down = true;
        this.coopDowned = true;
        c.downX = this.px;
        c.downY = this.py;
        c.reviveT = 0;
        this.hp = 0;
        this.joyActive = false;
        this.joyG.clear();
        if (this.playerSprite) this.playerSprite.color = DOWN_TINT;
        this.hurtNode.active = false;
        Audio.play('hurt');
    },

    coopRise(this: Game): void {
        const c = this.coop!;
        c.down = false;
        this.coopDowned = false;
        c.reviveT = 0;
        this.hp = Math.round(this.stats.maxHp * 0.5);
        this.iframe = 2;
        if (this.playerSprite) this.playerSprite.color = NORMAL_TINT;
        this.fx.ring(this.px, this.py, 10, 200, PAL.jade, 0.6, 6);
        this.floatText(this.px, this.py + 60, 'HỒI SINH', PAL.jade, 24);
        Audio.play('heal');
    },

    /** đồng đội đứng trong vòng quanh chỗ ngã đủ 5 giây thì sống lại; rời vòng thì tính lại từ đầu */
    coopRevive(this: Game, dt: number): void {
        const c = this.coop!;
        const near = c.mates.some((m) => !m.down && m.seen && (m.x - c.downX) ** 2 + (m.y - c.downY) ** 2 < REVIVE_R * REVIVE_R);
        c.reviveT = near ? c.reviveT + dt : 0;
        if (c.reviveT >= REVIVE_TIME) this.coopRise();
    },

    /**
     * Đấu Đội rải quái và vật phẩm quanh nhiều người, phần lớn nằm ngoài màn hình máy này.
     * Engine 2D không tự bỏ vẽ node ngoài khung nên tắt node ở xa; máy chủ phòng dọn vật phẩm xa mọi người như chơi đơn
     */
    coopCull(this: Game): void {
        const c = this.coop!;
        const z = this.zoom, cx = isNaN(this.camX) ? this.px : this.camX, cy = isNaN(this.camY) ? this.py : this.camY;
        const hw = this.w / 2 / z + CULL_PAD, hh = this.h / 2 / z + CULL_PAD;
        for (const e of this.enemies) {
            if (!e.alive) continue;
            const on = Math.abs(e.x - cx) < hw && Math.abs(e.y - cy) < hh;
            if (e.node.active !== on) e.node.active = on;
        }
        if (c.host) this.coopTrim();
        const far = this.spawnDist() * 2.5, far2 = far * far;
        for (const p of this.pickups) {
            if (!p.alive) continue;
            if (c.host && !p.magnet) {
                let d2 = c.down ? Infinity : (p.x - this.px) ** 2 + (p.y - this.py) ** 2;
                for (const m of c.mates) if (m.seen) d2 = Math.min(d2, (p.x - m.x) ** 2 + (p.y - m.y) ** 2);
                if (d2 > far2) {
                    p.alive = false;
                    p.node.active = false;
                    this.pickupPool[p.kind].push(p.node);
                    c.pk.push(p.id);
                    continue;
                }
            }
            const on = Math.abs(p.x - cx) < hw && Math.abs(p.y - cy) < hh;
            if (p.node.active !== on) p.node.active = on;
        }
    },

    /** điểm thế giới có nằm trong khung nhìn máy này, nới thêm pad */
    coopNear(this: Game, x: number, y: number, pad: number): boolean {
        const z = this.zoom, cx = isNaN(this.camX) ? this.px : this.camX, cy = isNaN(this.camY) ? this.py : this.camY;
        return Math.abs(x - cx) < this.w / 2 / z + pad && Math.abs(y - cy) < this.h / 2 / z + pad;
    },

    /** vẽ đồng đội, vòng cứu người và chỉ báo ngoài màn hình */
    coopDraw(this: Game, dt: number): void {
        const c = this.coop!;
        const g = c.ringG;
        const ring = (x: number, y: number, k: number) => {
            g.lineWidth = 3;
            g.strokeColor = rgba(255, 138, 122, 150);
            g.circle(x, y, REVIVE_R);
            g.stroke();
            if (k <= 0) return;
            g.lineWidth = 6;
            g.strokeColor = PAL.jade;
            g.arc(x, y, REVIVE_R, Math.PI / 2, Math.PI / 2 - Math.PI * 2 * Math.min(1, k), false);
            g.stroke();
        };
        // vòng cứu người: chỉ vẽ lại khi vị trí hay tiến độ đổi, Graphics dựng lại lưới mỗi lần clear
        const rk: number[] = [];
        if (c.down) rk.push(Math.round(c.downX), Math.round(c.downY), Math.round(c.reviveT / REVIVE_TIME * 40));
        for (const m of c.mates) if (m.down && m.seen) rk.push(Math.round(m.tx), Math.round(m.ty), Math.round(m.rv * 40));
        const key = rk.join(',');
        if (key !== c.ringKey) {
            c.ringKey = key;
            g.clear();
            for (let i = 0; i + 2 < rk.length; i += 3) ring(rk[i], rk[i + 1], rk[i + 2] / 40);
        }
        const k = 1 - Math.exp(-12 * dt);
        const hw = this.w / 2, hh = this.h / 2, z = this.zoom, P = this.portrait;
        for (const m of c.mates) {
            m.x += (m.tx - m.x) * k;
            m.y += (m.ty - m.y) * k;
            if (m.tx - m.x > 2) m.face = 1; else if (m.tx - m.x < -2) m.face = -1;
            m.node.setPosition(m.x, m.y);
            // đồng đội ở xa: tắt hình, khỏi đổi khung hoạt ảnh
            const near = m.seen && this.coopNear(m.x, m.y, 200);
            if (m.node.active !== near) m.node.active = near;
            this.coopMatePet(m, near, dt);
            if (m.kit) m.kit.update(dt, near);
            if (m.moving) m.walkT += dt;
            if (near && m.avatar) m.avatar.update(dt, this.time, m.moving, m.dir, m.moving ? Math.floor(m.walkT * WALK_FPS) % 4 : 0);
            const bk = Math.round(Math.max(0, Math.min(1, m.hp / m.mhp)) * 40);
            if (bk !== m.barK) {
                m.barK = bk;
                const b = m.bar;
                b.clear();
                b.fillColor = PAL.panelDeep;
                b.rect(-20, 0, 40, 5);
                b.fill();
                b.fillColor = PAL.hp;
                b.rect(-20, 0, bk, 5);
                b.fill();
            }
            // ngoài khung nhìn: đặt chỉ báo trên mép màn hình theo hướng tới đồng đội
            const sx = (m.x - this.camX) * z, sy = (m.y + 20 - this.camY) * z;
            const on = Math.abs(sx) < hw - 20 && Math.abs(sy) < hh - 20;
            const showMark = m.seen && !on;
            if (m.mark.active !== showMark) m.mark.active = showMark;
            if (on || !m.seen) continue;
            const ex = hw - 56, ey = hh - (P ? 130 : 100);
            const f = Math.min(ex / Math.max(1e-3, Math.abs(sx)), ey / Math.max(1e-3, Math.abs(sy)));
            m.mark.setPosition(sx * f, sy * f);
            m.arrow.node.angle = Math.atan2(sy, sx) * 180 / Math.PI;
            if (m.markAv) m.markAv.update(dt, this.time, false, 0, 0);
            const dist = Math.round(Math.hypot(m.x - this.px, m.y - this.py) / PX_PER_M);
            // xa thì làm tròn 5m: chữ đổi ít, đỡ dựng lại ảnh chữ liên tục khi đang chạy
            setText(m.markL, m.name + ' · ' + (dist > 30 ? Math.round(dist / 5) * 5 : dist) + 'm');
            if (m.markDown !== m.down) { m.markDown = m.down; m.markL.color = m.down ? PAL.soft : WHITE; }
        }
    },

    /** quái chết gần đồng đội: báo cho nhân vật đồng đội trên máy này, vd. Thi Tu dựng xác */
    coopGhostKill(this: Game, e: Enemy): void {
        for (const m of this.coop!.mates) {
            if (m.kit && !m.down && Math.abs(e.x - m.x) < 500 && Math.abs(e.y - m.y) < 500 && this.coopNear(m.x, m.y, 200)) m.kit.kill(e);
        }
    },

    /** linh thú đồng đội bay sau lưng chủ, giống updatePet nhưng không lao cắn */
    coopMatePet(this: Game, m: Mate, near: boolean, dt: number): void {
        const petOn = near && !!m.beast;
        if (m.petNode.active !== petOn) m.petNode.active = petOn;
        if (!petOn) return;
        const tx = m.x - 46 * m.face, ty = m.y - PLAYER_FOOT + 6;
        if (!m.pet) {
            const B = BEASTS.find((b) => b.id === m.beast);
            // dải hình nạp riêng: chưa xong thì khung hình sau thử lại
            if (!B || !Sprites.strip('beast_' + B.id)) return;
            m.pet = beastView(m.petNode, B, PET_SIZE);
            if (!m.pet) return;
            const sh = mkGfx('Shadow', m.petNode);
            sh.fillColor = rgba(0, 0, 0, 70);
            sh.ellipse(0, 0, PET_SIZE * 0.28, PET_SIZE * 0.08); sh.fill();
            sh.node.setSiblingIndex(0);
            m.petX = tx; m.petY = ty;
        }
        const ox = m.petX, oy = m.petY;
        if (Math.abs(tx - ox) + Math.abs(ty - oy) > 600) { m.petX = tx; m.petY = ty; }
        else { const k = 1 - Math.exp(-3.5 * dt); m.petX += (tx - ox) * k; m.petY += (ty - oy) * k; }
        const vx = (m.petX - ox) / Math.max(dt, 1e-4), sp = Math.hypot(m.petX - ox, m.petY - oy) / Math.max(dt, 1e-4);
        if (sp > 25) { if (Math.abs(vx) > 15) m.petFace = vx > 0 ? 1 : -1; }
        else if (Math.abs(m.x - m.petX) > 8) m.petFace = m.x > m.petX ? 1 : -1;
        m.petT += dt * (sp > 25 ? 1 : 0.5);
        if (m.pet.walk) m.pet.walk(m.petT);
        m.petNode.setPosition(m.petX, m.petY);
        m.pet.node.setPosition(0, PET_SIZE * 0.4 + Math.sin(this.time * 2.2 + m.id) * 4);
        m.pet.node.setScale(m.petFace, 1, 1);
    },

    /** máy chủ phòng báo hết ván để máy chủ ghi Thiên Bảng đội */
    coopOver(this: Game, kind: string): void {
        const c = this.coop!;
        if (kind === 'dead') Room.g({ k: 'end' });
        if (c.host && kind === 'dead') Room.over(Math.round(this.time * 10) / 10, this.level, this.kills);
        if (c.chatPanel) { c.chatPanel.destroy(); c.chatPanel = null; }
        c.chatBtn.active = false;
    },

    /** vài dòng chat đội mới nhất ở mép trái, tự ẩn sau 10 giây */
    coopChat(this: Game): void {
        const c = this.coop!;
        setText(c.chatL, Room.chatLog.slice(-4).map((l) => l.name + ': ' + l.text).join('\n'));
        c.chatT = 10;
    },

    /** khung nhắn đội: câu nhắn nhanh và ô gõ, trận vẫn chạy */
    coopToggleChat(this: Game): void {
        const c = this.coop!;
        if (c.chatPanel) { c.chatPanel.destroy(); c.chatPanel = null; return; }
        if (this.state === 'over') return;
        const P = this.portrait, w = this.w, h = this.h;
        const pw = Math.min(560, w - 24), ph = 132;
        const box = mkNode('CoopChat', this.hud, 0, P ? -h / 2 + 400 : -h / 2 + 190, pw, ph);
        panel(mkGfx('Panel', box), -pw / 2, -ph / 2, pw, ph, RAD.big, PAL.panel, PAL.violet, 2);
        const qw = (pw - 24 - 3 * 8) / 4;
        const send = (t: string) => {
            Room.say(t);
            if (c.chatPanel) { c.chatPanel.destroy(); c.chatPanel = null; }
        };
        QUICK.forEach((t, i) => mkButton(box, t, -pw / 2 + 12 + qw / 2 + i * (qw + 8), ph / 2 - 32, qw, 40, BTN.normal, () => send(t), FS.note));
        const bw = P ? 72 : 90, iw = pw - 24 - bw - 8;
        const eb = mkInput(box, -pw / 2 + 12 + iw / 2, -ph / 2 + 34, iw, 44, 'Nhắn cho đội', false, FS.button);
        eb.maxLength = 120;
        const typed = () => { const t = eb.string.trim(); if (t) send(t); };
        eb.node.on(EditBox.EventType.EDITING_RETURN, typed);
        mkButton(box, 'Gửi', pw / 2 - 12 - bw / 2, -ph / 2 + 34, bw, 44, BTN.ok, typed, FS.button);
        this.keys = {};
        c.chatPanel = box;
    },
};
