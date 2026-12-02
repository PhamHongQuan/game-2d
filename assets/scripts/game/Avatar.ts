import { Node, Sprite, Color } from 'cc';
import { mkNode, hex } from '../core/UI';
import { REALMS } from '../data/Realms';
import { Sprites } from './Sprites';

const SHADOW_COL = new Color(0, 0, 0, 110);

/**
 * Hình nhân vật pixel + ngoại hình theo cảnh giới — dùng chung cho trận đấu và màn xem trước:
 *  - y phục đổi màu theo cảnh giới (sprite <tên>_cg<k>, sinh trong build_atlas.py)
 *  - viền linh quang màu cảnh giới từ Trúc Cơ (sprite <tên>_glow), loé mạnh lúc đột phá
 *  - lơ lửng khỏi mặt đất từ Nguyên Anh
 *  - quạt kiếm sau lưng từ Hoá Thần (2 -> 6 thanh)
 * Toạ độ gốc node = vị trí nhân vật (chân ở khoảng y -24).
 */
export class Avatar {
    node: Node;
    body: Node;
    sprite: Sprite;
    realm = 0;
    /** > 0: viền sáng loé mạnh (đột phá) */
    lookFlash = 0;
    private base: string;
    private anim: string[][] | null;
    private shadow: Node;
    private glow: Sprite | null = null;
    private glowAnim: string[][] | null;
    private backSwords: Node;
    private swords: Node[] = [];
    private cols: Color[] = [];
    private glowCol = new Color();
    private dir = 0;
    private frame = 0;

    /** null nếu atlas không có sprite của nhân vật */
    static create(parent: Node, charId: string): Avatar | null {
        const name = 'char_' + charId;
        return Sprites.has(name) ? new Avatar(parent, name) : null;
    }

    private constructor(parent: Node, name: string) {
        for (const r of REALMS) this.cols.push(hex(r.c1));
        this.base = name;
        this.node = mkNode('Avatar', parent);
        const sh = Sprites.make(this.node, 'fx_shadow', 48, 48, 0, -24);
        sh.color = SHADOW_COL;
        this.shadow = sh.node;
        this.backSwords = mkNode('BackSwords', this.node);
        this.body = mkNode('Body', this.node);
        this.glowAnim = Sprites.dirAnim(name + '_glow');
        if (this.glowAnim) {
            this.glow = Sprites.make(this.body, name + '_glow', 72, 72, 0, 8);
            this.glow.node.active = false;
        }
        this.sprite = Sprites.make(this.body, name, 64, 64, 0, 8);
        this.anim = Sprites.dirAnim(name);
    }

    /** đổi bộ y phục + số kiếm sau lưng theo cảnh giới k (0..8) */
    setRealm(k: number) {
        this.realm = k;
        const skin = k > 0 && Sprites.has(this.base + '_cg' + k + '_d0') ? this.base + '_cg' + k : this.base;
        this.anim = Sprites.dirAnim(skin) || this.anim;
        if (this.glow) this.glow.node.active = k >= 1;
        const want = k >= 4 && Sprites.has('proj_sword') ? Math.min(6, k - 2) : 0;
        while (this.swords.length < want) this.swords.push(Sprites.make(this.backSwords, 'proj_sword', 48, 48).node);
        const c2 = hex(REALMS[k].c2);
        for (let i = 0; i < this.swords.length; i++) {
            const n = this.swords[i];
            n.active = i < want;
            if (!n.active) continue;
            const t = want === 1 ? 0 : (i / (want - 1) - 0.5) * 2; // -1..1
            n.angle = -t * 55; // xoè hình quạt, mũi chĩa lên
            n.getComponent(Sprite)!.color = c2;
        }
        this.applyFrame();
    }

    /**
     * dir: 0 xuống, 1 lên, 2 trái, 3 phải; frame: khung bước đi 0..3 (đứng yên = 0)
     */
    update(dt: number, t: number, moving: boolean, dir: number, frame: number) {
        this.dir = dir;
        this.frame = frame;
        this.applyFrame();
        const k = this.realm;
        // Nguyên Anh trở lên: thân lơ lửng khỏi mặt đất
        const hover = k >= 3 ? 6 + Math.sin(t * 2.4) * 2.5 : 0;
        const idle = moving ? 0 : Math.sin(t * 2) * 0.8;
        this.body.setPosition(0, idle + hover);
        const s = 1 - hover * 0.025;
        this.shadow.setScale(s, s, 1);
        if (this.lookFlash > 0) this.lookFlash = Math.max(0, this.lookFlash - dt);
        // viền linh quang theo màu cảnh giới, sáng dần khi lên cao
        const gl = this.glow;
        if (gl && gl.node.active) {
            const c = this.cols[k];
            const base = (55 + 14 * k) * (0.75 + 0.25 * Math.sin(t * 4));
            this.glowCol.set(c.r, c.g, c.b, Math.min(255, base + this.lookFlash * 260));
            gl.color = this.glowCol;
            const sc = 1 + this.lookFlash * 0.25;
            gl.node.setScale(sc, sc, 1);
        }
        let cnt = 0;
        for (const sw of this.swords) if (sw.active) cnt++;
        if (cnt) {
            // quay lưng về màn hình (đi lên) thì kiếm ở trước thân
            const want = dir === 1 ? this.node.children.length - 1 : 1;
            if (this.backSwords.getSiblingIndex() !== want) this.backSwords.setSiblingIndex(want);
            this.backSwords.setPosition(0, hover);
            for (let i = 0; i < cnt; i++) {
                const tt = cnt === 1 ? 0 : (i / (cnt - 1) - 0.5) * 2;
                const a = tt * 55 * Math.PI / 180;
                const r = 30 + Math.sin(t * 2 + i * 1.3) * 2;
                this.swords[i].setPosition(Math.sin(a) * r, 18 + Math.cos(a) * r * 0.75);
            }
        }
    }

    private applyFrame() {
        if (this.anim) Sprites.set(this.sprite, this.anim[this.dir][this.frame]);
        if (this.glow && this.glowAnim && this.glow.node.active) Sprites.set(this.glow, this.glowAnim[this.dir][this.frame]);
    }
}
