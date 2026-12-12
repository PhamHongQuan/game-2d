import { Color, Graphics, Node, Sprite } from 'cc';
import { hex, mkGfx, mkNode } from '../core/UI';
import { Audio } from '../core/Audio';
import { Sprites } from './Sprites';
import type { Enemy, GameApi } from './Types';
import { Skill, TAU, SLASH, angDiff, bossOrDensest, densestEnemy } from './SkillBase';
import { maSkillFx } from './SkillsMa';

// ======================= PHẬT TU =======================

export const PHAT_GOLD = hex('#ffd76a');
export const PHAT_BRONZE = hex('#c08a28');
export const PHAT_LIGHT = hex('#fff2b8');
const LOTUS = hex('#ffb0c8');
const WOOD = hex('#a8402e');

/**
 * Chung Âm: trạng thái chung của các chiêu Phật Tu.
 * Đòn đánh tích Âm, Thiền Trượng thấy đủ Âm thì cho chuông ngân. Nhân vật ghi các hệ số theo tầng Phật Pháp,
 * chiêu khác so `rings` để bắt nhịp mỗi lần chuông ngân.
 */
export const PHAT = {
    am: 0,
    need: 12,
    waves: 1,
    rMul: 1,
    dmgMul: 1,
    dinhDur: 1,
    goldLast: false,
    /** sát thương gốc một đợt sóng, theo cấp Thiền Trượng */
    waveDmg: 13,
    /** Liên Hoa Tọa cấp 6: đứng trong sen thì sóng mạnh hơn */
    lotusMul: 1,
    /** Đại Bi Chú: hệ số thêm lên quái đang trong vùng chú */
    biMul: 1.25,
    rings: 0,
    ringX: 0,
    ringY: 0,
    /** lần cuối Thiền Trượng chạy; lâu rồi thì chiêu khác tự gõ chuông để Luyện Công Trường vẫn diễn được */
    drivenAt: -99,
    /** đang trong một đợt sóng: quái chết lúc này tính là bị sóng chuông hạ */
    waving: false,
    /** quái đang bị Định, để Dư Âm bắt lúc chúng chết */
    dinh: [] as Enemy[],
};

/** tượng La Hán từ Tuyệt Kỹ: quái thường trong tầm bỏ người chơi, quay sang đánh tượng */
export interface PhatDecoy { x: number; y: number; hp: number; t: number; node: Node; }
export const phatDecoys: PhatDecoy[] = [];
export const DECOY_R2 = 200 * 200;

export function phatReset() {
    PHAT.am = 0; PHAT.rings = 0; PHAT.drivenAt = -99; PHAT.waving = false;
    PHAT.lotusMul = 1;
    PHAT.dinh.length = 0;
    phatDecoys.length = 0;
}

export function isDinh(g: GameApi, e: Enemy): boolean {
    return e.hitT['_dinh'] > g.time;
}

/** quái thường đứng im, không cắn được; Yêu Vương dùng phatChan */
export function phatDinh(g: GameApi, e: Enemy, dur: number) {
    const was = isDinh(g, e);
    e.slowMul = 0;
    e.slowT = Math.max(e.slowT, dur);
    e.hitT['_dinh'] = Math.max(e.hitT['_dinh'] || 0, g.time + dur);
    if (was) return;
    PHAT.dinh.push(e);
    if (!Sprites.has('skill_dinh') || !g.fx.spr('skill_dinh', e.x, e.y + e.radius + 14, 20, dur, { fadeIn: 0.15 })) {
        g.fx.ring(e.x, e.y + e.radius + 14, 4, 10, PHAT_GOLD, Math.min(0.6, dur), 2);
    }
}

/** Yêu Vương, Tâm Ma: đủ 4 Chấn thì bị Trấn 1,5 giây, đứng im, hoãn chiêu, nhận thêm sát thương; sau đó miễn Chấn 12 giây */
export function phatChan(g: GameApi, e: Enemy) {
    if (e.hitT['_chanCd'] > g.time) return;
    const n = (e.hitT['_chan'] || 0) + 1;
    if (n < 4) {
        e.hitT['_chan'] = n;
        g.fx.ring(e.x, e.y, e.radius * 0.6, e.radius * 1.2, PHAT_GOLD, 0.3, 2);
        return;
    }
    const dur = 1.5;
    e.hitT['_chan'] = 0;
    e.hitT['_chanCd'] = g.time + dur + 12;
    e.hitT['_root'] = Math.max(e.hitT['_root'] || 0, g.time + dur);
    e.hitT['_dinh'] = g.time + dur;
    e.dashT = 0;
    e.shootT = Math.max(e.shootT, dur + 0.5);
    g.fx.ring(e.x, e.y, e.radius, e.radius * 2.4, PHAT_GOLD, 0.5, 6, true);
    g.fx.flash(e.x, e.y, e.radius * 1.6, PHAT_LIGHT, 0.25);
    if (!Sprites.has('skill_dinh') || !g.fx.spr('skill_dinh', e.x, e.y + e.radius + 20, 34, dur)) g.fx.ring(e.x, e.y + e.radius + 20, 6, 16, PHAT_GOLD, dur, 3);
    g.shake(5);
    Audio.play('phat_chan', 0.4);
}

/** một đợt sóng chuông: sát thương, hất lùi nhẹ; quái dính 2 đợt trong 3 giây thì bị Định, Yêu Vương tích Chấn */
export function phatWave(g: GameApi, x: number, y: number, R: number, dmg: number, col: Color = PHAT_GOLD, bossMul = 1) {
    g.fx.ring(x, y, 16, R, col, 0.45, 5, true);
    g.fx.ring(x, y, 8, R * 0.7, PHAT_BRONZE, 0.35, 2, true);
    PHAT.waving = true;
    for (const e of g.enemiesInRadius(x, y, R)) {
        if (!e.alive) continue;
        const a = Math.atan2(e.y - y, e.x - x);
        const last = e.hitT['_wv'] || -99;
        e.hitT['_wv'] = g.time;
        const mul = PHAT.lotusMul * (e.hitT['_dbc'] > g.time ? PHAT.biMul : 1);
        g.damageEnemy(e, dmg * mul * (e.boss ? bossMul : 1), Math.cos(a) * 90, Math.sin(a) * 90);
        if (!e.alive) continue;
        if (e.boss) phatChan(g, e);
        else if (g.time - last < 3) phatDinh(g, e, PHAT.dinhDur);
    }
    PHAT.waving = false;
}

/** chuông ngân: các vòng sóng lan ra từ người, vòng sau cách vòng trước 0,3 giây */
export function phatRing(g: GameApi) {
    PHAT.rings++;
    PHAT.ringX = g.px;
    PHAT.ringY = g.py;
    const R = 160 * PHAT.rMul * g.stats.areaMult;
    const n = PHAT.waves;
    for (let i = 0; i < n; i++) {
        const gold = PHAT.goldLast && i === n - 1;
        const dmg = PHAT.waveDmg * PHAT.dmgMul * (gold ? 2 : 1);
        const r = R * (1 + 0.1 * i), col = gold ? PHAT_LIGHT : PHAT_GOLD;
        if (i === 0) phatWave(g, g.px, g.py, r, dmg, col);
        else g.fx.add(0.3 * i, () => { }, () => phatWave(g, g.px, g.py, r, dmg, col));
    }
    if (!Sprites.has('skill_chuong') || !g.fx.spr('skill_chuong', g.px, g.py + 64, 34, 0.5, { s1: 1.25 })) {
        g.fx.add(0.5, (G, k) => drawBell(G, g.px, g.py + 64, 15 * (1 + 0.2 * k), g.fx.col(PHAT_BRONZE, 255 * (1 - k))));
    }
    g.fx.flash(g.px, g.py, 60, PHAT_LIGHT, 0.18);
    Audio.play('phat_chuong', 0.7);
}

export function phatTick(g: GameApi) {
    if (PHAT.am < PHAT.need) return;
    PHAT.am -= PHAT.need;
    phatRing(g);
}

/** chiêu ăn theo nhịp chuông gọi mỗi khung: Thiền Trượng vắng mặt, ví dụ ở Luyện Công Trường, thì tự tích Âm cho chuông ngân */
function selfDrive(g: GameApi, dt: number) {
    if (g.time - PHAT.drivenAt < 0.5) return;
    PHAT.am += dt * 6;
    phatTick(g);
}

/** chuông đồng vẽ bằng code: quai, thân loe, vành */
export function drawBell(g: Graphics, x: number, y: number, s: number, c: Color) {
    g.fillColor = c;
    g.moveTo(x - s * 0.55, y + s * 0.7);
    g.lineTo(x + s * 0.55, y + s * 0.7);
    g.lineTo(x + s * 0.8, y - s * 0.5);
    g.lineTo(x + s, y - s * 0.75);
    g.lineTo(x - s, y - s * 0.75);
    g.lineTo(x - s * 0.8, y - s * 0.5);
    g.close();
    g.fill();
    g.circle(x, y + s * 0.85, s * 0.22);
    g.fill();
    g.circle(x, y - s * 0.95, s * 0.18);
    g.fill();
}

/** Thiền Trượng: đánh thường, quét vòng cung trước mặt, mỗi quái trúng tích 1 Âm; trúng Yêu Vương tích 3 Âm */
export class ThienTruong extends Skill {
    private swings = 0;
    update(dt: number, g: GameApi) {
        PHAT.drivenAt = g.time;
        const lv = this.level;
        PHAT.waveDmg = 13 + 4 * (lv - 1);
        this.pruneDinh(g);
        phatTick(g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const R = (95 + 6 * lv + (lv >= 3 ? 8 : 0) + (lv >= 5 ? 8 : 0)) * (1 + (g.stats.areaMult - 1) * 0.6);
        const t = g.nearestEnemy(g.px, g.py, R + 90);
        if (!t) { this.timer = 0.1; return; }
        this.timer = this.cd = (0.7 - (lv >= 3 ? 0.06 : 0) - (lv >= 5 ? 0.06 : 0)) * g.stats.cdMult;
        this.swings++;
        const spin = lv >= 6 && this.swings % 4 === 0;
        const half = spin ? Math.PI : 1.05;
        const dmg = 10 + 4 * (lv - 1);
        const cx = g.px, cy = g.py + 4, base = Math.atan2(t.y - cy, t.x - cx);
        g.castPose?.('atk', 0.16);
        if (spin) {
            for (let i = 0; i < 4; i++) {
                const deg = (base + i * Math.PI / 2) * 180 / Math.PI;
                maSkillFx(g, 'fx_thien_truong', SLASH, cx + Math.cos(base + i * Math.PI / 2) * R * 0.55, cy + Math.sin(base + i * Math.PI / 2) * R * 0.55, 110, 0.25, { rot: deg + 180 }, { rot: deg, tint: PHAT_GOLD });
            }
            g.fx.ring(cx, cy, 20, R, PHAT_GOLD, 0.3, 4, true);
        } else {
            const deg = base * 180 / Math.PI;
            maSkillFx(g, 'fx_thien_truong', SLASH, cx + Math.cos(base) * R * 0.6, cy + Math.sin(base) * R * 0.6, 100 + 3 * lv, 0.22, { rot: deg + 180 }, { rot: deg, tint: PHAT_GOLD });
        }
        let am = 0;
        for (const e of g.enemiesInRadius(cx, cy, R)) {
            if (!e.alive) continue;
            const ang = Math.atan2(e.y - cy, e.x - cx);
            if (!spin && Math.abs(angDiff(ang, base)) > half) continue;
            g.damageEnemy(e, dmg, Math.cos(ang) * 110, Math.sin(ang) * 110);
            am += e.boss ? 3 : 1;
        }
        if (am > 0) PHAT.am += Math.min(3, am);
        Audio.play('phat_truong', 0.8);
    }

    /** bỏ quái đã hết Định khỏi danh sách; quái chết khi còn Định thì để Dư Âm xử */
    private pruneDinh(g: GameApi) {
        const L = PHAT.dinh;
        for (let i = L.length - 1; i >= 0; i--) if (!(L[i].hitT['_dinh'] > g.time)) L.splice(i, 1);
    }
}

/** Sư Tử Hống: gầm hình nón phía trước, hất lùi xa và làm choáng */
export class SuTuHong extends Skill {
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const R = (220 + (lv >= 4 ? 40 : 0)) * g.stats.areaMult;
        const t = g.nearestEnemy(g.px, g.py, R);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (7 - (lv >= 3 ? 1 : 0)) * g.stats.cdMult;
        const half = 0.61 + (lv >= 2 ? 0.12 : 0) + (lv >= 5 ? 0.12 : 0);
        const dmg = 18 + 7 * (lv - 1);
        const stun = 0.6 + (lv >= 3 ? 0.3 : 0);
        const cx = g.px, cy = g.py + 6, a = Math.atan2(t.y - cy, t.x - cx), deg = a * 180 / Math.PI;
        g.castPose?.('cast', 0.3);
        if (!maSkillFx(g, 'skill_su_tu_hong', null, cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.5, R * 1.1, 0.4, Math.cos(a) < 0 ? { rot: deg - 180, flip: true } : { rot: deg })) {
            for (let i = 0; i < 3; i++) g.fx.slash(cx, cy, a, R * (0.45 + 0.25 * i), half * 2, 6 - i, PHAT_GOLD, 0.3 + 0.08 * i);
        }
        g.fx.burst(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40, PHAT_LIGHT, 14, 320, 3, 0.4);
        let am = 0;
        for (const e of g.enemiesInRadius(cx, cy, R)) {
            if (!e.alive) continue;
            const ang = Math.atan2(e.y - cy, e.x - cx);
            if (Math.abs(angDiff(ang, a)) > half) continue;
            g.damageEnemy(e, dmg, Math.cos(ang) * 380, Math.sin(ang) * 380);
            am++;
            if (e.alive && !e.boss) phatDinh(g, e, stun);
        }
        PHAT.am += Math.min(6, am);
        if (lv >= 6) phatRing(g);
        g.shake(4);
        Audio.play('phat_su_tu', 0.5);
    }
}

/** Tràng Hạt: hạt bay quanh người, chạm quái gây sát thương; chuông ngân thì hạt nổ rồi mọc lại */
export class TrangHat extends Skill {
    private gfx: Graphics | null = null;
    private sprs: Sprite[] = [];
    /** giây còn lại tới khi từng hạt mọc lại, 0 = đang bay */
    private down: number[] = [];
    private seenRing = -1;
    private spin = 0;

    update(dt: number, g: GameApi) {
        selfDrive(g, dt);
        const lv = this.level;
        const n = [6, 7, 8, 9, 10, 12][lv - 1];
        const R = 70 * g.stats.areaMult;
        const regrow = 3 - (lv >= 3 ? 0.6 : 0);
        while (this.down.length < n) this.down.push(0);
        this.spin += dt * 2.4;
        if (this.seenRing < 0) this.seenRing = PHAT.rings;
        const burst = PHAT.rings !== this.seenRing;
        this.seenRing = PHAT.rings;
        const hitDmg = 5 + 2 * (lv - 1) + (lv >= 4 ? 3 : 0);
        const boomDmg = 12 + 5 * (lv - 1);
        const boomR = (40 + (lv >= 6 ? 15 : 0)) * g.stats.areaMult;
        for (let i = 0; i < n; i++) {
            if (this.down[i] > 0) { this.down[i] -= dt; continue; }
            const a = this.spin + i * TAU / n;
            const x = g.px + Math.cos(a) * R, y = g.py + 6 + Math.sin(a) * R;
            if (burst) {
                this.down[i] = regrow;
                g.fx.flash(x, y, boomR * 0.7, PHAT_GOLD, 0.18);
                g.fx.burst(x, y, PHAT_GOLD, 5, 140, 2.5, 0.3);
                for (const e of g.enemiesInRadius(x, y, boomR)) g.damageEnemy(e, boomDmg);
                continue;
            }
            for (const e of g.enemiesInRadius(x, y, 14)) {
                if (e.hitT[this.def.id] > g.time) continue;
                e.hitT[this.def.id] = g.time + 0.5;
                g.damageEnemy(e, hitDmg);
            }
        }
        if (burst) Audio.play('phat_hat', 0.5);
        this.draw(g, n, R);
    }

    private draw(g: GameApi, n: number, R: number) {
        const spr = Sprites.has('proj_trang_hat');
        if (!spr && !this.gfx) this.gfx = mkGfx('TrangHat', g.projLayer);
        while (spr && this.sprs.length < n) this.sprs.push(Sprites.make(g.projLayer, 'proj_trang_hat', 16, 16));
        const G = this.gfx;
        if (G) G.clear();
        for (let i = 0; i < Math.max(n, this.sprs.length); i++) {
            const on = i < n && this.down[i] <= 0;
            const a = this.spin + i * TAU / n;
            const x = g.px + Math.cos(a) * R, y = g.py + 6 + Math.sin(a) * R;
            if (spr) {
                const s = this.sprs[i];
                s.node.active = on;
                if (on) s.node.setPosition(x, y);
            } else if (G && on) {
                G.fillColor = hex('#6e4e34');
                G.circle(x, y, 5); G.fill();
                G.fillColor = g.fx.col(PHAT_GOLD, 160);
                G.circle(x - 1.5, y + 1.5, 2); G.fill();
            }
        }
    }

    destroy() {
        if (this.gfx && this.gfx.isValid) this.gfx.node.destroy();
        for (const s of this.sprs) if (s.isValid) s.node.destroy();
        this.gfx = null;
        this.sprs.length = 0;
    }
}

/** Mõ Tụng: mỗi nhịp gõ một vòng nhỏ, sát thương nhẹ, làm chậm, nhịp nào trúng quái thì tích Âm */
export class MoTung extends Skill {
    private mo: Node | null = null;
    private bob = 0;
    update(dt: number, g: GameApi) {
        const lv = this.level;
        this.bob = Math.max(0, this.bob - dt * 4);
        this.drawMo(g);
        this.timer -= dt;
        if (this.timer > 0) return;
        this.timer = this.cd = (1 - (lv >= 3 ? 0.12 : 0) - (lv >= 5 ? 0.12 : 0)) * g.stats.cdMult;
        const R = (110 + (lv >= 2 ? 15 : 0) + (lv >= 4 ? 15 : 0) + (lv >= 6 ? 20 : 0)) * g.stats.areaMult;
        const slow = 0.8 - (lv >= 2 ? 0.08 : 0) - (lv >= 5 ? 0.08 : 0);
        const dmg = 4 + 1.5 * (lv - 1) + (lv >= 4 ? 2 : 0);
        this.bob = 1;
        g.fx.ring(g.px, g.py, 20, R, WOOD, 0.3, 3, true);
        let hit = false;
        for (const e of g.enemiesInRadius(g.px, g.py, R)) {
            if (!e.alive) continue;
            g.damageEnemy(e, dmg);
            if (!e.alive) { hit = true; continue; }
            if (!(e.slowT > 0 && e.slowMul <= slow)) { e.slowMul = slow; e.slowT = Math.max(e.slowT, 1); }
            hit = true;
        }
        if (hit) PHAT.am += lv >= 6 ? 2 : 1;
        Audio.play('phat_mo', 0.6);
    }

    private drawMo(g: GameApi) {
        if (!this.mo || !this.mo.isValid) {
            this.mo = mkNode('MoTung', g.projLayer);
            if (Sprites.has('skill_mo')) Sprites.make(this.mo, 'skill_mo', 24, 24);
            else {
                const G = mkGfx('Mo', this.mo);
                G.fillColor = WOOD;
                G.ellipse(0, 0, 10, 7); G.fill();
                G.fillColor = hex('#6e2a22');
                G.rect(-6, -1, 12, 2); G.fill();
            }
        }
        const s = 1 + 0.25 * this.bob;
        this.mo.setPosition(g.px + 30, g.py + 44 + 4 * this.bob);
        this.mo.setScale(s, s, 1);
    }

    destroy() {
        if (this.mo && this.mo.isValid) this.mo.destroy();
        this.mo = null;
    }
}

/** Phật Thủ Ấn: bàn tay vàng đè xuống chỗ quái đông nhất; quái bị Định, Yêu Vương bị Trấn nhận gấp đôi */
export class PhatThuAn extends Skill {
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossOrDensest(g, 500, 90);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (6 - (lv >= 3 ? 0.8 : 0) - (lv >= 5 ? 0.8 : 0)) * g.stats.cdMult;
        const R = (90 + (lv >= 3 ? 15 : 0) + (lv >= 5 ? 15 : 0)) * g.stats.areaMult;
        const dmg = 40 + 15 * (lv - 1) + (lv >= 4 ? 15 : 0);
        g.castPose?.('cast', 0.25);
        this.slam(g, t.x, t.y, R, dmg);
        if (lv >= 6) {
            const t2 = densestEnemy(g, 500, 90);
            if (t2 && (t2.x - t.x) ** 2 + (t2.y - t.y) ** 2 > R * R) this.slam(g, t2.x, t2.y, R, dmg);
            else this.slam(g, t.x + (Math.random() - 0.5) * R * 2, t.y + (Math.random() - 0.5) * R * 2, R, dmg);
        }
    }

    private slam(g: GameApi, x: number, y: number, R: number, dmg: number) {
        const fall = 0.4;
        if (Sprites.has('skill_phat_thu')) g.fx.spr('skill_phat_thu', x, y + 40, R * 2.2, fall + 0.25, { s1: 0.8, fadeIn: 0.4 });
        else {
            g.fx.add(fall, (G, k) => {
                const yy = y + 200 * (1 - k), s = R * (1.4 - 0.4 * k);
                G.fillColor = g.fx.col(PHAT_GOLD, 120 + 100 * k);
                G.ellipse(x, yy, s * 0.55, s * 0.5); G.fill();
                for (let i = -2; i <= 1; i++) { G.roundRect(x + i * s * 0.22 + s * 0.02, yy + s * 0.3, s * 0.18, s * 0.55, s * 0.08); G.fill(); }
            });
        }
        g.fx.add(fall, () => { }, () => {
            g.fx.ring(x, y, 20, R, PHAT_GOLD, 0.4, 6, true);
            g.fx.flash(x, y, R, PHAT_LIGHT, 0.2);
            g.fx.burst(x, y, PHAT_GOLD, 18, 260, 3.5, 0.5);
            g.shake(6);
            Audio.play('phat_thu');
            for (const e of g.enemiesInRadius(x, y, R)) {
                const a = Math.atan2(e.y - y, e.x - x);
                g.damageEnemy(e, dmg * (isDinh(g, e) ? 2 : 1), Math.cos(a) * 160, Math.sin(a) * 160);
            }
        });
    }
}

interface Xu { node: Node; x: number; y: number; vx: number; vy: number; dist: number; back: boolean; hit: Set<number>; }

/** Kim Cang Xử: chày bay thẳng xuyên quái rồi quay về tay, trúng cả lượt đi lẫn lượt về; về tới tay thì tích 2 Âm */
export class KimCangXu extends Skill {
    private xus: Xu[] = [];
    update(dt: number, g: GameApi) {
        const lv = this.level;
        const dmg = 12 + 5 * (lv - 1) + (lv >= 5 ? 6 : 0);
        this.fly(dt, g, dmg);
        this.timer -= dt;
        if (this.timer > 0) return;
        const range = 300 + (lv >= 2 ? 40 : 0) + (lv >= 5 ? 40 : 0);
        const t = g.nearestEnemy(g.px, g.py, range);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (2.4 - (lv >= 3 ? 0.4 : 0)) * g.stats.cdMult;
        const n = 1 + (lv >= 4 ? 1 : 0) + (lv >= 6 ? 1 : 0);
        const a0 = Math.atan2(t.y - g.py, t.x - g.px);
        for (let i = 0; i < n; i++) {
            const a = a0 + (i - (n - 1) / 2) * 0.35;
            const node = mkNode('KimCangXu', g.projLayer, g.px, g.py);
            if (Sprites.has('proj_kim_cang_xu')) Sprites.make(node, 'proj_kim_cang_xu', 34, 34);
            else {
                const G = mkGfx('Xu', node);
                G.strokeColor = PHAT_GOLD; G.lineWidth = 4;
                G.moveTo(0, -13); G.lineTo(0, 13); G.stroke();
                G.fillColor = PHAT_GOLD;
                G.circle(0, 13, 5); G.fill(); G.circle(0, -13, 5); G.fill();
            }
            this.xus.push({ node, x: g.px, y: g.py, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, dist: range, back: false, hit: new Set() });
        }
        g.castPose?.('atk', 0.14);
        Audio.play('phat_xu');
    }

    private fly(dt: number, g: GameApi, dmg: number) {
        for (let i = this.xus.length - 1; i >= 0; i--) {
            const x = this.xus[i];
            if (x.back) {
                const dx = g.px - x.x, dy = g.py - x.y, d = Math.hypot(dx, dy) || 1;
                if (d < 24) {
                    x.node.destroy();
                    this.xus.splice(i, 1);
                    PHAT.am += 2;
                    g.fx.flash(g.px, g.py, 30, PHAT_GOLD, 0.15);
                    continue;
                }
                x.vx = dx / d * 620; x.vy = dy / d * 620;
            } else {
                x.dist -= Math.hypot(x.vx, x.vy) * dt;
                if (x.dist <= 0) { x.back = true; x.hit.clear(); }
            }
            x.x += x.vx * dt; x.y += x.vy * dt;
            x.node.setPosition(x.x, x.y);
            x.node.angle += dt * 900;
            for (const e of g.enemiesInRadius(x.x, x.y, 22)) {
                if (x.hit.has(e.id)) continue;
                x.hit.add(e.id);
                g.damageEnemy(e, dmg, x.vx * 0.2, x.vy * 0.2);
            }
        }
    }

    destroy() {
        for (const x of this.xus) if (x.node.isValid) x.node.destroy();
        this.xus.length = 0;
    }
}

/** Liên Hoa Tọa: mỗi lần chuông ngân, sen nở ở chỗ đang đứng, gây sát thương quái bên trong */
export class LienHoaToa extends Skill {
    private lotus: { x: number; y: number; t: number; tick: number }[] = [];
    private gfx: Graphics | null = null;
    private seenRing = -1;
    update(dt: number, g: GameApi) {
        selfDrive(g, dt);
        const lv = this.level;
        const R = (70 + 6 * lv + (lv >= 4 ? 10 : 0)) * g.stats.areaMult;
        const life = 4 + (lv >= 3 ? 1.5 : 0);
        const dmg = 5 + 2 * (lv - 1) + (lv >= 5 ? 3 : 0);
        if (this.seenRing < 0) this.seenRing = PHAT.rings;
        if (PHAT.rings !== this.seenRing) {
            this.seenRing = PHAT.rings;
            this.lotus.push({ x: PHAT.ringX, y: PHAT.ringY, t: life, tick: 0 });
            if (Sprites.has('skill_lien_hoa')) g.fx.spr('skill_lien_hoa', PHAT.ringX, PHAT.ringY, R * 2, life, { ground: true, spin: 15, fadeIn: 0.08, fadeOut: 0.2 });
        }
        let inside = false;
        for (let i = this.lotus.length - 1; i >= 0; i--) {
            const L = this.lotus[i];
            L.t -= dt;
            if (L.t <= 0) { this.lotus.splice(i, 1); continue; }
            if ((g.px - L.x) ** 2 + (g.py - L.y) ** 2 < R * R) inside = true;
            L.tick -= dt;
            if (L.tick > 0) continue;
            L.tick = 0.5;
            for (const e of g.enemiesInRadius(L.x, L.y, R)) g.damageEnemy(e, dmg);
        }
        PHAT.lotusMul = lv >= 6 && inside ? 1.2 : 1;
        this.draw(g, R, life);
    }

    private draw(g: GameApi, R: number, life: number) {
        if (Sprites.has('skill_lien_hoa')) return;
        if (!this.gfx || !this.gfx.isValid) this.gfx = mkGfx('LienHoa', g.underLayer);
        const G = this.gfx;
        G.clear();
        for (const L of this.lotus) {
            const k = Math.min(1, (life - L.t) / 0.3), a = 255 * Math.min(1, L.t / 0.6);
            for (let i = 0; i < 8; i++) {
                const ang = i * TAU / 8 + g.time * 0.3;
                G.fillColor = g.fx.col(LOTUS, a * 0.45);
                G.ellipse(L.x + Math.cos(ang) * R * 0.55 * k, L.y + Math.sin(ang) * R * 0.3 * k, R * 0.32 * k, R * 0.16 * k);
                G.fill();
            }
            G.fillColor = g.fx.col(PHAT_GOLD, a * 0.6);
            G.ellipse(L.x, L.y, R * 0.18 * k, R * 0.1 * k);
            G.fill();
        }
    }

    destroy() {
        if (this.gfx && this.gfx.isValid) this.gfx.node.destroy();
        this.gfx = null;
        PHAT.lotusMul = 1;
    }
}

/** Dư Âm: quái chết khi đang bị Định thì nổ ra sóng nhỏ, tính là một đợt sóng chuông */
export class DuAm extends Skill {
    update(dt: number, g: GameApi) {
        selfDrive(g, dt);
        const lv = this.level;
        const R = (60 + (lv >= 2 ? 12 : 0) + (lv >= 4 ? 12 : 0) + (lv >= 6 ? 12 : 0)) * g.stats.areaMult;
        const dmg = 10 + 4 * (lv - 1) + (lv >= 6 ? 6 : 0);
        const L = PHAT.dinh;
        // chỉ xét các quái đã có trước khung này: sóng nổ ra có thể Định thêm quái mới
        for (let i = L.length - 1; i >= 0; i--) {
            const e = L[i];
            if (e.alive) continue;
            L.splice(i, 1);
            if (!(e.hitT['_dinh'] > g.time)) continue;
            phatWave(g, e.x, e.y, R, dmg, PHAT_LIGHT);
        }
    }
}

/** Cộng Minh Chung: đặt chuông đồng xuống đất; chuông chính ngân thì chuông đồng ngân theo */
export class CongMinhChung extends Skill {
    private bells: { x: number; y: number; t: number; node: Node; bob: number }[] = [];
    private seenRing = -1;
    update(dt: number, g: GameApi) {
        selfDrive(g, dt);
        const lv = this.level;
        const max = lv >= 6 ? 3 : 2;
        const life = 20 + (lv >= 3 ? 6 : 0);
        const mul = 0.6 + (lv >= 2 ? 0.15 : 0) + (lv >= 4 ? 0.15 : 0);
        if (this.seenRing < 0) this.seenRing = PHAT.rings;
        const rang = PHAT.rings !== this.seenRing;
        this.seenRing = PHAT.rings;
        for (let i = this.bells.length - 1; i >= 0; i--) {
            const b = this.bells[i];
            b.t -= dt;
            b.bob = Math.max(0, b.bob - dt * 3);
            if (b.t <= 0) { b.node.destroy(); this.bells.splice(i, 1); continue; }
            if (rang) {
                b.bob = 1;
                phatWave(g, b.x, b.y, 130 * PHAT.rMul * g.stats.areaMult, PHAT.waveDmg * PHAT.dmgMul * mul, PHAT_BRONZE);
            }
            const s = 1 + 0.2 * b.bob;
            b.node.setScale(s, s, 1);
            b.node.angle = Math.sin(g.time * 18) * 14 * b.bob;
        }
        this.timer -= dt;
        if (this.timer > 0) return;
        this.timer = this.cd = (8 - (lv >= 5 ? 2 : 0)) * g.stats.cdMult;
        const t = densestEnemy(g, 360, 90);
        const x = t ? g.px + (t.x - g.px) * 0.6 : g.px + (Math.random() - 0.5) * 160;
        const y = t ? g.py + (t.y - g.py) * 0.6 : g.py + (Math.random() - 0.5) * 120;
        if (this.bells.length >= max) { this.bells[0].node.destroy(); this.bells.shift(); }
        const node = mkNode('DongChung', g.projLayer, x, y);
        if (Sprites.has('skill_chuong')) Sprites.make(node, 'skill_chuong', 40, 40);
        else drawBell(mkGfx('Bell', node), 0, 0, 16, PHAT_BRONZE);
        this.bells.push({ x, y, t: life, node, bob: 1 });
        g.fx.ring(x, y, 6, 40, PHAT_BRONZE, 0.3, 3, true);
        Audio.play('phat_chuong', 0.4);
    }

    destroy() {
        for (const b of this.bells) if (b.node.isValid) b.node.destroy();
        this.bells.length = 0;
    }
}

/** Đại Bi Chú: tụng chú vài giây, quái trong vùng bị chậm và nhận thêm sát thương từ sóng chuông */
export class DaiBiChu extends Skill {
    private chant = 0;
    private tick = 0;
    private gfx: Graphics | null = null;
    update(dt: number, g: GameApi) {
        const lv = this.level;
        const R = (260 + (lv >= 2 ? 25 : 0) + (lv >= 4 ? 25 : 0) + (lv >= 6 ? 30 : 0)) * g.stats.areaMult;
        PHAT.biMul = 1.25 + (lv >= 2 ? 0.08 : 0) + (lv >= 6 ? 0.1 : 0);
        this.drawZone(g, R);
        if (this.chant > 0) {
            this.chant -= dt;
            this.tick -= dt;
            if (this.tick <= 0) {
                this.tick = 0.25;
                const slow = 0.65 - (lv >= 4 ? 0.1 : 0);
                for (const e of g.enemiesInRadius(g.px, g.py, R)) {
                    e.hitT['_dbc'] = g.time + 0.5;
                    if (!(e.slowT > 0 && e.slowMul <= slow)) { e.slowMul = slow; e.slowT = Math.max(e.slowT, 0.4); }
                }
            }
            return;
        }
        this.timer -= dt;
        if (this.timer > 0) return;
        if (!g.nearestEnemy(g.px, g.py, R)) { this.timer = 0.3; return; }
        this.timer = this.cd = (10 - (lv >= 5 ? 2 : 0)) * g.stats.cdMult;
        this.chant = 3 + (lv >= 3 ? 0.8 : 0) + (lv >= 6 ? 0.7 : 0);
        this.tick = 0;
        if (Sprites.has('skill_dai_bi')) g.fx.spr('skill_dai_bi', g.px, g.py, R * 2, this.chant, { ground: true, spin: 25, fadeIn: 0.1, fadeOut: 0.15 });
        g.castPose?.('cast', 0.3);
        Audio.play('phat_chu', 0.6);
    }

    private drawZone(g: GameApi, R: number) {
        if (Sprites.has('skill_dai_bi')) return;
        if (!this.gfx || !this.gfx.isValid) this.gfx = mkGfx('DaiBi', g.underLayer);
        const G = this.gfx;
        G.clear();
        if (this.chant <= 0) return;
        const a = 200 * Math.min(1, this.chant / 0.4);
        G.lineWidth = 2;
        G.strokeColor = g.fx.col(PHAT_GOLD, a * 0.6);
        G.ellipse(g.px, g.py, R, R * 0.55); G.stroke();
        G.ellipse(g.px, g.py, R * 0.9, R * 0.5); G.stroke();
        G.fillColor = g.fx.col(PHAT_GOLD, a);
        for (let i = 0; i < 16; i++) {
            const ang = i * TAU / 16 + g.time * 0.6;
            G.circle(g.px + Math.cos(ang) * R * 0.95, g.py + Math.sin(ang) * R * 0.525, 3);
        }
        G.fill();
    }

    destroy() {
        if (this.gfx && this.gfx.isValid) this.gfx.node.destroy();
        this.gfx = null;
    }
}
