import { resources, ImageAsset, Texture2D, SpriteFrame, Rect, Size, Vec2, Sprite, Node, UITransform, Color, TTFFont } from 'cc';
import { ATLAS_FRAMES } from '../data/AtlasData';
import { mkNode, setUiFont } from '../core/UI';

/**
 * Nạp atlas pixel art (assets/resources/sprites/atlas.png) và tạo SpriteFrame.
 * Lọc NEAREST để giữ nét pixel sắc. Nếu nạp lỗi, game tự dùng hình vẽ bằng code (Art.ts).
 */
export class Sprites {
    static ready = false;
    static frames: { [name: string]: SpriteFrame } = {};

    /** nạp font pixel VT323; lỗi thì giữ font hệ thống */
    static loadFont(): Promise<boolean> {
        return new Promise((resolve) => {
            resources.load('fonts/VT323-Regular', TTFFont, (err, font) => {
                if (err || !font) {
                    console.warn('[Sprites] Không nạp được font pixel, dùng font hệ thống.', err);
                    resolve(false);
                    return;
                }
                setUiFont(font);
                resolve(true);
            });
        });
    }

    static load(): Promise<boolean> {
        return Promise.all([Sprites.loadAtlas(), Sprites.loadFont()]).then((r) => r[0]);
    }

    /** onProgress: 0..1 theo tiến độ tải thật của atlas */
    static loadAtlas(onProgress?: (k: number) => void): Promise<boolean> {
        return new Promise((resolve) => {
            resources.load('sprites/atlas', ImageAsset, (finished: number, total: number) => {
                if (onProgress && total > 0) onProgress(finished / total);
            }, (err, img) => {
                if (err || !img) {
                    console.warn('[Sprites] Không nạp được atlas, dùng hình vẽ tạm.', err);
                    resolve(false);
                    return;
                }
                const tex = new Texture2D();
                tex.image = img;
                tex.setFilters(Texture2D.Filter.NEAREST, Texture2D.Filter.NEAREST);
                tex.setMipFilter(Texture2D.Filter.NONE);
                for (const name in ATLAS_FRAMES) {
                    const r = ATLAS_FRAMES[name];
                    const sf = new SpriteFrame();
                    sf.texture = tex;
                    sf.rect = new Rect(r[0], r[1], r[2], r[3]);
                    // quan trọng: gán texture làm originalSize = cả atlas (512x256),
                    // nếu không sửa thì sprite bị thu nhỏ vào một góc
                    sf.originalSize = new Size(r[2], r[3]);
                    sf.offset = new Vec2(0, 0);
                    Sprites.frames[name] = sf;
                }
                Sprites.ready = true;
                resolve(true);
            });
        });
    }

    private static dirCache: { [base: string]: string[][] | null } = {};
    private static stripCache: { [base: string]: string[] | null } = {};

    /** khung đi 4 hướng [xuống, lên, trái, phải][0..3] nếu atlas có, ngược lại null */
    static dirAnim(base: string): string[][] | null {
        if (base in Sprites.dirCache) return Sprites.dirCache[base];
        let r: string[][] | null = null;
        if (Sprites.frames[base + '_d0']) {
            r = [];
            for (const d of ['d', 'u', 'l', 'r']) {
                const a: string[] = [];
                for (let i = 0; i < 4; i++) a.push(base + '_' + d + i);
                r.push(a);
            }
        }
        Sprites.dirCache[base] = r;
        return r;
    }

    /** dải hoạt ảnh base_0, base_1, ... nếu có */
    static strip(base: string): string[] | null {
        if (base in Sprites.stripCache) return Sprites.stripCache[base];
        const a: string[] = [];
        while (Sprites.frames[base + '_' + a.length]) a.push(base + '_' + a.length);
        const r = a.length ? a : null;
        Sprites.stripCache[base] = r;
        return r;
    }

    /** chọn hướng từ vector di chuyển: 0 xuống, 1 lên, 2 trái, 3 phải */
    static dirOf(mx: number, my: number, prev: number): number {
        if (Math.abs(mx) < 0.05 && Math.abs(my) < 0.05) return prev;
        if (Math.abs(mx) > Math.abs(my)) return mx < 0 ? 2 : 3;
        return my < 0 ? 0 : 1;
    }

    static has(name: string): boolean {
        return Sprites.ready && !!Sprites.frames[name];
    }

    /** tạo node con có Sprite với kích thước hiển thị w x h */
    static make(parent: Node, name: string, w: number, h: number, x = 0, y = 0): Sprite {
        const n = mkNode(name, parent, x, y, w, h);
        const sp = n.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.trim = false;
        sp.spriteFrame = Sprites.frames[name] || null;
        n.getComponent(UITransform)!.setContentSize(w, h);
        return sp;
    }

    static set(sp: Sprite, name: string) {
        const f = Sprites.frames[name];
        if (f && sp.spriteFrame !== f) sp.spriteFrame = f;
    }

    static tint(sp: Sprite, c: Color) {
        sp.color = c;
    }
}
