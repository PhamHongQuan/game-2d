import { Node, Sprite, Color, Vec3 } from 'cc';
import { mkNode, hex } from '../core/UI';
import { REALMS } from '../data/Realms';
import type { Realm } from '../data/Realms';
import { Sprites } from './Sprites';
import type { WeaponKind } from './characters/Character';


/**
 * Hình nhân vật pixel + ngoại hình theo cảnh giới — dùng chung cho trận đấu và màn xem trước:
 *  - y phục đổi màu theo cảnh giới (sprite <tên>_cg<k>, sinh trong build_atlas.py)
 *  - viền linh quang màu cảnh giới từ Trúc Cơ (sprite <tên>_glow), loé mạnh lúc đột phá
 *  - lơ lửng khỏi mặt đất từ Nguyên Anh
 *  - mỗi cảnh giới một biểu hiện riêng (không cộng dồn):
 *    Nguyên Anh: nguyên anh (bản sao nhỏ trong suốt) ngồi lơ lửng sau vai
 *    Luyện Hư: tàn ảnh khi di chuyển
 *    Hợp Thể: pháp tướng — bóng khổng lồ trong suốt đứng sau lưng, thở nhịp nhàng
 *    Độ Kiếp: quạt 6 kiếm sau lưng với Kiếm Tu, quạt 5 phù với Phù Tu, chớp sáng theo màu cảnh giới
 * Toạ độ gốc node = vị trí nhân vật (chân ở khoảng y -24).
 */
const TRAIL_N = 5;
export class Avatar {
    node: Node;
    body: Node;
    sprite: Sprite;
    realm = 0;
    /** > 0: viền sáng loé mạnh (đột phá) */
    lookFlash = 0;
    private base: string;
    private anim: string[][] | null;
    private glow: Sprite | null = null;
    private glowAnim: string[][] | null;
    private backSwords: Node;
    private swords: Node[] = [];
    /** vật sau lưng ở cảnh giới cuối: kiếm với Kiếm Tu, phù với Phù Tu, huyết đao với Ma Tu */
    private backItem = 'proj_sword';
    private backKind: 'sword' | 'phu' | 'blade' = 'sword';
    private backCount = 6;
    private backSize = 48;
    /** vòng huyết đao lớn sau lưng Ma Đế / Ma Thần (một sprite thay cho fan từng thanh) */
    private backOrn: Sprite | null = null;
    /** hệ aura: dùng aura_<hệ>_3 / aura_<hệ>_6 thay cho art Kiếm Tu */
    private auraStyle = 'kiem';
    private cols: Color[] = [];
    private cols2: Color[] = [];
    /** cảnh giới cuối của hệ nhân vật: Độ Kiếp với cả 3 hệ */
    private finalRealm = REALMS.length - 1;
    private glowCol = new Color();
    private dir = 0;
    private frame = 0;
    private avatarSpirit: Sprite; // nguyên anh
    private giant: Sprite; // pháp tướng
    private giantGlow: Sprite | null = null; // viền sáng bao quanh pháp tướng
    private trail: Sprite[] = [];
    private trailPos: number[] = []; // toạ độ thế giới của tàn ảnh [x, y, ...]
    private trailT = 0;
    private tmpW = new Vec3();
    private tmpC = new Color();
    private skin = '';
    /** bộ hình tạm đè lên cảnh giới, vd. hóa ma; null = theo cảnh giới */
    private skinOverride: string | null = null;
    /** bộ hình dùng cho viền linh quang */
    private glowBase = '';
    /** màu viền linh quang tạm, null = màu cảnh giới */
    glowTint: Color | null = null;
    /** tư thế hành động đang diễn (đè lên khung bước đi): 'atk' chém, 'cast' niệm phù, 'jmp' nhún nhảy, 'raise' giơ tay lên trời */
    private pose: string | null = null;
    private poseT = 0;
    /** nâng thân lên khỏi mặt đất (px) — Tuyệt Kỹ bay lên */
    lift = 0;

    /** null nếu atlas không có sprite của nhân vật */
    static create(parent: Node, charId: string, weapon: WeaponKind = 'sword', realms: Realm[] = REALMS): Avatar | null {
        const name = 'char_' + charId;
        return Sprites.has(name) ? new Avatar(parent, name, weapon, realms) : null;
    }

    private constructor(parent: Node, name: string, weapon: WeaponKind, realms: Realm[]) {
        for (const r of realms) {
            this.cols.push(hex(r.c1));
            this.cols2.push(hex(r.c2));
        }
        this.finalRealm = Math.max(0, realms.length - 1);
        this.auraStyle = name === 'char_phu_tu' ? 'phu' : name === 'char_ma_tu' ? 'ma' : name === 'char_phat_tu' ? 'phat' : name === 'char_thi_tu' ? 'thi' : 'kiem';
        this.backKind = this.auraStyle === 'ma' ? 'blade' : weapon === 'sword' ? 'sword' : 'phu';
        const thi = this.auraStyle === 'thi'; // Thi Tu: quan tài nhỏ xoè sau lưng
        this.backItem = this.backKind === 'blade' ? 'proj_ma_blade_fan' : this.backKind === 'sword' ? 'proj_sword' : thi ? 'skill_quan_tai' : weapon === 'staff' ? 'proj_trang_hat' : 'proj_phu';
        this.backCount = thi ? 4 : this.backKind === 'phu' ? 5 : 6; // Phù Tu: 5 lá phù cho 5 hệ
        this.backSize = this.backKind === 'sword' ? 48 : this.backKind === 'blade' ? 140 : thi ? 28 : weapon === 'staff' ? 18 : 36;
        this.base = name;
        this.skin = name;
        this.glowBase = name;
        this.node = mkNode('Avatar', parent);
        // pháp tướng nằm sau cùng (sau cả tàn ảnh và kiếm): viền sáng phía sau + thân bán trong suốt
        if (Sprites.has(name + '_glow')) {
            this.giantGlow = Sprites.make(this.node, name + '_glow', 72, 72, 0, 0);
            this.giantGlow.node.active = false;
        }
        this.giant = Sprites.make(this.node, name, 64, 64, 0, 0);
        this.giant.node.active = false;
        for (let i = 0; i < TRAIL_N; i++) {
            const tr = Sprites.make(this.node, name, 64, 64, 0, 8);
            tr.node.active = false;
            this.trail.push(tr);
        }
        this.backSwords = mkNode('BackSwords', this.node);
        if (this.backKind === 'blade' && Sprites.has(this.backItem)) {
            this.backOrn = Sprites.make(this.node, this.backItem, this.backSize, this.backSize);
            this.backOrn.node.active = false;
        }
        this.body = mkNode('Body', this.node);
        this.glowAnim = Sprites.dirAnim(name + '_glow');
        if (this.glowAnim) {
            this.glow = Sprites.make(this.body, name + '_glow', 72, 72, 0, 8);
            this.glow.node.active = false;
        }
        this.sprite = Sprites.make(this.body, name, 64, 64, 0, 8);
        this.anim = Sprites.dirAnim(name);
        // nguyên anh: tiểu nhân ngồi sau vai (vẽ sau thân)
        this.avatarSpirit = Sprites.make(this.node, name, 30, 30, -26, 34);
        this.avatarSpirit.node.setSiblingIndex(this.body.getSiblingIndex());
        this.avatarSpirit.node.active = false;
    }

    /** hình aura riêng của hệ (aura_<hệ>_3 / aura_<hệ>_6); chưa có thì dùng art Kiếm Tu */
    private realmArt(slot: string, fallback: string): string {
        const f = 'aura_' + this.auraStyle + '_' + slot;
        // Thi Tu chưa có hình riêng thì dùng bóng nhân vật, không mượn hình Kiếm Tu
        return this.auraStyle !== 'kiem' && (Sprites.has(f) || this.auraStyle === 'thi') ? f : fallback;
    }

    /** đổi bộ y phục + số kiếm sau lưng theo cảnh giới k (0..8) */
    setRealm(k: number) {
        k = Math.max(0, Math.min(this.cols.length - 1, k));
        this.realm = k;
        const realmSkin = k > 0 && Sprites.has(this.base + '_cg' + k + '_d0') ? this.base + '_cg' + k : this.base;
        const skin = this.skinOverride || realmSkin;
        this.anim = Sprites.dirAnim(skin) || this.anim;
        this.skin = skin;
        const overGlow = this.skinOverride && Sprites.has(this.skinOverride + '_glow');
        this.glowBase = overGlow ? this.skinOverride! : this.base;
        this.glowAnim = Sprites.dirAnim(this.glowBase + '_glow');
        if (this.glow) this.glow.node.active = !!this.glowAnim && (this.skinOverride ? !!overGlow : k >= 1);
        // mỗi cảnh giới một biểu hiện riêng, không cộng dồn
        this.avatarSpirit.node.active = k === 3;
        this.giant.node.active = k === 6;
        if (this.giantGlow) this.giantGlow.node.active = k === 6;
        if (k !== 5) for (const tr of this.trail) tr.node.active = false;
        this.trailPos.length = 0;
        // vật sau lưng chỉ hiện ở Độ Kiếp với cả ba hệ, tránh trùng với hình Đại Thừa
        const backFrom = this.finalRealm;
        const want = k >= backFrom && this.backKind !== 'blade' && Sprites.has(this.backItem) ? this.backCount : 0;
        if (this.backOrn) this.backOrn.node.active = this.backKind === 'blade' && k >= backFrom;
        while (this.swords.length < want) this.swords.push(Sprites.make(this.backSwords, this.backItem, this.backSize, this.backSize).node);
        const c2 = this.cols2[k] || this.cols2[this.cols2.length - 1];
        for (let i = 0; i < this.swords.length; i++) {
            const n = this.swords[i];
            n.active = i < want;
            if (!n.active) continue;
            const t = want === 1 ? 0 : (i / (want - 1) - 0.5) * 2; // -1..1
            n.angle = -t * 55; // xoè hình quạt, mũi chĩa lên
            // huyết đao giữ màu gốc; kiếm/phù nhuộm theo màu phụ của cảnh giới
            if (this.backKind === 'blade') this.tmpC.set(255, 255, 255, 255);
            else this.tmpC.set(c2.r, c2.g, c2.b, 255);
            n.getComponent(Sprite)!.color = this.tmpC;
        }
        this.applyFrame();
    }

    /** đổi tạm sang bộ hình khác, vd. hóa ma; null = trả về hình theo cảnh giới */
    setSkinOverride(skin: string | null) {
        if (skin && !Sprites.has(skin + '_d0')) skin = null;
        this.skinOverride = skin;
        this.setRealm(this.realm);
    }

    /** diễn tư thế pose trong dur giây (nếu atlas có khung) — dùng cho đòn chém, Tuyệt Kỹ */
    act(pose: 'atk' | 'cast' | 'jmp' | 'raise', dur: number) {
        if (!Sprites.has(this.base + '_' + (pose === 'raise' ? pose : pose === 'cast' ? 'atk_d' : pose + '_d'))) return;
        this.pose = pose;
        this.poseT = dur;
        this.applyFrame();
    }
    /** đang diễn tư thế nào (null = đi/đứng bình thường) */
    get acting(): string | null { return this.poseT > 0 ? this.pose : null; }

    /**
     * dir: 0 xuống, 1 lên, 2 trái, 3 phải; frame: khung bước đi 0..3 (đứng yên = 0)
     */
    update(dt: number, t: number, moving: boolean, dir: number, frame: number) {
        this.dir = dir;
        this.frame = frame;
        if (this.poseT > 0) this.poseT -= dt;
        this.applyFrame();
        const k = this.realm;
        // Nguyên Anh trở lên: thân lơ lửng khỏi mặt đất
        const hover = k >= 3 ? 6 + Math.sin(t * 2.4) * 2.5 : 0;
        const up = hover + this.lift; // độ cao của thân: nguyên anh, pháp tướng, quạt kiếm bay theo (Tuyệt Kỹ)
        const idle = moving ? 0 : Math.sin(t * 2) * 0.8;
        this.body.setPosition(0, idle + hover + this.lift);
        // Ma Đế: vòng huyết đao lớn sau lưng, đổi lớp khi quay lưng
        if (this.backOrn && this.backOrn.node.active) {
            const sib = dir === 1 ? this.node.children.length - 1 : Math.max(0, this.body.getSiblingIndex() - 1);
            if (this.backOrn.node.getSiblingIndex() !== sib) this.backOrn.node.setSiblingIndex(sib);
            this.backOrn.node.setPosition(0, up + 14);
            this.backOrn.node.angle = Math.sin(t * 0.9) * 5;
            const sc = 1 + 0.03 * Math.sin(t * 2);
            this.backOrn.node.setScale(sc, sc, 1);
            const pulse = 0.85 + 0.15 * Math.sin(t * 3);
            this.tmpC.set(255, Math.round(255 * pulse), Math.round(255 * pulse), 255);
            this.backOrn.color = this.tmpC;
        }
        if (this.lookFlash > 0) this.lookFlash = Math.max(0, this.lookFlash - dt);
        // viền linh quang theo màu cảnh giới
        const gl = this.glow;
        if (gl && gl.node.active) {
            const c = this.glowTint || this.cols[k];
            const base = 100 * (0.75 + 0.25 * Math.sin(t * 4)); // như nhau ở mọi cảnh giới, chỉ khác màu
            this.glowCol.set(c.r, c.g, c.b, Math.min(255, base + this.lookFlash * 260));
            gl.color = this.glowCol;
            const sc = 1 + this.lookFlash * 0.25;
            gl.node.setScale(sc, sc, 1);
        }
        const c1 = this.cols[k];
        // ---- nguyên anh: tiểu nhân trong suốt ngồi lơ lửng sau vai ----
        if (this.avatarSpirit.node.active) {
            const sp = this.avatarSpirit;
            const own = Sprites.has(this.realmArt('3', 'aura_3')); // hình nguyên anh riêng; chưa có thì dùng bóng nhân vật
            if (own) Sprites.set(sp, this.realmArt('3', 'aura_3'));
            else if (this.anim) Sprites.set(sp, this.anim[0][0]);
            sp.node.setPosition(-26, 34 + up + Math.sin(t * 2) * 3);
            if (own) this.tmpC.set(255, 255, 255, 190 + 40 * Math.sin(t * 3));
            else this.tmpC.set(Math.min(255, c1.r + 60), Math.min(255, c1.g + 60), Math.min(255, c1.b + 60), 150 + 40 * Math.sin(t * 3));
            sp.color = this.tmpC;
        }
        // ---- pháp tướng: bóng khổng lồ sau lưng, thở nhịp nhàng ----
        if (this.giant.node.active) {
            const gs = this.giant;
            const own = Sprites.has(this.realmArt('6', 'aura_6')); // hình pháp tướng riêng; chưa có thì phóng to bóng nhân vật
            if (own) Sprites.set(gs, this.realmArt('6', 'aura_6'));
            else if (this.anim) Sprites.set(gs, this.anim[dir][0]);
            const breath = Math.sin(t * 1.6);
            const big = (own ? 1.8 : 1.5) * (1 + 0.03 * breath);
            const gy = 8 + 32 * big * 0.55 + up;
            gs.node.setScale(big, big, 1);
            gs.node.setPosition(0, gy);
            // thân: màu cảnh giới pha trắng, đục hơn để nhìn rõ hình người
            if (own) this.tmpC.set(255, 255, 255, 150 + 20 * breath);
            // chưa có hình riêng: bóng nhân vật pha nửa trắng, đủ đục để nổi trên nền cỏ
            else this.tmpC.set((c1.r + 255) >> 1, (c1.g + 255) >> 1, (c1.b + 255) >> 1, 150 + 20 * breath);
            gs.color = this.tmpC;
            const gg = this.giantGlow;
            if (gg) gg.node.active = !own; // viền là bóng nhân vật: không hợp với hình pháp tướng riêng
            if (gg && !own) {
                if (this.glowAnim) Sprites.set(gg, this.glowAnim[dir][0]);
                gg.node.setScale(big, big, 1);
                gg.node.setPosition(0, gy);
                this.tmpC.set(c1.r, c1.g, c1.b, 170 + 30 * breath);
                gg.color = this.tmpC;
            }
        }
        // ---- tàn ảnh khi di chuyển (Luyện Hư+) ----
        if (k === 5) this.updateTrail(dt, moving, c1);
        let cnt = 0;
        for (const sw of this.swords) if (sw.active) cnt++;
        if (cnt) {
            // quay lưng về màn hình (đi lên) thì kiếm ở trước thân
            const want = dir === 1 ? this.node.children.length - 1 : this.trail[TRAIL_N - 1].node.getSiblingIndex() + 1; // sau bóng, pháp tướng, tàn ảnh
            if (this.backSwords.getSiblingIndex() !== want) this.backSwords.setSiblingIndex(want);
            this.backSwords.setPosition(0, up);
            for (let i = 0; i < cnt; i++) {
                const tt = cnt === 1 ? 0 : (i / (cnt - 1) - 0.5) * 2;
                const a = tt * 55 * Math.PI / 180;
                const r = 30 + Math.sin(t * 2 + i * 1.3) * 2;
                this.swords[i].setPosition(Math.sin(a) * r, 18 + Math.cos(a) * r * 0.75);
                // cảnh giới cuối: kiếm nhiễm lôi / phù loé sáng
                if (k >= this.finalRealm) {
                    const zap = Math.sin(t * 23 + i * 5.1) > 0.85;
                    const sc = this.swords[i].getComponent(Sprite)!;
                    this.tmpC.set(255, zap ? 255 : 240, zap ? 255 : 150, 255);
                    sc.color = this.tmpC;
                }
            }
        }
    }

    /** tàn ảnh: chụp lại vị trí thế giới mỗi ~0.05s khi đang di chuyển, vẽ các bản mờ dần */
    private updateTrail(dt: number, moving: boolean, c1: Color) {
        this.node.getWorldPosition(this.tmpW);
        const ws = this.node.worldScale.x || 1;
        this.trailT -= dt;
        if (this.trailT <= 0) {
            this.trailT = 0.05;
            if (moving) this.trailPos.unshift(this.tmpW.x, this.tmpW.y);
            else if (this.trailPos.length) this.trailPos.length -= 2; // đứng yên thì tàn ảnh tan dần
            if (this.trailPos.length > TRAIL_N * 2) this.trailPos.length = TRAIL_N * 2;
        }
        for (let i = 0; i < TRAIL_N; i++) {
            const tr = this.trail[i];
            const has = i * 2 + 1 < this.trailPos.length && i > 0;
            tr.node.active = has;
            if (!has) continue;
            tr.spriteFrame = this.sprite.spriteFrame;
            tr.node.setPosition((this.trailPos[i * 2] - this.tmpW.x) / ws, (this.trailPos[i * 2 + 1] - this.tmpW.y) / ws + 8 + this.body.position.y);
            this.tmpC.set(c1.r, c1.g, c1.b, 110 * (1 - i / TRAIL_N));
            tr.color = this.tmpC;
        }
    }

    private applyFrame() {
        if (this.poseT > 0 && this.pose) {
            let suf = this.pose === 'raise' ? 'raise' : this.pose + '_' + 'dulr'[this.dir];
            // hướng chưa có hình niệm phù thì dùng hình vung tay
            if (this.pose === 'cast' && !Sprites.has(this.base + '_' + suf)) suf = 'atk_' + 'dulr'[this.dir];
            const n = this.skin + '_' + suf;
            Sprites.setPose(this.sprite, Sprites.has(n) ? n : this.base + '_' + suf, this.anim ? this.anim[0][0] : n, 8);
            if (this.glow && this.glow.node.active) Sprites.setPose(this.glow, this.glowBase + '_glow_' + suf, this.glowAnim ? this.glowAnim[0][0] : '', 8);
            return;
        }
        if (this.anim) Sprites.setPose(this.sprite, this.anim[this.dir][this.frame], this.anim[0][0], 8);
        if (this.glow && this.glowAnim && this.glow.node.active) Sprites.setPose(this.glow, this.glowAnim[this.dir][this.frame], this.glowAnim[0][0], 8);
    }
}
