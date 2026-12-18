import { ATLAS_FRAMES, ATLAS_DOUBLE } from '../data/AtlasData';

/**
 * Sinh thế giới vô hạn theo toạ độ ô 64px (16px gốc x4) — hoàn toàn xác định theo (seed, toạ độ).
 * Mỗi ván gọi setWorldSeed() với số ngẫu nhiên -> rừng, sông, núi, sa mạc, di tích ở chỗ khác nhau.
 *
 * Biome (vùng lớn ~3000px, viền răng cưa tự nhiên):
 *   0 Thanh Lâm  : cỏ xanh, rừng trúc / anh đào / cây xanh / phong đỏ, bãi hoa
 *   1 Sa Mạc     : cát, cọ, bụi khô, xương thú, tảng đá nâu, ốc đảo
 *   2 Thạch Sơn  : đất đá, tảng đá xám lớn, cụm thông, cây khô
 *   3 Tuyết Sơn  : tuyết, thông phủ tuyết, đá phủ tuyết, hồ băng (đi qua được)
 * Sông suối uốn lượn cắt qua Thanh Lâm / Thạch Sơn / Tuyết Sơn (có chỗ cạn để lội qua), hồ nước rải rác.
 * Chỗ xuất phát luôn là Thanh Lâm, không có nước.
 */

const TILE = 64;
export const BIOME_FOREST = 0, BIOME_DESERT = 1, BIOME_ROCKY = 2, BIOME_SNOW = 3;
export const BIOME_NAMES = ['Thanh Lâm', 'Sa Mạc', 'Thạch Sơn', 'Tuyết Sơn'];

let SX = 0, SY = 0;

/** đổi hạt giống thế giới (gọi mỗi ván mới) */
export function setWorldSeed(seed: number) {
    const s = Math.floor(seed) | 0;
    SX = (Math.imul(s, 2654435761) >> 12) % 200000;
    SY = (Math.imul(s ^ 0x5bd1e995, 1597334677) >> 12) % 200000;
    waterCache.clear();
    rawCache.clear();
}

export function hash2(x: number, y: number): number {
    let h = (Math.imul(x + SX, 374761393) + Math.imul(y + SY, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
}

/** nhiễu giá trị mượt (0..1) */
function vnoise(x: number, y: number): number {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash2(x0, y0), b = hash2(x0 + 1, y0), c = hash2(x0, y0 + 1), d = hash2(x0 + 1, y0 + 1);
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function smooth(e0: number, e1: number, v: number): number {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
}

// =====================================================================
// Biome
// =====================================================================
export function biomeAt(ix: number, iy: number): number {
    const S = 1 / 45;
    // viền biome răng cưa: lệch toạ độ lấy mẫu một chút theo từng ô
    const jx = ix + (hash2(ix * 5 + 1, iy * 3 - 2) - 0.5) * 2;
    const jy = iy + (hash2(ix * 3 - 7, iy * 5 + 4) - 0.5) * 2;
    let t = vnoise(jx * S + 300, jy * S - 200) * 0.7 + vnoise(jx * S * 2.3 - 50, jy * S * 2.3 + 80) * 0.3; // "khí hậu"
    let m = vnoise(jx * S - 900, jy * S + 450) * 0.7 + vnoise(jx * S * 2.1 + 70, jy * S * 2.1 - 30) * 0.3; // "địa thế"
    // quanh chỗ xuất phát luôn là Thanh Lâm
    const d = Math.sqrt(ix * ix + iy * iy);
    const f = smooth(16, 36, d);
    t = 0.5 + (t - 0.5) * f;
    m = 0.5 + (m - 0.5) * f;
    if (t > 0.63) return BIOME_DESERT;
    if (t < 0.37) return BIOME_SNOW;
    if (m > 0.62) return BIOME_ROCKY;
    return BIOME_FOREST;
}

// =====================================================================
// Sông suối / hồ
// =====================================================================
const waterCache = new Map<number, number>();
function wkey(ix: number, iy: number) { return (ix + 32768) * 65536 + (iy + 32768); }

/** nước "thô" theo nhiễu (chưa làm sạch) */
function rawWater(ix: number, iy: number): boolean {
    if (Math.abs(ix) < 8 && Math.abs(iy) < 7) return false; // chỗ xuất phát
    if (nearLandmark(ix * TILE + TILE / 2, iy * TILE + TILE / 2, 360)) return false;
    const b = biomeAt(ix, iy);
    // hồ / ốc đảo
    const lake = vnoise(ix / 9 - 400, iy / 9 + 123);
    if (lake > (b === BIOME_DESERT ? 0.85 : 0.83)) return true;
    if (b === BIOME_DESERT) return false; // sa mạc không có sông
    // sông: đường đồng mức của nhiễu -> dải uốn lượn dài
    const r = vnoise(ix / 22 + 700, iy / 22 - 300) * 0.72 + vnoise(ix / 8 - 90, iy / 8 + 40) * 0.28;
    if (Math.abs(r - 0.5) > 0.045) return false;
    // chỗ cạn lội qua được
    return vnoise(ix / 3 + 11, iy / 3 - 7) < 0.74;
}

const rawCache = new Map<number, boolean>();
function raw(ix: number, iy: number): boolean {
    const k = wkey(ix, iy);
    let v = rawCache.get(k);
    if (v === undefined) {
        if (rawCache.size > 250000) rawCache.clear();
        v = rawWater(ix, iy);
        rawCache.set(k, v);
    }
    return v;
}

/**
 * Nước sau khi làm sạch: ô chỉ là nước nếu thuộc ít nhất một khối 2x2 toàn nước
 * (bỏ dải nước mảnh 1 ô / nối chéo — không có ô ghép bờ phù hợp).
 */
function isWater(ix: number, iy: number): boolean {
    const k = wkey(ix, iy);
    let v = waterCache.get(k);
    if (v === undefined) {
        if (waterCache.size > 250000) waterCache.clear();
        v = 0;
        if (raw(ix, iy)) {
            const n = raw(ix, iy + 1), s = raw(ix, iy - 1), e = raw(ix + 1, iy), w = raw(ix - 1, iy);
            if ((n && e && raw(ix + 1, iy + 1)) || (n && w && raw(ix - 1, iy + 1))
                || (s && e && raw(ix + 1, iy - 1)) || (s && w && raw(ix - 1, iy - 1))) v = 1;
        }
        waterCache.set(k, v);
    }
    return v === 1;
}

/** loại nước theo biome: wg bờ cỏ, ws bờ cát, wi hồ băng */
function waterKind(ix: number, iy: number): string {
    const b = biomeAt(ix, iy);
    return b === BIOME_DESERT ? 'ws' : b === BIOME_SNOW ? 'wi' : 'wg';
}

/** tên sprite ô nước (ghép bờ theo 8 ô xung quanh), null nếu là đất. Trục y hướng LÊN: "bắc" = iy + 1 */
export function waterTile(ix: number, iy: number): string | null {
    if (!isWater(ix, iy)) return null;
    const n = isWater(ix, iy + 1), s = isWater(ix, iy - 1), e = isWater(ix + 1, iy), w = isWater(ix - 1, iy);
    let code: string;
    if (!n && !w) code = 'tl';
    else if (!n && !e) code = 'tr';
    else if (!s && !w) code = 'bl';
    else if (!s && !e) code = 'br';
    else if (!n) code = 't';
    else if (!s) code = 'b';
    else if (!w) code = 'l';
    else if (!e) code = 'r';
    else if (!isWater(ix - 1, iy + 1)) code = 'itl';
    else if (!isWater(ix + 1, iy + 1)) code = 'itr';
    else if (!isWater(ix - 1, iy - 1)) code = 'ibl';
    else if (!isWater(ix + 1, iy - 1)) code = 'ibr';
    else code = 'c';
    return 'water_' + waterKind(ix, iy) + '_' + code;
}

const BANK = 20; // dải bờ (cỏ / cát) trong ô nước vẫn đứng được

/** điểm (x, y) có nằm trong nước sâu không (hồ băng thì đi được) */
export function inDeepWater(x: number, y: number): boolean {
    const ix = Math.floor(x / TILE), iy = Math.floor(y / TILE);
    if (!isWater(ix, iy)) return false;
    if (biomeAt(ix, iy) === BIOME_SNOW) return false;
    const lx = x - ix * TILE, ly = y - iy * TILE;
    if (!isWater(ix, iy + 1) && ly > TILE - BANK) return false;
    if (!isWater(ix, iy - 1) && ly < BANK) return false;
    if (!isWater(ix - 1, iy) && lx < BANK) return false;
    if (!isWater(ix + 1, iy) && lx > TILE - BANK) return false;
    return true;
}

// =====================================================================
// Nền
// =====================================================================
const GROUND_DETAIL = ['ground_f1', 'ground_f2', 'ground_f3', 'ground_2'];
export const DETAIL = ['detail_0', 'detail_1', 'detail_2', 'detail_3', 'detail_4', 'detail_6', 'detail_7'];
const GROUND_BASE = ['ground_0', 'sand_0', 'earth_0', 'snow_0'];
const GROUND_VAR = ['', 'sand_', 'earth_', 'snow_'];

/** sprite nền của ô đất (không phải nước) */
export function groundTile(ix: number, iy: number, b: number): string {
    const h = hash2(ix, iy);
    if (b === BIOME_FOREST) {
        const meadow = meadowAt(ix, iy);
        return h < 0.05 + 0.25 * meadow ? GROUND_DETAIL[Math.floor(hash2(iy, ix) * 4)] : 'ground_0';
    }
    return h < 0.16 ? GROUND_VAR[b] + (1 + Math.floor(hash2(iy, ix) * 4)) : GROUND_BASE[b];
}

export function meadowAt(ix: number, iy: number): number {
    return smooth(0.5, 0.78, vnoise(ix / 5 + 100, iy / 5));
}

// =====================================================================
// Cây cối, đá, di tích
// =====================================================================
const DECOR_OPEN = ['decor_bush1', 'decor_bush2', 'decor_flower', 'decor_lotus', 'decor_column', 'decor_bush1'];
const DECOR_BAMBOO = ['decor_bamboo', 'decor_bamboo', 'decor_bamboo', 'decor_bush2', 'decor_bush1'];
const DECOR_GREEN = ['decor_tree2', 'decor_tree2', 'decor_tree2', 'decor_stump', 'decor_bush1', 'decor_bush2', 'decor_column'];
const DECOR_CHERRY = ['decor_tree1', 'decor_tree1', 'decor_plant', 'decor_flower', 'decor_lotus'];
const DECOR_AUTUMN = ['decor_autumn', 'decor_autumn', 'decor_tree2', 'decor_bush2', 'decor_stump'];
// decor_brock, decor_brock_s, decor_grock, decor_pebble_b, decor_pebble_g trong atlas chỉ là nửa tảng đá, bị cắt thẳng một cạnh:
// tạm dùng đá còn nguyên tới khi có hình mới
const DECOR_DESERT = ['decor_palm', 'decor_palm', 'decor_tumble', 'decor_drybush', 'decor_drybig', 'decor_bone1', 'decor_bone2',
    'decor_bone3', 'decor_grock_m', 'decor_grock_s', 'decor_bone2', 'decor_drybush'];
const DECOR_ROCKY = ['decor_grock_m', 'decor_grock_m', 'decor_grock_m', 'decor_grock_s', 'decor_pines', 'decor_pine', 'decor_dead',
    'decor_grock_s', 'decor_column', 'decor_grock_s'];
const DECOR_SNOW = ['decor_snowpine', 'decor_snowpine', 'decor_snowpine2', 'decor_snowtree', 'decor_snowrock', 'decor_grock_s'];

const LANDMARK_CELL = 1100;
// [sprite, dx, dy, kích thước]; dy là chân vật
const LANDMARKS: [string, number, number, number][][] = [
    // sơn môn: cổng torii, hai tượng canh, cờ phướn
    [['decor_tree1', -260, 150, 192], ['decor_tree1', 260, 150, 192], ['poi_torii', 0, 40, 204],
     ['poi_banner_r', -150, 10, 96], ['poi_banner_g', 150, 10, 96], ['poi_guard', -190, -90, 150], ['poi_guard', 190, -90, 150]],
    // phế tích: cổng đá, cột đá đổ, tượng cóc phủ rêu
    [['poi_pillar', -170, 60, 126], ['poi_pillar', 170, 60, 126], ['poi_arch', 0, 40, 184], ['poi_frog', -120, -80, 136],
     ['poi_pillar', 150, -110, 126], ['decor_bamboo', -240, 0, 192], ['decor_bamboo', -270, -40, 192]],
    // Phật đài: tượng Phật cầm linh châu, cột đá, cờ
    [['decor_plant', -250, 90, 128], ['decor_plant', 250, 90, 128], ['poi_banner_p', -110, 60, 96], ['poi_banner_r', 110, 60, 96],
     ['poi_sbuddha', 0, 20, 150], ['poi_buddha', -170, -70, 120], ['poi_buddha', 170, -70, 120]],
];

function landmarkAt(gx: number, gy: number): { x: number; y: number; type: number } | null {
    if (gx === 0 && gy === 0) return null; // chỗ xuất phát để trống
    const h = hash2(gx * 31 + 7, gy * 17 - 3);
    if (h > 0.55) return null;
    const cs = LANDMARK_CELL;
    return {
        x: gx * cs + cs * (0.3 + 0.4 * hash2(gx, gy + 5)),
        y: gy * cs + cs * (0.3 + 0.4 * hash2(gx + 9, gy)),
        type: Math.floor(h / 0.55 * LANDMARKS.length) % LANDMARKS.length,
    };
}

interface DecorPlace { kind: string; x: number; y: number; size: number; }

/** ô có di tích thì để trống cây cối / nước quanh đó */
function nearLandmark(x: number, y: number, r = 300): boolean {
    const lm = landmarkAt(Math.floor(x / LANDMARK_CELL), Math.floor(y / LANDMARK_CELL));
    if (!lm) return false;
    const dx = x - lm.x, dy = y - lm.y;
    return dx * dx + dy * dy < r * r;
}

function decorSize(kind: string): number {
    const f = ATLAS_FRAMES[kind];
    if (!f) return 64;
    // khung đã vẽ lại thì số pixel gấp đôi, hiển thị ×2 để giữ nguyên cỡ trên màn hình
    return f[2] * (ATLAS_DOUBLE[kind] ? 2 : 4);
}

/**
 * Danh sách cây cối + đá + di tích trong vùng ô [ix0..ix1] x [iy0..iy1], xếp từ trên xuống
 * (vật ở thấp vẽ sau, đè lên vật ở cao). Hoàn toàn xác định theo toạ độ + seed.
 */
export function collectDecor(ix0: number, ix1: number, iy0: number, iy1: number, px: number, py: number): DecorPlace[] {
    const ts = TILE;
    const out: DecorPlace[] = [];
    for (let iy = iy1; iy >= iy0; iy--) {
        for (let ix = ix0; ix <= ix1; ix++) {
            if (nearLandmark(ix * ts, iy * ts)) continue;
            const forest = smooth(0.45, 0.8, vnoise(ix / 7 - 40, iy / 7 + 13));
            const b = biomeAt(ix, iy);
            const dens = b === BIOME_DESERT ? 0.02 + 0.07 * forest
                : b === BIOME_ROCKY ? 0.03 + 0.17 * forest
                : b === BIOME_SNOW ? 0.02 + 0.18 * forest
                : 0.015 + 0.22 * forest;
            const hd = hash2(ix * 7 + 3, iy * 13 - 5);
            if (hd >= dens) continue;
            if (isWater(ix, iy)) continue;
            let pool: string[];
            if (b === BIOME_DESERT) pool = DECOR_DESERT;
            else if (b === BIOME_ROCKY) pool = DECOR_ROCKY;
            else if (b === BIOME_SNOW) pool = DECOR_SNOW;
            else {
                const sub = vnoise(ix / 16 + 50, iy / 16 - 20);
                pool = forest < 0.25 ? DECOR_OPEN : sub < 0.36 ? DECOR_BAMBOO : sub < 0.55 ? DECOR_GREEN : sub < 0.68 ? DECOR_AUTUMN : DECOR_CHERRY;
            }
            const kind = pool[Math.floor(hash2(ix + 13, iy * 3) * pool.length)];
            const size = decorSize(kind);
            const x = ix * ts + 10 + hash2(ix, iy + 9) * (ts - 20);
            const foot = iy * ts + 10 + hash2(ix + 4, iy) * (ts - 20);
            // gốc cây / chân đá không được nằm dưới nước
            if (isWater(Math.floor(x / ts), Math.floor(foot / ts))) continue;
            out.push({ kind, size, x, y: foot + size * 0.4 });
        }
    }
    const LS = LANDMARK_CELL;
    const lcx = Math.floor(px / LS), lcy = Math.floor(py / LS);
    for (let gy = lcy + 1; gy >= lcy - 1; gy--) {
        for (let gx = lcx - 1; gx <= lcx + 1; gx++) {
            const lm = landmarkAt(gx, gy);
            if (!lm) continue;
            for (const p of LANDMARKS[lm.type]) out.push({ kind: p[0], x: lm.x + p[1], y: lm.y + p[2] + p[3] * 0.4, size: p[3] });
        }
    }
    // di tích nối sau cây nên phải xếp lại theo chân vật: chân càng cao vẽ càng trước, bị vật ở thấp đè lên
    out.sort((a, b) => (b.y - b.size * 0.4) - (a.y - a.size * 0.4));
    return out;
}
