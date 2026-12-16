import { Node, Color } from 'cc';
import { FX_SPARK, FX_ROCK, FX_CIRCLE, FX_SMOKE, FX_RUNEBURST } from './Fx';
import { TAU, mkNode, mkGfx, hex } from '../core/UI';
import { Sprites } from './Sprites';
import type { GameApi, Enemy, PlayerStats } from './Types';

export { TAU };
export const OPAQUE = new Color(255, 255, 255, 255);
export const THUNDER = ['fx_thunder_2', 'fx_thunder_3', 'fx_thunder_4', 'fx_thunder_5', 'fx_thunder_6', 'fx_thunder_7'];
export const SLASH = ['fx_slash_0', 'fx_slash_1', 'fx_slash_2', 'fx_slash_3'];
export const SPARK = FX_SPARK;
export const ROCK = FX_ROCK;
export const CIRCLE = FX_CIRCLE;
export const CSLASH = ['fx_cslash_0', 'fx_cslash_1', 'fx_cslash_2', 'fx_cslash_3'];
export const SMOKE = FX_SMOKE;
export const RUNEBURST = FX_RUNEBURST;
export const SHIELD = ['fx_shield_0', 'fx_shield_1', 'fx_shield_2', 'fx_shield_3', 'fx_shield_4', 'fx_shield_5'];
export const RUNES = ['fx_runes_0', 'fx_runes_1', 'fx_runes_2', 'fx_runes_3', 'fx_runes_4'];
export const AURA = ['fx_aura_0', 'fx_aura_1', 'fx_aura_2', 'fx_aura_3'];
// hình riêng của từng công pháp (art/CONG_PHAP.md); chưa có trong atlas thì chiêu dùng hình chung / vẽ bằng code như cũ
export const LOI_TIA = ['skill_loi_tia_0', 'skill_loi_tia_1', 'skill_loi_tia_2'];
export const KIEM_HA = ['skill_kiem_ha_0', 'skill_kiem_ha_1', 'skill_kiem_ha_2', 'skill_kiem_ha_3'];
export const HUYET_AN = ['skill_huyet_an_0', 'skill_huyet_an_1', 'skill_huyet_an_2', 'skill_huyet_an_3'];
export const HUYET_GIOT = 'skill_huyet_giot';
export const DOAN_HON_AN = ['skill_doan_hon_an_0', 'skill_doan_hon_an_1', 'skill_doan_hon_an_2', 'skill_doan_hon_an_3'];
export const DOAN_HON = ['skill_doan_hon_0', 'skill_doan_hon_1', 'skill_doan_hon_2', 'skill_doan_hon_3'];
export const THOI_KHONG_BANG = 'skill_thoi_khong_bang';
export const LOI_KIEM = ['skill_loi_kiem_0', 'skill_loi_kiem_1', 'skill_loi_kiem_2', 'skill_loi_kiem_3'];
export const HOA_PHU_FX = ['skill_hoa_phu_0', 'skill_hoa_phu_1', 'skill_hoa_phu_2', 'skill_hoa_phu_3'];
export const BANG_PHU_FX = ['skill_bang_phu_0', 'skill_bang_phu_1', 'skill_bang_phu_2', 'skill_bang_phu_3'];
export const THO_PHU_FX = ['skill_tho_phu_0', 'skill_tho_phu_1', 'skill_tho_phu_2', 'skill_tho_phu_3'];
export const DOC_PHU_FX = ['skill_doc_phu_0', 'skill_doc_phu_1', 'skill_doc_phu_2', 'skill_doc_phu_3'];
export const THAI_HU_FX = ['skill_thai_hu_0', 'skill_thai_hu_1', 'skill_thai_hu_2', 'skill_thai_hu_3'];
export const BAO_PHU_FX = ['skill_bao_phu_0', 'skill_bao_phu_1', 'skill_bao_phu_2', 'skill_bao_phu_3'];
// hiệu ứng pixel CC0 tải về (art/src/cc0_fx/SOURCES.txt); chưa đóng vào atlas thì chiêu vẽ bằng code như cũ
// chỉ lấy các khung sáng đầu: khung cuối là khói tím sẫm thành vệt đen trên nền đất, khói to chạm mép khung lộ góc vuông
const seq = (name: string, n: number): string[] => Array.from({ length: n }, (_, i) => name + '_' + i);
export const NO_LUA = seq('fx_no_lua', 5);
export const NO_LUA_LON = seq('fx_no_lua_lon', 4);
export const NO_BANG = seq('fx_no_bang', 5);
export const NO_VANG = seq('fx_no_vang', 4);
export const PHEP_BANG = seq('fx_phep_bang', 7);
export const PHEP_THANH = seq('fx_phep_thanh', 9);
export const PHEP_TIM = seq('fx_phep_tim', 8);
export const GAI_DA = seq('fx_gai_da', 9);
export const KIM_QUANG = seq('fx_kim_quang', 5);
export const NO_SAO = seq('fx_no_sao', 6);
// đòn đánh thường linh thú, pixelartvfx.com, cắt bằng tools/grid_to_strip.py, gốc ở art/src/pixelartvfx
export const LONG_LOI = seq('fx_long_loi', 12);
export const HO_TRAO = seq('fx_ho_trao', 10);
export const TUOC_HOA = seq('fx_tuoc_hoa', 8);
export const TUOC_NO = seq('fx_tuoc_no', 12);
export const LAN_NO = seq('fx_lan_no', 10);
export const HUYEN_VU = seq('fx_huyen_vu', 12);
/** lá phù cắt từ proj_phu, đứng thẳng, mũi lên */
export const PHU_LA = 'proj_phu_la';

/** tia sét bằng hình: mỗi đoạn giữa 2 điểm lát các ô sét ngang (dải LOI_TIA) xoay theo hướng đoạn */
export function boltSprites(g: GameApi, pts: number[], life: number, w: number) {
    for (let i = 2; i < pts.length; i += 2) {
        const x0 = pts[i - 2], y0 = pts[i - 1], dx = pts[i] - x0, dy = pts[i + 1] - y0;
        const len = Math.hypot(dx, dy);
        if (len < 4) continue;
        const n = Math.max(1, Math.round(len / w)), step = len / n, rot = Math.atan2(dy, dx) * 180 / Math.PI;
        for (let j = 0; j < n; j++) {
            const k = (j + 0.5) / n;
            g.fx.spr(LOI_TIA, x0 + dx * k, y0 + dy * k, step * 1.2, life, { rot, loop: true, fps: 24 });
        }
    }
}

export function angDiff(a: number, b: number): number {
    let d = a - b;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    return d;
}

const RUNE_RED = new Color(216, 72, 58, 255);

/** làm chậm: giữ hiệu ứng mạnh hơn, không để slow yếu ghi đè băng */
export function slowEnemy(e: Enemy, mul: number, dur: number) {
    if (e.slowT > 0 && e.slowMul <= mul) return;
    e.slowMul = mul;
    e.slowT = Math.max(e.slowT, dur);
}

/** thiêu đốt: đốt mỗi 0,5 giây, trúng lại thì giữ thời gian và sát thương lớn hơn */
export interface Burn { e: Enemy; left: number; tick: number; dmg: number }

export function addBurn(burns: Burn[], e: Enemy, dmg: number, dur: number) {
    for (const b of burns) {
        if (b.e !== e) continue;
        b.left = Math.max(b.left, dur);
        b.dmg = Math.max(b.dmg, dmg);
        b.tick = Math.min(b.tick, 0.2);
        return;
    }
    burns.push({ e, left: dur, tick: 0.2, dmg });
}

export function tickBurns(burns: Burn[], dt: number, g: GameApi, col: Color) {
    for (let i = burns.length - 1; i >= 0; i--) {
        const b = burns[i];
        if (!b.e.alive || b.left <= 0) { burns.splice(i, 1); continue; }
        b.left -= dt;
        b.tick -= dt;
        if (b.tick > 0) continue;
        b.tick = 0.5;
        g.damageEnemy(b.e, b.dmg);
        g.fx.particle(b.e.x + (Math.random() - 0.5) * 14, b.e.y + 4, 0, 26, 0.24, 2, col, 2);
    }
}

const PHU_MARK_MAX = 5;

/** gắn Phù Ấn: các chiêu kích nổ sẽ ăn thêm sát thương theo số ấn */
export function addPhuMark(e: Enemy, g: GameApi, n: number, dur: number) {
    if (!e.phuT || e.phuT <= g.time) e.phuAn = 0;
    e.phuAn = Math.min(PHU_MARK_MAX, (e.phuAn || 0) + n);
    e.phuT = g.time + dur;
}

export function phuMarks(e: Enemy, g: GameApi): number {
    return e.phuT && e.phuT > g.time ? (e.phuAn || 0) : 0;
}

export function clearPhuMarks(e: Enemy) {
    e.phuAn = 0;
    e.phuT = 0;
}

/** lá phù bay từ người chơi tới mục tiêu rồi kích nổ; done chạy đúng lúc chạm */
export function phuThrow(g: GameApi, x0: number, y0: number, x1: number, y1: number, col: Color, delay: number, done: () => void) {
    const life = delay + 0.12;
    if (Sprites.has('proj_phu')) {
        const dx = x1 - x0, dy = y1 - y0;
        const rot = Math.atan2(dy, dx) * 180 / Math.PI - 90;
        // lá phù đứng thẳng: giữ màu gốc để nhìn rõ chữ đỏ trên giấy vàng
        // chỉ mờ đi sau khi chạm đích, lúc bay vẫn rõ
        if (Sprites.has(PHU_LA)) g.fx.spr(PHU_LA, x0, y0, 40, life, { rot, vx: dx / delay, vy: dy / delay, fadeOut: 0.12 / life });
        else g.fx.spr('proj_phu', x0, y0, 28, life, { rot, tint: col, vx: dx / delay, vy: dy / delay });
    }
    g.fx.add(life, (gr, k) => {
        if (Sprites.has('proj_phu')) return;
        const p = Math.min(1, k * life / Math.max(0.01, delay));
        const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p;
        gr.fillColor = g.fx.col(col, 220);
        gr.rect(x - 5, y - 8, 10, 16);
        gr.fill();
        gr.fillColor = g.fx.col(RUNE_RED, 235);
        gr.rect(x - 1, y - 6, 2, 11);
        gr.fill();
        gr.fillColor = g.fx.col(col, 60);
        gr.circle(x, y, 12);
        gr.fill();
    }, done);
    // vệt sáng theo sau lá phù
    g.fx.add(life, (gr, k) => {
        const p = Math.min(1, (k * life) / Math.max(0.01, delay));
        for (let i = 1; i <= 3; i++) {
            const q = p - i * 0.06;
            if (q < 0) break;
            gr.fillColor = g.fx.col(col, 110 - i * 28);
            gr.circle(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 5 - i * 1.2);
            gr.fill();
        }
    });
}

/** mục tiêu có nhiều quái xung quanh nhất trong tầm, ưu tiên gần người chơi khi hoà */
export function densestEnemy(g: GameApi, maxR: number, clusterR: number): Enemy | null {
    let best: Enemy | null = null, bestScore = -1, bestD = 1e9;
    const list = g.enemiesInRadius(g.px, g.py, maxR);
    for (const e of list) {
        if (!g.inReach(e)) continue;
        let n = 0;
        for (const o of list) {
            const dx = o.x - e.x, dy = o.y - e.y;
            if (dx * dx + dy * dy <= clusterR * clusterR) n++;
        }
        const d = (e.x - g.px) * (e.x - g.px) + (e.y - g.py) * (e.y - g.py);
        if (n > bestScore || (n === bestScore && d < bestD)) { best = e; bestScore = n; bestD = d; }
    }
    return best;
}

/** Yêu Vương hoặc tinh anh đang trong tầm; null nếu không có */
function topFoe(g: GameApi, maxR: number): Enemy | null {
    let best: Enemy | null = null, score = 0;
    for (const e of g.enemiesInRadius(g.px, g.py, maxR)) {
        if (!e.alive || !g.inReach(e)) continue;
        const s = e.boss ? 2 : e.elite ? 1 : 0;
        if (s > score) { best = e; score = s; }
    }
    return best;
}

/** chiêu một mục tiêu: ưu tiên Yêu Vương / tinh anh, không có thì quái gần nhất */
export function bossFirst(g: GameApi, maxR: number): Enemy | null {
    return topFoe(g, maxR) || g.nearestEnemy(g.px, g.py, maxR);
}

/** chiêu diện rộng: đặt vùng nổ lên Yêu Vương / tinh anh, không có thì vào cụm đông nhất */
export function bossOrDensest(g: GameApi, maxR: number, clusterR: number): Enemy | null {
    return topFoe(g, maxR) || densestEnemy(g, maxR, clusterR);
}

/** mục tiêu khác ngoài vùng avoidR quanh (x, y), dùng cho phù trấn thứ hai */
export function nextTarget(g: GameApi, x: number, y: number, avoidR: number): Enemy | null {
    let best: Enemy | null = null, bd = 1e9;
    for (const e of g.enemiesInRadius(g.px, g.py, 400)) {
        if (!g.inReach(e)) continue;
        const dx = e.x - x, dy = e.y - y;
        if (dx * dx + dy * dy < avoidR * avoidR) continue;
        const d = (e.x - g.px) * (e.x - g.px) + (e.y - g.py) * (e.y - g.py);
        if (d < bd) { bd = d; best = e; }
    }
    return best;
}

export interface SkillDef {
    id: string;
    name: string;
    short: string; // chữ viết tắt trên thanh kỹ năng
    kind: 'active' | 'passive';
    maxLevel: number;
    color: string;
    chars?: string[]; // nhân vật được dùng (bỏ trống = tất cả)
    desc: string[]; // desc[0] = mô tả khi học mới; desc[i] = cấp i+1 được thêm gì
    apply?: (s: PlayerStats, lv: number) => void; // cho bị động
    make?: (def: SkillDef) => Skill; // cho chủ động
}

/** biểu tượng vẽ bằng Graphics cho chiêu chưa có icon trong atlas */
export function skillGlyph(parent: Node, id: string, col: Color, r: number, y = 0) {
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
    } else if (id === 'phu_y') { // Phù Ý: lá phù có ấn
        g.rect(-8 * k, -13 * k, 16 * k, 26 * k); g.fill();
        g.strokeColor = new Color(216, 72, 58, 255);
        g.lineWidth = Math.max(1.5, 2 * k);
        g.moveTo(0, -8 * k); g.lineTo(0, 8 * k); g.stroke();
        g.moveTo(-5 * k, 4 * k); g.lineTo(5 * k, 4 * k); g.stroke();
        g.moveTo(-5 * k, -2 * k); g.lineTo(5 * k, -2 * k); g.stroke();
    } else if (id === 'hoa_phu') { // Hoả Phù: lá phù và ngọn lửa
        g.rect(-8 * k, -12 * k, 16 * k, 24 * k); g.fill();
        g.strokeColor = new Color(216, 72, 58, 255);
        g.lineWidth = Math.max(1, 2 * k);
        g.moveTo(0, -9 * k); g.lineTo(0, 7 * k); g.stroke();
        g.moveTo(-4 * k, -1 * k); g.lineTo(0, 3 * k); g.lineTo(4 * k, -1 * k); g.stroke();
        g.moveTo(-8 * k, 12 * k); g.lineTo(0, 23 * k); g.lineTo(8 * k, 12 * k); g.close(); g.fill();
    } else if (id === 'bang_phong_phu') { // Băng Phong: bông tuyết
        g.lineWidth = Math.max(2, 2.5 * k);
        for (let i = 0; i < 3; i++) {
            const a = i * Math.PI / 3;
            g.moveTo(Math.cos(a) * -15 * k, Math.sin(a) * -15 * k);
            g.lineTo(Math.cos(a) * 15 * k, Math.sin(a) * 15 * k);
        }
        g.stroke();
        g.circle(0, 0, 4 * k); g.fill();
    } else if (id === 'tho_phu_tran') { // Thổ Phù: ngọn núi
        g.moveTo(0, 16 * k); g.lineTo(-17 * k, -7 * k); g.lineTo(17 * k, -7 * k); g.close(); g.fill();
        g.lineWidth = Math.max(2, 2.5 * k);
        g.moveTo(-18 * k, -12 * k); g.lineTo(18 * k, -12 * k); g.stroke();
    } else if (id === 'moc_phu_hoi_xuan') { // Mộc Phù: chiếc lá
        g.moveTo(0, 16 * k);
        g.quadraticCurveTo(17 * k, 5 * k, 0, -14 * k);
        g.quadraticCurveTo(-17 * k, 5 * k, 0, 16 * k);
        g.fill();
        g.lineWidth = Math.max(1.5, 2 * k);
        g.moveTo(0, 10 * k); g.lineTo(0, -12 * k); g.stroke();
    } else if (id === 'kim_quang_phu') { // Kim Quang Bạo: tia nổ vàng
        g.lineWidth = Math.max(2, 3 * k);
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4;
            g.moveTo(Math.cos(a) * 7 * k, Math.sin(a) * 7 * k);
            g.lineTo(Math.cos(a) * 20 * k, Math.sin(a) * 20 * k);
        }
        g.stroke();
        g.circle(0, 0, 6 * k); g.fill();
    } else if (id === 'van_phu_te_phat') { // Vạn Phù: quạt 5 lá phù
        for (let i = -2; i <= 2; i++) {
            const a = i * 0.28 - Math.PI / 2;
            g.moveTo(Math.cos(a) * 6 * k, Math.sin(a) * 6 * k);
            g.lineTo(Math.cos(a) * 24 * k - 4 * k, Math.sin(a) * 24 * k);
            g.lineTo(Math.cos(a) * 24 * k + 4 * k, Math.sin(a) * 24 * k);
            g.close(); g.fill();
        }
    } else if (id === 'thai_hu_phu') { // Thái Hư: xoáy lốc
        g.lineWidth = Math.max(2, 3 * k);
        for (let i = 0; i < 3; i++) {
            const a0 = i * 2.1;
            g.arc(0, 0, (8 + i * 5) * k, a0, a0 + 3.6, false);
            g.stroke();
        }
        g.circle(0, 0, 3 * k); g.fill();
    } else if (id === 'bao_phu') { // Bạo Phù: lá phù và tia nổ
        g.rect(-8 * k, -16 * k, 16 * k, 24 * k); g.fill();
        g.strokeColor = new Color(216, 72, 58, 255);
        g.lineWidth = Math.max(1.5, 2 * k);
        g.moveTo(0, -12 * k); g.lineTo(0, 4 * k); g.stroke();
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4;
            g.moveTo(Math.cos(a) * 10 * k, Math.sin(a) * 10 * k + 8 * k);
            g.lineTo(Math.cos(a) * 20 * k, Math.sin(a) * 20 * k + 8 * k);
        }
        g.stroke();
    } else if (id === 'diet_vuong_phu') { // Diệt Vương: lá phù bị mũi thương xuyên qua
        g.rect(-8 * k, -13 * k, 16 * k, 26 * k); g.fill();
        g.strokeColor = new Color(216, 72, 58, 255);
        g.lineWidth = Math.max(1.5, 2 * k);
        g.moveTo(0, -8 * k); g.lineTo(0, 8 * k); g.stroke();
        g.strokeColor = new Color(col.r, col.g, col.b, 255);
        g.lineWidth = Math.max(2, 3 * k);
        g.moveTo(-12 * k, 12 * k); g.lineTo(12 * k, -12 * k); g.stroke();
        g.moveTo(12 * k, -12 * k); g.lineTo(6 * k, -11 * k); g.lineTo(11 * k, -6 * k); g.close(); g.fill();
    } else if (id === 'ho_menh_phu') { // Hộ Mệnh: lá phù hình khiên
        g.lineWidth = Math.max(2, 2.5 * k);
        g.circle(0, 0, 16 * k); g.stroke();
        g.moveTo(0, 15 * k); g.lineTo(-11 * k, 6 * k); g.lineTo(-11 * k, -8 * k); g.lineTo(0, -16 * k);
        g.lineTo(11 * k, -8 * k); g.lineTo(11 * k, 6 * k); g.close(); g.fill();
        g.strokeColor = new Color(216, 72, 58, 255);
        g.moveTo(0, 9 * k); g.lineTo(0, -9 * k); g.stroke();
        g.moveTo(-6 * k, 1 * k); g.lineTo(6 * k, 1 * k); g.stroke();
    } else if (id === 'bat_quai_phu_tran') { // Bát Quái: vòng trận và 8 vạch quái
        g.lineWidth = Math.max(1.5, 2 * k);
        g.circle(0, 0, 15 * k); g.stroke();
        g.circle(0, 0, 9 * k); g.stroke();
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4;
            const x = Math.cos(a) * 12 * k, y = Math.sin(a) * 12 * k;
            g.moveTo(x - Math.cos(a) * 3 * k - Math.sin(a) * 2 * k, y - Math.sin(a) * 3 * k + Math.cos(a) * 2 * k);
            g.lineTo(x + Math.cos(a) * 3 * k, y + Math.sin(a) * 3 * k);
        }
        g.stroke();
    } else if (id === 'ngu_hanh_tuong_sinh') { // Ngũ Hành: vòng tròn và 5 điểm
        g.lineWidth = Math.max(1.5, 2 * k);
        g.circle(0, 0, 14 * k); g.stroke();
        for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
            g.circle(Math.cos(a) * 12 * k, Math.sin(a) * 12 * k, 3 * k); g.fill();
        }
        g.circle(0, 0, 4 * k); g.fill();
    } else if (id === 'huyet_trao') { // Huyết Trảo: 3 vết cào
        g.lineWidth = Math.max(2, 3 * k);
        for (let i = -1; i <= 1; i++) {
            g.moveTo((i * 8 - 4) * k, 14 * k); g.lineTo((i * 8 + 4) * k, -14 * k);
        }
        g.stroke();
    } else if (id === 'ma_viem') { // Ma Viêm: ngọn lửa tà khí
        g.moveTo(0, 20 * k); g.lineTo(-10 * k, 0); g.lineTo(0, -16 * k); g.lineTo(10 * k, 0); g.close(); g.fill();
        g.circle(0, 2 * k, 6 * k); g.fill();
    } else if (id === 'huyet_bao') { // Huyết Bạo: vòng nổ + giọt máu
        g.lineWidth = Math.max(2, 3 * k);
        for (let i = 0; i < 6; i++) {
            const a = i * Math.PI / 3;
            g.moveTo(Math.cos(a) * 8 * k, Math.sin(a) * 8 * k);
            g.lineTo(Math.cos(a) * 18 * k, Math.sin(a) * 18 * k);
        }
        g.stroke();
        g.circle(0, 0, 5 * k); g.fill();
    } else if (id === 'oan_hon') { // Oán Hồn: hình bóng ma nhỏ
        g.arc(0, 2 * k, 10 * k, Math.PI, 0, false); g.fill();
        g.circle(-4 * k, -1 * k, 2.5 * k); g.fill();
        g.circle(4 * k, -1 * k, 2.5 * k); g.fill();
    } else if (id === 'huyet_no_an') { // Huyết Nổ Ấn: ấn nổ
        g.lineWidth = Math.max(2, 2.5 * k);
        g.circle(0, 0, 12 * k); g.stroke();
        g.moveTo(-6 * k, -6 * k); g.lineTo(6 * k, 6 * k); g.stroke();
        g.moveTo(6 * k, -6 * k); g.lineTo(-6 * k, 6 * k); g.stroke();
    } else if (id === 'huyet_tran') { // Huyết Trận: vòng trận kép
        g.lineWidth = Math.max(1.5, 2 * k);
        g.circle(0, 0, 15 * k); g.stroke();
        g.circle(0, 0, 10 * k); g.stroke();
        g.circle(0, 0, 3 * k); g.fill();
    } else if (id === 'ta_anh') { // Tà Ảnh: bóng người
        g.rect(-7 * k, -12 * k, 14 * k, 24 * k); g.fill();
        g.fillColor = new Color(col.r, col.g, col.b, 120);
        g.rect(-10 * k, -10 * k, 14 * k, 24 * k); g.fill();
    } else if (id === 'ma_huyet_phun') { // Ma Huyết Phún: quạt phun
        g.moveTo(0, 0); g.lineTo(-15 * k, -18 * k); g.lineTo(15 * k, -18 * k); g.close(); g.fill();
    } else if (id === 'ma_hoa') { // Ma Hóa: xoáy tà khí
        g.lineWidth = Math.max(2, 3 * k);
        for (let i = 0; i < 3; i++) {
            const a0 = i * 2.1;
            g.arc(0, 0, (8 + i * 5) * k, a0, a0 + 3.6, false);
            g.stroke();
        }
        g.lineWidth = Math.max(2, 2.5 * k);
        g.moveTo(-5 * k, 5 * k); g.lineTo(5 * k, -5 * k); g.stroke();
    } else if (id === 'hon_doat') { // Hồn Đoạt: móc xích giật hồn
        g.lineWidth = Math.max(2, 3 * k);
        g.moveTo(0, 22 * k); g.lineTo(0, 2 * k); g.stroke();
        g.circle(0, -7 * k, 8 * k); g.fill();
        g.lineWidth = Math.max(1.5, 2 * k);
        g.arc(0, -7 * k, 12 * k, Math.PI * 0.15, Math.PI * 0.85, false); g.stroke();
    } else if (id === 'ma_y') { // Ma Ý: mắt ma
        g.lineWidth = Math.max(2, 2.5 * k);
        g.ellipse(0, 0, 14 * k, 9 * k); g.stroke();
        g.circle(0, 0, 5 * k); g.fill();
    } else if (id === 'no_ma') { // Nộ Ma: sừng quỷ
        g.moveTo(-8 * k, 4 * k); g.lineTo(-5 * k, -16 * k); g.lineTo(-2 * k, 4 * k); g.close(); g.fill();
        g.moveTo(8 * k, 4 * k); g.lineTo(5 * k, -16 * k); g.lineTo(2 * k, 4 * k); g.close(); g.fill();
    } else {
        g.circle(0, 0, 8 * k); g.fill();
    }
}

/** icon chiêu cỡ size tại (x, y): sprite trong atlas nếu có, không thì hình vẽ bằng Graphics theo màu chiêu */
export function skillIcon(parent: Node, def: SkillDef, size: number, x = 0, y = 0): Node {
    const icon = 'icon_' + def.id;
    if (Sprites.has(icon)) return Sprites.make(parent, icon, size, size, x, y).node;
    const n = mkNode('SkillIcon', parent, x, y, size, size);
    skillGlyph(n, def.id, hex(def.color), size / 2);
    return n;
}

/** kết quả lần tính sát thương gần nhất: dùng lại một object, tránh tạo rác mỗi đòn */
const DMG_ROLL = { dmg: 0, crit: false };

/** công thức sát thương chung của trận và Luyện Công Trường: bạo kích x2, dao động ±10%, trần theo % máu tối đa */
export function rollDamage(stats: PlayerStats, base: number, e: Enemy, maxFrac?: number, mult = 1): typeof DMG_ROLL {
    let dmg = base * stats.dmgMult * mult;
    const crit = Math.random() < stats.crit;
    if (crit) dmg *= 2;
    dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2)));
    // một số chiêu % sinh lực có trần sát thương để không hạ gục Yêu Vương trong một đòn
    if (maxFrac && maxFrac > 0 && e.maxHp > 0) dmg = Math.min(dmg, Math.max(1, Math.round(e.maxHp * maxFrac)));
    DMG_ROLL.dmg = dmg;
    DMG_ROLL.crit = crit;
    return DMG_ROLL;
}

export class Skill {
    def: SkillDef;
    level = 1;
    timer = 0;
    /** thời gian hồi chiêu đầy đủ của lần thi triển gần nhất (0 = chiêu duy trì liên tục, không có hồi chiêu) */
    cd = 0;
    constructor(def: SkillDef) { this.def = def; }
    update(dt: number, g: GameApi): void { }
    destroy(): void { }
    /** Luyện Công Trường: chiêu phụ thuộc "quái chết" tự diễn hiệu ứng để xem trước */
    previewKill(_g: GameApi): void { }
}
