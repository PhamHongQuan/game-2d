import { Node, Sprite } from 'cc';
import { mkNode } from '../core/UI';
import { Sprites } from './Sprites';
import type { BeastDef } from '../data/Beasts';

/** hình linh thú chuyển động theo thời gian: thẻ trang chủ, màn chen hình Tuyệt Kỹ */
export interface BeastView {
    node: Node; setTime(t: number): void;
    /** Tuyệt Kỹ: tự đi qua màn hình w×h trong dur giây; node đặt ở tâm màn hình */
    fly?(w: number, h: number, dur: number): void;
    /** trong trận: chỉ lặp đoạn đi rình */
    walk?(t: number): void;
}

/**
 * dải khung `beast_<id>_0..n`, 12 khung mỗi giây. Tuyệt Kỹ: lướt vào rồi gầm chậm như slow motion.
 * Dải 12 hoặc 24 khung chia ba đoạn: một phần ba đầu đi rình, tới ba phần tư là chồm lên gầm, còn lại hạ xuống, xem art/BEASTS.md
 */
class StripView implements BeastView {
    node: Node;
    private sp: Sprite;
    /** Tuyệt Kỹ: nửa bề ngang, nửa bề cao màn hình, thời lượng; null là đứng lặp tại chỗ */
    private scr: number[] | null = null;
    constructor(parent: Node, private frames: string[], size: number) {
        this.node = mkNode('Beast', parent);
        this.sp = Sprites.make(this.node, frames[0], size, size, 0, 0);
    }
    fly(w: number, h: number, dur: number) { this.scr = [w / 2, h / 2, dur]; }
    /** một phần ba đầu dải là đoạn đi rình, 12 khung mỗi giây */
    walk(t: number) {
        const F = this.frames, a = Math.max(1, Math.round(F.length / 3));
        Sprites.set(this.sp, F[Math.floor(t * 12) % a]);
    }
    setTime(t: number) {
        const F = this.frames, n = F.length;
        if (!this.scr) { Sprites.set(this.sp, F[Math.floor(t * 12) % n]); return; }
        const [W, H, dur] = this.scr, tau = Math.min(1, t / dur), node = this.sp.node;
        // đầu đoạn gầm và đầu đoạn hạ xuống: 12 khung là 4 và 9, 24 khung là 8 và 18
        const a = Math.round(n / 3), b = Math.round(n * 0.75);
        // slow motion: lướt vào một quãng ngắn rồi trôi chậm, máy quay đẩy sát dần
        const e = 1 - Math.pow(1 - Math.min(1, tau / 0.25), 3);
        const x = -0.8 * W + 0.38 * W * e + 0.08 * W * tau, y = -0.12 * H + 0.07 * H * e;
        const s = 1.4 * (1 + 0.15 * tau) * (1 + 0.06 * Math.sin(Math.PI * Math.min(1, Math.max(0, (tau - 0.3) / 0.5))));
        // khung chạy chậm: từ cuối đoạn đi rình, qua hết đoạn gầm, chớm sang đoạn hạ xuống lúc dải khép
        const fp = tau < 0.2 ? a - 2 + 2 * tau / 0.2 : tau < 0.85 ? a + (b - a) * (tau - 0.2) / 0.65 : b + 1.5 * (tau - 0.85) / 0.15;
        const f = Math.max(0, Math.min(n - 1, Math.floor(fp)));
        node.setPosition(x, y);
        node.setScale(s, s, 1);
        Sprites.set(this.sp, F[Math.min(n - 1, f)]);
    }
}

/** hình linh thú cỡ size; null nếu chưa có hình nào để hiện (người gọi tự vẽ tạm) */
export function beastView(parent: Node, B: BeastDef, size: number): BeastView | null {
    const fr = Sprites.strip('beast_' + B.id);
    return fr ? new StripView(parent, fr, size) : null;
}

/** khung tĩnh làm icon cửa hàng, null nếu chưa có */
export function beastIcon(B: BeastDef): string | null {
    const fr = Sprites.strip('beast_' + B.id);
    if (fr) return fr[0];
    return Sprites.has('beast_' + B.id) ? 'beast_' + B.id : null;
}
