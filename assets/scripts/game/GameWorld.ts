import { UITransform, Color } from 'cc';
import { mkNode, mkGfx, hex } from '../core/UI';
import { Sprites } from './Sprites';
import { isSolid } from './Obstacles';
import { hash2, collectDecor, biomeAt, waterTile, groundTile, meadowAt, DETAIL, BIOME_FOREST, BIOME_NAMES } from './World';
import { PLAYER_FOOT, BIOME_COLS } from './GameShared';
import type { Game } from './Game';

const GROUND_LIGHT = new Color(245, 255, 220, 125);

declare module './Game' {
    interface Game {
        updateCamera(dt: number): void;
        updateGroundSprites(): void;
        placeFront(f: number, kind: string, size: number, x: number, y: number): void;
        updateCanopyFade(dt: number): void;
        placeDecor(j: number, kind: string, size: number, x: number, y: number): void;
        updateGround(): void;
    }
}

/** Game: camera, nền đất, cây cối, trang trí bản đồ. Gắn vào Game.prototype trong Game.ts */
export const WorldMethods = {
    // =====================================================================
    // Camera & nền đất
    // =====================================================================
    updateCamera(this: Game, dt: number): void {
        this.shakeAmt *= Math.exp(-9 * dt);
        const s = this.shakeAmt > 0.2 ? this.shakeAmt : 0;
        // camera đuổi mềm theo người chơi, nhìn trước theo hướng chạy; xa quá (dịch chuyển, vào đấu trường) thì nhảy thẳng
        const lx = Math.max(-70, Math.min(70, this.pvx * 0.2)), ly = Math.max(-70, Math.min(70, this.pvy * 0.2));
        const tx = this.px + lx, ty = this.py + ly;
        if (isNaN(this.camX) || Math.abs(tx - this.camX) + Math.abs(ty - this.camY) > 500) { this.camX = tx; this.camY = ty; }
        else {
            const k = 1 - Math.exp(-7 * dt);
            this.camX += (tx - this.camX) * k;
            this.camY += (ty - this.camY) * k;
        }
        let z = this.zoom, fx = this.camX, fy = this.camY;
        const D = this.dying;
        if (D) {
            const T = D.t, ease = (k: number) => k * k * (3 - 2 * k);
            const focus = T < 2.9 ? ease(Math.min(1, T / 1.4)) : Math.max(0, 1 - (T - 2.9) / 0.5);
            fx += (D.bx - fx) * focus;
            fy += (D.by - fy) * focus;
            z *= T < 2.9 ? 1 + 0.6 * ease(Math.min(1, T / 2.6)) : T < 4.2 ? 0.85 + 0.15 * Math.max(0, (T - 3.4) / 0.8) : 1;
        }
        this.world.setScale(z, z, 1);
        this.world.setPosition(-fx * z + (Math.random() - 0.5) * s * 2, -fy * z + (Math.random() - 0.5) * s * 2);
    },

    /**
     * Nền pixel: lưới tile cỏ 64px tái sử dụng, bãi cỏ hoa theo nhiễu, rừng trúc / anh đào / cây xanh mọc thành cụm,
     * và di tích tu tiên (cổng, tượng Phật, cột đá, cờ phướn) rải theo ô lớn. Mọi thứ cố định theo toạ độ thế giới.
     * Cây, đá, tượng, cột... là vật cản: dựng lại lưới va chạm mỗi khi người chơi sang ô mới.
     */
    updateGroundSprites(this: Game): void {
        if (this.arena) return; // đấu trường có nền riêng
        const ts = 64;
        const cx = Math.floor(this.px / ts), cy = Math.floor(this.py / ts);
        if (cx === this.gcx && cy === this.gcy) return;
        this.gcx = cx;
        this.gcy = cy;
        // bước sang vùng đất mới -> báo tên
        const biome = biomeAt(cx, cy);
        // chỉ báo khi đã vào hẳn vùng mới (viền biome răng cưa, tránh báo liên tục)
        if (biome !== this.curBiome && biomeAt(cx + 3, cy) === biome && biomeAt(cx - 3, cy) === biome
            && biomeAt(cx, cy + 3) === biome && biomeAt(cx, cy - 3) === biome) {
            if (this.curBiome >= 0) this.floatText(this.px, this.py + 70, '— ' + BIOME_NAMES[biome] + ' —', BIOME_COLS[biome], 26);
            this.curBiome = biome;
        }
        if (!this.groundLayer) {
            this.groundLayer = mkNode('GroundTiles', this.world);
            this.groundLayer.setSiblingIndex(1);
            this.detailLayer = mkNode('GroundDetail', this.world);
            this.detailLayer.setSiblingIndex(2);
            this.decorLayer = mkNode('Decor', this.world);
            this.decorLayer.setSiblingIndex(3);
        }
        // màn dọc thu nhỏ thế giới (zoom 0.6): phủ theo nửa khung nhìn quy về toạ độ thế giới, không phải nửa màn hình
        const nx = Math.ceil(this.w / 2 / this.zoom / ts) + 2, ny = Math.ceil(this.h / 2 / this.zoom / ts) + 2;
        // atlas cỏ khá tối, tint sprite chỉ làm tối thêm: phủ lớp sáng lên ô nền, dưới cây và nhân vật
        if (!this.groundLight) this.groundLight = mkGfx('GroundLight', this.groundLayer);
        const gl = this.groundLight;
        gl.clear();
        gl.fillColor = GROUND_LIGHT;
        let i = 0, k = 0;
        for (let iy = cy + ny; iy >= cy - ny; iy--) {
            for (let ix = cx - nx; ix <= cx + nx; ix++) {
                // --- nền: nước (ghép bờ) / cỏ / cát / đất đá / tuyết theo biome ---
                let sp = this.groundTiles[i];
                if (!sp) {
                    sp = Sprites.make(this.groundLayer, 'ground_0', ts, ts);
                    this.groundTiles.push(sp);
                }
                const b = biomeAt(ix, iy);
                const wt = waterTile(ix, iy);
                Sprites.set(sp, wt || groundTile(ix, iy, b));
                sp.node.setPosition(ix * ts + ts / 2, iy * ts + ts / 2);
                i++;
                gl.rect(ix * ts, iy * ts, ts, ts);
                // --- cỏ / hoa lấm tấm phủ lên (chỉ ở Thanh Lâm) ---
                if (wt || b !== BIOME_FOREST) continue;
                const meadow = meadowAt(ix, iy);
                const hd2 = hash2(ix * 3 + 11, iy * 5 + 7);
                if (hd2 < 0.05 + 0.35 * meadow) {
                    let dp = this.detailTiles[k];
                    if (!dp) {
                        dp = Sprites.make(this.detailLayer!, 'detail_0', ts, ts);
                        this.detailTiles.push(dp);
                    }
                    const flower = meadow > 0.3 && hash2(ix + 77, iy) < 0.35;
                    Sprites.set(dp, flower ? 'detail_5' : DETAIL[Math.floor(hash2(ix - 5, iy + 3) * DETAIL.length)]);
                    dp.node.active = true;
                    dp.node.setPosition(ix * ts + 8 + hash2(ix, iy + 31) * (ts - 16), iy * ts + 8 + hash2(ix + 19, iy) * (ts - 16));
                    k++;
                }
            }
        }
        for (; k < this.detailTiles.length; k++) this.detailTiles[k].node.active = false;
        gl.fill();
        gl.node.setSiblingIndex(this.groundLayer.children.length - 1);

        // --- cây cối + di tích (vẽ và va chạm dùng chung một danh sách) ---
        const list = collectDecor(cx - nx - 4, cx + nx + 4, cy - ny - 4, cy + ny + 4, this.px, this.py);
        let j = 0, f = 0;
        this.obstacles.clear();
        for (const d of list) {
            if (isSolid(d.kind)) {
                this.placeFront(f++, d.kind, d.size, d.x, d.y);
                this.obstacles.addSprite(d.kind, d.x, d.y, d.size);
            } else {
                this.placeDecor(j++, d.kind, d.size, d.x, d.y);
            }
        }
        for (; j < this.decorTiles.length; j++) this.decorTiles[j].node.active = false;
        for (; f < this.frontTiles.length; f++) this.frontTiles[f].node.active = false;
    },

    placeFront(this: Game, f: number, kind: string, size: number, x: number, y: number): void {
        let sp = this.frontTiles[f];
        if (!sp) {
            sp = Sprites.make(this.frontLayer, 'decor_tree1', 64, 64);
            this.frontTiles.push(sp);
            this.frontInfo.push({ foot: 0, size: 0, a: 255 });
        }
        Sprites.set(sp, kind);
        sp.node.getComponent(UITransform)!.setContentSize(size, size);
        sp.node.active = true;
        if (sp.node.parent !== this.frontLayer) sp.node.parent = this.frontLayer;
        sp.node.setPosition(x, y);
        sp.node.setSiblingIndex(f);
        const inf = this.frontInfo[f];
        inf.foot = y - size / 2; // sprite căn chân ở đáy ô
        inf.size = size;
        inf.a = -1; // buộc cập nhật độ mờ
    },

    /** vật cao đang che nhân vật (nhân vật đứng phía sau) thì mờ đi để vẫn thấy người */
    updateCanopyFade(this: Game, dt: number): void {
        const px = this.px, py = this.py;
        const pf = py - PLAYER_FOOT; // chân nhân vật
        for (let f = 0; f < this.frontTiles.length; f++) {
            const sp = this.frontTiles[f];
            if (!sp.node.active) continue;
            const inf = this.frontInfo[f];
            const p = sp.node.position;
            const half = inf.size / 2;
            // thân nhân vật (≈ 40 x 64) có chồng lên sprite không
            const overlap = Math.abs(px - p.x) < half * 0.8 + 16 && pf < p.y + half - 10 && py + 44 > inf.foot;
            const behind = overlap && pf > inf.foot; // đứng phía sau -> vật che người: làm mờ
            // đứng phía trước -> người phải đè lên vật: tạm chuyển vật xuống lớp dưới nhân vật
            const parent = overlap && !behind ? this.decorLayer! : this.frontLayer;
            if (sp.node.parent !== parent) sp.node.parent = parent;
            const target = behind ? 110 : 255;
            if (inf.a === target) continue;
            inf.a = inf.a < 0 ? target : inf.a + Math.sign(target - inf.a) * Math.min(Math.abs(target - inf.a), 900 * dt);
            this.fadeCol.set(255, 255, 255, inf.a);
            sp.color = this.fadeCol;
        }
    },

    placeDecor(this: Game, j: number, kind: string, size: number, x: number, y: number): void {
        let dp = this.decorTiles[j];
        if (!dp) {
            dp = Sprites.make(this.decorLayer!, 'decor_bush1', 64, 64);
            this.decorTiles.push(dp);
        }
        Sprites.set(dp, kind);
        dp.node.getComponent(UITransform)!.setContentSize(size, size);
        dp.node.active = true;
        dp.node.setPosition(x, y);
        dp.node.setSiblingIndex(j);
    },

    updateGround(this: Game): void {
        if (this.arena) return;
        if (Sprites.ready) { this.updateGroundSprites(); return; }
        const cs = 96;
        const cx = Math.floor(this.px / cs), cy = Math.floor(this.py / cs);
        if (cx === this.gcx && cy === this.gcy) return;
        this.gcx = cx;
        this.gcy = cy;
        const g = this.groundG;
        g.clear();
        const nx = Math.ceil(this.w / 2 / this.zoom / cs) + 2, ny = Math.ceil(this.h / 2 / this.zoom / cs) + 2;
        g.fillColor = hex('#22331d');
        g.rect((cx - nx) * cs, (cy - ny) * cs, (2 * nx + 1) * cs, (2 * ny + 1) * cs);
        g.fill();
        const c = this.tmpC;
        for (let ix = cx - nx; ix <= cx + nx; ix++) {
            for (let iy = cy - ny; iy <= cy + ny; iy++) {
                const h1 = hash2(ix, iy);
                const bx = ix * cs, by = iy * cs;
                // mảng đất/cỏ loang
                if (h1 < 0.45) {
                    const dark = h1 < 0.22;
                    c.set(dark ? 26 : 44, dark ? 38 : 60, dark ? 22 : 36, 110);
                    g.fillColor = c;
                    g.ellipse(bx + h1 * 200 % cs, by + (h1 * 377) % cs, 30 + h1 * 80, 18 + h1 * 50);
                    g.fill();
                }
                const h2 = hash2(ix + 1013, iy - 77);
                const ox = bx + 10 + hash2(ix, iy + 5) * (cs - 20);
                const oy = by + 10 + hash2(ix + 9, iy) * (cs - 20);
                if (h2 < 0.45) {
                    // bụi cỏ
                    c.set(70, 110, 52, 255);
                    g.strokeColor = c;
                    g.lineWidth = 2;
                    g.moveTo(ox, oy); g.lineTo(ox - 4, oy + 9);
                    g.moveTo(ox + 3, oy); g.lineTo(ox + 3, oy + 11);
                    g.moveTo(ox + 6, oy); g.lineTo(ox + 10, oy + 8);
                    g.stroke();
                } else if (h2 < 0.53) {
                    // đá
                    c.set(78, 82, 88, 255);
                    g.fillColor = c;
                    g.ellipse(ox, oy, 9 + h2 * 8, 6 + h2 * 4);
                    g.fill();
                    c.set(105, 110, 116, 255);
                    g.fillColor = c;
                    g.ellipse(ox - 2, oy + 2, 5, 3);
                    g.fill();
                } else if (h2 < 0.57) {
                    // hoa dại
                    c.set(220, 120, 160, 255);
                    g.fillColor = c;
                    g.circle(ox, oy, 2.5); g.fill();
                    g.circle(ox + 6, oy + 3, 2.5); g.fill();
                    c.set(255, 230, 120, 255);
                    g.fillColor = c;
                    g.circle(ox + 3, oy - 3, 2); g.fill();
                } else if (h2 < 0.585) {
                    // linh thảo phát sáng
                    c.set(120, 255, 210, 60);
                    g.fillColor = c;
                    g.circle(ox, oy, 12); g.fill();
                    c.set(150, 255, 220, 255);
                    g.strokeColor = c;
                    g.lineWidth = 2;
                    g.moveTo(ox, oy - 6); g.lineTo(ox, oy + 6);
                    g.moveTo(ox, oy); g.lineTo(ox + 5, oy + 4);
                    g.moveTo(ox, oy - 2); g.lineTo(ox - 5, oy + 2);
                    g.stroke();
                }
            }
        }
    },
};
