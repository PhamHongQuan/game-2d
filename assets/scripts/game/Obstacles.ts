import { ATLAS_FRAMES, ATLAS_SOLID, ATLAS_DOUBLE } from '../data/AtlasData';

/**
 * Vùng va chạm của từng loại vật cản, tính theo PIXEL GỐC trong ô vuông của sprite (gốc toạ độ góc trên-trái):
 * mỗi phần tử là 1 "viên thuốc" đứng [x tâm, y trên, y dưới, bán kính]. Đo từ ảnh thật trong atlas.
 * Chỉ GỐC / CHÂN vật mới chặn; phần trên (tán cây, đầu tượng) được vẽ đè lên nhân vật khi đi ra phía sau.
 * Vật không có trong bảng (bụi cỏ, hoa) thì đi xuyên qua được.
 */
const HAND: { [kind: string]: number[][] } = {
    decor_tree1: [[24, 38, 44, 6]], // gốc cây anh đào
    decor_tree2: [[24, 38, 44, 6]],
    decor_bamboo: [[24, 38, 44, 4]], // gốc trúc
    decor_stump: [[16, 25, 29, 4]], // gốc cây nhỏ
    decor_column: [[16.5, 16, 26, 12]], // tảng đá (thấp, chặn gần hết)
    poi_torii: [[6.5, 24, 31, 3], [27.5, 24, 31, 3]], // chỉ 2 chân cổng: đi xuyên qua giữa được
    poi_guard: [[25, 34, 44, 15]], // bệ tượng
    poi_buddha: [[15, 16, 25, 13]],
    poi_sbuddha: [[15, 16, 25, 13]],
    poi_pillar: [[21, 32, 38, 7]],
    poi_frog: [[17, 20, 28, 15]],
    poi_arch: [[7, 32, 42, 7], [38, 32, 42, 7]], // 2 chân cổng đá
    poi_banner_r: [[16, 27, 29, 6]],
    poi_banner_g: [[16, 27, 29, 6]],
    poi_banner_p: [[16, 27, 29, 6]],
};
/**
 * Vùng chạm dùng lúc chạy: viên chạm viết tay + phần build_atlas.py tự đo.
 * Số viết tay ở trên đo theo khung CŨ, nên khi khung đã vẽ lại (gấp đôi pixel) thì nhân 2.
 */
const SOLID: { [kind: string]: number[][] } = {};
for (const k in HAND) {
    SOLID[k] = ATLAS_DOUBLE[k] ? HAND[k].map((c) => c.map((v) => v * 2)) : HAND[k];
}
// cây / đá của sa mạc, thạch sơn, tuyết sơn: vùng va chạm do build_atlas.py tự đo theo khung hiện tại
for (const k in ATLAS_SOLID) if (!SOLID[k]) SOLID[k] = ATLAS_SOLID[k];

/** vật cao có chặn đường: vẽ ở lớp trên nhân vật (tán cây che khi đi ra sau) */
export function isSolid(kind: string): boolean {
    return !!SOLID[kind];
}

/** viên thuốc đứng: đoạn thẳng (x, y0)-(x, y1) với bán kính r, y0 <= y1 */
interface Capsule { x: number; y0: number; y1: number; r: number; }

const CELL = 128;

function key(cx: number, cy: number): number {
    return (cx + 32768) * 65536 + (cy + 32768);
}

/** Lưới vật cản quanh người chơi; đẩy vật thể hình tròn ra khỏi vật cản (trượt men theo). */
export class Obstacles {
    private grid = new Map<number, Capsule[]>();
    count = 0;
    /** kết quả của resolve() */
    rx = 0;
    ry = 0;
    /** vật cản va chạm cuối cùng (để tính hướng lách) */
    private last: Capsule | null = null;

    clear() {
        this.grid.clear();
        this.count = 0;
    }

    /** thêm vùng va chạm của sprite `kind` đặt ở tâm (x, y), cạnh hiển thị `size` */
    addSprite(kind: string, x: number, y: number, size: number) {
        const shapes = SOLID[kind];
        const fr = ATLAS_FRAMES[kind];
        if (!shapes || !fr) return;
        const side = fr[2];
        const k = size / side;
        for (const s of shapes) {
            this.add({
                x: x + (s[0] - side / 2) * k,
                y0: y + (side / 2 - s[2]) * k,
                y1: y + (side / 2 - s[1]) * k,
                r: s[3] * k,
            });
        }
    }

    private add(c: Capsule) {
        const x0 = Math.floor((c.x - c.r) / CELL), x1 = Math.floor((c.x + c.r) / CELL);
        const y0 = Math.floor((c.y0 - c.r) / CELL), y1 = Math.floor((c.y1 + c.r) / CELL);
        for (let cx = x0; cx <= x1; cx++) {
            for (let cy = y0; cy <= y1; cy++) {
                const k = key(cx, cy);
                let arr = this.grid.get(k);
                if (!arr) { arr = []; this.grid.set(k, arr); }
                arr.push(c);
            }
        }
        this.count++;
    }

    /**
     * Đẩy hình tròn tâm (x, y) bán kính r ra khỏi mọi vật cản. Kết quả ở this.rx / this.ry.
     * Trả về true nếu có va chạm.
     */
    resolve(x: number, y: number, r: number): boolean {
        let hit = false;
        for (let pass = 0; pass < 2; pass++) {
            let moved = false;
            const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
            const y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
            for (let cx = x0; cx <= x1; cx++) {
                for (let cy = y0; cy <= y1; cy++) {
                    const arr = this.grid.get(key(cx, cy));
                    if (!arr) continue;
                    for (const c of arr) {
                        const qy = y < c.y0 ? c.y0 : y > c.y1 ? c.y1 : y;
                        let dx = x - c.x, dy = y - qy;
                        const rr = r + c.r;
                        const d2 = dx * dx + dy * dy;
                        if (d2 >= rr * rr) continue;
                        let d = Math.sqrt(d2);
                        if (d < 1e-4) { dx = x >= c.x ? 1 : -1; dy = 0; d = 1; }
                        const push = rr - d;
                        x += dx / d * push;
                        y += dy / d * push;
                        hit = moved = true;
                        this.last = c;
                    }
                }
            }
            if (!moved) break;
        }
        this.rx = x;
        this.ry = y;
        return hit;
    }

    /**
     * Hướng lách quanh vật cản vừa va (đơn vị), sau resolve() trả true.
     * (mx, my): hướng muốn đi. Nếu đâm gần như thẳng vào thì lách về phía đầu gần hơn của vật cản.
     * Kết quả ở this.rx / this.ry.
     */
    slide(x: number, y: number, mx: number, my: number) {
        const c = this.last;
        if (!c) { this.rx = 0; this.ry = 0; return; }
        const qy = y < c.y0 ? c.y0 : y > c.y1 ? c.y1 : y;
        let nx = x - c.x, ny = y - qy;
        const nl = Math.sqrt(nx * nx + ny * ny) || 1;
        nx /= nl; ny /= nl;
        let tx = -ny, ty = nx;
        const ml = Math.sqrt(mx * mx + my * my) || 1;
        let dot = (tx * mx + ty * my) / ml;
        if (Math.abs(dot) < 0.25) {
            // đâm thẳng: chọn phía gần mép vật cản hơn
            if (Math.abs(ny) < 0.5) dot = y >= (c.y0 + c.y1) / 2 ? ty : -ty; // va vào thân -> lên / xuống
            else dot = x >= c.x ? tx : -tx; // va vào đầu -> trái / phải
        }
        if (dot < 0) { tx = -tx; ty = -ty; }
        this.rx = tx;
        this.ry = ty;
    }

    /** điểm (x, y) có nằm trong vật cản không */
    blocked(x: number, y: number, r = 0): boolean {
        const ox = x, oy = y;
        this.resolve(x, y, r);
        return this.rx !== ox || this.ry !== oy;
    }
}
