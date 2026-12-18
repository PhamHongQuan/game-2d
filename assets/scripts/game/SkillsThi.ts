import { Color, Graphics, Node, Sprite } from 'cc';
import { hex, mkGfx, mkNode } from '../core/UI';
import { Audio } from '../core/Audio';
import { Sprites } from './Sprites';
import { inDeepWater } from './World';
import type { Enemy, GameApi } from './Types';
import { Skill, TAU, SMOKE, CIRCLE, RUNEBURST, NO_BANG, PHEP_BANG } from './SkillBase';
import type { PhatDecoy } from './SkillsPhat';

// ======================= THI TU =======================

// lân hỏa: lửa ma nghĩa địa, xanh ngọc sáng để nổi trên nền cỏ
export const THI_GREEN = hex('#5ef0d0');
export const THI_DARK = hex('#244648');
const THI_TINT = new Color(165, 215, 215, 255);
const DECOY_TINT = new Color(130, 170, 178, 200);
const PAPER = hex('#e8c860');
/** dây mực: đòn thường và dấu trói trên thi binh */
const INK_LINE = hex('#1a1a1a');
const SMOKE_DARK = new Color(95, 125, 132, 255);
/** hình nổ băng nhuộm sang lân hỏa */
const LAN_TINT = new Color(130, 255, 220, 255);
const BRONZE_TINT = hex('#d09a50');
/** hình riêng của thi binh, để không lẫn với quái; chưa có trong atlas thì vẽ bằng code */
export const THI_BINH = 'thi_binh';
/** chuông dẫn thi: Dẫn Thi Linh và Tuyệt Kỹ lắc trên đầu, aura Kim Đan bay quanh người */
export const THI_BELL = 'skill_thi_chuong';
const bellCol = new Color();

/** chuông cầm tay vẽ tạm khi chưa có hình: quai ở trên, miệng loe xuống, quả lắc đong đưa. sw: nghiêng (radian), a: độ đục */
export function drawHandBell(gr: Graphics, x: number, y: number, sw: number, a: number, clap = 0) {
    const C = (c: Color) => bellCol.set(c.r, c.g, c.b, Math.max(0, Math.min(255, Math.round(a))));
    const cs = Math.cos(sw), sn = Math.sin(sw);
    const P = (dx: number, dy: number): [number, number] => [x + dx * cs + dy * sn, y + 12 + dy * cs - dx * sn];
    const body = [P(-4, -3), P(4, -3), P(9, -16), P(11, -20), P(-11, -20), P(-9, -16)];
    gr.fillColor = C(BRONZE_TINT);
    body.forEach(([px, py], i) => (i ? gr.lineTo(px, py) : gr.moveTo(px, py)));
    gr.close(); gr.fill();
    gr.strokeColor = C(INK_LINE);
    gr.lineWidth = 2;
    body.forEach(([px, py], i) => (i ? gr.lineTo(px, py) : gr.moveTo(px, py)));
    gr.close(); gr.stroke();
    let [qx, qy] = P(0, 1);
    gr.circle(qx, qy, 4); gr.stroke();
    [qx, qy] = P(clap * 4, -23);
    gr.fillColor = C(PAPER);
    gr.circle(qx, qy, 3); gr.fill();
}

/** vòng sóng chuông: ba tiếng ngân nối nhau trong khoảng T 0..0,9 giây, viền lân hỏa mềm, lõi vàng, vạch âm bật ra */
export function drawChime(gr: Graphics, x: number, y: number, T: number, a = 1) {
    const C = (c: Color, al: number) => bellCol.set(c.r, c.g, c.b, Math.max(0, Math.min(255, Math.round(al * a))));
    for (let i = 0; i < 3; i++) {
        const q = (T - i * 0.18) / 0.5;
        if (q <= 0 || q >= 1) continue;
        const e = 1 - (1 - q) * (1 - q), r = 12 + 66 * e, fade = 1 - q;
        gr.strokeColor = C(THI_GREEN, 80 * fade);
        gr.lineWidth = 2 + 7 * fade;
        gr.ellipse(x, y, r, r * 0.8); gr.stroke();
        gr.strokeColor = C(PAPER, 235 * fade);
        gr.lineWidth = 1.5 + fade;
        gr.ellipse(x, y, r, r * 0.8); gr.stroke();
        if (q < 0.45) {
            const d0 = 16 + 30 * q, d1 = d0 + 7 * (1 - q / 0.45);
            gr.strokeColor = C(PAPER, 255 * (1 - q / 0.45));
            gr.lineWidth = 2;
            for (let j = 0; j < 8; j++) {
                const ang = j * TAU / 8 + i * 0.4, c = Math.cos(ang), s = Math.sin(ang) * 0.8;
                gr.moveTo(x + c * d0, y + s * d0); gr.lineTo(x + c * d1, y + s * d1);
            }
            gr.stroke();
        }
    }
}
const TB_ROBE = hex('#3c4a36');
const TB_DARK = hex('#1e2a20');
const TB_SKIN = hex('#a8b0a0');
const TB_HAIR = hex('#2a2e2a');
const TB_EYE = hex('#b8ff9a');

const tbCol = new Color();
/** thi binh vẽ tạm: áo xanh rêu, hai tay duỗi thẳng, mắt lân hỏa, quay mặt sang phải. a: độ đục */
export function drawThiBinh(b: Graphics, u: number, robe: Color | null, a = 255) {
    const C = (c: Color) => tbCol.set(c.r, c.g, c.b, a);
    b.fillColor = C(TB_DARK);
    b.rect(-0.09 * u, -0.18 * u, 0.07 * u, 0.1 * u); b.fill();
    b.rect(0.02 * u, -0.18 * u, 0.07 * u, 0.1 * u); b.fill();
    b.fillColor = C(robe || TB_ROBE);
    b.strokeColor = C(TB_DARK);
    b.lineWidth = 2;
    b.moveTo(-0.15 * u, -0.1 * u); b.lineTo(0.15 * u, -0.1 * u); b.lineTo(0.11 * u, 0.2 * u); b.lineTo(-0.11 * u, 0.2 * u); b.close();
    b.fill(); b.stroke();
    b.rect(0.02 * u, 0.1 * u, 0.26 * u, 0.07 * u); b.fill(); b.stroke();
    b.fillColor = C(TB_SKIN);
    b.circle(0.3 * u, 0.135 * u, 0.04 * u); b.fill();
    b.fillColor = C(TB_HAIR);
    b.circle(-0.01 * u, 0.33 * u, 0.11 * u); b.fill();
    b.fillColor = C(TB_SKIN);
    b.circle(0.02 * u, 0.29 * u, 0.09 * u); b.fill();
    b.fillColor = C(TB_EYE);
    const er = Math.max(1.5, 0.018 * u);
    b.circle(0.05 * u, 0.3 * u, er); b.circle(0.09 * u, 0.3 * u, er); b.fill();
}

/** nứt đất: các vệt mực gãy khúc toả ra từ tâm, hiện nhanh rồi mờ */
function crack(g: GameApi, x: number, y: number, R: number, n: number, life: number) {
    const lines: number[][] = [];
    for (let i = 0; i < n; i++) {
        let a = i * TAU / n + Math.random() * 0.5, cx = x, cy = y;
        const pts = [cx, cy];
        for (let k = 0; k < 4; k++) {
            a += (Math.random() - 0.5) * 0.9;
            const l = R / 4 * (0.7 + Math.random() * 0.6);
            cx += Math.cos(a) * l; cy += Math.sin(a) * l * 0.45;
            pts.push(cx, cy);
        }
        lines.push(pts);
    }
    g.fx.add(life, (gr, k) => {
        const grow = Math.min(1, k * 5), a = k < 0.6 ? 230 : 230 * (1 - k) / 0.4;
        for (const pts of lines) {
            const m = Math.max(2, Math.floor(pts.length / 2 * grow)) * 2;
            gr.strokeColor = g.fx.col(THI_GREEN, a * 0.4);
            gr.lineWidth = 5;
            gr.moveTo(pts[0], pts[1]);
            for (let i = 2; i < m; i += 2) gr.lineTo(pts[i], pts[i + 1]);
            gr.stroke();
            gr.strokeColor = g.fx.col(INK_LINE, a);
            gr.lineWidth = 2;
            gr.moveTo(pts[0], pts[1]);
            for (let i = 2; i < m; i += 2) gr.lineTo(pts[i], pts[i + 1]);
            gr.stroke();
        }
    });
}

/** khói nhuộm màu, có hình thì dùng hình */
function puff(g: GameApi, x: number, y: number, size: number, c: Color, life = 0.5) {
    if (!Sprites.has(SMOKE[0]) || !g.fx.spr(SMOKE, x, y, size, life, { tint: c, alpha: 0.85, s1: 1.3 })) g.fx.burst(x, y, c, 8, 100, 3, life);
}

/** xác trồi lên: đất nứt, khói xác, cột âm khí */
function raiseFx(g: GameApi, x: number, y: number, size: number) {
    crack(g, x, y, size * 0.9, 5, 0.7);
    puff(g, x, y + 6, size * 1.1, SMOKE_DARK, 0.5);
    if (Sprites.has(PHEP_BANG[0])) g.fx.spr(PHEP_BANG, x, y + size * 0.2, size * 1.2, 0.45, { tint: LAN_TINT });
    g.fx.pillar(x, y, size * 1.1, size * 0.3, THI_GREEN, 0.35);
    g.fx.burst(x, y, THI_GREEN, 8, 110, 2.5, 0.4);
}

/** thi binh: quái Thi Tu dựng lại. Cùng dạng với tượng La Hán để Game cho quái cắn nó */
interface ThiBody extends PhatDecoy {
    maxHp: number;
    r: number;
    bite: number;
    atkT: number;
    spr: Sprite | null;
    face: number;
    slot: number;
    /** xác giả của Hoán Thi: đứng yên, không cắn, kéo quái trong tầm rộng */
    decoy: boolean;
    /** Kim Thân Thi: to, không rã, không tính vào giới hạn */
    gold: boolean;
    /** thi binh tạm thời: không tính vào giới hạn, hết t thì tan */
    temp: boolean;
    boom: number;
    tint: Color | null;
    frame: string;
    size: number;
    /** bình phương tầm kéo quái, 0 = chỉ khi chạm */
    lureR2: number;
    /** Dưỡng Thi Quan cấp 6: cắn mạnh hơn tới lúc này */
    ampT: number;
    /** thân, dây mực trói: nhấc lên khi nhảy. Bóng và thanh máu nằm ngoài, ở yên dưới đất */
    lift: Node;
    /** nhịp nhảy 0..1, 0 = đang đứng trên đất */
    hop: number;
    /** thanh máu trên đầu */
    bar: Graphics;
}

/** xác vừa chết, Khởi Thi đánh thức được trong vài giây */
interface Corpse { x: number; y: number; frame: string; hp: number; size: number; t: number; }

/**
 * Trạng thái chung của Thi Tu. Nhân vật ghi hệ số theo tầng Thi Đạo, chiêu đọc ra.
 * Thi binh chạy trong thiTick, chiêu nào của Thi Tu cũng gọi nhưng mỗi khung chỉ chạy một lần.
 */
export const THI = {
    cap: 4,
    hpMul: 1,
    biteMul: 1,
    leap: false,
    /** Dẫn Thi Linh: cắn nhanh hơn tới lúc này */
    rushT: -99,
    rushMul: 1,
    rushTgt: null as Enemy | null,
    /** Hoán Thi cấp 4: nhân vật đọc rồi cho bất tử */
    iframe: 0,
    /** số thi binh mới dựng, nhân vật đọc để cộng điểm Thi Đạo */
    raised: 0,
    tickAt: -1,
};

export const thiBodies: ThiBody[] = [];
/** export cho Đấu Đội: chiêu đồng đội diễn trên máy này dùng kho xác riêng */
export const corpses: Corpse[] = [];

const DECAY = 0.02;
const BITE_CD = 1.2;
/** một nhịp nhảy của thi binh, và phần nhịp ở trên không */
const HOP_T = 0.42;
const HOP_AIR = 0.75;
const BITE_DMG = 5;
const SPEED = 140;
const LEASH = 320;
const DECOY_R2 = 200 * 200;
const MARK = '_thi';

export function thiReset() {
    for (const b of thiBodies) if (b.node.isValid) b.node.destroy();
    thiBodies.length = 0;
    corpses.length = 0;
    THI.rushT = -99; THI.rushTgt = null; THI.iframe = 0; THI.raised = 0; THI.tickAt = -1;
}

/** Game: quái thường chạm thi binh thì đứng lại cắn nó, xác giả kéo quái trong tầm rộng */
export function thiLure(e: Enemy): PhatDecoy | null {
    if (e.boss || e.elite) return null;
    let best: ThiBody | null = null, bd = 1e9;
    for (const b of thiBodies) {
        if (b.hp <= 0 || !b.node.isValid) continue;
        const d2 = (b.x - e.x) ** 2 + (b.y - e.y) ** 2;
        const r = e.radius + b.r + 6;
        if ((d2 < b.lureR2 || d2 < r * r) && d2 < bd) { best = b; bd = d2; }
    }
    return best;
}

export function thiMark(e: Enemy, g: GameApi, dur: number) {
    e.hitT[MARK] = g.time + dur;
}

function thiMarked(e: Enemy, g: GameApi): boolean {
    return e.hitT[MARK] > g.time;
}

// SpriteFrame trong atlas không mang tên, nên lấy tên hình từ def; tượng đá sân tập không có def thì dựng Cương Thi
function frameOf(e: Enemy): string {
    const s = e.def ? e.def.sprite : 'mon_thi';
    return s ? (Sprites.has(s) ? s : s + '_d0') : '';
}

/** quái chết: ghi xác cho Khởi Thi, quái còn vết mực thì dựng ngay */
export function thiOnKill(g: GameApi, e: Enemy, gold: boolean) {
    const frame = frameOf(e), size = (e.def && e.def.size) || e.radius * 3, baseHp = e.def ? e.def.hp : 40;
    if (gold && (e.elite || e.boss)) { thiRaise(g, e.x, e.y, frame, 300, Math.min(120, size * 0.8), { gold: true }); return; }
    if (e.boss) return;
    if (thiMarked(e, g)) { thiRaise(g, e.x, e.y, frame, baseHp, size); return; }
    corpses.push({ x: e.x, y: e.y, frame, hp: baseHp, size, t: g.time + 4 });
    if (corpses.length > 30) corpses.shift();
}

function countCapped(): number {
    let n = 0;
    for (const b of thiBodies) if (!b.decoy && !b.gold && !b.temp) n++;
    return n;
}

interface RaiseOpts { gold?: boolean; temp?: number; decoy?: number; tint?: Color; /** nạp ván: máu đúng số này, không hiệu ứng, không tính điểm */ hp?: number; }

export function thiRaise(g: GameApi, x: number, y: number, frame: string, baseHp: number, size: number, o: RaiseOpts = {}): ThiBody {
    const special = !!(o.gold || o.temp || o.decoy || o.hp);
    if (!special && countCapped() >= THI.cap) {
        // đủ quân: con yếu nhất nhường chỗ
        let w: ThiBody | null = null;
        for (const b of thiBodies) if (!b.decoy && !b.gold && !b.temp && (!w || b.hp < w.hp)) w = b;
        if (w) w.hp = 0;
    }
    const hp = o.hp ? o.hp : o.decoy ? o.decoy : o.gold ? baseHp : Math.max(g.stats.maxHp * 0.35, Math.min(120, baseHp * 0.6)) * THI.hpMul;
    const node = mkNode('ThiBinh', g.projLayer, x, y);
    const shadow = mkGfx('Shadow', node);
    shadow.fillColor = new Color(0, 0, 0, 70);
    shadow.ellipse(0, -size * 0.18, size * 0.28, size * 0.1); shadow.fill();
    const lift = mkNode('Lift', node);
    let spr: Sprite | null = null;
    // xác giả của Hoán Thi mang hình Thi Tu, còn lại là thi binh dựng từ quái
    const own = frame !== 'char_thi_tu', look = own ? THI_BINH : frame;
    let tint = o.tint || null;
    if (look && Sprites.has(look)) {
        if (own && !tint && !o.decoy && !o.gold) tint = Color.WHITE;
        spr = Sprites.make(lift, look, size, size, 0, size * 0.1);
        spr.color = tint || (o.decoy ? DECOY_TINT : o.gold ? PAPER : THI_TINT);
    } else if (own) {
        drawThiBinh(mkGfx('Body', lift), size, o.tint || (o.gold ? PAPER : null));
    } else {
        const b = mkGfx('Body', lift);
        b.fillColor = o.gold ? PAPER : THI_DARK;
        b.ellipse(0, 0, size * 0.22, size * 0.16); b.fill();
        b.circle(0, size * 0.2, size * 0.12); b.fill();
    }
    // hai vòng dây mực quấn ngang thân: dấu hiệu nhìn là biết quái phe mình
    const tag = mkGfx('MucTrói', lift);
    tag.strokeColor = INK_LINE;
    tag.lineWidth = 2;
    const w = size * 0.22;
    tag.moveTo(-w, size * 0.02); tag.lineTo(w, size * 0.12);
    tag.moveTo(-w, size * 0.16); tag.lineTo(w, size * 0.06);
    tag.stroke();
    const body: ThiBody = {
        x, y, hp, maxHp: hp, t: o.temp || (o.decoy ? 3 : 1e9), node, r: Math.max(12, size * 0.22),
        bite: o.gold ? 30 : BITE_DMG, atkT: 0.4, spr, face: 1, slot: Math.random() * TAU,
        decoy: !!o.decoy, gold: !!o.gold, temp: !!o.temp, boom: 0,
        frame, size, lureR2: o.decoy ? DECOY_R2 : 0, ampT: 0, tint, lift, hop: 0,
        bar: mkGfx('Mau', node, 0, size * 0.55),
    };
    thiBodies.push(body);
    if (o.hp) return body;
    if (!special) { THI.raised++; Audio.play('thi_day'); }
    if (o.decoy) puff(g, x, y, size, SMOKE_DARK, 0.4);
    else raiseFx(g, x, y, Math.min(90, size));
    return body;
}

/** một thi binh trong bản lưu ván */
interface ThiSaved { f: string; x: number; y: number; hp: number; mh: number; s: number; t: number; k: number; b: number; l: number; bt: number; r: number; }

const r1 = (v: number) => Math.round(v * 10) / 10;

/** k: 0 thường, 1 Kim Thân, 2 tạm thời, 3 xác giả, 4 Đồng Thi */
export function thiSave(): ThiSaved[] {
    const out: ThiSaved[] = [];
    for (const b of thiBodies) {
        if (b.hp <= 0 || !b.node.isValid) continue;
        const k = b.decoy ? 3 : b.temp ? 2 : b.gold ? 1 : b.lureR2 ? 4 : 0;
        out.push({ f: b.frame, x: r1(b.x), y: r1(b.y), hp: r1(b.hp), mh: r1(b.maxHp), s: b.size, t: r1(Math.min(b.t, 1e6)), k, b: r1(b.boom), l: b.lureR2, bt: b.bite, r: b.r });
    }
    return out;
}

export function thiLoad(g: GameApi, list: unknown) {
    if (!Array.isArray(list)) return;
    const num = (v: unknown, def: number) => (typeof v === 'number' && isFinite(v) ? v : def);
    for (const it of list as Partial<ThiSaved>[]) {
        if (!it || typeof it !== 'object') continue;
        const k = num(it.k, 0), hp = num(it.hp, 0);
        if (hp <= 0) continue;
        const frame = typeof it.f === 'string' ? it.f : '';
        const b = thiRaise(g, num(it.x, g.px), num(it.y, g.py), frame, 0, num(it.s, 56), { hp, gold: k === 1, tint: k === 4 ? BRONZE : k === 3 ? DECOY_TINT : undefined });
        b.maxHp = Math.max(hp, num(it.mh, hp));
        b.decoy = k === 3;
        b.temp = k === 2;
        b.t = k === 2 || k === 3 ? num(it.t, 1) : 1e9;
        b.boom = num(it.b, 0);
        b.lureR2 = num(it.l, 0);
        b.bite = num(it.bt, BITE_DMG);
        b.r = num(it.r, b.r);
    }
}

/** chạy thi binh một lần mỗi khung: đi theo, cắn, rã dần */
function thiTick(g: GameApi, dt: number) {
    if (THI.tickAt === g.time) return;
    THI.tickAt = g.time;
    for (let i = corpses.length - 1; i >= 0; i--) if (corpses[i].t < g.time) corpses.splice(i, 1);
    const rush = THI.rushT > g.time;
    if (THI.rushTgt && !THI.rushTgt.alive) THI.rushTgt = null;
    for (let i = thiBodies.length - 1; i >= 0; i--) {
        const b = thiBodies[i];
        if (!b.gold && !b.decoy && !b.temp) b.hp -= b.maxHp * DECAY * (b.lureR2 ? 0.5 : 1) * dt;
        b.t -= dt;
        if (b.hp <= 0 || b.t <= 0 || !b.node.isValid) { thiDrop(g, i); continue; }
        if (b.decoy) { const k = 1 + 0.05 * Math.sin(g.time * 10); b.node.setScale(b.face, k, 1); drawBar(b, k); continue; }
        let tgt = rush && THI.rushTgt ? THI.rushTgt : null;
        if (!tgt) {
            const e = g.nearestEnemy(b.x, b.y, 260);
            if (e && (e.x - g.px) ** 2 + (e.y - g.py) ** 2 < LEASH * LEASH) tgt = e;
        }
        let tx: number, ty: number;
        if (tgt) { tx = tgt.x; ty = tgt.y; }
        else {
            const a = b.slot + g.time * 0.3;
            tx = g.px + Math.cos(a) * 70; ty = g.py + Math.sin(a) * 50;
        }
        const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
        const reach = tgt ? tgt.radius + b.r : 8;
        // đi theo người: lệch quá 24 mới nhảy, để không nhún liên tục khi chỗ đứng trôi chậm quanh người
        const moving = d > (tgt || b.hop > 0 ? reach : 24);
        // nhảy từng nhịp như cương thi: chỉ tiến khi đang trên không, chạm đất thì khựng lại một chút
        if (moving || b.hop > 0) {
            b.hop += dt / HOP_T;
            if (b.hop >= 1) b.hop = moving ? b.hop % 1 : 0;
        }
        const air = b.hop > 0 && b.hop < HOP_AIR;
        if (moving && air) {
            const far = !tgt && d > 160;
            const sp = SPEED * (THI.leap && tgt && d < 200 && d > 60 ? 2.2 : far ? 1.6 : 1) * (b.gold ? 1.15 : 1);
            const step = Math.min(d - reach, sp * dt / HOP_AIR);
            b.x += dx / d * step; b.y += dy / d * step;
            if (Math.abs(dx) > 4) b.face = dx > 0 ? 1 : -1;
        }
        b.lift.setPosition(0, air ? Math.sin(Math.PI * b.hop / HOP_AIR) * Math.min(14, b.size * 0.16) : 0);
        b.atkT -= dt * (rush ? THI.rushMul : 1);
        if (tgt && d <= reach + 6 && b.atkT <= 0) {
            b.atkT = BITE_CD;
            // con bị thi binh cắn chết cũng đứng dậy, để đàn tự nối
            thiMark(tgt, g, 3);
            g.damageEnemy(tgt, b.bite * THI.biteMul * (b.ampT > g.time ? 1.3 : 1), dx / d * 40, dy / d * 40);
            g.fx.burst(tgt.x, tgt.y + 6, THI_GREEN, 4, 80, 2, 0.25);
            Audio.play('thi_can');
        }
        b.node.setPosition(b.x, b.y);
        b.node.setScale(b.face, 1, 1);
        drawBar(b, 1);
        if (b.spr) b.spr.color = b.hp < b.maxHp * 0.3 ? DECOY_TINT : b.tint || (b.gold ? PAPER : THI_TINT);
    }
}

const BAR_BG = new Color(0, 0, 0, 160);
/** vẽ lại thanh máu; bù lại lật và nhún của thân để thanh luôn thẳng, đầy từ trái sang */
function drawBar(b: ThiBody, wob: number) {
    const gr = b.bar, w = Math.max(18, Math.min(40, b.size * 0.4)), k = Math.max(0, b.hp / b.maxHp);
    gr.node.setScale(b.face, 1 / wob, 1);
    gr.clear();
    gr.fillColor = BAR_BG;
    gr.rect(-w / 2 - 1, -2, w + 2, 4); gr.fill();
    gr.fillColor = b.gold ? PAPER : THI_GREEN;
    gr.rect(-w / 2, -1, w * k, 2); gr.fill();
}

function thiDrop(g: GameApi, i: number) {
    const b = thiBodies[i];
    if (b.boom > 0) thiBlast(g, b.x, b.y, 90 * g.stats.areaMult, b.boom);
    else g.fx.burst(b.x, b.y, THI_DARK, 8, 90, 2.5, 0.4);
    if (b.node.isValid) b.node.destroy();
    thiBodies.splice(i, 1);
}

export function thiBlast(g: GameApi, x: number, y: number, R: number, dmg: number) {
    for (const e of g.enemiesInRadius(x, y, R)) g.damageEnemy(e, dmg, (e.x - x) * 2, (e.y - y) * 2);
    // nổ xác: mây độc xanh, vòng sóng, mảnh thịt khô văng lên rồi rơi
    if (Sprites.has(NO_BANG[0])) g.fx.spr(NO_BANG, x, y + 10, R * 1.5, 0.5, { tint: LAN_TINT });
    puff(g, x, y, R * 1.2, SMOKE_DARK, 0.7);
    g.fx.ring(x, y, 10, R, THI_GREEN, 0.35, 5, true);
    g.fx.flash(x, y, R * 0.5, THI_GREEN, 0.15);
    for (let i = 0; i < 10; i++) {
        const a = Math.random() * TAU, v = 120 + Math.random() * 160;
        g.fx.particle(x, y + 10, Math.cos(a) * v, Math.abs(Math.sin(a)) * v + 120, 0.7, 3.5, i % 2 ? THI_DARK : INK_LINE, 1, -500);
    }
    crack(g, x, y, R * 0.8, 7, 0.8);
    g.shake(3);
    Audio.play('thi_bao');
}

/** dây mực búng từ tay tới quái: vươn ra, quất trúng thì done, rồi giật về */
function inkLash(g: GameApi, x0: number, y0: number, x1: number, y1: number, delay: number, done: () => void) {
    const reach = 0.12, life = delay + reach + 0.12, dx = x1 - x0, dy = y1 - y0;
    const L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    let hit = false;
    g.fx.add(life, (gr, k) => {
        const T = k * life - delay;
        if (T < 0) return;
        // vươn ra rồi co về; dây hơi cong như roi, thẳng căng lúc chạm
        const p = T < reach ? T / reach : Math.max(0, 1 - (T - reach) / 0.12);
        if (!hit && T >= reach) { hit = true; done(); }
        const bend = (1 - p) * 18 * (T < reach ? 1 : -0.6);
        const ex = x0 + dx * p, ey = y0 + dy * p;
        const mx = x0 + dx * p * 0.5 + nx * bend, my = y0 + dy * p * 0.5 + ny * bend;
        // quầng âm khí xanh bọc ngoài, lõi mực đen ở giữa cho dây dày và dễ thấy
        gr.strokeColor = g.fx.col(THI_GREEN, 55);
        gr.lineWidth = 12;
        gr.moveTo(x0, y0); gr.quadraticCurveTo(mx, my, ex, ey); gr.stroke();
        gr.strokeColor = g.fx.col(THI_GREEN, 130);
        gr.lineWidth = 6;
        gr.moveTo(x0, y0); gr.quadraticCurveTo(mx, my, ex, ey); gr.stroke();
        gr.strokeColor = g.fx.col(INK_LINE, 250);
        gr.lineWidth = 3;
        gr.moveTo(x0, y0); gr.quadraticCurveTo(mx, my, ex, ey); gr.stroke();
        // đầu dây: giọt mực, khói xanh bám theo thân dây
        gr.fillColor = g.fx.col(INK_LINE, 250);
        gr.circle(ex, ey, 4); gr.fill();
        if (T < reach && Math.random() < 0.7) {
            const q = Math.random();
            g.fx.particle(x0 + (ex - x0) * q + nx * bend * 0.5, y0 + (ey - y0) * q + ny * bend * 0.5, (Math.random() - 0.5) * 30, 20 + Math.random() * 20, 0.45, 2.5, THI_GREEN, 3);
        }
    });
}

// ---------------- chiêu ----------------

/** đánh thường: quất dây mực, quái chết lúc còn vết mực thì đứng dậy theo mình */
export class CauThiTuyen extends Skill {
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = g.nearestEnemy(g.px, g.py, 420);
        if (!t) { this.timer = 0.12; return; }
        this.timer = this.cd = (0.9 - 0.05 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('cast', 0.16);
        Audio.play('thi_tuyen');
        const dmg = 8 + 3 * (lv - 1), mark = lv >= 6 ? 8 : 5;
        const targets = [t];
        if (lv >= 4) {
            const t2 = g.randomEnemyNear(t.x, t.y, 200);
            if (t2 && t2 !== t) targets.push(t2);
        }
        // cấp 4: dây nảy từ con đầu sang con thứ hai
        targets.forEach((e, i) => {
            const from = i ? targets[0] : null;
            inkLash(g, from ? from.x : g.px, from ? from.y : g.py + 8, e.x, e.y, i * 0.1, () => {
                if (!e.alive) return;
                thiMark(e, g, mark);
                g.damageEnemy(e, dmg);
                g.fx.burst(e.x, e.y, INK_LINE, 8, 110, 3, 0.35);
                if (Sprites.has(PHEP_BANG[0])) g.fx.spr(PHEP_BANG, e.x, e.y + 8, 56, 0.35, { tint: LAN_TINT });
                else g.fx.ring(e.x, e.y, 6, 34, THI_GREEN, 0.25, 3);
            });
        });
    }
}

/** đánh thức xác nằm gần, không cần vết mực */
export class KhoiThi extends Skill {
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level, n = lv >= 4 ? 2 : 1;
        let done = 0;
        for (let k = 0; k < n; k++) {
            let bi = -1, bd = 400 * 400;
            for (let i = 0; i < corpses.length; i++) {
                const c = corpses[i], d2 = (c.x - g.px) ** 2 + (c.y - g.py) ** 2;
                if (d2 < bd) { bd = d2; bi = i; }
            }
            if (bi < 0) break;
            const c = corpses.splice(bi, 1)[0];
            // trận chiêu hồn dưới xác, dây mực kéo từ người tới
            if (Sprites.has(CIRCLE[0])) g.fx.spr(CIRCLE, c.x, c.y, 90, 0.5, { ground: true, tint: THI_GREEN, s1: 0.6 });
            g.fx.streak(g.px, g.py + 10, c.x, c.y + 10, INK_LINE, 0.25, 3);
            thiRaise(g, c.x, c.y, c.frame, c.hp * (1 + 0.1 * (lv - 1)), c.size);
            done++;
        }
        if (!done) { this.timer = 0.3; return; }
        this.timer = this.cd = (6 - 0.5 * (lv - 1)) * g.stats.cdMult;
        Audio.play('thi_day');
    }

    previewKill(g: GameApi) {
        const e = g.nearestEnemy(g.px, g.py, 600);
        if (e) corpses.push({ x: e.x + 30, y: e.y, frame: frameOf(e), hp: 40, size: 64, t: g.time + 4 });
    }
}

/** thi binh yếu nhất cạnh đám quái tự nổ */
export class ThiBao extends Skill {
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const R = (90 + 8 * (lv - 1)) * g.stats.areaMult;
        let pick: ThiBody | null = null;
        for (const b of thiBodies) {
            if (b.decoy || b.gold || b.hp <= 0) continue;
            if (pick && b.hp / b.maxHp >= pick.hp / pick.maxHp) continue;
            if (g.enemiesInRadius(b.x, b.y, R * 0.7).length) pick = b;
        }
        if (!pick) { this.timer = 0.3; return; }
        this.timer = this.cd = (4 - 0.3 * (lv - 1)) * g.stats.cdMult;
        // xác phình lên, chớp xanh dồn dập rồi mới nổ
        const b = pick, dmg = 30 + 11 * (lv - 1);
        b.decoy = true;
        b.t = 1;
        g.fx.add(0.32, (gr, k) => {
            const r = b.size * (0.25 + 0.3 * k), blink = Math.sin(k * 40) > 0 ? 200 : 90;
            gr.fillColor = g.fx.col(THI_GREEN, blink * 0.6);
            gr.circle(b.x, b.y + b.size * 0.15, r); gr.fill();
            if (b.node.isValid) b.node.setScale(b.face * (1 + 0.35 * k), 1 + 0.35 * k, 1);
        }, () => {
            b.hp = 0;
            thiBlast(g, b.x, b.y, R, dmg);
        });
    }
}

/** lắc chuông: mọi thi binh dồn vào con quái nhiều máu nhất, cắn nhanh hơn */
export class DanThiLinh extends Skill {
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        let best: Enemy | null = null;
        for (const e of g.enemiesInRadius(g.px, g.py, 360)) if (g.visible(e) && (!best || e.hp > best.hp)) best = e;
        if (!best || !thiBodies.some(b => !b.decoy)) { this.timer = 0.3; return; }
        this.timer = this.cd = (8 - 0.6 * (lv - 1)) * g.stats.cdMult;
        THI.rushTgt = best;
        THI.rushT = g.time + 3 + (lv >= 6 ? 1 : 0);
        THI.rushMul = 1.5 + 0.06 * (lv - 1);
        // chuông đồng lắc trên đầu, sóng âm vàng lan ra; thi binh nhận lệnh, dấu khoá trên con mồi tới hết thời gian dồn đánh
        const px = g.px, py = g.py + 64, tgt = best, dur = THI.rushT - g.time;
        const spr = Sprites.has(THI_BELL);
        if (spr) g.fx.spr([THI_BELL], px, py, 44, 0.6, { rot: -12, spin: 40 });
        // chưa có hình thì vẽ chuông; ba tiếng ngân toả ra từ chuông
        if (!spr) g.fx.add(0.6, (gr, k) => drawHandBell(gr, px, py, Math.sin(k * 30) * (1 - k) * 0.5, 255 * (1 - k * 0.6), Math.sin(k * 40)));
        g.fx.add(0.9, (gr, k) => drawChime(gr, px, py, k * 0.9));
        // lệnh truyền khắp đám thi binh: vòng dẹt lan trên mặt đất dưới chân
        g.fx.ring(px, g.py - 18, 24, 170, THI_GREEN, 0.7, 6, true);
        for (const b of thiBodies) if (!b.decoy) g.fx.streak(b.x, b.y + 10, tgt.x, tgt.y + 10, PAPER, 0.25, 2);
        g.fx.add(dur, (gr, k) => {
            if (!tgt.alive) return;
            const r = 26 + tgt.radius * 0.6, rot = k * dur * 3;
            gr.strokeColor = g.fx.col(INK_LINE, 230);
            gr.lineWidth = 3;
            for (let i = 0; i < 4; i++) {
                const a = rot + i * Math.PI / 2;
                gr.moveTo(tgt.x + Math.cos(a) * r, tgt.y + 10 + Math.sin(a) * r);
                gr.lineTo(tgt.x + Math.cos(a) * r * 0.55, tgt.y + 10 + Math.sin(a) * r * 0.55);
            }
            gr.stroke();
            gr.strokeColor = g.fx.col(PAPER, 160);
            gr.lineWidth = 2;
            gr.circle(tgt.x, tgt.y + 10, r); gr.stroke();
        });
        Audio.play('thi_linh');
    }
}

/** bị vây thì đổi chỗ với thi binh xa nhất, để lại xác giả hút quái */
export class HoanThiThuat extends Skill {
    /** sân tập: tượng đá đứng xa, không bao giờ vây người */
    private force = false;
    previewKill(_g: GameApi) { this.force = true; }
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const close = g.enemiesInRadius(g.px, g.py, 80).length;
        if (close < 4 && !this.force) { this.timer = 0.2; return; }
        let far: ThiBody | null = null, fd = this.force ? 60 * 60 : 150 * 150;
        for (const b of thiBodies) {
            if (b.decoy || b.hp <= 0 || inDeepWater(b.x, b.y)) continue;
            const d2 = (b.x - g.px) ** 2 + (b.y - g.py) ** 2;
            if (d2 > fd) { fd = d2; far = b; }
        }
        if (!far) { this.timer = 0.3; return; }
        this.force = false;
        this.timer = this.cd = (9 - 0.8 * (lv - 1)) * g.stats.cdMult;
        const ox = g.px, oy = g.py;
        // khói xác ở cả hai đầu, dây mực căng giữa hai chỗ đổi
        puff(g, ox, oy + 10, 90, SMOKE_DARK, 0.5);
        puff(g, far.x, far.y + 10, 90, SMOKE_DARK, 0.5);
        g.fx.streak(ox, oy + 10, far.x, far.y + 10, THI_GREEN, 0.3, 7);
        g.fx.streak(ox, oy + 10, far.x, far.y + 10, INK_LINE, 0.3, 3);
        if (Sprites.has(PHEP_BANG[0])) g.fx.spr(PHEP_BANG, far.x, far.y + 20, 80, 0.4, { tint: LAN_TINT });
        g.px = far.x; g.py = far.y;
        far.x = ox; far.y = oy;
        far.node.setPosition(ox, oy);
        // xác giả mang bóng mờ của chính Thi Tu để quái tưởng người còn đứng đó
        const decoy = thiRaise(g, ox, oy, Sprites.has('char_thi_tu') ? 'char_thi_tu' : far.frame, 0, 64, { decoy: 40 + 16 * (lv - 1) });
        if (lv >= 6) decoy.boom = 60;
        if (lv >= 4) THI.iframe = 2;
        Audio.play('thi_hoan');
    }
}

const INK = new Color(30, 30, 36, 255);
const BRONZE = hex('#c08a50');
const WOOD = hex('#4a3020');
/** sprite quan tài 48×64, chưa có thì vẽ bằng code */
export const COFFIN = 'skill_quan_tai';

/** thi binh thật đang đứng: không tính xác giả */
function soldiers(): ThiBody[] {
    return thiBodies.filter(b => !b.decoy && b.hp > 0 && b.node.isValid);
}

function segDist2(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
    const vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / L));
    const x = ax + vx * t - px, y = ay + vy * t - py;
    return x * x + y * y;
}

/** dây mực nối các thi binh theo vòng quanh người, quái băng qua bị sát thương và chậm */
export class MacDauTuyen extends Skill {
    private gfx: Graphics | null = null;
    private tick = 0;
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        const lv = this.level, list = soldiers();
        if (!this.gfx || !this.gfx.isValid) this.gfx = mkGfx('MacTuyen', g.projLayer);
        const gr = this.gfx;
        gr.clear();
        if (list.length < 2) return;
        list.sort((a, b) => Math.atan2(a.y - g.py, a.x - g.px) - Math.atan2(b.y - g.py, b.x - g.px));
        const segs: number[] = [], MAX = 260 * 260;
        const n = list.length > 2 ? list.length : 1;
        for (let i = 0; i < n; i++) {
            const a = list[i], b = list[(i + 1) % list.length];
            if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 > MAX) continue;
            segs.push(a.x, a.y, b.x, b.y);
        }
        // dây mực căng giữa các thi binh: quầng xanh rung nhẹ, lõi mực đen
        const hum = 0.6 + 0.4 * Math.sin(g.time * 8);
        for (const [w, c, a] of [[10, THI_GREEN, 50 * hum], [5, THI_GREEN, 110], [2.5, INK, 240]] as [number, Color, number][]) {
            gr.lineWidth = w;
            gr.strokeColor = g.fx.col(c, a);
            for (let i = 0; i < segs.length; i += 4) { gr.moveTo(segs[i], segs[i + 1] + 10); gr.lineTo(segs[i + 2], segs[i + 3] + 10); }
            gr.stroke();
        }
        if (segs.length && Math.random() < dt * 10) {
            const i = Math.floor(Math.random() * segs.length / 4) * 4, q = Math.random();
            g.fx.particle(segs[i] + (segs[i + 2] - segs[i]) * q, segs[i + 1] + (segs[i + 3] - segs[i + 1]) * q + 10, 0, -30, 0.5, 2.5, INK_LINE, 1);
        }
        this.tick -= dt;
        if (this.tick > 0) return;
        this.tick = lv >= 5 ? 0.4 : 0.5;
        const dmg = 6 + 2.4 * (lv - 1), slow = lv >= 3 ? 0.6 : 0.7, W = 16 * g.stats.areaMult;
        for (let i = 0; i < segs.length; i += 4) {
            const ax = segs[i], ay = segs[i + 1], bx = segs[i + 2], by = segs[i + 3];
            const mx = (ax + bx) / 2, my = (ay + by) / 2, half = Math.hypot(bx - ax, by - ay) / 2;
            for (const e of g.enemiesInRadius(mx, my, half + W + 20)) {
                if (segDist2(e.x, e.y, ax, ay, bx, by) > (W + e.radius) ** 2) continue;
                g.damageEnemy(e, dmg);
                g.fx.burst(e.x, e.y + 8, THI_GREEN, 3, 60, 2, 0.25);
                if (!e.boss) { e.slowMul = e.slowT > 0 ? Math.min(e.slowMul, slow) : slow; e.slowT = Math.max(e.slowT, 0.6); }
            }
        }
    }
    destroy() { if (this.gfx && this.gfx.isValid) this.gfx.node.destroy(); }
}

/** thi binh tỏa khí độc quanh mình */
export class ThiDocVu extends Skill {
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        this.timer -= dt;
        if (this.timer > 0) return;
        this.timer = 1;
        const lv = this.level, dmg = 2 + 0.8 * (lv - 1), R = (40 + 4 * (lv - 1)) * g.stats.areaMult;
        for (const b of soldiers()) {
            for (const e of g.enemiesInRadius(b.x, b.y, R)) g.damageEnemy(e, dmg);
            // mây độc bám quanh thi binh, bọt độc lăn tăn
            if (!Sprites.has(SMOKE[0]) || !g.fx.spr(SMOKE, b.x, b.y + 4, R * 2, 1.1, { tint: THI_GREEN, alpha: 0.35, fadeIn: 0.2, s1: 1.15 })) g.fx.burst(b.x, b.y + 4, THI_GREEN, 3, 40, 4, 0.8);
            if (Sprites.has(NO_BANG[0])) g.fx.spr(NO_BANG, b.x + (Math.random() - 0.5) * R, b.y + (Math.random() - 0.3) * R * 0.6, 28, 0.6, { alpha: 0.8, tint: LAN_TINT });
        }
    }
}

/** đặt quan tài, thi binh đứng gần hồi máu */
export class DuongThiQuan extends Skill {
    private node: Node | null = null;
    private coffin: Node | null = null;
    private gr: Graphics | null = null;
    private x = 0;
    private y = 0;
    private left = 0;
    private age = 0;
    private pulse = 0;
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        const lv = this.level;
        const R = (110 + (lv >= 4 ? 30 : 0)) * g.stats.areaMult;
        if (this.left > 0) {
            this.left -= dt;
            this.age += dt;
            this.pulse -= dt;
            const beat = this.pulse <= 0;
            if (beat) {
                this.pulse = 0.8;
                g.fx.ring(this.x, this.y, 16, R, THI_GREEN, 0.6, 3, true);
            }
            for (const b of soldiers()) {
                if ((b.x - this.x) ** 2 + (b.y - this.y) ** 2 > R * R) continue;
                b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.1 * dt);
                if (lv >= 6) b.ampT = g.time + 0.2;
                // sợi âm khí từ quan tài nối sang thi binh đang được dưỡng
                if (beat) { g.fx.streak(this.x, this.y + 30, b.x, b.y + 10, THI_GREEN, 0.3, 2); g.fx.burst(b.x, b.y + 10, THI_GREEN, 4, 50, 2, 0.4); }
            }
            this.drawGround(g, R);
            // quan tài trồi lên khỏi đất lúc mới đặt
            if (this.coffin && this.coffin.isValid) this.coffin.setScale(1, Math.min(1, this.age / 0.3), 1);
            if (Math.random() < dt * 14) g.fx.particle(this.x + (Math.random() - 0.5) * R * 1.6, this.y + (Math.random() - 0.5) * R * 0.7, 0, 40, 1, 3, THI_GREEN, 0);
            if (this.left <= 0) this.clear(g);
        }
        this.timer -= dt;
        if (this.timer > 0) return;
        if (!soldiers().length) { this.timer = 0.3; return; }
        this.timer = this.cd = (12 - 0.8 * (lv - 1)) * g.stats.cdMult;
        this.clear(g);
        this.x = g.px; this.y = g.py;
        this.left = lv >= 3 ? 8 : 6;
        this.age = 0;
        this.pulse = 0.3;
        this.node = mkNode('DuongThiQuan', g.underLayer, this.x, this.y);
        this.gr = mkGfx('Tran', this.node);
        this.coffin = mkNode('Quan', g.projLayer, this.x, this.y - 10);
        if (Sprites.has(COFFIN)) Sprites.make(this.coffin, COFFIN, 54, 72, 0, 36);
        else {
            const c = mkGfx('Go', this.coffin, 0, 36);
            c.fillColor = WOOD;
            c.moveTo(-14, -24); c.lineTo(14, -24); c.lineTo(18, 16); c.lineTo(0, 26); c.lineTo(-18, 16); c.close(); c.fill();
            c.strokeColor = INK_LINE;
            c.lineWidth = 2;
            c.moveTo(-16, 0); c.lineTo(16, 6); c.moveTo(-16, 10); c.lineTo(16, -4); c.stroke();
        }
        g.fx.burst(this.x, this.y, WOOD, 12, 140, 3, 0.4);
        g.fx.ring(this.x, this.y, 10, R, THI_GREEN, 0.4, 4, true);
        g.shake(3);
        Audio.play('thi_quan');
    }
    /** trận dưỡng thi: quầng lân hỏa thở nhịp, vòng đôi dây mực, 8 bia quan tài nhỏ xoay quanh, ấn vuông giữa trận */
    private drawGround(g: GameApi, R: number) {
        const gr = this.gr;
        if (!gr || !gr.isValid) return;
        const k = 0.5 + 0.5 * Math.sin(this.age * 4), F = 0.45, rot = this.age * 0.5;
        const P = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r * F];
        gr.clear();
        gr.fillColor = g.fx.col(THI_GREEN, 22 + 20 * k);
        gr.ellipse(0, 0, R, R * F); gr.fill();
        gr.fillColor = g.fx.col(THI_GREEN, 40 + 30 * k);
        gr.ellipse(0, 0, R * 0.45, R * 0.45 * F); gr.fill();
        // vòng đôi: ngoài mực đậm, trong lân hỏa
        gr.lineWidth = 4; gr.strokeColor = g.fx.col(INK_LINE, 220);
        gr.ellipse(0, 0, R, R * F); gr.stroke();
        gr.lineWidth = 2; gr.strokeColor = g.fx.col(THI_GREEN, 150 + 90 * k);
        gr.ellipse(0, 0, R * 0.9, R * 0.9 * F); gr.stroke();
        // nan mực từ tâm ra vòng, sáng chạy theo nhịp
        for (let i = 0; i < 8; i++) {
            const a = rot + i * TAU / 8, [x, y] = P(a, R * 0.9), [x0, y0] = P(a, R * 0.45);
            gr.lineWidth = 2; gr.strokeColor = g.fx.col(INK_LINE, 160);
            gr.moveTo(x0, y0); gr.lineTo(x, y); gr.stroke();
            const q = (this.age * 1.2 + i / 8) % 1;
            gr.fillColor = g.fx.col(THI_GREEN, 220 * (1 - q));
            gr.circle(x0 + (x - x0) * q, y0 + (y - y0) * q, 2.5); gr.fill();
        }
        // bia quan tài nhỏ trên vòng ngoài
        for (let i = 0; i < 8; i++) {
            const a = rot + (i + 0.5) * TAU / 8, [x, y] = P(a, R * 0.95), s = 1 + 0.15 * k;
            gr.fillColor = g.fx.col(WOOD, 240);
            gr.moveTo(x - 4 * s, y - 6 * s); gr.lineTo(x + 4 * s, y - 6 * s); gr.lineTo(x + 5 * s, y + 4 * s);
            gr.lineTo(x, y + 7 * s); gr.lineTo(x - 5 * s, y + 4 * s); gr.close(); gr.fill();
            gr.fillColor = g.fx.col(THI_GREEN, 200);
            gr.circle(x, y + 1, 1.6); gr.fill();
        }
        // ấn vuông giữa trận: hai hình vuông lệch 45 độ, xoay ngược chiều vòng ngoài
        for (const [off, a0] of [[0, 230], [Math.PI / 4, 170]] as [number, number][]) {
            gr.lineWidth = 2.5; gr.strokeColor = g.fx.col(off ? THI_GREEN : INK_LINE, a0);
            for (let c = 0; c <= 4; c++) {
                const [x, y] = P(-rot * 1.6 + off + c * TAU / 4, R * 0.38);
                if (c === 0) gr.moveTo(x, y); else gr.lineTo(x, y);
            }
            gr.stroke();
        }
    }
    private clear(g: GameApi) {
        if (this.node && this.node.isValid) {
            g.fx.burst(this.x, this.y, WOOD, 10, 120, 3, 0.4);
            this.node.destroy();
        }
        if (this.coffin && this.coffin.isValid) this.coffin.destroy();
        this.node = this.coffin = this.gr = null;
        this.left = 0;
    }
    destroy() {
        if (this.node && this.node.isValid) this.node.destroy();
        if (this.coffin && this.coffin.isValid) this.coffin.destroy();
    }
}

/** ghép 3 thi binh thành một Đồng Thi to, kéo quái thường về phía nó */
export class DongGiapThi extends Skill {
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const list = soldiers().filter(b => !b.gold && !b.temp && !b.lureR2).sort((a, b) => a.hp - b.hp);
        if (list.length < 3) { this.timer = 0.4; return; }
        this.timer = this.cd = (15 - lv) * g.stats.cdMult;
        const three = list.slice(0, 3);
        let hp = 0, big = three[0];
        for (const b of three) { hp += b.hp; if (b.size > big.size) big = b; }
        const x = three.reduce((s, b) => s + b.x, 0) / 3, y = three.reduce((s, b) => s + b.y, 0) / 3;
        for (const b of three) { g.fx.streak(b.x, b.y, x, y, BRONZE, 0.25, 3); b.hp = 0; b.boom = 0; }
        const mul = 1.5 + 0.14 * (lv - 1), lure = 160 + 12 * (lv - 1);
        const d = thiRaise(g, x, y, big.frame, 0, Math.min(130, big.size * 1.4), { decoy: hp * mul, tint: BRONZE });
        d.decoy = false;
        d.t = 1e9;
        d.lureR2 = lure * lure;
        d.bite = BITE_DMG * 2;
        d.r *= 1.3;
        // ba xác hợp lại: ấn đồng nổ ra, đất nứt, vòng kéo quái
        if (Sprites.has(RUNEBURST[0])) g.fx.spr(RUNEBURST, x, y + 20, 140, 0.6, { tint: BRONZE_TINT });
        g.fx.flash(x, y + 20, 60, BRONZE, 0.2);
        crack(g, x, y, 90, 8, 0.9);
        g.fx.ring(x, y, 10, lure, BRONZE, 0.5, 4, true);
        g.fx.ring(x, y, lure, 20, BRONZE, 0.6, 3, true);
        g.shake(4);
        Audio.play('thi_dong');
    }
}

/** hút âm khí từ thi binh để hồi máu cho người */
export class AmKhiQuanThe extends Skill {
    /** sân tập luôn đầy máu */
    private force = false;
    previewKill(_g: GameApi) { this.force = true; }
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level, list = soldiers();
        if ((g.hp > g.stats.maxHp * 0.65 && !this.force) || !list.length) { this.timer = 0.3; return; }
        this.force = false;
        this.timer = this.cd = (10 - 0.6 * (lv - 1)) * g.stats.cdMult;
        const per = 0.02 + 0.006 * (lv - 1);
        // từng đốm âm khí bay vòng từ thi binh về người, tới nơi thì bùng sáng
        for (const b of list) {
            b.hp -= b.hp * 0.2;
            puff(g, b.x, b.y + 10, 40, THI_GREEN, 0.4);
            const x0 = b.x, y0 = b.y + 14, side = Math.random() < 0.5 ? -1 : 1, delay = Math.random() * 0.1;
            g.fx.add(0.45 + delay, (gr, k) => {
                const q = Math.max(0, (k * (0.45 + delay) - delay) / 0.45);
                const tx = g.px, ty = g.py + 14, dx = tx - x0, dy = ty - y0;
                const bx = x0 + dx * q - dy * 0.3 * side * Math.sin(q * Math.PI), by = y0 + dy * q + dx * 0.3 * side * Math.sin(q * Math.PI);
                gr.fillColor = g.fx.col(THI_GREEN, 90);
                gr.circle(bx, by, 7); gr.fill();
                gr.fillColor = g.fx.col(Color.WHITE, 220);
                gr.circle(bx, by, 3); gr.fill();
            });
        }
        g.heal(g.stats.maxHp * Math.min(0.3, per * list.length));
        g.fx.ring(g.px, g.py, 70, 10, THI_GREEN, 0.5, 3, true);
        g.fx.pillar(g.px, g.py, 90, 30, THI_GREEN, 0.5);
        Audio.play('thi_am_khi');
    }
}

/** đất nứt, thi binh tạm thời trồi lên quanh quái gần nhất */
export class ThiTrieu extends Skill {
    update(dt: number, g: GameApi) {
        thiTick(g, dt);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = g.nearestEnemy(g.px, g.py, 380);
        if (!t) { this.timer = 0.3; return; }
        this.timer = this.cd = (14 - lv) * g.stats.cdMult;
        const n = 4 + Math.floor((lv - 1) * 0.8), frame = frameOf(t);
        const cx = (t.x + g.px) / 2, cy = (t.y + g.py) / 2;
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU, x = cx + Math.cos(a) * 60, y = cy + Math.sin(a) * 40;
            if (inDeepWater(x, y)) continue;
            thiRaise(g, x, y, frame, 120, 56, { temp: 5 });
        }
        // đất nứt toác, trận chiêu hồn lớn, sóng đất đẩy ra
        crack(g, cx, cy, 130, 10, 1);
        if (Sprites.has(CIRCLE[0])) g.fx.spr(CIRCLE, cx, cy, 200, 0.6, { ground: true, tint: THI_GREEN, s1: 1.2 });
        puff(g, cx, cy, 150, SMOKE_DARK, 0.7);
        g.fx.ring(cx, cy, 10, 110, THI_DARK, 0.4, 6, true);
        g.shake(5);
        Audio.play('thi_trieu');
    }
}
