import { resources, ImageAsset, Texture2D, SpriteFrame, Rect, Size, Vec2, Sprite, Node, UITransform, Color, TTFFont } from 'cc';
import { ATLAS_FRAMES } from '../data/AtlasData';
import { mkNode, setUiFont, gfxLayer } from '../core/UI';

/**
 * Nạp atlas pixel art (assets/resources/sprites/atlas.png) và tạo SpriteFrame.
 * Lọc NEAREST để giữ nét pixel sắc. Nếu nạp lỗi, game tự dùng hình vẽ bằng code (Art.ts).
 */
/**
 * Tấm hoạt ảnh Yêu Vương (art/boss, không nằm trong atlas): assets/resources/sprites/monsters/<tên>.png.
 * Lưới 3 cột x 4 hàng ô vuông; hàng = hướng xuống, lên, trái, phải; cột = 3 bước đi.
 * Cắt thành khung <tên>_<d|u|l|r><0..3> (bước 0,1,2,1) để dùng chung Sprites.dirAnim như quái trong atlas.
 */
const BOSS_SHEETS = ['boss_balrog', 'boss_red_dragon', 'boss_black_death', 'boss_high_lich', 'boss_mino_king', 'boss_king_cobra', 'boss_twin_head_dragon', 'boss_bone_dragon', 'boss_loi_hong', 'mon_tamma'];
const SHEET_STEP = [0, 1, 2, 1];

/** tên ảnh hiệu ứng, chiêu, đạn */
const FX_ART = /^(skill_|proj_|fx_)/;

/** lệch tối đa khi làm nét cỡ sprite (20%) */
const SNAP_TOL = 0.2;

export class Sprites {
    static ready = false;
    static frames: { [name: string]: SpriteFrame } = {};
    /** cỡ ô gốc của sheet Yêu Vương (256), dùng cho snapSize */
    static cells: { [name: string]: number } = {};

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

    /** ảnh UI rời: icon ô tính năng ở trang chủ */
    static loadMenuIcons(): Promise<boolean> {
        const names = ['icon_week', 'icon_board', 'icon_tong_mon', 'icon_book'];
        return new Promise((resolve) => {
            let left = names.length;
            names.forEach((name) => {
                resources.load('sprites/icons/' + name, ImageAsset, (err, img) => {
                    if (!err && img) Sprites.makeImageFrame(name, img);
                    else console.warn('[Sprites] Không nạp được icon ' + name, err);
                    if (--left === 0) resolve(true);
                });
            });
        });
    }

    /** dải linh thú nạp riêng ngoài atlas: sprites/beasts/<tên>.png, khung vuông xếp ngang -> <tên>_0.., <tên>.
     *  Thiếu ảnh thì bỏ qua không báo, game dùng hình vẽ tạm. onLoaded: gọi với tên mỗi dải vừa nạp xong */
    static loadBeasts(names: string[], onLoaded?: (name: string) => void) {
        for (const name of names) {
            if (Sprites.frames[name + '_0']) continue;
            resources.load('sprites/beasts/' + name, ImageAsset, (err, img) => {
                if (err || !img) return;
                const tex = new Texture2D();
                tex.image = img;
                tex.setFilters(Texture2D.Filter.NEAREST, Texture2D.Filter.NEAREST);
                tex.setMipFilter(Texture2D.Filter.NONE);
                const cell = img.height, n = Math.max(1, Math.round(img.width / cell));
                for (let i = 0; i < n; i++) {
                    const sf = new SpriteFrame();
                    sf.texture = tex;
                    sf.rect = new Rect(i * cell, 0, cell, cell);
                    sf.originalSize = new Size(cell, cell);
                    sf.offset = new Vec2(0, 0);
                    Sprites.frames[name + '_' + i] = sf;
                }
                Sprites.frames[name] = Sprites.frames[name + '_0'];
                delete Sprites.stripCache[name];
                if (onLoaded) onLoaded(name);
            });
        }
    }

    private static makeImageFrame(name: string, img: ImageAsset) {
        const tex = new Texture2D();
        tex.image = img;
        tex.setFilters(Texture2D.Filter.NEAREST, Texture2D.Filter.NEAREST);
        tex.setMipFilter(Texture2D.Filter.NONE);
        const sf = new SpriteFrame();
        sf.texture = tex;
        sf.rect = new Rect(0, 0, img.width, img.height);
        sf.originalSize = new Size(img.width, img.height);
        sf.offset = new Vec2(0, 0);
        Sprites.frames[name] = sf;
    }

    /** nền trang chủ: ảnh tĩnh ngang/dọc, nạp cùng lúc với atlas để màn chọn không bị trống.
     *  Xong khi ảnh đúng hướng màn hình đã nạp; ảnh hướng còn lại nạp sau để màn loading đổi nền sớm */
    static loadHomeBg(portrait: boolean): Promise<boolean> {
        const load = (name: string, done?: () => void) => resources.load('sprites/' + name, ImageAsset, (err, img) => {
            if (!err && img) Sprites.makeImageFrame(name, img);
            else console.warn('[Sprites] Không nạp được nền ' + name, err);
            if (done) done();
        });
        const [first, second] = portrait ? ['bg_home_port', 'bg_home_land'] : ['bg_home_land', 'bg_home_port'];
        return new Promise((resolve) => {
            load(first, () => {
                resolve(true);
                load(second);
            });
        });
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
                const extra = BOSS_SHEETS.map((name) => new Promise<void>((done) => {
                    resources.load('sprites/monsters/' + name, ImageAsset, (err, img) => {
                        if (!err && img) {
                            const t = new Texture2D();
                            t.image = img;
                            t.setFilters(Texture2D.Filter.NEAREST, Texture2D.Filter.NEAREST);
                            t.setMipFilter(Texture2D.Filter.NONE);
                            const cell = Math.floor(img.width / 3);
                            Sprites.cells[name] = cell;
                            'dulr'.split('').forEach((d, row) => {
                                SHEET_STEP.forEach((col, i) => {
                                    const f = new SpriteFrame();
                                    f.texture = t;
                                    f.rect = new Rect(col * cell, row * cell, cell, cell);
                                    f.originalSize = new Size(cell, cell);
                                    f.offset = new Vec2(0, 0);
                                    Sprites.frames[name + '_' + d + i] = f;
                                });
                            });
                            Sprites.frames[name] = Sprites.frames[name + '_d0'];
                        } else console.warn('[Sprites] Không nạp được hình Yêu Vương ' + name, err);
                        done();
                    });
                }));
                Promise.all(extra).then(() => {
                    Sprites.ready = true;
                    resolve(true);
                });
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
        const ax = Math.abs(mx), ay = Math.abs(my);
        if (ax < 0.05 && ay < 0.05) return prev;
        // Giữ trục hiện tại khi hai trục gần bằng nhau (đi chéo): nếu không, hướng sẽ
        // nhảy qua lại giữa mặt trước/sau và hai bên mỗi khung hình, trông như bị lắc.
        const horiz = prev === 2 || prev === 3;
        if (horiz ? ay > ax * 1.3 : ax > ay * 1.3) {
            return horiz ? (my < 0 ? 0 : 1) : (mx < 0 ? 2 : 3);
        }
        // cùng trục thì chỉ đổi chiều khi vector đủ rõ, tránh rung quanh mốc 0
        if (horiz) return Math.abs(mx) < 0.08 ? prev : (mx < 0 ? 2 : 3);
        return Math.abs(my) < 0.08 ? prev : (my < 0 ? 0 : 1);
    }

    static has(name: string): boolean {
        return Sprites.ready && !!Sprites.frames[name];
    }

    /**
     * Làm nét: đưa cỡ hiển thị về bội số nguyên của cỡ gốc trong atlas (mỗi điểm ảnh gốc
     * thành đúng k điểm ảnh, không bị nửa vời). Chỉ làm khi lệch không quá SNAP_TOL để hình không đổi cỡ nhiều.
     */
    static snapSize(name: string, w: number, h: number): [number, number] {
        const nw = Sprites.cells[name] || (ATLAS_FRAMES[name] ? ATLAS_FRAMES[name][2] : 0);
        const nh = Sprites.cells[name] || (ATLAS_FRAMES[name] ? ATLAS_FRAMES[name][3] : 0);
        if (!nw || !nh) return [w, h];
        const snap = (v: number, n: number) => {
            const c = Math.max(1, Math.round(v / n)) * n;
            return Math.abs(c - v) <= SNAP_TOL * v ? c : v;
        };
        return [snap(w, nw), snap(h, nh)];
    }

    /** tạo node con có Sprite với kích thước hiển thị w x h (đã làm nét) */
    static make(parent: Node, name: string, w: number, h: number, x = 0, y = 0): Sprite {
        [w, h] = Sprites.snapSize(name, w, h);
        const n = mkNode(name, parent, x, y, w, h);
        // ảnh hiệu ứng gốc là tranh hi-res thu nhỏ: trong thế giới cho qua lớp pixel như hình vẽ code
        if (FX_ART.test(name)) n.layer = gfxLayer(n);
        const sp = n.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.trim = false;
        sp.spriteFrame = Sprites.frames[name] || null;
        n.getComponent(UITransform)!.setContentSize(w, h);
        return sp;
    }

    /** cạnh khung gốc trong atlas, 0 nếu không có */
    static side(name: string): number {
        return Sprites.cells[name] || (ATLAS_FRAMES[name] ? ATLAS_FRAMES[name][2] : 0);
    }

    /**
     * Đổi khung tư thế. Khung tư thế cắt rộng hơn khung đi bộ ref để không mất kiếm, gậy, bùa thò ra:
     * phóng to node theo tỉ lệ cạnh gốc cho người giữ đúng cỡ, chân giữ nguyên chỗ. y0: vị trí node lúc tỉ lệ 1.
     */
    static setPose(sp: Sprite, name: string, ref: string, y0: number) {
        Sprites.set(sp, name);
        const a = Sprites.side(name), b = Sprites.side(ref), k = a && b ? a / b : 1, n = sp.node;
        if (n.scale.x !== k) n.setScale(k, k, 1);
        const y = y0 + (k - 1) * n.getComponent(UITransform)!.height / 2;
        if (n.position.y !== y) n.setPosition(n.position.x, y);
    }

    static set(sp: Sprite, name: string) {
        const f = Sprites.frames[name];
        if (f && sp.spriteFrame !== f) sp.spriteFrame = f;
    }

    static tint(sp: Sprite, c: Color) {
        sp.color = c;
    }
}
