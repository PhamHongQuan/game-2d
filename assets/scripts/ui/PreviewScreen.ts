import { Node, Graphics, Color, Label, Sprite, Mask, UITransform, EventTouch } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, setText, labelHeight, WHITE } from '../core/UI';
import type { CharacterDef } from '../data/Characters';
import { REALMS } from '../data/Realms';
import { BALANCE } from '../data/Balance';
import { Aura } from '../game/Aura';
import { Avatar } from '../game/Avatar';
import { Fx } from '../game/Fx';
import { Sprites } from '../game/Sprites';
import { SKILLS, Skill, SkillDef } from '../game/Skills';
import type { GameApi, Enemy, PlayerStats, ProjectileSpec } from '../game/Types';

const PROJ_SIZE: { [k: string]: number } = { sword: 72, orbit: 72 };
const PROJ_ANGLE: { [k: string]: number } = { sword: -90, orbit: -90 };
const SPARK = ['fx_spark_0', 'fx_spark_1', 'fx_spark_2', 'fx_spark_3', 'fx_spark_4'];
const CIRCLE = ['fx_circle_0', 'fx_circle_1', 'fx_circle_2', 'fx_circle_3'];
const RUNEBURST = ['fx_runeburst_0', 'fx_runeburst_1', 'fx_runeburst_2', 'fx_runeburst_3', 'fx_runeburst_4', 'fx_runeburst_5'];
// vị trí các tượng đá luyện công quanh nhân vật
const DUMMY_POS = [[-230, 120], [230, 130], [-250, -120], [240, -130], [0, 220], [0, -215], [-80, 40], [90, -30]];
const ARENA_W = 760, ARENA_H = 560, ZOOM = 0.9;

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
    private char: CharacterDef;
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
    private descLs: Label[] = [];
    private descTop = 0;
    private realmL: Label;
    private realmDescL: Label;
    private realmGroup: Node[] = [];
    private realmY0: number[] = [];
    private dummyId = 1;
    private tmp = new Color();
    private onClose: () => void;

    constructor(parent: Node, w: number, h: number, char: CharacterDef, onClose: () => void) {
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
        this.stats = this.calcStats();

        // ---------- sân tập (bên trái, có mặt nạ cắt viền) ----------
        const ax = -w / 2 + 24 + ARENA_W / 2, ay = -14;
        const frame = mkGfx('ArenaFrame', this.root, ax, ay);
        panel(frame, -ARENA_W / 2 - 6, -ARENA_H / 2 - 6, ARENA_W + 12, ARENA_H + 12, 14, rgba(20, 26, 40, 255), hex(char.robe2), 3);
        const clip = mkNode('ArenaClip', this.root, ax, ay, ARENA_W, ARENA_H);
        const mask = clip.addComponent(Mask);
        mask.type = Mask.Type.GRAPHICS_RECT;
        this.world = mkNode('World', clip);
        this.world.setScale(ZOOM, ZOOM, 1);
        this.buildGround();
        this.underLayer = mkNode('Under', this.world);
        const auraLayer = mkNode('AuraLayer', this.world);
        const actors = mkNode('Actors', this.world);
        this.projLayer = mkNode('Proj', this.world);
        this.fx = new Fx(this.world);
        this.textLayer = mkNode('Texts', this.world);
        this.aura = new Aura(auraLayer);
        for (let i = 0; i < DUMMY_POS.length; i++) this.makeDummy(actors, DUMMY_POS[i][0], DUMMY_POS[i][1]);
        this.avatar = Avatar.create(actors, char.id);
        this.aura.front.parent = this.projLayer; // lớp trước nhân vật (mây kiếp, sét...)
        mkLabel(this.root, 'LUYỆN CÔNG TRƯỜNG', 22, hex('#ffd76a'), ax, ay + ARENA_H / 2 - 24, { bold: true, outline: true });

        // ---------- bảng điều khiển (bên phải) ----------
        const px0 = ax + ARENA_W / 2 + 24, pw = w / 2 - 24 - px0, pcx = px0 + pw / 2;
        const pg = mkGfx('Panel', this.root);
        panel(pg, px0, -h / 2 + 16, pw, h - 32, 14, rgba(18, 22, 36, 240), rgba(255, 255, 255, 40), 2);
        this.selG = mkGfx('Sel', this.root);
        let y = h / 2 - 44;
        mkLabel(this.root, char.name + ' · ' + char.title, 18, WHITE, pcx, y, { bold: true, outline: true });
        y -= 34;
        mkLabel(this.root, 'CÔNG PHÁP', 15, hex('#9fd8ff'), px0 + 18, y, { anchorX: 0, bold: true });
        y -= 28;
        // lưới chiêu: 3 cột x 2 hàng mỗi trang; nhiều hơn 6 chiêu thì chia trang bằng < >
        const cols = 3, gx = 6, bw = (pw - 36 - gx * (cols - 1)) / cols, rowH = 36, perPage = this.perPage;
        const skY = y;
        for (let i = 0; i < this.defs.length; i++) {
            const d = this.defs[i];
            this.skillBtns.push(mkButton(this.root, d.name, 0, 0, bw, 30, '#2a3448', () => this.selectSkill(i), 13));
        }
        const pages = Math.max(1, Math.ceil(this.defs.length / perPage));
        const pagerY = skY - 2 * rowH - 6;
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
            mkButton(this.root, '<', px0 + 38, pagerY, 40, 26, '#2a3448', () => turn(-1), 14),
            mkButton(this.root, '>', px0 + pw - 38, pagerY, 40, 26, '#2a3448', () => turn(1), 14),
        ];
        this.pageL = mkLabel(this.root, '', 14, WHITE, pcx, pagerY, { bold: true });
        this.pagerNodes = pager.concat([this.pageL.node]);
        this.pagerNodes.forEach(n => n.active = pages > 1);
        this.skillLayout();
        y = pagerY - 30;
        mkLabel(this.root, 'Cấp', 15, hex('#9fd8ff'), px0 + 18, y, { anchorX: 0, bold: true });
        const lw = (pw - 80) / 6;
        for (let i = 1; i <= 6; i++) {
            this.lvlBtns.push(mkButton(this.root, '' + i, px0 + 62 + lw / 2 + (i - 1) * lw, y, lw - 6, 30, '#2a3448', () => this.selectLevel(i), 15));
        }
        y -= 30;
        this.titleL = mkLabel(this.root, '', 17, WHITE, px0 + 18, y, { anchorX: 0, bold: true });
        y -= 12;
        // mô tả neo mép trên; dòng 0 có thể dài 2 dòng -> chừa chỗ (vị trí dòng sau tính lại theo chiều cao thật)
        this.descTop = y;
        for (let i = 0; i < 6; i++) {
            this.descLs.push(mkLabel(this.root, '', 13, rgba(200, 205, 220), px0 + 18, y, { anchorX: 0, width: pw - 36, anchorY: 1 }));
        }
        y -= 38 + 5 * 24 + 8; // 6 dòng mô tả cách nhau ~24px (đo từ ảnh lỗi), dự trù sẵn để không đè
        const realmHdr = mkLabel(this.root, 'CẢNH GIỚI (AURA + NGOẠI HÌNH)', 15, hex('#9fd8ff'), px0 + 18, y, { anchorX: 0, bold: true });
        y -= 34;
        const rw = (pw - 48) / 3;
        for (let i = 0; i < REALMS.length; i++) {
            const bx = px0 + 18 + rw / 2 + (i % 3) * (rw + 6), by = y - Math.floor(i / 3) * 36;
            const b = mkButton(this.root, REALMS[i].name, bx, by, rw, 30, '#232b3c', () => this.selectRealm(i, true), 14);
            b.getComponentInChildren(Label)!.color = hex(REALMS[i].c1);
            this.realmBtns.push(b);
        }
        y -= (Math.ceil(REALMS.length / 3) - 1) * 36 + 40; // từ hàng nút cuối xuống tên cảnh giới
        this.realmL = mkLabel(this.root, '', 15, WHITE, px0 + 18, y, { anchorX: 0, bold: true });
        // neo mép trên: mô tả dài 2 dòng (Hợp Thể, Đại Thừa, Độ Kiếp...) mọc xuống dưới thay vì đè lên tên cảnh giới
        this.realmDescL = mkLabel(this.root, '', 13, rgba(190, 195, 215), px0 + 18, y - 12, { anchorX: 0, width: pw - 36, anchorY: 1 });
        // khối cảnh giới (từ tiêu đề tới mô tả): được đẩy xuống khi mô tả kỹ năng dài, xem rebuildSkills
        this.realmGroup = [realmHdr.node, ...this.realmBtns, this.realmL.node, this.realmDescL.node];
        this.realmY0 = this.realmGroup.map(n => n.position.y);
        mkButton(this.root, '← Quay lại', pcx, -h / 2 + 46, pw - 36, 44, '#5a3030', () => this.onClose(), 18);

        this.selectRealm(0, false);
        this.selectSkill(0);
    }

    // ---------------- dựng cảnh ----------------
    private buildGround() {
        const ts = 64;
        const nx = Math.ceil(ARENA_W / ZOOM / ts / 2) + 1, ny = Math.ceil(ARENA_H / ZOOM / ts / 2) + 1;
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
            dir: 0, animT: 0, x, y, kx: 0, ky: 0, hp: 1e9, maxHp: 1e9, dmg: 0, speed: 0, radius: 24, xp: 0,
            alive: true, elite: false, boss: false, flashT: 0, slowT: 0, slowMul: 1, atkT: 0, shootT: 0,
            dashT: 0, dashCd: 0, dashX: 0, dashY: 0, hitT: {}, hx: x, hy: y,
        } as Dummy;
        this.dummies.push(d);
    }

    private calcStats(): PlayerStats {
        const b = this.char.base, r = this.realm;
        return {
            maxHp: b.maxHp, speed: b.speed, armor: b.armor,
            dmgMult: b.dmgMult * (1 + BALANCE.realmDmg * r), cdMult: b.cdMult, areaMult: b.areaMult * (1 + 0.03 * r),
            xpMult: 1, regen: 0, pickup: b.pickup, crit: b.crit + 0.01 * r, projBonus: 0,
        };
    }

    // ---------------- lựa chọn ----------------
    private selectSkill(i: number) {
        this.sel = i;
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
        this.realm = k;
        this.stats = this.calcStats();
        if (this.avatar) {
            this.avatar.setRealm(k);
            if (effect) this.avatar.lookFlash = 0.9;
        }
        const R = REALMS[k];
        const c = hex(R.c1);
        setText(this.realmL, R.name);
        this.realmL.color = c;
        setText(this.realmDescL, R.desc);
        if (effect) {
            this.fx.ring(0, 0, 20, 320, c, 0.8, 8);
            this.fx.burst(0, 0, c, 30, 320, 4, 0.9);
            this.fx.spr(CIRCLE, 0, 4, 160, 0.7, { s1: 4, tint: c });
            this.fx.spr(RUNEBURST, 0, 8, 192, 1.0, { s1: 1.5 });
            this.shake(6);
        }
        this.drawSelection();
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
            d.slowT = 0; d.flashT = 0; d.kx = 0; d.ky = 0; d.hitT = {};
            d.x = d.hx; d.y = d.hy;
            d.node.setPosition(d.x, d.y);
        }
        for (const t of this.texts) t.label.node.destroy();
        this.texts.length = 0;
        for (const d of [this.defs[this.sel]]) {
            if (!d.make) continue;
            const s = d.make(d);
            s.level = Math.min(this.level, d.maxLevel);
            s.timer = 0.3;
            this.skills.push(s);
        }
        // mô tả
        const d = this.defs[this.sel];
        setText(this.titleL, d.name + ' · cấp ' + this.level);
        this.titleL.color = hex(d.color);
        for (let i = 0; i < this.descLs.length; i++) {
            const line = i < d.desc.length ? (i === 0 ? d.desc[0] : 'Cấp ' + (i + 1) + ': ' + d.desc[i]) : '';
            setText(this.descLs[i], line);
            this.descLs[i].color = i < this.level ? rgba(225, 235, 250) : rgba(120, 125, 140); // cấp chưa đạt thì mờ
        }
        // xếp các dòng mô tả nối tiếp nhau theo chiều cao thật
        let y = this.descTop;
        for (const l of this.descLs) {
            l.node.setPosition(l.node.position.x, y);
            if (l.string) y -= labelHeight(l) + 2;
        }
        // mô tả dài hơn chỗ dự trù thì đẩy khối cảnh giới xuống để không đè lên dòng cuối
        const shift = Math.min(0, (y - 14) - this.realmY0[0]);
        this.realmGroup.forEach((n, i) => n.setPosition(n.position.x, this.realmY0[i] + shift));
        this.drawSelection();
    }

    /** viền vàng quanh nút đang chọn */
    private drawSelection() {
        const g = this.selG;
        g.clear();
        g.lineWidth = 3;
        g.strokeColor = hex('#ffd76a');
        const mark = (n: Node | undefined) => {
            if (!n) return;
            const t = n.getComponent(UITransform)!;
            const p = n.position;
            g.roundRect(p.x - t.width / 2 - 3, p.y - t.height / 2 - 3, t.width + 6, t.height + 6, 11);
            g.stroke();
        };
        mark(this.skillBtns[this.sel]);
        mark(this.lvlBtns[this.level - 1]);
        mark(this.realmBtns[this.realm]);
    }

    // ---------------- GameApi ----------------
    visible(_e: Enemy): boolean { return true; } // sân tập luôn nằm trọn trong khung

    nearestEnemy(x: number, y: number, maxR: number): Enemy | null {
        let best: Enemy | null = null, bd = maxR * maxR;
        for (const e of this.dummies) {
            const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
            if (d < bd) { bd = d; best = e; }
        }
        return best;
    }

    enemiesInRadius(x: number, y: number, r: number): Enemy[] {
        const out: Enemy[] = [];
        for (const e of this.dummies) {
            const rr = r + e.radius;
            if ((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y) < rr * rr) out.push(e);
        }
        return out;
    }

    randomEnemyNear(x: number, y: number, r: number): Enemy | null {
        const list = this.enemiesInRadius(x, y, r);
        return list.length ? list[Math.floor(Math.random() * list.length)] : null;
    }

    damageEnemy(e: Enemy, base: number, kx = 0, ky = 0) {
        let dmg = base * this.stats.dmgMult;
        const crit = Math.random() < this.stats.crit;
        if (crit) dmg *= 2;
        dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2)));
        e.flashT = 0.1;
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
        }
        node.active = true;
        node.angle = s.angle * 180 / Math.PI + (PROJ_ANGLE[s.kind] || 0);
        node.setPosition(s.x, s.y);
        this.projs.push({
            node, kind: s.kind, x: s.x, y: s.y, vx: Math.cos(s.angle) * s.speed, vy: Math.sin(s.angle) * s.speed,
            dmg: s.dmg, pierce: s.pierce, life: s.life, radius: s.radius, hit: new Set<number>(),
        });
    }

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
        const t = this.time;
        if (this.avatar) this.avatar.update(dt, t, false, 0, 0);
        this.aura.setPosition(0, 0);
        this.aura.update(dt, this.realm, t);
        for (const s of this.skills) s.update(dt, this);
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

    destroy() {
        for (const s of this.skills) s.destroy();
        this.skills.length = 0;
        if (this.root.isValid) this.root.destroy();
    }
}
