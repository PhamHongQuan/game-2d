/** Lưới không gian để tra cứu va chạm nhanh khi có hàng trăm quái */
export class SpatialGrid<T extends { x: number; y: number }> {
    private cells = new Map<number, T[]>();
    private pool: T[][] = [];
    private size: number;

    constructor(size: number) {
        this.size = size;
    }

    private key(cx: number, cy: number): number {
        return (cx + 32768) * 65536 + (cy + 32768);
    }

    clear() {
        this.cells.forEach((a) => { a.length = 0; this.pool.push(a); });
        this.cells.clear();
    }

    insert(o: T) {
        const k = this.key(Math.floor(o.x / this.size), Math.floor(o.y / this.size));
        let a = this.cells.get(k);
        if (!a) {
            a = this.pool.pop() || [];
            this.cells.set(k, a);
        }
        a.push(o);
    }

    /** trả về các ứng viên trong các ô giao với hình tròn (x,y,r) — chưa lọc khoảng cách */
    query(x: number, y: number, r: number, out: T[]): T[] {
        out.length = 0;
        const s = this.size;
        const x0 = Math.floor((x - r) / s), x1 = Math.floor((x + r) / s);
        const y0 = Math.floor((y - r) / s), y1 = Math.floor((y + r) / s);
        for (let cx = x0; cx <= x1; cx++) {
            for (let cy = y0; cy <= y1; cy++) {
                const a = this.cells.get(this.key(cx, cy));
                if (!a) continue;
                for (let i = 0; i < a.length; i++) out.push(a[i]);
            }
        }
        return out;
    }
}
