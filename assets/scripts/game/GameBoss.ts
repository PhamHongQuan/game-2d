import { Node, Graphics, Color } from 'cc';
import { mkNode, mkGfx, mkLabel, mkButton, hex, rgba, panel, labelHeight, arcPath, WHITE } from '../core/UI';
import type { StoryPreview } from './characters/Character';
import { ENEMIES, REALM_BOSSES, FINAL_BOSS, BOSS_SKILL_NAME, realmBossIndex } from '../data/Enemies';
import { BALANCE } from '../data/Balance';
import { Audio } from '../core/Audio';
import type { Enemy } from './Types';
import { TAU, PLAYER_R, SMOKE, ROCK, StoryId, KIEP_WAVES, KIEP_COL, KIEP_HOT, kiepColor, HEART_COL, VENOM_COL, VORTEX_COL, ASCEND_COL, DOMAIN_COL, HEART_ROT, HEART_GAP, HEART_SKILL, RUNEBURST } from './GameShared';
import type { Game } from './Game';

declare module './Game' {
    interface Game {
        queueRealmBoss(realm: number): void;
        spawnBoss(realm: number): void;
        orbRing(e: Enemy, n: number, off: number, speed: number): void;
        chargeAt(e: Enemy, warn: number, dur: number, col: Color): void;
        addPool(x: number, y: number, r: number, life: number, dmg: number, col: Color): void;
        later(e: Enemy, t: number, f: () => void): void;
        bossSkill(e: Enemy, sk: string, dx: number, dy: number): void;
        heartAI(e: Enemy): void;
        heartSkill(e: Enemy, sk: string, phase: number): void;
        addSlash(x: number, y: number, a: number, len: number, hw: number, warn: number, dmg: number, col?: Color): void;
        startDomain(life: number, dmg: number): void;
        domainR(t: number, life: number): number;
        addStrike(x: number, y: number, r: number, delay: number, dmg: number, hitEnemies: boolean, col: Color, style?: 'bolt' | 'boom' | 'spike' | 'kiep'): void;
        startKiep(): void;
        updateKiep(dt: number): void;
        enterArena(): void;
        updateArena(dt: number): void;
        spawnFinalBoss(): void;
        storyText(id: StoryId): { title: string; lines: string[]; color: Color; btn: string };
        openStory(id: StoryId): void;
        closeStory(): void;
        beastTide(): void;
    }
}

/** Game: Yêu Vương, Tâm Ma, Thiên Kiếp, đấu trường, cốt truyện, Thú Triều. Gắn vào Game.prototype trong Game.ts */
export const BossMethods = {
    /** đưa Yêu Vương của cảnh giới vào hàng đợi; gọi đúng cấp Đại Viên Mãn */
    queueRealmBoss(this: Game, realm: number): void {
        if (realm < 0 || realm >= this.realms.length || this.bossRealmDone >= realm) return;
        this.bossRealmDone = realm;
        if (realm >= this.realms.length - 1) this.kiepPending = true; // Lôi Hống canh cửa thiên kiếp
        this.bossQueue.push(realm);
        this.nextBoss = Math.max(this.nextBoss, this.time + 4);
    },

    spawnBoss(this: Game, realm: number): void {
        // Yêu Vương của đúng cảnh giới vừa đột phá; cảnh cuối luôn là Lôi Hống
        const def = REALM_BOSSES[realmBossIndex(this.realms.length, realm)];
        this.bossSpawns++;
        const e = this.spawnEnemy(def, false, true);
        if (!e) return;
        this.showBanner('YÊU VƯƠNG XUẤT HIỆN', def.name + ' giáng lâm!', hex(def.c1));
        Audio.play('boss');
        if (!this.tribulation) Audio.playMusic('boss');
        this.shake(8);
    },

    orbRing(this: Game, e: Enemy, n: number, off: number, speed: number): void {
        for (let i = 0; i < n; i++) {
            this.spawnProjectile({ kind: 'bossorb', x: e.x, y: e.y, angle: off + i * TAU / n, speed, dmg: e.dmg * BALANCE.bossOrbDmg, pierce: 0, life: 5, radius: 9, hostile: true });
        }
    },

    /** cảnh báo đường lao (vạch sáng đậm dần) rồi lao theo hướng người chơi lúc hết giờ */
    chargeAt(this: Game, e: Enemy, warn: number, dur: number, col: Color): void {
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
    },

    /** vũng độc: đứng trong vũng thì mất máu theo nhịp */
    addPool(this: Game, x: number, y: number, r: number, life: number, dmg: number, col: Color): void {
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
    },

    /** sau `t` giây (theo nhịp trận) chạy f, nếu Yêu Vương còn sống và trận đang đánh */
    later(this: Game, e: Enemy, t: number, f: () => void): void {
        this.fx.add(t, () => { }, () => { if (e.alive && this.state === 'play') f(); });
    },

    /** một chiêu của Yêu Vương: hiện tên chiêu trên đầu rồi thi triển (dx, dy: hướng tới người chơi) */
    bossSkill(this: Game, e: Enemy, sk: string, dx: number, dy: number): void {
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
    },

    /**
     * Tâm Ma: 3 giai đoạn theo máu. Mỗi lần sang giai đoạn mới thì bất tử một lúc, phát sóng chấn và đổi bộ chiêu.
     * Chiêu dùng luân phiên (HEART_ROT), mỗi chiêu hiện tên trên đầu và có báo trước trên mặt đất.
     */
    heartAI(this: Game, e: Enemy): void {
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
    },

    heartSkill(this: Game, e: Enemy, sk: string, phase: number): void {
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
    },

    /** nhát đao dài: dải đỏ báo trước đậm dần, hết giờ thì chém; người chơi đứng trong dải thì trúng */
    addSlash(this: Game, x: number, y: number, a: number, len: number, hw: number, warn: number, dmg: number, col: Color = HEART_COL): void {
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
    },

    /** Ma Vực: bóng tối ép từ mép đấu trường vào còn nửa bán kính, giữ một lúc rồi rút; đứng ngoài vòng sáng thì mất máu */
    startDomain(this: Game, life: number, dmg: number): void {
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
    },

    /** bán kính vùng an toàn của Ma Vực tại thời điểm t (thu vào 1,5 giây, giữ, nhả ra 0,6 giây cuối) */
    domainR(this: Game, t: number, life: number): number {
        const A = this.arena!;
        const k = t < 1.5 ? t / 1.5 : t > life - 0.6 ? Math.max(0, (life - t) / 0.6) : 1;
        return A.r * (1 - 0.5 * k);
    },

    /**
     * Lôi kích có báo trước: vòng sáng trên mặt đất lớn dần, hết giờ thì thiên lôi đánh xuống.
     * Người chơi đứng trong vòng thì mất máu; hitEnemies = lôi kiếp cũng đánh cả yêu thú.
     */
    addStrike(this: Game, x: number, y: number, r: number, delay: number, dmg: number, hitEnemies: boolean, col: Color, style: 'bolt' | 'boom' | 'spike' | 'kiep' = 'bolt'): void {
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
    },

    // =====================================================================
    // Cốt truyện Độ Kiếp: Cửu Trọng Thiên Kiếp -> Tâm Ma -> Phi Thăng
    // =====================================================================
    startKiep(this: Game): void {
        this.arc = 1;
        this.kiepWave = 0;
        this.kiepT = 3;
        this.showBanner('CỬU TRỌNG THIÊN KIẾP', 'Chín đạo thiên lôi sắp giáng xuống', KIEP_COL);
        Audio.play('tribulation');
        Audio.playMusic('tribulation');
        this.flashT = 0.6;
        this.flashColor.set(255, 240, 150, 255);
        this.shake(10);
    },

    updateKiep(this: Game, dt: number): void {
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
    },

    /** vào trận Tâm Ma: đấu trường tròn quanh chỗ đứng hiện tại, ẩn bản đồ thường */
    enterArena(this: Game): void {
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
    },

    /** trong đấu trường: người chơi và quái không ra khỏi vòng; Ma Vực của Tâm Ma gây sát thương ngoài vòng sáng */
    updateArena(this: Game, dt: number): void {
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
    },

    spawnFinalBoss(this: Game): void {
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
    },

    storyText(this: Game, id: StoryId): { title: string; lines: string[]; color: Color; btn: string } {
        const name = this.char.name;
        if (id === 'hero') {
            const st = this.char.storyText();
            if (st) return st;
        }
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
        return {
            title: 'PHI THĂNG', color: hex('#ffe9a8'), btn: 'Phi thăng tiên giới',
            lines: [
                'Tâm Ma gào lên một tiếng rồi tan thành tro bụi. Mây kiếp tách đôi, một cột tiên quang từ Cửu Thiên rọi xuống.',
                'Thân thể ' + name + ' nhẹ bẫng, phàm cốt hoá thành tiên cốt. Vạn yêu quỳ rạp, không dám ngẩng đầu.',
                'Từ hôm nay, nhân gian bớt một tu sĩ, tiên giới thêm một vị tiên nhân.',
            ],
        };
    },

    openStory(this: Game, id: StoryId): void {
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
        // bảng riêng của nhân vật, vd. lên tầng Kiếm Đạo: thêm khung xem trước hoạt ảnh giữa tiêu đề và lời dẫn
        const prevH = id === 'hero' ? this.char.storyPreviewHeight(P) : 0;
        const prevGap = prevH ? 16 : 0;
        const need = 100 + prevH + prevGap + textH + 28 + 56 + bottomPad;
        const ph = Math.min(h * 0.92, Math.max(P ? 240 : 260, need));
        const pg = mkGfx('Panel', ov);
        panel(pg, -pw / 2, -ph / 2, pw, ph, 18, rgba(20, 18, 32, 250), st.color, 3);
        mkLabel(ov, st.title, P ? 26 : 40, st.color, 0, ph / 2 - 48, { bold: true, outline: true, width: pw - 40 });
        let y = ph / 2 - 100;
        if (prevH) {
            const bw = pw - (P ? 40 : 80);
            const box = mkNode('StoryPreview', ov, 0, y + 8 - prevH / 2, bw, prevH);
            this.storyPrev = this.char.makeStoryPreview(box, bw, prevH);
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
    },

    closeStory(this: Game): void {
        if (this.state !== 'story') return;
        const id = this.storyId;
        this.storyId = null;
        this.storyPrev = null;
        if (this.panelNode) { this.panelNode.destroy(); this.panelNode = null; }
        this.state = 'play';
        Audio.play('pick');
        if (id === 'dokiep') this.startKiep();
        else if (id === 'tamma') { this.enterArena(); this.spawnFinalBoss(); }
        else if (id === 'phithang') { this.finish('ascend'); return; }
        this.levelUpDelay = 0.6;
        this.saveRun();
    },

    beastTide(this: Game): void {
        const n = Math.round(Math.min(60, 24 + Math.floor(this.time / 20)) * BALANCE.spawnMul);
        const d = this.spawnDist() * 0.85;
        const def = this.time > 360 ? ENEMIES[5] : ENEMIES[1];
        for (let i = 0; i < n; i++) {
            const a = i * TAU / n;
            this.spawnEnemy(def, false, false, this.px + Math.cos(a) * d, this.py + Math.sin(a) * d);
        }
        this.showBanner('THÚ TRIỀU KÉO ĐẾN!', 'Yêu thú bao vây tứ phía', hex('#ff8a6a'));
        Audio.play('tide');
    },
};
