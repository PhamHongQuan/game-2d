import { Node, Graphics, Color, Sprite } from 'cc';
import { mkNode, mkGfx, hex, rgba, arcPath } from '../core/UI';
import { Art } from './Art';
import { Sprites } from './Sprites';
import type { SprOpts } from './Fx';
import { Audio } from '../core/Audio';
import type { GameApi, Enemy, PlayerStats } from './Types';

const TAU = Math.PI * 2;
const OPAQUE = new Color(255, 255, 255, 255);
const THUNDER = ['fx_thunder_2', 'fx_thunder_3', 'fx_thunder_4', 'fx_thunder_5', 'fx_thunder_6', 'fx_thunder_7'];
const SLASH = ['fx_slash_0', 'fx_slash_1', 'fx_slash_2', 'fx_slash_3'];
const SPARK = ['fx_spark_0', 'fx_spark_1', 'fx_spark_2', 'fx_spark_3', 'fx_spark_4'];
const ROCK = ['fx_rock_8', 'fx_rock_9', 'fx_rock_10', 'fx_rock_11', 'fx_rock_12', 'fx_rock_13'];
const CIRCLE = ['fx_circle_0', 'fx_circle_1', 'fx_circle_2', 'fx_circle_3'];
const CSLASH = ['fx_cslash_0', 'fx_cslash_1', 'fx_cslash_2', 'fx_cslash_3'];
const SMOKE = ['fx_smoke_0', 'fx_smoke_1', 'fx_smoke_2', 'fx_smoke_3', 'fx_smoke_4', 'fx_smoke_5'];
const RUNEBURST = ['fx_runeburst_0', 'fx_runeburst_1', 'fx_runeburst_2', 'fx_runeburst_3', 'fx_runeburst_4', 'fx_runeburst_5'];
const SHIELD = ['fx_shield_0', 'fx_shield_1', 'fx_shield_2', 'fx_shield_3', 'fx_shield_4', 'fx_shield_5'];
const RUNES = ['fx_runes_0', 'fx_runes_1', 'fx_runes_2', 'fx_runes_3', 'fx_runes_4'];
const AURA = ['fx_aura_0', 'fx_aura_1', 'fx_aura_2', 'fx_aura_3'];
// hình riêng của từng công pháp (art/CONG_PHAP.md); chưa có trong atlas thì chiêu dùng hình chung / vẽ bằng code như cũ
const LOI_TIA = ['skill_loi_tia_0', 'skill_loi_tia_1', 'skill_loi_tia_2'];
const KIEM_HA = ['skill_kiem_ha_0', 'skill_kiem_ha_1', 'skill_kiem_ha_2', 'skill_kiem_ha_3'];
const HUYET_AN = ['skill_huyet_an_0', 'skill_huyet_an_1', 'skill_huyet_an_2', 'skill_huyet_an_3'];
const HUYET_GIOT = 'skill_huyet_giot';
const HOA_PHU_FX = ['skill_hoa_phu_0', 'skill_hoa_phu_1', 'skill_hoa_phu_2', 'skill_hoa_phu_3'];
const BANG_PHU_FX = ['skill_bang_phu_0', 'skill_bang_phu_1', 'skill_bang_phu_2', 'skill_bang_phu_3'];
const THO_PHU_FX = ['skill_tho_phu_0', 'skill_tho_phu_1', 'skill_tho_phu_2', 'skill_tho_phu_3'];
const DOC_PHU_FX = ['skill_doc_phu_0', 'skill_doc_phu_1', 'skill_doc_phu_2', 'skill_doc_phu_3'];
const THAI_HU_FX = ['skill_thai_hu_0', 'skill_thai_hu_1', 'skill_thai_hu_2', 'skill_thai_hu_3'];
const BAO_PHU_FX = ['skill_bao_phu_0', 'skill_bao_phu_1', 'skill_bao_phu_2', 'skill_bao_phu_3'];

/** tia sét bằng hình: mỗi đoạn giữa 2 điểm lát các ô sét ngang (dải LOI_TIA) xoay theo hướng đoạn */
function boltSprites(g: GameApi, pts: number[], life: number, w: number) {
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

function angDiff(a: number, b: number): number {
    let d = a - b;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    return d;
}

const RUNE_RED = new Color(216, 72, 58, 255);

/** làm chậm: giữ hiệu ứng mạnh hơn, không để slow yếu ghi đè băng */
function slowEnemy(e: Enemy, mul: number, dur: number) {
    if (e.slowT > 0 && e.slowMul <= mul) return;
    e.slowMul = mul;
    e.slowT = Math.max(e.slowT, dur);
}

const PHU_MARK_COL = new Color(255, 215, 106, 255);
const PHU_MARK_MAX = 5;

/** gắn Phù Ấn: các chiêu kích nổ sẽ ăn thêm sát thương theo số ấn */
function addPhuMark(e: Enemy, g: GameApi, n: number, dur: number) {
    if (!e.phuT || e.phuT <= g.time) e.phuAn = 0;
    e.phuAn = Math.min(PHU_MARK_MAX, (e.phuAn || 0) + n);
    e.phuT = g.time + dur;
    const seal = Sprites.has('skill_phu_seal') ? 'skill_phu_seal' : 'fx_runes_0';
    g.fx.spr(seal, e.x, e.y + 6, 26 + 6 * e.phuAn, 0.3, { tint: PHU_MARK_COL, spin: 90 });
}

function phuMarks(e: Enemy, g: GameApi): number {
    return e.phuT && e.phuT > g.time ? (e.phuAn || 0) : 0;
}

function clearPhuMarks(e: Enemy) {
    e.phuAn = 0;
    e.phuT = 0;
}

/** lá phù bay từ người chơi tới mục tiêu rồi kích nổ; done chạy đúng lúc chạm */
function phuThrow(g: GameApi, x0: number, y0: number, x1: number, y1: number, col: Color, delay: number, done: () => void) {
    const life = delay + 0.12;
    if (Sprites.has('proj_phu')) {
        const dx = x1 - x0, dy = y1 - y0;
        const rot = Math.atan2(dy, dx) * 180 / Math.PI - 90;
        g.fx.spr('proj_phu', x0, y0, 28, life, { rot, tint: col, vx: dx / delay, vy: dy / delay });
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
}

/** mục tiêu có nhiều quái xung quanh nhất trong tầm, ưu tiên gần người chơi khi hoà */
function densestEnemy(g: GameApi, maxR: number, clusterR: number): Enemy | null {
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
function bossFirst(g: GameApi, maxR: number): Enemy | null {
    return topFoe(g, maxR) || g.nearestEnemy(g.px, g.py, maxR);
}

/** chiêu diện rộng: đặt vùng nổ lên Yêu Vương / tinh anh, không có thì vào cụm đông nhất */
function bossOrDensest(g: GameApi, maxR: number, clusterR: number): Enemy | null {
    return topFoe(g, maxR) || densestEnemy(g, maxR, clusterR);
}

/** mục tiêu khác ngoài vùng avoidR quanh (x, y), dùng cho phù trấn thứ hai */
function nextTarget(g: GameApi, x: number, y: number, avoidR: number): Enemy | null {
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

// ======================= KIẾM TU =======================

/** Đánh thường: Phi Kiếm — bắn kiếm vào kẻ địch gần nhất (vệt đuôi kiếm vẽ trong Game.updateProjectiles) */
class PhiKiem extends Skill {
    private col = hex('#bfe6ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const t = g.nearestEnemy(g.px, g.py, 480);
        if (!t) { this.timer = 0.1; return; }
        const lv = this.level;
        this.timer = this.cd = (0.95 - 0.08 * (lv - 1)) * g.stats.cdMult;
        const n = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0) + g.stats.projBonus;
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const dmg = 10 + 4 * (lv - 1);
        const pierce = (lv >= 4 ? 1 : 0) + (lv >= 6 ? 1 : 0);
        for (let i = 0; i < n; i++) {
            const a = base + (i - (n - 1) / 2) * 0.16;
            g.spawnProjectile({ kind: 'sword', x: g.px, y: g.py + 6, angle: a, speed: 560, dmg, pierce, life: 1.3, radius: 9 });
        }
        // kiếm quang loé lên ở tay khi xuất kiếm
        const ox = g.px + Math.cos(base) * 22, oy = g.py + 6 + Math.sin(base) * 22;
        g.fx.spr(SPARK, ox, oy, 44, 0.16, { tint: this.col });
        for (let i = 0; i < 3; i++) {
            const a = base + (Math.random() - 0.5) * 1.2;
            g.fx.particle(ox, oy, Math.cos(a) * 140, Math.sin(a) * 140, 0.2, 2, this.col, 6);
        }
        Audio.play('shoot');
    }
}

/** Chiêu cơ bản: Kiếm Khí Trảm — chém hình bán nguyệt */
class KiemKhi extends Skill {
    private col = hex('#dff4ff');
    private col2 = hex('#7fd0ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        // phạm vi chỉ ăn 40% phần tăng diện rộng (cảnh giới / Pháp Tướng), tránh lưỡi chém to bằng màn hình
        const R = (82 + 6 * (lv - 1)) * (1 + (g.stats.areaMult - 1) * 0.4);
        const t = g.nearestEnemy(g.px, g.py, R + 120);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (2.2 - 0.17 * (lv - 1)) * g.stats.cdMult;
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const dirs = lv >= 6 ? 3 : lv >= 4 ? 2 : 1;
        const half = 0.95;
        const dmg = 18 + 7 * (lv - 1);
        const cx = g.px, cy = g.py + 4;
        const fx = g.fx;
        const list = g.enemiesInRadius(cx, cy, R);
        // vệt chém pixel: lưỡi cong nằm bên phải ô 32px, bán kính ~11px
        const size = Math.round(R * 32 / 11 / 8) * 8;
        let cuts = 0;
        for (let d = 0; d < dirs; d++) {
            const a = base + d * TAU / dirs;
            const deg = a * 180 / Math.PI;
            // tàn ảnh xanh phía sau (to hơn, tan chậm hơn) + lưỡi chém trắng
            fx.spr(SLASH, cx, cy, size, 0.42, { rot: deg - 14, s1: 1.06, tint: this.col2 });
            if (!fx.spr(SLASH, cx, cy, size, 0.3, { rot: deg })) this.slashFx(g, cx, cy, R, a, half);
            this.wave(g, cx, cy, R, a, half);
            // tia kiếm khí văng dọc mép lưỡi chém
            for (let i = 0; i < 7; i++) {
                const ta = a - half + 2 * half * i / 6;
                const ux = Math.cos(ta), uy = Math.sin(ta);
                const rr = R * (0.7 + Math.random() * 0.3);
                const sp = 90 + Math.random() * 120;
                fx.particle(cx + ux * rr, cy + uy * rr, ux * sp - uy * 60, uy * sp + ux * 60, 0.35, 2.2 + Math.random() * 1.5, i & 1 ? this.col : this.col2, 4);
            }
            for (const e of list) {
                if (!e.alive) continue;
                const ang = Math.atan2(e.y - cy, e.x - cx);
                if (Math.abs(angDiff(ang, a)) > half) continue;
                g.damageEnemy(e, dmg, Math.cos(ang) * 160, Math.sin(ang) * 160);
                // vết chém trên người quái
                if (cuts++ < 8) fx.spr(SLASH, e.x, e.y + 6, 44, 0.2, { rot: deg + 90 + (Math.random() - 0.5) * 50, tint: this.col });
            }
        }
        // chém 3 hướng: thêm vòng kiếm khí xoáy quanh thân
        if (dirs >= 3) fx.spr(CSLASH, cx, cy, Math.round(R * 2 * 32 / 26), 0.36, { tint: this.col2, s1: 1.1 });
        g.shake(1.5);
        Audio.play('slash');
    }

    /** sóng kiếm khí bay ra khỏi lưỡi chém */
    private wave(g: GameApi, cx: number, cy: number, R: number, a: number, half: number) {
        const fx = g.fx;
        const col = this.col2;
        fx.add(0.34, (gr, k) => {
            const rr = R * (0.95 + 0.25 * k);
            const h = half * (0.85 - 0.3 * k);
            gr.lineWidth = 6 * (1 - k) + 1;
            gr.strokeColor = fx.col(col, 190 * (1 - k));
            arcPath(gr, cx, cy, rr, a - h, a + h, 14);
            gr.stroke();
        });
    }

    private slashFx(g: GameApi, cx: number, cy: number, R: number, a: number, half: number) {
        const fx = g.fx;
        const col = this.col;
        fx.add(0.28, (gr, k) => {
            const rr = R * (0.8 + 0.2 * k);
            const inner = rr * (0.55 + 0.3 * k);
            const a0 = a - half, a1 = a + half;
            const steps = 14;
            gr.fillColor = fx.col(col, 210 * (1 - k));
            for (let i = 0; i <= steps; i++) {
                const t = a0 + (a1 - a0) * i / steps;
                const x = cx + Math.cos(t) * rr, y = cy + Math.sin(t) * rr;
                if (i === 0) gr.moveTo(x, y); else gr.lineTo(x, y);
            }
            for (let i = steps; i >= 0; i--) {
                const t = a0 + (a1 - a0) * i / steps;
                const w = Math.sin(Math.PI * i / steps);
                const r2 = rr - (rr - inner) * w;
                gr.lineTo(cx + Math.cos(t) * r2, cy + Math.sin(t) * r2);
            }
            gr.close();
            gr.fill();
        });
    }
}

/** Hộ Thể Kiếm Trận — kiếm bay vòng quanh người, kéo theo vệt kiếm quang */
class HoThe extends Skill {
    private nodes: Node[] = [];
    private gfx: Graphics | null = null;
    private angle = 0;
    private col = hex('#ffd76a');
    private col2 = hex('#fff4c8');
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        const lv = this.level;
        const n = Math.min(9, 1 + lv + g.stats.projBonus);
        if (!this.gfx) {
            const gn = mkNode('HoTheTrail', g.projLayer);
            gn.setSiblingIndex(0);
            this.gfx = gn.addComponent(Graphics);
        }
        while (this.nodes.length < n) {
            const node = mkNode('OrbitSword', g.projLayer);
            if (Sprites.has('proj_orbit')) Sprites.make(node, 'proj_orbit', 72, 72);
            else Art.projectile(node.addComponent(Graphics), 'orbit');
            this.nodes.push(node);
        }
        this.angle += dt * (2.6 + 0.2 * lv);
        const R = (70 + 4 * lv) * g.stats.areaMult;
        const dmg = 7 + 3 * (lv - 1);
        const cx = g.px, cy = g.py + 6;
        const gr = this.gfx;
        gr.clear();
        // vòng kiếm khí mờ
        this.tmp.set(this.col.r, this.col.g, this.col.b, 34);
        gr.strokeColor = this.tmp;
        gr.lineWidth = 2;
        gr.circle(cx, cy, R);
        gr.stroke();
        const TAIL = 0.75, SEG = 6;
        for (let i = 0; i < n; i++) {
            const a = this.angle + i * TAU / n;
            const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
            // vệt kiếm quang: cung phía sau lưỡi kiếm, mảnh và mờ dần
            for (let s = 0; s < SEG; s++) {
                const a0 = a - TAU * 0.012 - TAIL * s / SEG, a1 = a - TAU * 0.012 - TAIL * (s + 1) / SEG;
                const f = 1 - s / SEG;
                this.tmp.set(this.col2.r, this.col2.g, this.col2.b, 150 * f);
                gr.strokeColor = this.tmp;
                gr.lineWidth = 1 + 6 * f;
                gr.moveTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
                gr.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
                gr.stroke();
            }
            const node = this.nodes[i];
            node.setPosition(x, y);
            // trường kiếm gốc mũi chĩa LÊN (90°) -> xoay để mũi theo hướng bay (tiếp tuyến a + 90°)
            node.angle = a * 180 / Math.PI + (Sprites.ready ? 0 : 90);
            const list = g.enemiesInRadius(x, y, 14);
            for (const e of list) {
                if ((e.hitT['ho'] || 0) > g.time) continue;
                e.hitT['ho'] = g.time + 0.4;
                g.damageEnemy(e, dmg, Math.cos(a) * 90, Math.sin(a) * 90);
                g.fx.spr(SLASH, e.x, e.y + 6, 44, 0.18, { rot: a * 180 / Math.PI + 90, tint: this.col });
                g.fx.burst(e.x, e.y, this.col, 3, 140, 2, 0.25);
            }
        }
    }
    destroy() {
        for (const n of this.nodes) if (n.isValid) n.destroy();
        this.nodes.length = 0;
        if (this.gfx && this.gfx.node.isValid) this.gfx.node.destroy();
        this.gfx = null;
    }
}

interface BigSword { node: Node; sp: Sprite; }

/** Vạn Kiếm Quy Tông — cự kiếm từ trời giáng xuống, cắm xuống đất rồi tan */
class VanKiem extends Skill {
    private pool: BigSword[] = [];
    private all: BigSword[] = []; // mọi cự kiếm đã tạo (kể cả đang rơi / đang cắm) để dọn khi huỷ chiêu
    private glow = rgba(150, 210, 255, 90);
    private blade = hex('#eef8ff');
    private mark = hex('#9fd8ff');
    private shadow = hex('#000000');
    private crack = hex('#2a2a35');
    private dirt = hex('#b9a88a');
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        if (!g.nearestEnemy(g.px, g.py, 500)) { this.timer = 0.2; return; }
        const lv = this.level;
        this.timer = this.cd = (4.6 - 0.35 * (lv - 1)) * g.stats.cdMult;
        const n = 2 + lv + g.stats.projBonus;
        const dmg = 32 + 11 * (lv - 1);
        const R = (62 + 4 * lv) * g.stats.areaMult;
        for (let i = 0; i < n; i++) {
            const e = g.randomEnemyNear(g.px, g.py, 450);
            const tx = e ? e.x + (Math.random() - 0.5) * 20 : g.px + (Math.random() - 0.5) * 500;
            const ty = e ? e.y + (Math.random() - 0.5) * 20 : g.py + (Math.random() - 0.5) * 360;
            this.drop(g, tx, ty, 0.12 + i * 0.09, dmg, R);
        }
    }

    private drop(g: GameApi, tx: number, ty: number, delay: number, dmg: number, R: number) {
        const fall = 0.3;
        const fx = g.fx;
        // cự kiếm pixel tự vẽ (36px -> 144): gốc mũi chĩa LÊN -> lật 180° cho mũi chĩa xuống đất
        let bs: BigSword | null = null;
        if (Sprites.has('proj_bigsword')) {
            bs = this.pool.pop() || null;
            if (!bs) {
                const node = mkNode('BigSword', g.projLayer);
                const sp = Sprites.make(node, 'proj_bigsword', 144, 144);
                node.angle = 180;
                bs = { node, sp };
                this.all.push(bs);
            }
            bs.node.active = false;
            bs.sp.color = OPAQUE;
        }
        const TIP = 64; // tâm sprite cao hơn mũi kiếm 72px (mũi cắm sâu ~8px)
        fx.add(delay + fall, (gr, k, ef) => {
            const tt = ef.t - delay;
            const pre = Math.min(1, ef.t / (delay + fall));
            const p = tt < 0 ? 0 : tt / fall;
            // vòng ấn định mục tiêu thu dần + bóng kiếm lớn dần
            gr.lineWidth = 2;
            gr.strokeColor = fx.col(this.mark, 80 + 140 * pre);
            gr.circle(tx, ty, R * (1.05 - 0.45 * pre));
            gr.stroke();
            const sr = 6 + 22 * p;
            gr.fillColor = fx.col(this.shadow, 30 + 80 * p);
            gr.ellipse(tx, ty, sr, sr * 0.4);
            gr.fill();
            if (tt < 0) return;
            const h = (1 - p) * (1 - p) * 360;
            if (bs) {
                bs.node.active = true;
                bs.node.setPosition(tx, ty + h + TIP);
            } else {
                Art.bigSwordDown(gr, tx, ty + h, 1.1, this.glow, this.blade);
            }
            // vài đường tốc độ mảnh hai bên lưỡi kiếm (không vẽ vệt lửa phía sau cho khỏi giống tên lửa)
            if (p < 0.9) {
                const y0 = ty + h + TIP - 20, len = 70 * (1 - p) + 20;
                gr.lineWidth = 1.5;
                gr.strokeColor = fx.col(this.blade, 150 * (1 - p));
                gr.moveTo(tx - 18, y0 + 30); gr.lineTo(tx - 18, y0 + 30 + len);
                gr.moveTo(tx + 18, y0 + 10); gr.lineTo(tx + 18, y0 + 10 + len);
                gr.moveTo(tx - 9, y0 + 90); gr.lineTo(tx - 9, y0 + 90 + len * 0.7);
                gr.moveTo(tx + 10, y0 + 80); gr.lineTo(tx + 10, y0 + 80 + len * 0.6);
                gr.stroke();
            }
        }, () => {
            for (const e of g.enemiesInRadius(tx, ty, R)) {
                const a = Math.atan2(e.y - ty, e.x - tx);
                g.damageEnemy(e, dmg, Math.cos(a) * 200, Math.sin(a) * 200);
            }
            // kiếm cắm xuống đất một lúc rồi mờ dần
            if (bs) {
                const b = bs;
                b.node.setPosition(tx, ty + TIP - 10);
                fx.add(0.5, (_gr, kk) => {
                    const a = kk < 0.4 ? 255 : 255 * (1 - (kk - 0.4) / 0.6);
                    this.tmp.set(255, 255, 255, a);
                    b.sp.color = this.tmp;
                }, () => { b.node.active = false; b.sp.color = OPAQUE; this.pool.push(b); });
            }
            this.cracks(g, tx, ty, R);
            fx.flash(tx, ty + 4, R * 0.55, this.blade, 0.2);
            fx.ring(tx, ty, 10, R * 1.15, this.mark, 0.38, 5);
            fx.ring(tx, ty, 4, R * 0.7, this.blade, 0.24, 3);
            fx.burst(tx, ty, this.blade, 10, 260, 3, 0.45);
            fx.burst(tx, ty, this.dirt, 8, 200, 2.5, 0.5);
            fx.spr(ROCK, tx, ty + 10, 128, 0.45);
            fx.spr(CIRCLE, tx, ty, 96, 0.3, { s1: R / 30 });
            fx.spr(SMOKE, tx - 30, ty + 8, 60, 0.55, { vx: -50, vy: 10 });
            fx.spr(SMOKE, tx + 30, ty + 8, 60, 0.55, { vx: 50, vy: 10 });
            g.shake(3);
            Audio.play('impact');
        });
    }

    destroy() {
        for (const b of this.all) if (b.node.isValid) b.node.destroy();
        this.all.length = 0;
        this.pool.length = 0;
    }

    /** vết nứt toả ra trên mặt đất */
    private cracks(g: GameApi, x: number, y: number, R: number) {
        const lines: number[][] = [];
        const n = 5 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
            const a = (i + Math.random() * 0.6) * TAU / n;
            const pts = [x, y];
            let cx = x, cy = y;
            const len = R * (0.45 + Math.random() * 0.35);
            for (let s = 1; s <= 3; s++) {
                const aa = a + (Math.random() - 0.5) * 0.7;
                cx += Math.cos(aa) * len / 3;
                cy += Math.sin(aa) * len / 3 * 0.55; // phối cảnh nhìn xiên
                pts.push(cx, cy);
            }
            lines.push(pts);
        }
        const fx = g.fx;
        fx.add(0.9, (gr, k) => {
            gr.lineWidth = 3 * (1 - k * 0.5);
            gr.strokeColor = fx.col(this.crack, 170 * (1 - k));
            for (const p of lines) {
                gr.moveTo(p[0], p[1]);
                for (let i = 2; i < p.length; i += 2) gr.lineTo(p[i], p[i + 1]);
            }
            gr.stroke();
        });
    }
}

/**
 * Thiên Lôi Kiếm Quyết — thiên lôi giáng xuống rồi lan truyền giữa các kẻ địch.
 * Cấp cao: tầm lan xa hơn, lan nhiều lần hơn, cấp 4 giáng 2 đạo, cấp 6 giáng 3 đạo cùng lúc.
 */
class LoiKiem extends Skill {
    private col = hex('#ffe27a'); // cùng màu sét pixel
    private core = hex('#ffffff');
    private sky = hex('#e6f2ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const first = g.nearestEnemy(g.px, g.py, 480);
        if (!first) { this.timer = 0.1; return; }
        const lv = this.level;
        this.timer = this.cd = (2.0 - 0.15 * (lv - 1)) * g.stats.cdMult;
        const heads = lv >= 6 ? 3 : lv >= 4 ? 2 : 1;
        const hops = 1 + lv; // số lần lan sau mục tiêu đầu (cấp 1: trúng 3 kẻ địch)
        const dmg = 14 + 5 * (lv - 1);
        const range = (190 + 15 * lv) * g.stats.areaMult;
        const hit: { [id: number]: boolean } = {};
        // tụ lôi trên đầu kiếm
        g.fx.spr(SPARK, g.px, g.py + 18, 52 + 8 * heads, 0.22, { tint: this.col });
        let start: Enemy | null = first;
        for (let h = 0; h < heads && start; h++) {
            this.chain(g, start, hops, dmg, range, hit);
            // đạo tiếp theo nhắm kẻ địch khác chưa bị đánh
            start = null;
            let bd = 480 * 480;
            for (const e of g.enemiesInRadius(g.px, g.py, 480)) {
                if (hit[e.id] || !g.inReach(e)) continue;
                const d = (e.x - g.px) * (e.x - g.px) + (e.y - g.py) * (e.y - g.py);
                if (d < bd) { bd = d; start = e; }
            }
        }
        g.shake(1 + 0.4 * heads);
        Audio.play('thunder');
    }

    private chain(g: GameApi, first: Enemy, hops: number, dmg: number, range: number, hit: { [id: number]: boolean }) {
        const fx = g.fx;
        const pts: number[] = [g.px, g.py + 14];
        // thiên lôi đánh thẳng từ trời xuống mục tiêu đầu tiên
        const fx0 = first.x, fy0 = first.y;
        const own = Sprites.has(LOI_TIA[0]);
        if (!own) fx.bolt([fx0 + (Math.random() - 0.5) * 60, fy0 + 480, fx0 + (Math.random() - 0.5) * 40, fy0 + 240, fx0, fy0], this.sky, 0.3, 3);
        fx.spr(THUNDER, fx0, fy0 + 60, 160, 0.35);
        fx.ring(fx0, fy0, 8, 70, this.col, 0.3, 4);
        let cur: Enemy | null = first;
        for (let c = 0; c <= hops && cur; c++) {
            const x = cur.x, y = cur.y;
            hit[cur.id] = true;
            pts.push(x, y);
            g.damageEnemy(cur, dmg);
            fx.flash(x, y + 4, 24, this.col, 0.18);
            fx.burst(x, y, this.col, 5, 150, 2.5, 0.3);
            if (c > 0) fx.spr(THUNDER, x, y + 24, 80, 0.3);
            fx.spr(SPARK, x, y, 64, 0.2, { tint: this.col });
            let best: Enemy | null = null, bd = 1e9;
            for (const e of g.enemiesInRadius(x, y, range)) {
                if (hit[e.id] || !g.inReach(e)) continue; // sét không lan ra mép màn hình
                const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
                if (d < bd) { bd = d; best = e; }
            }
            cur = best;
        }
        // tia sét lan: hình riêng nếu có, không thì tia vàng + lõi trắng vẽ bằng code
        if (own) boltSprites(g, pts, 0.28, 48);
        else {
            fx.bolt(pts, this.col, 0.28, 3);
            fx.bolt(pts, this.core, 0.16, 1.2);
        }
    }
}

interface WindSlash { x: number; y: number; a: number; len: number; bend: number; t: number; life: number; }

/**
 * Kiếm Vực — trường kiếm ý quanh người, gây sát thương liên tục và làm chậm.
 * Hình ảnh: kiếm khí vô hình cuồn cuộn — các vệt chém cong trắng xanh loé lên ngẫu nhiên khắp vực
 * (không có thanh kiếm nào, khác hẳn Hộ Thể là kiếm bay vòng quanh người).
 */
class KiemVuc extends Skill {
    private node: Node | null = null; // vết kiếm cào trên mặt đất (dưới quái)
    private gfx: Graphics | null = null;
    private top: Node | null = null; // vệt kiếm khí (đè lên quái)
    private topG: Graphics | null = null;
    private slashes: WindSlash[] = [];
    private dom: Sprite | null = null; // hình kiếm vực riêng trên mặt đất (art/CONG_PHAP.md)
    private spawnT = 0;
    private tick = 0;
    private c1 = hex('#7fc8ff');
    private c2 = hex('#eaf8ff');
    private dark = hex('#10284a');
    private tmp = new Color();
    update(dt: number, g: GameApi) {
        if (!this.node) {
            this.node = mkNode('KiemVuc', g.underLayer);
            this.gfx = this.node.addComponent(Graphics);
            this.top = mkNode('KiemVucSlash', g.projLayer);
            this.topG = this.top.addComponent(Graphics);
            if (Sprites.has('skill_kiem_vuc')) this.dom = Sprites.make(this.node, 'skill_kiem_vuc', 100, 100);
        }
        const lv = this.level;
        const R = (85 + 12 * (lv - 1)) * g.stats.areaMult;
        this.node.setPosition(g.px, g.py);
        this.top!.setPosition(g.px, g.py);
        const gr = this.gfx!;
        gr.clear();
        this.topG!.clear();
        this.updateSlashes(dt, R, this.topG!, g);
        if (this.dom) {
            // đúng bằng vùng gây sát thương, xoay chậm, thở nhẹ
            const sc = R * 2 / 100;
            this.dom.node.setScale(sc, sc, 1);
            this.dom.node.angle -= dt * 18;
            this.tmp.set(255, 255, 255, 150 + 30 * Math.sin(g.time * 3));
            this.dom.color = this.tmp;
        }

        this.tick -= dt;
        if (this.tick > 0) return;
        this.tick = 0.5;
        const dmg = 5 + 3 * (lv - 1);
        let cuts = 0;
        for (const e of g.enemiesInRadius(g.px, g.py, R)) {
            e.slowT = 0.6;
            e.slowMul = 0.65 - 0.03 * lv;
            g.damageEnemy(e, dmg);
            // kiếm khí cứa lên người quái
            if (cuts++ < 6) g.fx.spr(SLASH, e.x, e.y + 6, 36, 0.16, { rot: Math.random() * 360, tint: this.c2 });
        }
        // gió kiếm cuốn bụi linh khí theo vòng xoáy
        for (let i = 0; i < 6; i++) {
            const a = Math.random() * TAU, d = R * (0.3 + Math.random() * 0.6);
            const sp = 60 + Math.random() * 60;
            g.fx.particle(g.px + Math.cos(a) * d, g.py + Math.sin(a) * d, -Math.sin(a) * sp, Math.cos(a) * sp, 0.5, 1.6, this.c2, 3);
        }
    }

    /** vệt chém cong: quét ra trong 35% đầu đời rồi mờ dần, dày ở giữa nhọn hai đầu */
    private updateSlashes(dt: number, R: number, gr: Graphics, g: GameApi) {
        this.spawnT -= dt;
        const every = 0.085 - 0.007 * this.level; // cấp cao chém dày hơn
        const pixel = Sprites.has(SLASH[0]);
        while (this.spawnT <= 0) {
            this.spawnT += every;
            const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * R * 0.8;
            if (pixel) {
                // cùng vệt chém pixel với Kiếm Khí Trảm: loé ở chỗ ngẫu nhiên, góc ngẫu nhiên, xanh / trắng xen kẽ
                const size = Math.round((64 + Math.random() * 40) / 8) * 8;
                g.fx.spr(SLASH, g.px + Math.cos(a) * d, g.py + Math.sin(a) * d, size, 0.26,
                    { rot: Math.random() * 360, tint: Math.random() < 0.5 ? this.c1 : this.c2, s1: 1.15 });
                continue;
            }
            this.slashes.push({
                x: Math.cos(a) * d, y: Math.sin(a) * d,
                a: Math.random() * TAU,
                len: R * (0.42 + Math.random() * 0.25),
                bend: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.25),
                t: 0, life: 0.34 + Math.random() * 0.08,
            });
        }
        const arr = this.slashes;
        for (let i = arr.length - 1; i >= 0; i--) {
            const sl = arr[i];
            sl.t += dt;
            if (sl.t >= sl.life) {
                arr[i] = arr[arr.length - 1];
                arr.pop();
                continue;
            }
            const k = sl.t / sl.life;
            const sweep = Math.min(1, k / 0.35); // phần vệt đã quét ra
            const fade = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65;
            // viền tối (nổi trên nền cỏ / cát / tuyết) + quầng xanh + lõi trắng
            this.crescent(gr, sl, sweep, 11, this.dark, 110 * fade); // (chỉ dùng khi chưa nạp được sprite)
            this.crescent(gr, sl, sweep, 8, this.c1, 200 * fade);
            this.crescent(gr, sl, sweep, 3.5, this.c2, 255 * fade);
            // tia sáng ở đầu vệt lúc đang quét
            if (k < 0.35) {
                const u = sweep - 0.5;
                const ux = Math.cos(sl.a), uy = Math.sin(sl.a);
                const off = (0.25 - u * u) * sl.len * sl.bend;
                const hx = sl.x + ux * u * sl.len - uy * off, hy = sl.y + uy * u * sl.len + ux * off;
                this.tmp.set(255, 255, 255, 230);
                gr.fillColor = this.tmp;
                gr.circle(hx, hy, 3.5);
                gr.fill();
            }
        }
    }

    /** vẽ 1 vệt chém hình lưỡi liềm dọc theo đường cong (thân dày `w`, nhọn hai đầu) */
    private crescent(gr: Graphics, sl: WindSlash, sweep: number, w: number, col: Color, alpha: number) {
        const steps = 10;
        const ux = Math.cos(sl.a), uy = Math.sin(sl.a); // hướng vệt
        const nx = -uy, ny = ux; // pháp tuyến (độ cong)
        const top: number[] = [], bot: number[] = [];
        for (let i = 0; i <= steps; i++) {
            const u = (i / steps) * sweep; // 0..sweep dọc theo vệt
            const s = u - 0.5;
            const along = s * sl.len;
            const off = (0.25 - s * s) * sl.len * sl.bend; // cong dạng parabol
            const px = sl.x + ux * along + nx * off, py = sl.y + uy * along + ny * off;
            const th = Math.sin(Math.PI * (i / steps)) * w; // dày giữa, nhọn hai đầu
            top.push(px + nx * th, py + ny * th);
            bot.push(px - nx * th, py - ny * th);
        }
        this.tmp.set(col.r, col.g, col.b, Math.max(0, Math.min(255, alpha)));
        gr.fillColor = this.tmp;
        gr.moveTo(top[0], top[1]);
        for (let i = 2; i < top.length; i += 2) gr.lineTo(top[i], top[i + 1]);
        for (let i = bot.length - 2; i >= 0; i -= 2) gr.lineTo(bot[i], bot[i + 1]);
        gr.close();
        gr.fill();
    }

    destroy() {
        if (this.node && this.node.isValid) this.node.destroy();
        if (this.top && this.top.isValid) this.top.destroy();
        this.node = null;
        this.top = null;
        this.dom = null;
        this.slashes.length = 0;
    }
}

// ======================= DANH SÁCH =======================

/** Kiếm Hà Liệt Diễm: dải kiếm lửa thẳng về phía kẻ địch gần nhất, xuyên qua mọi quái trên đường */
class KiemHa extends Skill {
    private col = hex('#ff9a5a');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = g.nearestEnemy(g.px, g.py, 520);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (3.0 - 0.2 * (lv - 1) - (lv >= 6 ? 0.4 : 0)) * g.stats.cdMult;
        const len = (340 + 30 * (lv - 1)) * g.stats.areaMult;
        const half = 26 + 3 * (lv - 1);
        const a = Math.atan2(t.y - g.py, t.x - g.px);
        const ux = Math.cos(a), uy = Math.sin(a);
        const dmg = 26 + 9 * (lv - 1) + (lv >= 6 ? 14 : 0);
        for (const e of g.enemiesInRadius(g.px, g.py, len + 40)) {
            const vx = e.x - g.px, vy = e.y - g.py;
            const along = vx * ux + vy * uy;
            const across = Math.abs(-vx * uy + vy * ux);
            if (along < 0 || along > len + e.radius || across > half + e.radius) continue;
            g.damageEnemy(e, dmg, ux * 240, uy * 240);
        }
        // vệt chém pixel dọc theo dải kiếm, mỗi đoạn lệch nhẹ để trông như lửa cuộn
        const n = Math.ceil(len / 64), own = Sprites.has(KIEM_HA[0]);
        for (let i = 0; i <= n; i++) {
            const d = len * i / n;
            // hình riêng: đoạn dải kiếm lửa (cháy lặp khung); chưa có: vệt chém nhuộm cam
            if (own) g.fx.spr(KIEM_HA, g.px + ux * d, g.py + uy * d, 72 + 4 * lv, 0.4, { rot: a * 180 / Math.PI, loop: true, fps: 14 });
            else g.fx.spr(SLASH, g.px + ux * d, g.py + uy * d, 70 + 4 * lv, 0.3, { rot: a * 180 / Math.PI, tint: this.col });
        }
        g.shake(4);
        Audio.play('shoot');
    }
}

/** Huyết Kiếm Ấn: đánh dấu một kẻ địch, mỗi 0,5 giây gây sát thương và hút máu về người chơi */
class HuyetKiem extends Skill {
    private target: Enemy | null = null;
    private left = 0;
    private tick = 0;
    private sealT = 0;
    private linkT = 0;
    private col = hex('#e0506a');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.target) {
            const e = this.target;
            this.left -= dt;
            this.tick -= dt;
            this.sealT -= dt;
            this.linkT -= dt;
            if (this.left <= 0 || !e.alive) { this.target = null; return; }
            // ấn máu dưới chân quái, làm mới mỗi giây
            if (this.sealT <= 0) {
                this.sealT = 1.0;
                if (Sprites.has(HUYET_AN[0])) g.fx.spr(HUYET_AN, e.x, e.y, 96, 1.0, { loop: true, fps: 8 });
                else g.fx.spr(RUNEBURST, e.x, e.y, 96, 1.0, { tint: this.col });
            }
            // tia máu bốc lên dọc đường từ quái về người chơi
            if (this.linkT <= 0) {
                this.linkT = 0.12;
                const k = Math.random();
                const lx = e.x + (g.px - e.x) * k, ly = e.y + (g.py + 6 - e.y) * k;
                if (Sprites.has(HUYET_GIOT)) g.fx.spr(HUYET_GIOT, lx, ly, 18, 0.3, { vy: 30 });
                else g.fx.spr(SPARK, lx, ly, 28, 0.3, { tint: hex('#ff3050') });
            }
            if (this.tick <= 0) {
                this.tick = 0.5;
                g.damageEnemy(e, 8 + 3 * (this.level - 1));
                g.heal(1 + 0.5 * this.level);
                Audio.play('heal', 0.3); // nhịp hút máu, nhỏ vì lặp lại
                // giọt máu bay từ quái về người chơi
                for (let i = 0; i < 6; i++) {
                    const sx = e.x + (Math.random() - 0.5) * e.radius * 2, sy = e.y + (Math.random() - 0.5) * e.radius * 2;
                    if (Sprites.has(HUYET_GIOT)) g.fx.spr(HUYET_GIOT, sx, sy, 16, 0.5, { vx: (g.px - sx) * 1.6, vy: (g.py + 6 - sy) * 1.6 });
                    else g.fx.particle(sx, sy, (g.px - sx) * 1.6, (g.py + 6 - sy) * 1.6, 0.5, 5, this.col, 0);
                }
                g.fx.spr(CIRCLE, g.px, g.py, 64, 0.3, { tint: hex('#ff8fa0') });
            }
            return;
        }
        if (this.timer > 0) return;
        const t = g.nearestEnemy(g.px, g.py, 560);
        if (!t) { this.timer = 0.15; return; }
        this.target = t;
        this.left = 4 + 0.5 * (this.level - 1);
        this.tick = 0;
        this.sealT = 0;
        this.linkT = 0;
        this.timer = this.cd = (6 - 0.4 * (this.level - 1)) * g.stats.cdMult;
        Audio.play('pick', 0.7); // ấn máu hiện ra
    }
}

/** Đoạn Hồn Kiếm: sau 1,2 giây chém kẻ địch có sinh lực cao nhất trong tầm, sát thương theo % sinh lực tối đa cộng hằng số; Yêu Vương bị giới hạn 18% sinh lực mỗi đòn */
class DoanHon extends Skill {
    private target: Enemy | null = null;
    private wait = 0;
    private total = 1.2;
    private col = hex('#c9a0ff');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.target) {
            const e = this.target;
            if (!e.alive) { this.target = null; return; }
            this.wait -= dt;
            // hạt tím bay vào tâm trong lúc tụ lực
            const k = Math.max(0, this.wait) / this.total;
            for (let i = 0; i < 2; i++) {
                const a = Math.random() * TAU, d = 60 + 30 * k;
                const sx = e.x + Math.cos(a) * d, sy = e.y + Math.sin(a) * d;
                g.fx.particle(sx, sy, (e.x - sx) * 3, (e.y - sy) * 3, 0.3, 3, this.col, 0);
            }
            if (this.wait > 0) return;
            const lv = this.level;
            // % sinh lực tối đa + lượng cố định; Yêu Vương chịu thêm hệ số giảm, elite có trần để không bị hạ trong một đòn
            const pct = 0.12 + 0.035 * (lv - 1), flat = 30 + 20 * (lv - 1);
            const mult = e.boss ? (lv >= 6 ? 0.7 : 0.45) : 1;
            g.damageEnemy(e, (e.maxHp * pct + flat) * mult, 0, 0, e.boss ? 0.18 : e.elite ? 0.4 : 0);
            Audio.play('impact', 2); // tiếng nổ mạnh khi chém
            Audio.play('slash');
            // vệt chém lớn ngang quái
            g.fx.spr(CSLASH, e.x, e.y, 150, 0.35, { rot: Math.random() * 360, tint: this.col });
            g.shake(6);
            this.target = null;
            return;
        }
        if (this.timer > 0) return;
        const t = this.richest(g);
        if (!t) { this.timer = 0.15; return; }
        this.target = t;
        this.wait = this.total;
        this.timer = this.cd = (8 - 0.3 * (this.level - 1)) * g.stats.cdMult;
        Audio.play('magnet', 0.6); // bắt đầu tụ lực
        // ký hiệu tụ lực dưới chân quái, kéo dài suốt thời gian chờ
        g.fx.spr(RUNEBURST, t.x, t.y, 110, this.total, { tint: this.col });
    }

    /** mục tiêu có sinh lực hiện tại cao nhất trong tầm định vị; từ cấp 3 tầm nhân x1.5 (cấp này chỉ có tầm, không có nâng khác) */
    private richest(g: GameApi): Enemy | null {
        const k = this.level >= 3 ? 1.5 : 1;
        let best: Enemy | null = null;
        for (const e of g.enemiesInRadius(g.px, g.py, 560 * k)) {
            if (!g.inReach(e, k)) continue;
            if (!best || e.hp > best.hp) best = e;
        }
        return best;
    }
}

/** Thời Không Đình Trệ: khi có từ 3 quái trở lên quanh người, đóng băng chúng (trừ Yêu Vương) */
class ThoiKhong extends Skill {
    private col = hex('#8fd3ff');
    private frozen: { e: Enemy; life: number; sfx: number }[] = [];
    update(dt: number, g: GameApi) {
        this.frozen = this.frozen.filter(f => (f.life -= dt) > 0 && f.e.alive);
        // lớp băng dưới chân từng quái bị đóng băng, làm mới mỗi 0,3 giây
        for (const f of this.frozen) {
            f.sfx -= dt;
            if (f.sfx <= 0) {
                f.sfx = 0.3;
                g.fx.spr(SHIELD, f.e.x, f.e.y - f.e.radius * 0.5, f.e.radius * 3, 0.35, { tint: this.col });
            }
        }
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const R = (230 + 15 * (lv - 1)) * g.stats.areaMult;
        const list = g.enemiesInRadius(g.px, g.py, R).filter(e => !e.boss);
        if (list.length < 3) { this.timer = 0.25; return; }
        this.timer = this.cd = (12 - 0.8 * (lv - 1) - (lv >= 6 ? 2 : 0)) * g.stats.cdMult;
        const dur = 1.2 + 0.25 * lv;
        for (const e of list) {
            e.slowT = dur;
            e.slowMul = 0;
            this.frozen.push({ e, life: dur, sfx: 0 });
            g.damageEnemy(e, 6 + 2 * (lv - 1));
            g.fx.particle(e.x, e.y, (Math.random() - 0.5) * 160, (Math.random() - 0.5) * 160, 0.4, 3, this.col, 2);
        }
        // phát chiêu: sóng thời gian nở từ người chơi
        // phát chiêu: đám sương lạnh toả ra từ người chơi
        g.fx.spr(SMOKE, g.px, g.py, R * 2, 0.9, { tint: new Color(160, 220, 255, 170) });
        g.shake(5);
        Audio.play('magnet', 0.9); // Spirit — tiếng linh khí rít, hợp với thời không đình trệ
    }
}

// ======================= PHÙ TU =======================

/** Hoả Phù — đánh thường: ném phù lửa, nổ nhỏ và gây cháy. */
class HoaPhu extends Skill {
    private col = hex('#ff8a4a');
    private core = hex('#ffd06a');
    private burns: { e: Enemy; left: number; tick: number; dmg: number }[] = [];

    update(dt: number, g: GameApi) {
        this.tickBurns(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const n = lv >= 5 ? 3 : lv >= 3 ? 2 : 1;
        const targets = this.pick(g, 460, n);
        if (targets.length === 0) { this.timer = 0.12; return; }
        this.timer = this.cd = (0.95 - 0.06 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('atk', 0.14);
        const dmg = 9 + 4 * (lv - 1);
        const R = (45 + 5 * (lv - 1)) * g.stats.areaMult;
        const burnDmg = 2.5 + 1.1 * (lv - 1);
        const burnDur = lv >= 6 ? 4 : 3;
        for (let i = 0; i < targets.length; i++) {
            const e = targets[i], tx = e.x, ty = e.y;
            phuThrow(g, g.px, g.py + 8, tx, ty, this.col, 0.14 + i * 0.04, () => {
                for (const en of g.enemiesInRadius(tx, ty, R)) {
                    g.damageEnemy(en, dmg, (en.x - tx) * 2, (en.y - ty) * 2);
                    this.addBurn(en, burnDmg, burnDur);
                    addPhuMark(en, g, 1, 6);
                }
                if (Sprites.has(HOA_PHU_FX[0])) g.fx.spr(HOA_PHU_FX, tx, ty, Math.round(R * 2.2), 0.4, { tint: this.col });
                else g.fx.spr(CIRCLE, tx, ty, Math.round(R * 2), 0.28, { tint: this.col });
                g.fx.ring(tx, ty, 6, R, this.core, 0.3, 3);
                g.fx.burst(tx, ty, this.col, 6, 120, 2.5, 0.4);
                g.fx.flash(tx, ty, R * 0.7, this.core, 0.16);
            });
        }
        g.shake(0.6);
        Audio.play('shoot', 0.5);
    }

    private pick(g: GameApi, maxR: number, n: number): Enemy[] {
        const list = g.enemiesInRadius(g.px, g.py, maxR).filter(e => g.inReach(e));
        // Yêu Vương / tinh anh luôn được ưu tiên, còn lại chọn quái gần nhất
        list.sort((a, b) => {
            const pa = a.boss ? 0 : a.elite ? 1 : 2;
            const pb = b.boss ? 0 : b.elite ? 1 : 2;
            if (pa !== pb) return pa - pb;
            const da = (a.x - g.px) * (a.x - g.px) + (a.y - g.py) * (a.y - g.py);
            const db = (b.x - g.px) * (b.x - g.px) + (b.y - g.py) * (b.y - g.py);
            return da - db;
        });
        return list.slice(0, n);
    }

    private tickBurns(dt: number, g: GameApi) {
        const arr = this.burns;
        for (let i = arr.length - 1; i >= 0; i--) {
            const b = arr[i];
            if (!b.e.alive || b.left <= 0) { arr.splice(i, 1); continue; }
            b.left -= dt;
            b.tick -= dt;
            if (b.tick > 0) continue;
            b.tick = 0.5;
            g.damageEnemy(b.e, b.dmg);
            g.fx.particle(b.e.x + (Math.random() - 0.5) * 14, b.e.y + 4, 0, 26, 0.24, 2, this.col, 2);
        }
    }

    private addBurn(e: Enemy, dmg: number, dur: number) {
        for (const b of this.burns) {
            if (b.e !== e) continue;
            b.left = Math.max(b.left, dur);
            b.dmg = Math.max(b.dmg, dmg);
            b.tick = Math.min(b.tick, 0.2);
            return;
        }
        this.burns.push({ e, left: dur, tick: 0.2, dmg });
    }

    destroy() { this.burns.length = 0; }
}

/** Hàn Băng Phù — băng vỡ tại cụm quái, sát thương tăng theo Phù Ấn và xoá ấn. */
class HanBangPhu extends Skill {
    private col = hex('#8fd3ff');
    private core = hex('#e8f8ff');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossOrDensest(g, 420, 90);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (4.4 - 0.3 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('atk', 0.14);
        const tx = t.x, ty = t.y;
        const R = (92 + 8 * (lv - 1)) * g.stats.areaMult;
        const base = 22 + 8 * (lv - 1);
        g.fx.add(0.25, (gr, k) => {
            gr.lineWidth = 2;
            gr.strokeColor = g.fx.col(this.col, 120 + 100 * k);
            gr.circle(tx, ty, R * (1.1 - 0.25 * k));
            gr.stroke();
            gr.fillColor = g.fx.col(this.col, 35 * k);
            gr.circle(tx, ty, R * 0.6);
            gr.fill();
        }, () => {
            for (const e of g.enemiesInRadius(tx, ty, R)) {
                const marks = phuMarks(e, g);
                g.damageEnemy(e, base * (1 + (0.22 + 0.02 * lv) * marks), 0, 0);
                clearPhuMarks(e);
                if (!e.boss) { e.slowT = 0.55; e.slowMul = 0; }
                else slowEnemy(e, 0.6, 1.1);
                g.fx.spr(SPARK, e.x, e.y + 4, 32, 0.2, { tint: this.core });
            }
            g.fx.spr(SHIELD, tx, ty, R * 2, 0.4, { tint: this.col });
            if (Sprites.has(BANG_PHU_FX[0])) g.fx.spr(BANG_PHU_FX, tx, ty, Math.round(R * 2.2), 0.5, { tint: this.col });
            else g.fx.spr(CIRCLE, tx, ty, Math.round(R * 2), 0.35, { tint: this.col, s1: 1.1 });
            g.fx.spr(SMOKE, tx, ty, R * 1.2, 0.6, { tint: new Color(160, 220, 255, 170) });
            g.fx.ring(tx, ty, 6, R, this.core, 0.35, 3);
            g.fx.burst(tx, ty, this.core, 12, 180, 2.5, 0.5);
            g.shake(1.4);
            Audio.play('magnet', 0.6);
        });
    }
}

/** Bát Quái Phù Trận — mở trận pháp bám theo thân: theo nhịp gây sát thương, gắn Phù Ấn, hồi máu và làm chậm; tan thì nổ tung. */
class BatQuaiPhuTran extends Skill {
    private col = hex('#ffd76a');
    private core = hex('#b8f0c8');
    private field: { left: number; tick: number; r: number; dmg: number; heal: number; lv: number } | null = null;

    update(dt: number, g: GameApi) {
        this.updateField(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        this.timer = this.cd = (12.5 - 0.7 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('raise', 0.25);
        const R = (135 + 8 * (lv - 1)) * g.stats.areaMult;
        const dur = 5 + 0.4 * lv;
        this.field = { left: dur, tick: 0, r: R, dmg: 5 + 1.8 * (lv - 1), heal: 0.25 + 0.1 * lv, lv };
        if (Sprites.has(RUNES[0])) g.fx.spr(RUNES, g.px, g.py, Math.round(R * 2), 0.7, { tint: this.col, loop: true, fps: 8, spin: 60 });
        g.fx.ring(g.px, g.py, 8, R, this.core, 0.5, 4);
        // vòng trận bám theo người chơi suốt thời gian hiệu lực
        g.fx.add(dur, (gr, k) => {
            const fade = k > 0.86 ? Math.max(0, (1 - k) / 0.14) : 1;
            const spin = g.time * 0.8;
            gr.lineWidth = 3;
            gr.strokeColor = g.fx.col(this.col, 170 * fade);
            gr.circle(g.px, g.py, R);
            gr.stroke();
            gr.lineWidth = 1.4;
            gr.strokeColor = g.fx.col(this.core, 120 * fade);
            gr.circle(g.px, g.py, R * 0.72);
            gr.stroke();
            gr.fillColor = g.fx.col(this.col, 210 * fade);
            for (let i = 0; i < 8; i++) {
                const a = spin + i * TAU / 8;
                const x = g.px + Math.cos(a) * R * 0.86, y = g.py + Math.sin(a) * R * 0.86;
                gr.rect(x - 4, y - 1.5, 8, 3);
            }
            gr.fill();
        });
        Audio.play('magnet', 0.7);
    }

    private updateField(dt: number, g: GameApi) {
        const f = this.field;
        if (!f) return;
        f.left -= dt;
        f.tick -= dt;
        if (f.tick <= 0) {
            f.tick = 0.5;
            for (const e of g.enemiesInRadius(g.px, g.py, f.r)) {
                g.damageEnemy(e, f.dmg);
                addPhuMark(e, g, 1, 6);
                if (f.lv >= 5) slowEnemy(e, 0.85, 0.5);
            }
            g.heal(f.heal, true);
            for (let i = 0; i < 4; i++) {
                const a = Math.random() * TAU;
                g.fx.particle(g.px + Math.cos(a) * f.r * 0.7, g.py + Math.sin(a) * f.r * 0.7, -Math.cos(a) * 120, -Math.sin(a) * 120, 0.4, 2, this.core, 1);
            }
            g.fx.ring(g.px, g.py, f.r * 0.88, f.r, this.core, 0.32, 2);
        }
        if (f.left > 0) return;
        // tan trận: nổ tung, gắn ấn lần cuối
        for (const e of g.enemiesInRadius(g.px, g.py, f.r)) {
            g.damageEnemy(e, f.dmg * 2);
            addPhuMark(e, g, 1, 5);
        }
        g.fx.ring(g.px, g.py, 10, f.r, this.core, 0.45, 5);
        g.fx.burst(g.px, g.py, this.col, 20, 300, 3, 0.6);
        g.fx.flash(g.px, g.py, f.r * 0.6, this.core, 0.18);
        g.shake(2);
        Audio.play('impact', 0.6);
        this.field = null;
    }

    destroy() { this.field = null; }
}

/** Thổ Phù Trấn — đặt bẫy phù dưới đất; quái bước vào hoặc hết giờ thì đất đá trồi lên. */
class ThoPhuTran extends Skill {
    private col = hex('#d8a05a');
    private core = hex('#ffe0a0');
    private dust = hex('#b08a5a');
    private traps: { x: number; y: number; r: number; left: number; arm: number; dmg: number }[] = [];

    update(dt: number, g: GameApi) {
        this.updateTraps(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossOrDensest(g, 400, 90);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (6.4 - 0.45 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('atk', 0.14);
        const R = (78 + 8 * (lv - 1)) * g.stats.areaMult;
        const dmg = 45 + 18 * (lv - 1);
        const n = lv >= 6 ? 2 : 1;
        let start: Enemy | null = t;
        for (let i = 0; i < n && start; i++) {
            this.traps.push({ x: start.x, y: start.y, r: R, left: 4.0, arm: 0.35, dmg });
            g.fx.spr('fx_runes_0', start.x, start.y, Math.round(R * 1.4), 4.0, { tint: this.col, spin: 40, loop: true, fps: 8 });
            g.fx.ring(start.x, start.y, 8, R, this.core, 0.4, 3);
            start = i + 1 < n ? nextTarget(g, start.x, start.y, R) : null;
        }
        Audio.play('magnet', 0.5);
    }

    private updateTraps(dt: number, g: GameApi) {
        const arr = this.traps;
        for (let i = arr.length - 1; i >= 0; i--) {
            const t = arr[i];
            t.left -= dt;
            t.arm -= dt;
            if (t.left <= 0) { this.spring(g, t); arr.splice(i, 1); continue; }
            if (t.arm > 0) continue;
            if (g.enemiesInRadius(t.x, t.y, t.r).length > 0) {
                this.spring(g, t);
                arr.splice(i, 1);
            }
        }
    }

    private spring(g: GameApi, t: { x: number; y: number; r: number; dmg: number }) {
        for (const e of g.enemiesInRadius(t.x, t.y, t.r)) {
            const a = Math.atan2(e.y - t.y, e.x - t.x);
            g.damageEnemy(e, t.dmg, Math.cos(a) * 320, Math.sin(a) * 320);
            if (this.level >= 5) addPhuMark(e, g, 1, 6);
        }
        if (Sprites.has(THO_PHU_FX[0])) g.fx.spr(THO_PHU_FX, t.x, t.y, Math.round(t.r * 2.2), 0.55, { tint: this.col });
        else g.fx.spr(ROCK, t.x, t.y + 10, 128, 0.5);
        g.fx.spr(CIRCLE, t.x, t.y, Math.round(t.r * 2), 0.4, { tint: this.col, s1: 1.1 });
        g.fx.spr(SMOKE, t.x - 24, t.y + 6, 70, 0.6, { tint: this.dust });
        g.fx.spr(SMOKE, t.x + 24, t.y + 6, 70, 0.6, { tint: this.dust });
        g.fx.ring(t.x, t.y, 8, t.r, this.core, 0.4, 4);
        g.fx.burst(t.x, t.y, this.core, 12, 200, 3, 0.5);
        g.shake(2.5);
        Audio.play('impact');
    }

    destroy() { this.traps.length = 0; }
}

/** Mộc Phù Hồi Xuân — gieo độc hút sinh lực: mỗi nhịp độc gây sát thương và hồi máu cho người chơi, lan sang quái gần khi nạn nhân chết. */
class DocPhu extends Skill {
    private col = hex('#8ccf6a');
    private core = hex('#d8f0b0');
    private poisons: { e: Enemy; left: number; tick: number; dmg: number; spread: boolean }[] = [];

    update(dt: number, g: GameApi) {
        this.updatePoisons(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 500);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (5.4 - 0.35 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('atk', 0.14);
        this.poison(g, t, 6 + 0.5 * lv, 6 + 2.2 * (lv - 1), true);
        addPhuMark(t, g, 1, 6);
        if (Sprites.has(DOC_PHU_FX[0])) g.fx.spr(DOC_PHU_FX, t.x, t.y, 80, 0.5, { tint: this.col });
        else g.fx.spr(RUNEBURST, t.x, t.y, 72, 0.5, { tint: this.col });
        Audio.play('magnet', 0.5);
    }

    private poison(g: GameApi, e: Enemy, dur: number, dmg: number, spread: boolean) {
        for (const p of this.poisons) {
            if (p.e !== e) continue;
            p.left = Math.max(p.left, dur);
            p.dmg = Math.max(p.dmg, dmg);
            return;
        }
        this.poisons.push({ e, left: dur, tick: 0, dmg, spread });
        g.fx.spr(SPARK, e.x, e.y, 28, 0.2, { tint: this.core });
    }

    private updatePoisons(dt: number, g: GameApi) {
        const arr = this.poisons;
        for (let i = arr.length - 1; i >= 0; i--) {
            const p = arr[i];
            if (!p.e.alive) {
                if (p.spread) {
                    const near = g.enemiesInRadius(p.e.x, p.e.y, 150).filter(o => o.alive && o !== p.e).slice(0, 2 + Math.floor(this.level / 2));
                    for (const o of near) {
                        this.poison(g, o, Math.max(1.5, p.left * 0.6), Math.max(1, Math.round(p.dmg * 0.6)), false);
                        addPhuMark(o, g, 1, 6);
                    }
                    g.fx.ring(p.e.x, p.e.y, 10, 150, this.col, 0.4, 3);
                }
                arr.splice(i, 1);
                continue;
            }
            p.left -= dt;
            p.tick -= dt;
            if (p.tick > 0) continue;
            p.tick = 0.5;
            g.damageEnemy(p.e, p.dmg);
            // hút sinh lực: độc gây bao nhiêu thì hồi lại một phần, giữ Phù Tu đứng vững
            g.heal(0.9 + 0.25 * (this.level - 1), true);
            g.fx.particle(p.e.x, p.e.y, (g.px - p.e.x) * 1.5, (g.py - p.e.y) * 1.5, 0.35, 2, this.core, 4);
            g.fx.spr(SPARK, p.e.x + (Math.random() - 0.5) * 14, p.e.y + 4, 24, 0.18, { tint: this.col });
        }
    }

    destroy() { this.poisons.length = 0; }
}

/** Kim Quang Bạo Phù — kim quang nổ tại cụm quái, kích nổ Phù Ấn để tăng sát thương. */
class KimQuangBaoPhu extends Skill {
    private col = hex('#ffe28a');
    private core = hex('#fff2b8');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossOrDensest(g, 460, 90);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (5.4 - 0.35 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('atk', 0.14);
        const tx = t.x, ty = t.y;
        const R = (95 + 8 * (lv - 1)) * g.stats.areaMult;
        const base = 26 + 9 * (lv - 1);
        g.fx.add(0.2, (gr, k) => {
            gr.lineWidth = 2;
            gr.strokeColor = g.fx.col(this.col, 120 + 100 * k);
            gr.circle(tx, ty, R * (1.1 - 0.2 * k));
            gr.stroke();
            gr.fillColor = g.fx.col(this.col, 30 + 40 * k);
            gr.circle(tx, ty, R * 0.55);
            gr.fill();
        }, () => {
            for (const e of g.enemiesInRadius(tx, ty, R)) {
                const m = phuMarks(e, g);
                g.damageEnemy(e, base * (1 + (0.2 + 0.01 * lv) * m), 0, 0);
                clearPhuMarks(e);
            }
            g.fx.spr(CIRCLE, tx, ty, Math.round(R * 2), 0.4, { tint: this.col, s1: 1.1 });
            g.fx.ring(tx, ty, 6, R, this.core, 0.4, 4);
            g.fx.flash(tx, ty, R * 0.7, this.core, 0.22);
            g.fx.burst(tx, ty, this.col, 14, 240, 3, 0.5);
            g.shake(2);
            Audio.play('impact', 0.8);
        });
    }
}

/** Vạn Phù Tề Phát — phóng một làn phù hình quạt, mỗi lá nổ nhỏ tại điểm chạm. */
class VanPhuTePhat extends Skill {
    private col = hex('#ffd76a');
    private core = hex('#fff2b8');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 460);
        if (!t) { this.timer = 0.15; return; }
        this.timer = this.cd = (4.4 - 0.3 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('atk', 0.14);
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const n = 6 + lv;
        const dmg = 13 + 4.5 * (lv - 1);
        const R = (30 + 2 * lv) * g.stats.areaMult;
        const dist = Math.max(110, Math.min(360, Math.hypot(t.x - g.px, t.y - g.py)));
        for (let i = 0; i < n; i++) {
            const a = base + (i - (n - 1) / 2) * 0.075;
            const tx = g.px + Math.cos(a) * dist, ty = g.py + Math.sin(a) * dist;
            phuThrow(g, g.px, g.py + 8, tx, ty, this.col, 0.12 + i * 0.015, () => {
                for (const e of g.enemiesInRadius(tx, ty, R)) {
                    g.damageEnemy(e, dmg);
                    addPhuMark(e, g, 1, 6);
                }
                g.fx.spr(CIRCLE, tx, ty, Math.round(R * 2), 0.22, { tint: this.col });
                g.fx.ring(tx, ty, 4, R, this.core, 0.24, 2);
                g.fx.burst(tx, ty, this.col, 4, 110, 2, 0.32);
            });
        }
        g.shake(1.5);
        Audio.play('shoot', 0.7);
    }
}

/** Thái Hư Phù — vòng xoáy hút kẻ địch vào tâm, gây sát thương theo nhịp và nổ tan khi kết thúc. */
class ThaiHuPhu extends Skill {
    private col = hex('#c8a0f0');
    private core = hex('#efe0ff');
    private fields: { x: number; y: number; r: number; left: number; tick: number; pull: number; dmg: number }[] = [];

    update(dt: number, g: GameApi) {
        this.updateFields(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossOrDensest(g, 420, 100);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (8.2 - 0.6 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('raise', 0.25);
        const R = (110 + 10 * (lv - 1)) * g.stats.areaMult;
        const dur = 2.2 + 0.2 * lv;
        this.fields.push({ x: t.x, y: t.y, r: R, left: dur, tick: 0, pull: 180 + 25 * lv, dmg: 7 + 2.6 * (lv - 1) });
        if (Sprites.has(THAI_HU_FX[0])) g.fx.spr(THAI_HU_FX, t.x, t.y, Math.round(R * 2), dur, { tint: this.col, loop: true, fps: 6 });
        else g.fx.spr(RUNEBURST, t.x, t.y, Math.round(R * 2), 0.6, { tint: this.col });
        g.fx.spr('fx_runes_0', t.x, t.y, Math.round(R * 1.6), dur, { tint: this.col, spin: 120, loop: true, fps: 8 });
        g.fx.ring(t.x, t.y, 8, R, this.core, 0.5, 4);
        Audio.play('magnet', 0.8);
    }

    private updateFields(dt: number, g: GameApi) {
        const arr = this.fields;
        for (let i = arr.length - 1; i >= 0; i--) {
            const f = arr[i];
            f.left -= dt;
            if (f.left <= 0) {
                for (const e of g.enemiesInRadius(f.x, f.y, f.r)) {
                    g.damageEnemy(e, f.dmg * (this.level >= 6 ? 2.8 : 2.1));
                    addPhuMark(e, g, 1, 5);
                }
                g.fx.ring(f.x, f.y, 10, f.r, this.core, 0.4, 4);
                g.fx.burst(f.x, f.y, this.col, 14, 220, 3, 0.5);
                arr.splice(i, 1);
                continue;
            }
            const list = g.enemiesInRadius(f.x, f.y, f.r);
            for (const e of list) {
                if (e.boss) continue;
                const dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1;
                if (d > 18) { e.kx = dx / d * f.pull; e.ky = dy / d * f.pull; }
            }
            f.tick -= dt;
            if (f.tick > 0) continue;
            f.tick = 0.4;
            for (const e of list) {
                g.damageEnemy(e, f.dmg);
                slowEnemy(e, 0.7, 0.5);
            }
            for (let k = 0; k < 5; k++) {
                const a = Math.random() * TAU, rr = Math.random() * f.r;
                g.fx.particle(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr, -Math.cos(a) * 130, -Math.sin(a) * 130, 0.5, 2, this.col, 1);
            }
            g.fx.ring(f.x, f.y, 8, f.r, this.col, 0.35, 2);
        }
    }

    destroy() { this.fields.length = 0; }
}

/** Bạo Phù — gắn phù nổ lên mục tiêu, sau 1,2 giây phát nổ lan; chết sớm thì nổ sớm và mạnh hơn. */
class BaoPhu extends Skill {
    private col = hex('#ff6a5a');
    private core = hex('#ffe0a0');
    private marks: { e: Enemy; x: number; y: number; left: number; total: number; dmg: number; r: number }[] = [];

    update(dt: number, g: GameApi) {
        this.updateMarks(dt, g);
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 500);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (6.5 - 0.45 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('atk', 0.14);
        const dmg = 36 + 13 * (lv - 1);
        const r = (78 + 8 * (lv - 1)) * g.stats.areaMult;
        this.marks.push({ e: t, x: t.x, y: t.y, left: 1.2, total: 1.2, dmg, r });
        addPhuMark(t, g, 2, 6);
        g.fx.spr(RUNEBURST, t.x, t.y, Math.round(r * 1.2), 1.2, { tint: this.col });
        g.fx.spr('fx_runes_0', t.x, t.y, 80, 1.2, { tint: this.col, spin: 90, loop: true, fps: 8 });
        Audio.play('magnet', 0.5);
    }

    private updateMarks(dt: number, g: GameApi) {
        const arr = this.marks;
        for (let i = arr.length - 1; i >= 0; i--) {
            const m = arr[i];
            m.left -= dt;
            if (!m.e.alive) {
                this.detonate(g, m, this.level >= 5 ? 1.5 : 1);
                arr.splice(i, 1);
                continue;
            }
            m.x = m.e.x;
            m.y = m.e.y;
            if (m.left <= 0) {
                this.detonate(g, m, 1);
                arr.splice(i, 1);
            }
        }
    }

    private detonate(g: GameApi, m: { x: number; y: number; dmg: number; r: number }, mult: number) {
        const R = m.r * mult, dmg = m.dmg * mult;
        for (const e of g.enemiesInRadius(m.x, m.y, R)) {
            const marks = phuMarks(e, g);
            g.damageEnemy(e, dmg * (1 + 0.2 * marks));
            clearPhuMarks(e);
        }
        if (Sprites.has(BAO_PHU_FX[0])) g.fx.spr(BAO_PHU_FX, m.x, m.y, Math.round(R * 2.2), 0.5, { tint: this.col });
        else g.fx.spr(CIRCLE, m.x, m.y, Math.round(R * 2), 0.35, { tint: this.col });
        g.fx.ring(m.x, m.y, 8, R, this.core, 0.4, 4);
        g.fx.flash(m.x, m.y, R * 0.6, this.core, 0.2);
        g.fx.burst(m.x, m.y, this.col, 12, 220, 3, 0.5);
        g.shake(2.5);
        Audio.play('impact', 0.7);
    }

    destroy() { this.marks.length = 0; }
}

/** Diệt Vương Phù — dồn linh lực vào một lá phù, phóng thẳng vào mục tiêu ưu tiên Yêu Vương, sát thương đơn mục tiêu theo phần trăm sinh lực. */
class DietVuongPhu extends Skill {
    private col = hex('#ff7a3a');
    private core = hex('#fff2c0');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const t = bossFirst(g, 560);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (9.5 - 0.5 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('raise', 0.3);
        const e = t;
        // vệt ngắm và phù văn tụ lực ở tay
        g.fx.streak(g.px, g.py + 10, e.x, e.y, this.col, 0.22, 3);
        g.fx.spr('fx_runes_0', g.px, g.py + 8, 80, 0.3, { tint: this.col, spin: 120 });
        const dur = 0.24;
        if (Sprites.has('proj_phu')) {
            const dx = e.x - g.px, dy = e.y - (g.py + 10);
            const rot = Math.atan2(dy, dx) * 180 / Math.PI - 90;
            g.fx.spr('proj_phu', g.px, g.py + 10, 34, dur, { rot, tint: this.col, vx: dx / dur, vy: dy / dur });
        }
        g.fx.add(dur, () => {
            if (!e.alive) return;
            const x = e.x, y = e.y;
            // ăn theo sinh lực mục tiêu để không bị lỗi thời khi Yêu Vương lên máu theo thời gian
            const pct = 0.025 + 0.005 * (lv - 1);
            const flat = 22 + 10 * (lv - 1);
            g.damageEnemy(e, e.maxHp * pct + flat, 0, 0, e.boss ? 0.05 : e.elite ? 0.3 : 0);
            addPhuMark(e, g, 2, 6);
            if (Sprites.has('proj_bigphu')) g.fx.spr('proj_bigphu', x, y, 96, 0.4, { tint: this.col, rot: Math.random() * 360 - 180 });
            g.fx.spr(CIRCLE, x, y, 180, 0.4, { tint: this.col, s1: 1.15 });
            g.fx.ring(x, y, 10, 96, this.core, 0.45, 5);
            g.fx.flash(x, y, 80, this.core, 0.25);
            g.fx.burst(x, y, this.col, 24, 320, 4, 0.6);
            g.shake(6);
            Audio.play('impact');
        });
        Audio.play('shoot', 0.8);
    }
}

const KT = ['kiem_tu'];
const PT = ['phu_tu'];
const MT = ['ma_tu'];

/** Ma Tu: vị trí quái vừa chết, OanHon đọc rồi xoá */
export const maDeathQueue: { x: number; y: number }[] = [];

// ======================= MA TU =======================

const MA_MAIN = hex('#9a40c0');
const MA_BLOOD = hex('#cc3355');
const MA_ACCENT = hex('#e0a0ff');
const MA_DARK = hex('#3a1050');

/**
 * Hình riêng của Ma Tu: đọc dải `skill_<tên>_0..n` trong atlas.
 * Chưa có hình thì rơi về hiệu ứng cũ, nên bỏ ảnh vào là chạy ngay, không cần sửa chiêu.
 * Trả true khi đã vẽ hình mới; `fo` là tuỳ chọn riêng cho hình cũ vì hình cũ thường phải nhuộm màu.
 */
export function maSkillFx(g: GameApi, base: string, fallback: string | string[] | null,
    x: number, y: number, size: number, life: number, o?: SprOpts, fo?: SprOpts): boolean {
    if (Sprites.has(base + '_0')) {
        const frames = Sprites.strip(base) || [base + '_0'];
        if (g.fx.spr(frames, x, y, size, life, o)) return true;
    } else if (Sprites.has(base)) {
        if (g.fx.spr(base, x, y, size, life, o)) return true;
    }
    if (fallback) g.fx.spr(fallback, x, y, size, life, fo || o);
    return false;
}

/** Huyết Trảo — quạt móng vuốt cận chiến, hồi máu mỗi lần trúng */
class HuyetTrao extends Skill {
    private col = MA_BLOOD;
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        // Huyết Trảo là đòn đánh thường cận chiến: nới tầm vung và ăn nhiều hơn vào tầm đánh chung
        const R = (105 + 7 * lv) * (1 + (g.stats.areaMult - 1) * 0.6);
        const t = g.nearestEnemy(g.px, g.py, R + 100);
        if (!t) { this.timer = 0.1; return; }
        this.timer = this.cd = (0.85 - 0.06 * (lv - 1)) * g.stats.cdMult;
        g.castPose?.('atk', 0.14);
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const half = 0.7;
        const dmg = 12 + 5 * (lv - 1);
        const heal = 0.6 + 0.2 * lv;
        const dirs = lv >= 5 ? 2 : 1;
        const cx = g.px, cy = g.py + 4;
        for (let d = 0; d < dirs; d++) {
            const a = base + d * Math.PI;
            const deg = a * 180 / Math.PI;
            maSkillFx(g, 'skill_huyet_trao', CSLASH, cx, cy, Math.round(R * 2.2), 0.25,
                { rot: deg }, { rot: deg, tint: this.col });
            for (let i = 0; i < 4; i++) {
                const ta = a - half + 2 * half * i / 3;
                g.fx.particle(cx + Math.cos(ta) * R * 0.8, cy + Math.sin(ta) * R * 0.8,
                    Math.cos(ta) * 100, Math.sin(ta) * 100, 0.3, 2, this.col, 4);
            }
            let hits = 0;
            for (const e of g.enemiesInRadius(cx, cy, R)) {
                if (!e.alive) continue;
                const ang = Math.atan2(e.y - cy, e.x - cx);
                if (Math.abs(angDiff(ang, a)) > half) continue;
                g.damageEnemy(e, dmg, Math.cos(ang) * 100, Math.sin(ang) * 100);
                hits++;
            }
            if (hits > 0) g.heal(heal * Math.min(hits, 5), true);
        }
        g.shake(1);
        Audio.play('slash');
    }
}

/** Ma Viêm — cầu lửa tà khí + vùng lửa nguyền DoT */
class MaViem extends Skill {
    private col = hex('#b050e0');
    private fire = hex('#9030a0');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const t = bossFirst(g, 440);
        if (!t) { this.timer = 0.15; return; }
        const lv = this.level;
        this.timer = this.cd = (2.8 - 0.2 * (lv - 1)) * g.stats.cdMult;
        const n = 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0);
        const dmg = 16 + 6 * (lv - 1);
        const zoneDmg = 5 + 2 * lv;
        const zoneR = (50 + 4 * lv) * g.stats.areaMult;
        const zoneDur = 2.5 + 0.3 * lv;
        for (let i = 0; i < n; i++) {
            const e = i === 0 ? t : g.randomEnemyNear(g.px, g.py, 440);
            if (!e) continue;
            const a = Math.atan2(e.y - g.py, e.x - g.px);
            g.spawnProjectile({ kind: 'ma_viem', x: g.px, y: g.py + 6, angle: a, speed: 420, dmg, pierce: 1, life: 1.2, radius: 10 });
            const tx = e.x, ty = e.y;
            g.fx.spr(SPARK, g.px + Math.cos(a) * 20, g.py + 6 + Math.sin(a) * 20, 40, 0.15, { tint: this.col });
            // vùng lửa nguyền tại vị trí mục tiêu
            const tickKey = 'mv' + (g.time * 100 | 0) + i;
            const col = this.fire;
            const zR = zoneR, zD = zoneDmg, api = g;
            const hasZone = maSkillFx(g, 'skill_ma_viem', null, tx, ty, Math.round(zR * 2), zoneDur,
                { loop: true, fps: 8, ground: true, fadeIn: 0.08 });
            let lastTick = -1;
            g.fx.add(zoneDur, (gr, k, ef) => {
                if (!hasZone) {
                    const alpha = k < 0.8 ? 90 : 90 * (1 - (k - 0.8) / 0.2);
                    gr.fillColor = api.fx.col(col, alpha);
                    gr.circle(tx, ty, zR * (0.8 + 0.2 * Math.sin(k * 20)));
                    gr.fill();
                }
                const tick = Math.floor(ef.t * 2);
                if (tick !== lastTick) {
                    lastTick = tick;
                    for (const e2 of api.enemiesInRadius(tx, ty, zR)) {
                        if ((e2.hitT[tickKey] || 0) > api.time) continue;
                        e2.hitT[tickKey] = api.time + 0.48;
                        api.damageEnemy(e2, zD);
                    }
                }
            });
        }
        Audio.play('shoot');
    }
}

/** Huyết Bạo — hiến 10% sinh lực, AoE nổ quanh thân */
class HuyetBao extends Skill {
    private col = MA_BLOOD;
    private core = hex('#ff6688');
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        if (!g.nearestEnemy(g.px, g.py, 400)) { this.timer = 0.2; return; }
        const lv = this.level;
        this.timer = this.cd = (5.5 - 0.4 * (lv - 1)) * g.stats.cdMult;
        const cost = g.stats.maxHp * 0.10;
        g.selfDamage(cost);
        const R = (110 + 10 * lv) * g.stats.areaMult;
        const dmg = 40 + 15 * (lv - 1);
        for (const e of g.enemiesInRadius(g.px, g.py, R)) {
            const a = Math.atan2(e.y - g.py, e.x - g.px);
            g.damageEnemy(e, dmg, Math.cos(a) * 250, Math.sin(a) * 250);
        }
        const hasBurst = maSkillFx(g, 'skill_huyet_bao', null, g.px, g.py, Math.round(R * 2.2), 0.4, { s1: 1.15 });
        g.fx.ring(g.px, g.py, 15, R, this.core, 0.45, 5);
        g.fx.flash(g.px, g.py, R * 0.5, this.col, 0.2);
        if (!hasBurst) {
            g.fx.spr(CIRCLE, g.px, g.py, Math.round(R * 2.2), 0.4, { tint: this.col, s1: 1.15 });
            g.fx.burst(g.px, g.py, this.col, 16, 280, 3, 0.55);
        }
        g.shake(3);
        Audio.play('impact', 0.8);
    }
}

/** Oán Hồn — quái chết sinh oán hồn tấn công quái khác */
class OanHon extends Skill {
    private col = MA_ACCENT;
    private spirits: { x: number; y: number; tx: number; ty: number; t: number; life: number; fxT: number }[] = [];
    update(dt: number, g: GameApi) {
        const lv = this.level;
        const dmg = 8 + 4 * (lv - 1);
        const spd = 220 + 20 * lv;
        const maxSpirits = 3 + lv * 2;
        // spawn từ maDeathQueue
        while (maDeathQueue.length > 0 && this.spirits.length < maxSpirits) {
            const p = maDeathQueue.shift()!;
            const tgt = g.nearestEnemy(p.x, p.y, 300);
            if (!tgt) continue;
            this.spirits.push({ x: p.x, y: p.y, tx: tgt.x, ty: tgt.y, t: 0, life: 1.2, fxT: 0 });
        }
        maDeathQueue.length = 0;
        // update spirits
        for (let i = this.spirits.length - 1; i >= 0; i--) {
            const s = this.spirits[i];
            s.t += dt;
            if (s.t >= s.life) { this.spirits.splice(i, 1); continue; }
            const p = s.t / s.life;
            const cx = s.x + (s.tx - s.x) * p;
            const cy = s.y + (s.ty - s.y) * p;
            // oán hồn fx
            s.fxT -= dt;
            if (s.fxT <= 0) {
                s.fxT = 0.16;
                if (!maSkillFx(g, 'skill_oan_hon', null, cx, cy, 30, 0.3, { loop: true, fps: 14 })) {
                    g.fx.particle(cx, cy, (Math.random() - 0.5) * 40, 30 + Math.random() * 20, 0.3, 2, this.col, 5);
                }
            }
            // hit enemies near path
            for (const e of g.enemiesInRadius(cx, cy, 20)) {
                if ((e.hitT['oh' + i] || 0) > g.time) continue;
                e.hitT['oh' + i] = g.time + 0.5;
                g.damageEnemy(e, dmg);
                g.fx.spr(SMOKE, e.x, e.y, 36, 0.2, { tint: this.col });
            }
        }
    }
    destroy() { this.spirits.length = 0; }
}

/** Huyết Nổ Ấn — đánh dấu quái, nổ dây chuyền */
class HuyetNoAn extends Skill {
    private col = MA_BLOOD;
    private marks: { e: Enemy; t: number; pulse: number }[] = [];
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        const lv = this.level;
        const markDur = 3 + 0.3 * lv;
        // đánh dấu
        if (this.timer <= 0) {
            const t = bossOrDensest(g, 400, 80);
            if (!t) { this.timer = 0.2; return; }
            this.timer = this.cd = (3.5 - 0.25 * (lv - 1)) * g.stats.cdMult;
            const n = 2 + lv;
            const list = g.enemiesInRadius(t.x, t.y, 100);
            let marked = 0;
            for (const e of list) {
                if (marked >= n) break;
                if (!e.alive) continue;
                this.marks.push({ e, t: g.time + markDur, pulse: 0.5 });
                maSkillFx(g, 'skill_huyet_no_an', RUNEBURST, e.x, e.y, 32, 0.35,
                    { spin: 90, loop: true, fps: 10 }, { tint: this.col });
                marked++;
            }
            Audio.play('rune', 0.5);
        }
        // kiểm tra nổ: quái mang dấu chết -> nổ dây chuyền
        const dmg = 22 + 8 * (lv - 1);
        const blastR = (55 + 5 * lv) * g.stats.areaMult;
        for (let i = this.marks.length - 1; i >= 0; i--) {
            const m = this.marks[i];
            if (m.t < g.time || !m.e.alive) {
                if (!m.e.alive) this.explode(g, m.e.x, m.e.y, dmg, blastR);
                this.marks.splice(i, 1);
            } else {
                // hiệu ứng dấu trên quái
                m.pulse -= dt;
                if (m.pulse <= 0) {
                    m.pulse = 0.55;
                    maSkillFx(g, 'skill_huyet_no_an', RUNEBURST, m.e.x, m.e.y + 8, 28, 0.65,
                        { spin: 60, loop: true, fps: 10 }, { tint: this.col });
                }
            }
        }
    }

    /** Luyện Công Trường: tượng đá không chết thật nên cho dấu nổ ngay khi hết nhịp chờ */
    previewKill(g: GameApi) {
        const lv = this.level;
        const dmg = 22 + 8 * (lv - 1);
        const blastR = (55 + 5 * lv) * g.stats.areaMult;
        for (let i = this.marks.length - 1; i >= 0; i--) {
            const m = this.marks[i];
            this.explode(g, m.e.x, m.e.y, dmg, blastR);
            this.marks.splice(i, 1);
        }
    }

    private explode(g: GameApi, x: number, y: number, dmg: number, blastR: number) {
        for (const e of g.enemiesInRadius(x, y, blastR)) g.damageEnemy(e, dmg);
        const hasBurst = maSkillFx(g, 'skill_huyet_bao', null, x, y, Math.round(blastR * 2), 0.3);
        if (!hasBurst) {
            g.fx.spr(CIRCLE, x, y, Math.round(blastR * 2), 0.3, { tint: this.col });
            g.fx.burst(x, y, this.col, 8, 180, 2.5, 0.4);
        }
        g.shake(1.5);
        Audio.play('impact', 0.5);
    }
    destroy() { this.marks.length = 0; }
}

/** Huyết Trận — vòng trận huyết, giữ chân quái + hồi máu cho Ma Tu bên trong */
class HuyetTran extends Skill {
    private col = hex('#aa2244');
    private inner = hex('#dd4466');
    private active = false;
    private cx = 0;
    private cy = 0;
    private dur = 0;
    private elapsed = 0;
    update(dt: number, g: GameApi) {
        const lv = this.level;
        if (this.active) {
            this.elapsed += dt;
            if (this.elapsed >= this.dur) { this.active = false; return; }
            const R = (90 + 8 * lv) * g.stats.areaMult;
            const dmg = 4 + 2 * lv;
            // root quái trong trận
            for (const e of g.enemiesInRadius(this.cx, this.cy, R)) {
                slowEnemy(e, 0.15, 0.3);
                if ((e.hitT['ht'] || 0) > g.time) continue;
                e.hitT['ht'] = g.time + 0.5;
                g.damageEnemy(e, dmg);
            }
            // hồi máu nếu Ma Tu trong trận
            const dx = g.px - this.cx, dy = g.py - this.cy;
            if (dx * dx + dy * dy < R * R) g.heal(0.8 + 0.3 * lv, true);
            // vòng trận fx: hình riêng đã tự nhấp nháy thì chỉ rắc thêm ít hạt
            const hasField = Sprites.has('skill_huyet_tran_0') || Sprites.has('skill_huyet_tran');
            if (!hasField || Math.random() < 0.15) {
                g.fx.particle(this.cx + (Math.random() - 0.5) * R * 2, this.cy + (Math.random() - 0.5) * R * 2,
                    0, 20, 0.5, 2, this.col, 4);
                if (Math.random() < 0.3) {
                    const a = Math.random() * TAU;
                    g.fx.particle(this.cx + Math.cos(a) * R, this.cy + Math.sin(a) * R,
                        -Math.sin(a) * 30, Math.cos(a) * 30, 0.4, 2, this.inner, 3);
                }
            }
            return;
        }
        this.timer -= dt;
        if (this.timer > 0) return;
        const t = bossOrDensest(g, 350, 90);
        if (!t) { this.timer = 0.2; return; }
        this.timer = this.cd = (10 - 0.6 * (lv - 1)) * g.stats.cdMult;
        this.cx = t.x; this.cy = t.y;
        this.dur = 4 + 0.5 * lv;
        this.elapsed = 0;
        this.active = true;
        const R = (90 + 8 * lv) * g.stats.areaMult;
        g.fx.ring(this.cx, this.cy, 10, R, this.col, 0.5, 4);
        const hasField = maSkillFx(g, 'skill_huyet_tran', null, this.cx, this.cy, Math.round(R * 2), this.dur,
            { loop: true, fps: 8, spin: -8, ground: true, fadeIn: 0.1 });
        if (!hasField) g.fx.spr(RUNES, this.cx, this.cy, Math.round(R * 2), 0.6, { tint: this.col, spin: -60 });
        Audio.play('rune', 0.6);
    }
}

/** Tà Ảnh — phân thân bóng tối lặp lại đánh cơ bản ở 60% sát thương */
class TaAnh extends Skill {
    private col = MA_DARK;
    private shadowX = 0;
    private shadowY = 0;
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        this.timer = this.cd = (1.6 - 0.1 * (lv - 1)) * g.stats.cdMult;
        const t = g.nearestEnemy(g.px, g.py, 400);
        if (!t) { this.timer = 0.1; return; }
        // shadow follows player with offset
        const off = 40;
        this.shadowX = g.px + (Math.random() - 0.5) * off;
        this.shadowY = g.py + (Math.random() - 0.5) * off;
        const sx = this.shadowX, sy = this.shadowY;
        const a = Math.atan2(t.y - sy, t.x - sx);
        const dmg = (8 + 3 * (lv - 1)) * 0.6;
        const n = 1 + (lv >= 4 ? 1 : 0);
        for (let i = 0; i < n; i++) {
            const aa = a + (i - (n - 1) / 2) * 0.2;
            g.spawnProjectile({ kind: 'ma_shadow', x: sx, y: sy, angle: aa, speed: 500, dmg, pierce: 0, life: 1.0, radius: 8 });
        }
        // shadow flash
        maSkillFx(g, 'skill_ta_anh', SMOKE, sx, sy, 48, 0.3,
            { loop: true, fps: 12 }, { tint: this.col });
        g.fx.particle(sx, sy, 0, 20, 0.3, 2, MA_ACCENT, 4);
    }
}

/** Ma Huyết Phún — hình nón phun máu + nguyền rủa */
class MaHuyetPhun extends Skill {
    private col = MA_BLOOD;
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const t = g.nearestEnemy(g.px, g.py, 300);
        if (!t) { this.timer = 0.15; return; }
        const lv = this.level;
        this.timer = this.cd = (3.0 - 0.2 * (lv - 1)) * g.stats.cdMult;
        const base = Math.atan2(t.y - g.py, t.x - g.px);
        const half = 0.55 + 0.05 * lv;
        const R = (130 + 10 * lv) * g.stats.areaMult;
        const dmg = 15 + 6 * (lv - 1);
        const curseDur = 3 + 0.3 * lv;
        const curseMul = 2 + 0.5 * lv;
        const cx = g.px, cy = g.py + 4;
        for (const e of g.enemiesInRadius(cx, cy, R)) {
            if (!e.alive) continue;
            const ang = Math.atan2(e.y - cy, e.x - cx);
            if (Math.abs(angDiff(ang, base)) > half) continue;
            g.damageEnemy(e, dmg, Math.cos(ang) * 80, Math.sin(ang) * 80);
            e.curseT = Math.max(e.curseT || 0, g.time + curseDur);
            e.curseMul = Math.max(e.curseMul || 0, curseMul);
        }
        // spray fx: hình nón mở từ người chơi ra, nên dời tâm hình nửa tầm về phía mục tiêu
        const fxX = cx + Math.cos(base) * R * 0.5;
        const fxY = cy + Math.sin(base) * R * 0.5;
        const hasCone = maSkillFx(g, 'skill_ma_huyet_phun', null, fxX, fxY, Math.round(R * 2), 0.35,
            { rot: base * 180 / Math.PI });
        if (!hasCone) g.fx.spr(CSLASH, cx, cy, Math.round(R * 2), 0.35, { rot: base * 180 / Math.PI, tint: this.col });
        for (let i = 0; i < 10; i++) {
            const a = base - half + 2 * half * Math.random();
            const r = R * (0.3 + Math.random() * 0.7);
            g.fx.particle(cx + Math.cos(a) * r, cy + Math.sin(a) * r,
                Math.cos(a) * 60, Math.sin(a) * 60, 0.4, 3, this.col, 5);
        }
        g.shake(1.5);
        Audio.play('slash');
    }
}

/** Ma Hóa — biến thân: AoE liên tục + tự gây sát thương, nổ khi kết thúc */
class MaHoa extends Skill {
    private col = MA_MAIN;
    private transforming = false;
    private elapsed = 0;
    private dur = 0;
    private pulseT = 0;
    update(dt: number, g: GameApi) {
        const lv = this.level;
        if (this.transforming) {
            this.elapsed += dt;
            if (this.elapsed >= this.dur) {
                this.transforming = false;
                // explosion on end
                const R = (120 + 10 * lv) * g.stats.areaMult;
                const dmg = 50 + 18 * (lv - 1);
                for (const e of g.enemiesInRadius(g.px, g.py, R)) {
                    const a = Math.atan2(e.y - g.py, e.x - g.px);
                    g.damageEnemy(e, dmg, Math.cos(a) * 300, Math.sin(a) * 300);
                }
                const hasBurst = maSkillFx(g, 'skill_huyet_bao', null, g.px, g.py, Math.round(R * 2.5), 0.5, { s1: 1.2 });
                g.fx.ring(g.px, g.py, 20, R, MA_ACCENT, 0.5, 6);
                if (!hasBurst) {
                    g.fx.spr(CIRCLE, g.px, g.py, Math.round(R * 2.5), 0.5, { tint: this.col, s1: 1.2 });
                    g.fx.burst(g.px, g.py, this.col, 20, 300, 3.5, 0.6);
                }
                g.shake(4);
                Audio.play('impact', 0.9);
                return;
            }
            // periodic AoE
            const aoeR = (70 + 6 * lv) * g.stats.areaMult;
            const aoeDmg = 6 + 3 * lv;
            const selfDmg = g.stats.maxHp * 0.015;
            g.selfDamage(selfDmg * dt);
            this.pulseT -= dt;
            if (this.pulseT <= 0) {
                this.pulseT = 0.5;
                maSkillFx(g, 'skill_ma_hoa', null, g.px, g.py, Math.round(aoeR * 2.1), 0.55,
                    { loop: true, fps: 10, ground: true, fadeIn: 0.12 });
            }
            if (Math.floor(this.elapsed * 4) !== Math.floor((this.elapsed - dt) * 4)) {
                for (const e of g.enemiesInRadius(g.px, g.py, aoeR)) {
                    g.damageEnemy(e, aoeDmg);
                }
                g.fx.ring(g.px, g.py, 5, aoeR, this.col, 0.3, 3);
            }
            // aura fx
            g.fx.particle(g.px + (Math.random() - 0.5) * aoeR * 1.5, g.py + (Math.random() - 0.5) * aoeR * 1.5,
                0, 30, 0.4, 2.5, this.col, 4);
            return;
        }
        this.timer -= dt;
        if (this.timer > 0) return;
        if (!g.nearestEnemy(g.px, g.py, 350)) { this.timer = 0.2; return; }
        this.timer = this.cd = (16 - 1 * (lv - 1)) * g.stats.cdMult;
        this.transforming = true;
        this.elapsed = 0;
        this.dur = 5 + 0.5 * lv;
        this.pulseT = 0;
        if (!maSkillFx(g, 'skill_ma_hoa', null, g.px, g.py, 180, 0.55,
            { loop: true, fps: 10, ground: true, fadeIn: 0.1 })) {
            g.fx.spr(RUNEBURST, g.px, g.py, 100, 0.5, { tint: this.col });
        }
        g.fx.burst(g.px, g.py, MA_ACCENT, 12, 200, 3, 0.4);
        Audio.play('magnet', 0.6);
    }
    destroy() { this.transforming = false; }
}

/** Hồn Đoạt — giật hồn mục tiêu mạnh nhất, sát thương theo sinh lực tối đa, hạ gục thì hồi máu */
class HonDoat extends Skill {
    private col = hex('#e0506a');
    private core = MA_ACCENT;
    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const lv = this.level;
        const e = bossFirst(g, 420 + 15 * lv);
        if (!e) { this.timer = 0.15; return; }
        this.timer = this.cd = (6.5 - 0.4 * (lv - 1)) * g.stats.cdMult;
        const lowHp = e.hp / e.maxHp < 0.35 + 0.01 * (lv - 1);
        let dmg = 26 + 9 * (lv - 1) + e.maxHp * (0.02 + 0.006 * (lv - 1));
        if (lowHp) dmg *= 1.8;
        const a = Math.atan2(e.y - g.py, e.x - g.px);
        // xích hồn giật từ người chơi sang mục tiêu; hồn tàn thì đòn nặng hơn
        g.fx.bolt([g.px, g.py + 6,
            (g.px + e.x) / 2 + (Math.random() - 0.5) * 50, (g.py + e.y) / 2 + (Math.random() - 0.5) * 50,
            e.x, e.y], this.col, 0.24, 3);
        g.fx.streak(g.px, g.py + 6, e.x, e.y, this.core, 0.18, 5);
        if (!maSkillFx(g, 'skill_hon_doat', null, e.x, e.y, 96 + lv * 8, 0.3, { rot: a * 180 / Math.PI })) {
            g.fx.spr(CSLASH, e.x, e.y, 96 + lv * 8, 0.22, { rot: a * 180 / Math.PI, tint: this.col });
        }
        maSkillFx(g, 'skill_oan_hon', null, e.x, e.y, 26, 0.35,
            { vx: (g.px - e.x) / 0.35, vy: (g.py - e.y) / 0.35, loop: true, fps: 12 });
        g.fx.ring(e.x, e.y, 8, 80 + lv * 6, this.col, 0.35, 4);
        g.fx.flash(e.x, e.y, 40 + lv * 4, this.core, 0.2);
        g.fx.burst(e.x, e.y, this.col, 12 + lv * 2, 240, 3, 0.5);
        g.shake(lowHp ? 4 : 2.5);
        Audio.play('slash');
        Audio.play('impact', 0.7);
        const wasAlive = e.alive;
        g.damageEnemy(e, dmg, 0, 0, e.boss ? 0.08 : e.elite ? 0.25 : 0);
        if (wasAlive && !e.alive) g.heal(4 + 2 * lv, true);
    }
}

export const SKILLS: SkillDef[] = [
    // --- Chủ động: Kiếm Tu ---
    {
        id: 'phi_kiem', name: 'Phi Kiếm', short: 'PK', kind: 'active', maxLevel: 6, color: '#7fc8ff', chars: KT,
        desc: ['Đánh thường. Phóng phi kiếm vào kẻ địch gần nhất.', '+Sát thương, hồi chiêu nhanh hơn.', '+1 phi kiếm.', 'Phi kiếm xuyên thêm 1 mục tiêu.', '+1 phi kiếm.', 'Xuyên thêm 1 mục tiêu, sát thương tăng mạnh.'],
        make: (d) => new PhiKiem(d),
    },
    {
        id: 'kiem_khi', name: 'Kiếm Khí Trảm', short: 'KK', kind: 'active', maxLevel: 6, color: '#dff4ff', chars: KT,
        desc: ['Chém một đường kiếm khí hình bán nguyệt, đẩy lùi kẻ địch.', '+Sát thương, +phạm vi.', '+Sát thương, hồi chiêu nhanh hơn.', 'Chém đồng thời 2 hướng.', '+Sát thương, +phạm vi.', 'Chém đồng thời 3 hướng.'],
        make: (d) => new KiemKhi(d),
    },
    {
        id: 'ho_the', name: 'Hộ Thể Kiếm Trận', short: 'HT', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: KT,
        desc: ['2 thanh kiếm bay vòng quanh thân, chém kẻ địch tiếp cận.', '+1 kiếm, +sát thương.', '+1 kiếm, quay nhanh hơn.', '+1 kiếm, +sát thương.', '+1 kiếm, +bán kính.', '+1 kiếm, sát thương tăng mạnh.'],
        make: (d) => new HoThe(d),
    },
    {
        id: 'van_kiem', name: 'Vạn Kiếm Quy Tông', short: 'VK', kind: 'active', maxLevel: 6, color: '#9fd8ff', chars: KT,
        desc: ['Triệu hồi 3 cự kiếm từ trời giáng xuống, nổ diện rộng.', '+1 cự kiếm, +sát thương.', '+1 cự kiếm, hồi chiêu nhanh hơn.', '+1 cự kiếm, +sát thương.', '+1 cự kiếm, +phạm vi nổ.', '+1 cự kiếm, sát thương tăng mạnh.'],
        make: (d) => new VanKiem(d),
    },
    {
        id: 'loi_kiem', name: 'Thiên Lôi Kiếm Quyết', short: 'LK', kind: 'active', maxLevel: 6, color: '#a8d8ff', chars: KT,
        desc: ['Dẫn thiên lôi vào kiếm, sét lan qua 3 kẻ địch.', '+1 lần lan, lan xa hơn, +sát thương.', '+1 lần lan, hồi chiêu nhanh hơn.', 'Thiên lôi giáng 2 đạo cùng lúc.', '+1 lần lan, +sát thương.', 'Thiên lôi giáng 3 đạo cùng lúc.'],
        make: (d) => new LoiKiem(d),
    },
    {
        id: 'kiem_vuc', name: 'Kiếm Vực', short: 'KV', kind: 'active', maxLevel: 6, color: '#7fc8ff', chars: KT,
        desc: ['Mở kiếm vực quanh thân: sát thương liên tục và làm chậm kẻ địch.', '+Phạm vi, +sát thương.', '+Phạm vi, làm chậm mạnh hơn.', '+Phạm vi, +sát thương.', '+Phạm vi, +sát thương.', 'Kiếm vực đại thành: sát thương tăng mạnh.'],
        make: (d) => new KiemVuc(d),
    },
    {
        id: 'kiem_ha', name: 'Kiếm Hà Liệt Diễm', short: 'KH', kind: 'active', maxLevel: 6, color: '#ff9a5a', chars: KT,
        desc: ['Phóng dải kiếm hoả thẳng về phía kẻ địch gần nhất, xuyên qua mọi thứ trên đường.', '+Sát thương, dải kiếm dài hơn.', 'Hồi chiêu nhanh hơn.', '+Sát thương, dải kiếm rộng hơn.', 'Hồi chiêu nhanh hơn, dải kiếm dài hơn.', 'Kiếm hà đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new KiemHa(d),
    },
    {
        id: 'huyet_kiem', name: 'Huyết Kiếm Ấn', short: 'HK', kind: 'active', maxLevel: 6, color: '#e0506a', chars: KT,
        desc: ['Đánh dấu kẻ địch gần nhất: liên tục chịu sát thương và hút máu về người chơi.', '+Sát thương, +hồi máu.', 'Hồi chiêu nhanh hơn.', '+Sát thương, +hồi máu.', 'Thời gian hút máu dài hơn.', 'Huyết kiếm đại thành: hồi máu tăng mạnh.'],
        make: (d) => new HuyetKiem(d),
    },
    {
        id: 'doan_hon', name: 'Đoạn Hồn Kiếm', short: 'DH', kind: 'active', maxLevel: 6, color: '#c9a0ff', chars: KT,
        desc: ['Sau 1,2 giây chém kẻ địch có sinh lực cao nhất trong tầm, gây sát thương lớn theo % sinh lực tối đa của nó cộng thêm một lượng cố định. Yêu Vương không chịu quá 18% sinh lực mỗi lần chém.', '+% sát thương.', '+tầm định vị.', '+% sát thương.', 'Hồi chiêu nhanh hơn.', 'Đoạn hồn đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new DoanHon(d),
    },
    {
        id: 'thoi_khong', name: 'Thời Không Đình Trệ', short: 'TK', kind: 'active', maxLevel: 6, color: '#8fd3ff', chars: KT,
        desc: ['Khi có từ 3 kẻ địch trở lên quanh người, đóng băng chúng trong thời gian ngắn. Yêu Vương không bị ảnh hưởng.', '+Phạm vi, đóng băng lâu hơn.', 'Hồi chiêu nhanh hơn.', '+Phạm vi, +sát thương.', 'Đóng băng lâu hơn.', 'Thời không đại thành: hồi chiêu nhanh hơn nhiều.'],
        make: (d) => new ThoiKhong(d),
    },
    {
        id: 'phan_kiem', name: 'Phân Kiếm Thuật', short: 'PH', kind: 'passive', maxLevel: 2, color: '#b8e2ff', chars: KT,
        desc: ['+1 phi kiếm / cự kiếm / kiếm hộ thể.', '+1 nữa.'],
        apply: (s, lv) => { s.projBonus += lv; },
    },

    // --- Chủ động: Phù Tu ---
    {
        id: 'hoa_phu', name: 'Hoả Phù', short: 'HP', kind: 'active', maxLevel: 6, color: '#ff8a4a', chars: PT,
        desc: ['Đánh thường tầm xa. Ném phù hoả vào kẻ địch gần nhất, nổ nhỏ, gây cháy và gắn 1 Phù Ấn.', '+Sát thương, +bán kính nổ, hồi chiêu nhanh hơn.', 'Ném thêm 1 lá phù vào mục tiêu khác.', '+Sát thương cháy, hồi chiêu nhanh hơn.', 'Ném thêm 1 lá phù.', 'Hoả phù đại thành: nổ lớn hơn, cháy lâu hơn, hồi chiêu nhanh hơn.'],
        make: (d) => new HoaPhu(d),
    },
    {
        id: 'bang_phong_phu', name: 'Hàn Băng Phù', short: 'BP', kind: 'active', maxLevel: 6, color: '#8fd3ff', chars: PT,
        desc: ['Hàn băng vỡ tại nơi đông kẻ địch, đóng băng quái thường, sát thương tăng theo Phù Ấn và xoá ấn.', '+Sát thương, +bán kính.', 'Hồi chiêu nhanh hơn.', '+Sát thương theo mỗi Phù Ấn.', '+Bán kính, đóng băng lâu hơn.', 'Hàn băng đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new HanBangPhu(d),
    },
    {
        id: 'bat_quai_phu_tran', name: 'Bát Quái Phù Trận', short: 'BQ', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: PT,
        desc: ['Mở trận bát quái bám theo thân: theo nhịp gây sát thương, gắn Phù Ấn và hồi máu cho bản thân; tan trận thì nổ tung.', '+Sát thương, +bán kính.', 'Hồi chiêu nhanh hơn, trận kéo dài lâu hơn.', '+Sát thương, +hồi máu.', '+Bán kính, làm chậm kẻ địch trong trận.', 'Bát quái đại thành: trận kéo dài lâu hơn, nổ tan mạnh hơn.'],
        make: (d) => new BatQuaiPhuTran(d),
    },
    {
        id: 'tho_phu_tran', name: 'Thổ Phù Trấn', short: 'TH', kind: 'active', maxLevel: 6, color: '#d8a05a', chars: PT,
        desc: ['Đặt bẫy phù dưới đất; quái bước vào hoặc hết 4 giây thì đất đá trồi lên, gây sát thương lớn và đẩy lùi.', '+Sát thương, +bán kính.', 'Hồi chiêu nhanh hơn.', '+Sát thương, +bán kính.', 'Bẫy gắn thêm Phù Ấn.', 'Thổ phù đại thành: đặt thêm 1 bẫy.'],
        make: (d) => new ThoPhuTran(d),
    },
    {
        id: 'moc_phu_hoi_xuan', name: 'Mộc Phù Hồi Xuân', short: 'DP', kind: 'active', maxLevel: 6, color: '#6fe39a', chars: PT,
        desc: ['Gieo độc hút sinh lực vào mục tiêu; mỗi nhịp độc gây sát thương và hồi máu cho bản thân, độc lan khi nạn nhân chết.', '+Sát thương, +hồi máu, +thời gian độc.', 'Hồi chiêu nhanh hơn.', 'Độc lan sang nhiều mục tiêu hơn.', '+Sát thương, +hồi máu.', 'Mộc phù đại thành: độc lan mạnh hơn, hút sinh lực mạnh hơn.'],
        make: (d) => new DocPhu(d),
    },
    {
        id: 'kim_quang_phu', name: 'Kim Quang Bạo Phù', short: 'KQ', kind: 'active', maxLevel: 6, color: '#ffe28a', chars: PT,
        desc: ['Kim quang nổ tại cụm quái, kích nổ Phù Ấn để tăng sát thương.', '+Sát thương, +bán kính.', 'Hồi chiêu nhanh hơn.', '+Sát thương theo mỗi Phù Ấn.', '+Bán kính, +sát thương.', 'Kim quang đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new KimQuangBaoPhu(d),
    },
    {
        id: 'van_phu_te_phat', name: 'Vạn Phù Tề Phát', short: 'VP', kind: 'active', maxLevel: 6, color: '#ffd76a', chars: PT,
        desc: ['Phóng một làn phù hình quạt, mỗi lá nổ nhỏ và gắn Phù Ấn.', '+Sát thương, +phạm vi nổ.', 'Thêm 1 lá phù.', 'Hồi chiêu nhanh hơn, +sát thương.', 'Thêm 1 lá phù, +tầm phóng.', 'Vạn phù đại thành: thêm 2 lá, sát thương tăng mạnh.'],
        make: (d) => new VanPhuTePhat(d),
    },
    {
        id: 'thai_hu_phu', name: 'Thái Hư Phù', short: 'HH', kind: 'active', maxLevel: 6, color: '#c8a0f0', chars: PT,
        desc: ['Mở vòng xoáy thái hư, hút kẻ địch vào tâm và gây sát thương theo nhịp; kết thúc nổ tan và gắn Phù Ấn.', '+Bán kính, +sát thương.', 'Hồi chiêu nhanh hơn, hút mạnh hơn.', 'Vòng xoáy kéo dài lâu hơn.', '+Bán kính, +sát thương.', 'Thái hư đại thành: nổ tan mạnh hơn nhiều khi kết thúc.'],
        make: (d) => new ThaiHuPhu(d),
    },
    {
        id: 'bao_phu', name: 'Bạo Phù', short: 'BA', kind: 'active', maxLevel: 6, color: '#ff6a5a', chars: PT,
        desc: ['Gắn 2 Phù Ấn lên kẻ địch, sau 1,2 giây nổ lan; ấn càng nhiều nổ càng mạnh.', '+Sát thương, +bán kính nổ.', 'Hồi chiêu nhanh hơn.', '+Sát thương, +bán kính nổ.', 'Nếu mục tiêu chết trước, phù nổ sớm và mạnh hơn.', 'Bạo phù đại thành: sát thương tăng mạnh, hồi chiêu nhanh hơn.'],
        make: (d) => new BaoPhu(d),
    },
    {
        id: 'diet_vuong_phu', name: 'Diệt Vương Phù', short: 'DV', kind: 'active', maxLevel: 6, color: '#ff7a3a', chars: PT,
        desc: ['Dồn linh lực vào một lá phù truy mệnh, phóng thẳng vào mục tiêu ưu tiên Yêu Vương, gây sát thương đơn mục tiêu rất mạnh theo sinh lực mục tiêu.', 'Sát thương tăng, gắn thêm Phù Ấn.', 'Hồi chiêu nhanh hơn, sát thương tăng.', 'Sát thương theo sinh lực mục tiêu tăng.', 'Hồi chiêu nhanh hơn, sát thương tăng.', 'Diệt vương đại thành: một lá phù bóc tối đa 5% sinh lực Yêu Vương.'],
        make: (d) => new DietVuongPhu(d),
    },
    {
        id: 'ngu_hanh_tuong_sinh', name: 'Ngũ Hành Tương Sinh', short: 'NH', kind: 'passive', maxLevel: 5, color: '#8affc8', chars: PT,
        desc: ['+7% phạm vi chiêu thức, +5% sát thương, +0.35 hồi máu mỗi giây.', '+7% phạm vi, +5% sát thương, +0.35 hồi máu.', '+7% phạm vi, +5% sát thương, +0.35 hồi máu.', '+7% phạm vi, +5% sát thương, +0.35 hồi máu.', '+7% phạm vi, +5% sát thương, +0.35 hồi máu.'],
        apply: (s, lv) => { s.areaMult *= 1 + 0.07 * lv; s.dmgMult *= 1 + 0.05 * lv; s.regen += 0.35 * lv; },
    },

    // --- Chủ động: Ma Tu ---
    {
        id: 'huyet_trao', name: 'Huyết Trảo', short: 'HT', kind: 'active', maxLevel: 6, color: '#cc3355', chars: MT,
        desc: ['Quạt móng vuốt cận chiến tầm rộng, mỗi lần trúng hồi máu.', '+Sát thương, hồi máu.', '+Sát thương, +tầm đánh.', '+Sát thương, hồi chiêu nhanh hơn.', 'Chém đồng thời 2 hướng.', '+Sát thương, hồi máu tăng mạnh.'],
        make: (d) => new HuyetTrao(d),
    },
    {
        id: 'ma_viem', name: 'Ma Viêm', short: 'MV', kind: 'active', maxLevel: 6, color: '#b050e0', chars: MT,
        desc: ['Phóng cầu lửa tà khí, tạo vùng lửa nguyền gây sát thương liên tục.', '+Sát thương, vùng lửa rộng hơn.', '+1 cầu lửa.', '+Sát thương, vùng lửa lâu hơn.', '+1 cầu lửa.', 'Sát thương tăng mạnh, vùng lửa rộng.'],
        make: (d) => new MaViem(d),
    },
    {
        id: 'huyet_bao', name: 'Huyết Bạo', short: 'HB', kind: 'active', maxLevel: 6, color: '#cc3355', chars: MT,
        desc: ['Hiến 10% sinh lực, nổ AoE quanh thân.', '+Sát thương, +phạm vi.', '+Sát thương, hồi chiêu nhanh hơn.', '+Phạm vi lớn, sát thương mạnh.', '+Sát thương, hồi chiêu nhanh hơn.', 'Sát thương cực mạnh, phạm vi rộng.'],
        make: (d) => new HuyetBao(d),
    },
    {
        id: 'oan_hon', name: 'Oán Hồn', short: 'OH', kind: 'active', maxLevel: 6, color: '#e0a0ff', chars: MT,
        desc: ['Quái chết sinh oán hồn tấn công kẻ địch khác.', '+Sát thương, +số oán hồn.', '+Sát thương, oán hồn nhanh hơn.', '+Số oán hồn tối đa.', '+Sát thương, oán hồn xa hơn.', 'Oán hồn mạnh, số lượng lớn.'],
        make: (d) => new OanHon(d),
    },
    {
        id: 'huyet_no_an', name: 'Huyết Nổ Ấn', short: 'HN', kind: 'active', maxLevel: 6, color: '#cc3355', chars: MT,
        desc: ['Đánh dấu kẻ địch, chết thì nổ dây chuyền.', '+Sát thương nổ, +số dấu.', '+Phạm vi nổ, hồi chiêu nhanh hơn.', '+Sát thương, +số dấu.', '+Phạm vi nổ rộng.', 'Sát thương nổ cực mạnh, dấu nhiều.'],
        make: (d) => new HuyetNoAn(d),
    },
    {
        id: 'huyet_tran', name: 'Huyết Trận', short: 'HX', kind: 'active', maxLevel: 6, color: '#aa2244', chars: MT,
        desc: ['Đặt vòng trận huyết, giữ chân quái và hồi máu cho Ma Tu bên trong.', '+Phạm vi, +sát thương.', '+Hồi máu, trận lâu hơn.', '+Phạm vi, sát thương mạnh hơn.', '+Hồi máu, hồi chiêu nhanh hơn.', 'Trận rộng, sát thương mạnh, hồi máu nhiều.'],
        make: (d) => new HuyetTran(d),
    },
    {
        id: 'ta_anh', name: 'Tà Ảnh', short: 'TA', kind: 'active', maxLevel: 6, color: '#3a1050', chars: MT,
        desc: ['Phân thân bóng tối lặp đánh cơ bản ở 60% sát thương.', '+Sát thương, bắn nhanh hơn.', '+Sát thương phân thân.', '+1 đạn phân thân.', '+Sát thương, bắn nhanh hơn.', 'Phân thân mạnh, bắn rất nhanh.'],
        make: (d) => new TaAnh(d),
    },
    {
        id: 'ma_huyet_phun', name: 'Ma Huyết Phún', short: 'MP', kind: 'active', maxLevel: 6, color: '#cc3355', chars: MT,
        desc: ['Phun máu hình nón, nguyền rủa kẻ địch trúng chiêu.', '+Sát thương, +phạm vi.', '+Sát thương, nguyền lâu hơn.', '+Phạm vi, hồi chiêu nhanh hơn.', '+Sát thương, nguyền mạnh hơn.', 'Sát thương cực mạnh, nguyền lây lan.'],
        make: (d) => new MaHuyetPhun(d),
    },
    {
        id: 'ma_hoa', name: 'Ma Hóa', short: 'MH', kind: 'active', maxLevel: 6, color: '#9a40c0', chars: MT,
        desc: ['Biến thân ma: AoE liên tục quanh người, hiến sinh lực, nổ khi kết thúc.', '+AoE sát thương, biến thân lâu hơn.', '+Sát thương nổ, +phạm vi.', '+AoE mạnh, biến thân lâu hơn.', '+Sát thương nổ, hồi chiêu nhanh hơn.', 'AoE cực mạnh, nổ hủy diệt.'],
        make: (d) => new MaHoa(d),
    },
    {
        id: 'hon_doat', name: 'Hồn Đoạt', short: 'HĐ', kind: 'active', maxLevel: 6, color: '#e0506a', chars: MT,
        desc: ['Giật hồn mục tiêu mạnh nhất, sát thương lớn theo sinh lực tối đa; hạ gục thì hồi máu.', '+Sát thương, hồi máu nhiều hơn.', 'Hồi chiêu nhanh hơn, +tầm.', '+Sát thương, ngưỡng hồn tàn tăng.', '+Sát thương, hồi chiêu nhanh hơn.', 'Sát thương cực mạnh, hồi máu nhiều, ngưỡng hồn tàn cao.'],
        make: (d) => new HonDoat(d),
    },
    // --- Bị động: Ma Tu ---
    {
        id: 'ma_y', name: 'Ma Ý Thông Huyền', short: 'MY', kind: 'passive', maxLevel: 5, color: '#9a40c0', chars: MT,
        desc: ['+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.'],
        apply: (s, lv) => { s.dmgMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'no_ma', name: 'Nộ Ma', short: 'NM', kind: 'passive', maxLevel: 5, color: '#cc3355', chars: MT,
        desc: ['+0.5 hồi máu mỗi giây, +3% bạo kích.', '+0.5 hồi máu, +3% bạo kích.', '+0.5 hồi máu, +3% bạo kích.', '+0.5 hồi máu, +3% bạo kích.', '+0.5 hồi máu, +3% bạo kích.'],
        apply: (s, lv) => { s.regen += 0.5 * lv; s.crit += 0.03 * lv; },
    },

    // --- Bị động: dùng chung ---
    {
        id: 'kim_cang', name: 'Kim Cang Bất Hoại Thể', short: 'KC', kind: 'passive', maxLevel: 5, color: '#e0b050',
        desc: ['+15% sinh lực tối đa, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.', '+15% sinh lực, +1 phòng ngự.'],
        apply: (s, lv) => { s.maxHp *= 1 + 0.15 * lv; s.armor += lv; },
    },
    {
        id: 'truy_phong', name: 'Truy Phong Bộ', short: 'TP', kind: 'passive', maxLevel: 5, color: '#8affc8',
        desc: ['+8% tốc độ di chuyển.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.'],
        apply: (s, lv) => { s.speed *= 1 + 0.08 * lv; },
    },
    {
        id: 'kiem_y', name: 'Kiếm Ý Thông Huyền', short: 'KY', kind: 'passive', maxLevel: 5, color: '#ff8a6a', chars: KT,
        desc: ['+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.'],
        apply: (s, lv) => { s.dmgMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'phu_y', name: 'Phù Ý Thông Huyền', short: 'PY', kind: 'passive', maxLevel: 5, color: '#ffcf6a', chars: PT,
        desc: ['+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.', '+10% sát thương.'],
        apply: (s, lv) => { s.dmgMult *= 1 + 0.1 * lv; },
    },
    {
        id: 'ngo_tinh', name: 'Ngộ Tính', short: 'NT', kind: 'passive', maxLevel: 5, color: '#c9a0ff',
        desc: ['+12% tu vi nhận được.', '+12% tu vi.', '+12% tu vi.', '+12% tu vi.', '+12% tu vi.'],
        apply: (s, lv) => { s.xpMult *= 1 + 0.12 * lv; },
    },
    {
        id: 'thanh_moc', name: 'Thanh Mộc Quyết', short: 'TM', kind: 'passive', maxLevel: 5, color: '#6fe39a',
        desc: ['Hồi 0.5 sinh lực mỗi giây.', '+0.5 hồi máu/giây.', '+0.5 hồi máu/giây.', '+0.5 hồi máu/giây.', '+0.5 hồi máu/giây.'],
        apply: (s, lv) => { s.regen += 0.5 * lv; },
    },
    {
        id: 'than_thuc', name: 'Thần Thức', short: 'TT', kind: 'passive', maxLevel: 5, color: '#9fd8ff',
        desc: ['+25% bán kính thu linh thạch.', '+25% bán kính.', '+25% bán kính.', '+25% bán kính.', '+25% bán kính.'],
        apply: (s, lv) => { s.pickup *= 1 + 0.25 * lv; },
    },
    {
        id: 'tinh_tam', name: 'Tĩnh Tâm Quyết', short: 'TQ', kind: 'passive', maxLevel: 5, color: '#a0e8ff',
        desc: ['-7% thời gian hồi chiêu.', '-7% hồi chiêu.', '-7% hồi chiêu.', '-7% hồi chiêu.', '-7% hồi chiêu.'],
        apply: (s, lv) => { s.cdMult *= 1 - 0.07 * lv; },
    },
    {
        id: 'phap_tuong', name: 'Pháp Tướng Thiên Địa', short: 'PT', kind: 'passive', maxLevel: 5, color: '#ffcf4a',
        // ponytail: passive nhân chung mọi chiêu, nên để nhỏ (4%/cấp) để nâng cấp phạm vi của từng chiêu vẫn đáng chọn
        desc: ['+4% phạm vi chiêu thức.', '+4% phạm vi.', '+4% phạm vi.', '+4% phạm vi.', '+4% phạm vi.'],
        apply: (s, lv) => { s.areaMult *= 1 + 0.04 * lv; },
    },
    {
        id: 'thien_nhan', name: 'Thiên Nhãn', short: 'TN', kind: 'passive', maxLevel: 5, color: '#ffe066',
        desc: ['+6% tỉ lệ bạo kích (x2 sát thương).', '+6% bạo kích.', '+6% bạo kích.', '+6% bạo kích.', '+6% bạo kích.'],
        apply: (s, lv) => { s.crit += 0.06 * lv; },
    },
];

export function getSkillDef(id: string): SkillDef | null {
    for (const s of SKILLS) if (s.id === id) return s;
    return null;
}
