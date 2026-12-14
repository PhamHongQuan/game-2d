import { Graphics, Color, Node, Sprite } from 'cc';
import { TAU, mkNode, hex } from '../core/UI';
import { REALMS } from '../data/Realms';
import type { Realm, AuraStyle } from '../data/Realms';
import { Sprites } from './Sprites';

interface Mote { x: number; y: number; vy: number; vx: number; life: number; max: number; size: number; alt: boolean; flame: boolean; }
interface Ripple { t: number; }
interface Petal { x: number; y: number; vx: number; vy: number; rot: number; spin: number; life: number; max: number; }
interface Bolt { pts: number[]; life: number; max: number; big: boolean; }

const FOOT = -20; // cao độ mặt đất dưới chân (so với tâm nhân vật)
const INK = new Color(26, 26, 26, 255);
const BRONZE = new Color(192, 138, 40, 255);
const COFFIN_WOOD = new Color(58, 38, 24, 255);
const TASSEL = new Color(170, 52, 40, 255);
const KIEP_COL = new Color(200, 150, 255, 255); // tím sét Độ Kiếp
const KIEP_HOT = new Color(250, 240, 255, 255); // lõi trắng tím

/**
 * Aura theo cảnh giới — mỗi cảnh giới một biểu hiện riêng, KHÔNG cộng dồn
 * (chung cho mọi cảnh giới chỉ có quầng sáng dưới chân theo màu cảnh giới;
 *  4 cảnh giới đầu còn có thêm vòng tròn vẽ bằng code cho rõ — xem earlyRing):
 *  0 Luyện Khí : vòng linh khí xoáy + linh khí lấm tấm bốc lên dày
 *  1 Trúc Cơ   : trận văn 2 vòng xoay ngược nhau dưới chân
 *  2 Kết Đan   : 3 kim đan bay quanh người kéo vệt sáng
 *  3 Nguyên Anh: nguyên anh tiểu nhân sau vai (Avatar; thẻ chọn nhân vật vẽ bù trong Aura)
 *  4 Hoá Thần  : vòng linh hoả cháy quanh chân + hạt lửa
 *  5 Luyện Hư  : bát quái + gợn sóng không gian (tàn ảnh: Avatar)
 *  6 Hợp Thể   : pháp tướng khổng lồ sau lưng (Avatar; thẻ chọn nhân vật vẽ bù trong Aura)
 *  7 Đại Thừa  : Kiếm Tu ngự kiếm phi hành; Phù/Ma ngai/bệ + hào quang
 *  8 Độ Kiếp   : mây kiếp giáng sét, lôi quấn thân (quạt kiếm nhiễm lôi: Avatar)
 * Lớp dưới nhân vật là `node`; lớp đè lên nhân vật (mây kiếp, sét, hoa rơi...) là `front`.
 * Hình riêng aura_<cảnh giới> (art/, xem art/AURA.md) có trong atlas thì dùng hình, chưa có thì vẽ bằng code như cũ.
 * Phù Tu / Ma Tu dùng bộ riêng aura_phu_* / aura_ma_*; thiếu khung thì rơi về bộ Kiếm Tu.
 */
export class Aura {
    node: Node;
    /** lớp phía trước nhân vật — Game/Preview tự đặt vào layer phía trên nhân vật nếu muốn (mặc định cùng cha) */
    front: Node;
    /** thu gọn (thẻ chọn nhân vật): mây kiếp thấp hơn, không có cánh hoa bay xa */
    compact = false;
    /** thẻ chọn nhân vật: vẽ thêm nguyên anh / pháp tướng phía sau (trong trận Avatar đã lo phần này) */
    showRealmBack = false;
    private g: Graphics;
    private fg: Graphics;
    private motes: Mote[] = [];
    private acc = 0;
    private tmp = new Color();
    private cols1: Color[] = [];
    private cols2: Color[] = [];
    private bolts: Bolt[] = [];
    private boltT = 0;
    private strikeT = 1;
    private flashT = 0;
    private ripples: Ripple[] = [];
    private rippleT = 0;
    private petals: Petal[] = [];
    private petalT = 0;
    private trail: number[] = []; // vệt kim đan: [x, y, ...] theo thời gian
    /** sprite aura theo khoá (một hình dùng nhiều lần thì nhiều khoá); khoá không dùng trong khung này thì ẩn */
    private sprs: { [key: string]: Sprite } = {};
    private used: { [key: string]: boolean } = {};
    /** hệ hình ảnh: mỗi hệ dùng bộ aura_<hệ>_*, chưa có thì rơi về bộ Kiếm Tu */
    private style: AuraStyle;
    /** mặt đất phối cảnh: nén dọc 0.42, hình con xoay trong mặt phẳng này thành elip đúng phối cảnh */
    private groundNode: Node;

    constructor(parent: Node, realms: Realm[] = REALMS, style: AuraStyle = 'kiem') {
        this.style = style;
        this.node = mkNode('Aura', parent);
        this.g = this.node.addComponent(Graphics);
        this.front = mkNode('AuraFront', parent);
        this.fg = this.front.addComponent(Graphics);
        this.groundNode = mkNode('AuraGround', this.node, 0, FOOT);
        this.groundNode.setScale(1, 0.42, 1);
        for (const r of realms) {
            this.cols1.push(hex(r.c1));
            this.cols2.push(hex(r.c2));
        }
    }

    /** khung aura riêng của hệ; chưa có hình thì dùng bộ Kiếm Tu để không mất hiệu ứng */
    private own(slot: string): string {
        if (this.style === 'kiem') return 'aura_' + slot;
        const f = 'aura_' + this.style + '_' + slot;
        return Sprites.has(f) || Sprites.has(f + '_0') || this.style === 'thi' ? f : 'aura_' + slot;
    }

    /** cảnh 4: dải lửa riêng (aura_<hệ>_4_0..3) hoặc một hình đơn (aura_<hệ>_4) lặp quanh chân */
    private hasWreathArt(): boolean {
        if (this.style === 'kiem') return Sprites.has('aura_4_0');
        if (this.style === 'thi' && Sprites.has('aura_4_0')) return true; // mượn lửa Kiếm Tu, xem flameSprites
        return Sprites.has('aura_' + this.style + '_4') || Sprites.has('aura_' + this.style + '_4_0');
    }

    /** đặt vị trí cả 2 lớp */
    setPosition(x: number, y: number) {
        this.node.setPosition(x, y);
        this.front.setPosition(x, y);
    }

    /** phóng to cả 2 lớp (Tuyệt Kỹ phóng to nhân vật) */
    setScale(k: number) {
        if (this.node.scale.x === k) return;
        this.node.setScale(k, k, 1);
        this.front.setScale(k, k, 1);
    }

    private c(c: Color, a: number): Color {
        this.tmp.set(c.r, c.g, c.b, Math.max(0, Math.min(255, a)));
        return this.tmp;
    }

    update(dt: number, realm: number, t: number) {
        realm = Math.max(0, Math.min(this.cols1.length - 1, realm));
        const g = this.g, fg = this.fg;
        const c1 = this.cols1[realm], c2 = this.cols2[realm];
        const pulse = 0.5 + 0.5 * Math.sin(t * 3);
        g.clear();
        fg.clear();
        // front luôn nằm ngay trên node (cùng cha) để đè lên nhân vật khi cha cho phép
        if (this.front.parent === this.node.parent) this.front.setPosition(this.node.position);

        // ---- quầng sáng dưới chân + quanh thân: như nhau ở mọi cảnh giới, chỉ khác màu ----
        for (let i = 3; i >= 1; i--) {
            const rr = 22 + i * 8;
            g.fillColor = this.c(c1, 24 * (0.8 + pulse * 0.4));
            g.ellipse(0, FOOT, rr, rr * 0.42);
            g.fill();
        }
        for (let i = 1; i <= 3; i++) {
            g.fillColor = this.c(c1, 15 * (0.8 + pulse * 0.3));
            g.circle(0, 4, 26 + i * 7);
            g.fill();
        }

        // Thi Tu: màu lân hỏa tối nên thêm quầng sáng màu phụ và viền vòng dưới chân cho nổi trên nền cỏ
        if (this.style === 'thi') {
            g.fillColor = this.c(c2, 45 + 35 * pulse);
            g.ellipse(0, FOOT, 46, 46 * 0.42); g.fill();
            g.lineWidth = 2.5;
            g.strokeColor = this.c(c2, 150 + 70 * pulse);
            g.ellipse(0, FOOT, 50, 50 * 0.42); g.stroke();
        }

        // ---- 4 cảnh giới đầu của Kiếm Tu: vòng aura dưới chân vẽ bằng code cho rõ;
        // Phù Tu / Ma Tu đã có hình nền riêng nên không vẽ thêm để lõi khỏi rối ----
        if (realm <= 3 && this.style === 'kiem') this.earlyRing(g, t, realm, c1, c2, pulse);

        // ---- mỗi cảnh giới một biểu hiện riêng (không cộng dồn) ----
        // Thi Tu chưa có hình riêng: vẽ bằng code theo chất luyện thi
        const custom = this.style === 'thi' && this.thiAura(g, fg, dt, t, realm, c1, c2, pulse);
        if (!custom) switch (realm) {
            case 0: // Luyện Khí: vòng linh khí xoáy (hình riêng), hạt linh khí bên dưới
                this.groundSpr('khi', this.own('0'), 128, t * 25, 205 + 30 * pulse);
                break;
            case 1: // Trúc Cơ: trận văn xoay dưới chân, hai vòng ngược chiều
                if (!this.groundSpr('tran', this.own('1'), 128, t * 40, 235)) {
                    this.dashedRing(g, 42, t * 1.2, c1, 190, 10);
                    this.dashedRing(g, 30, -t * 0.8, c2, 120, 6);
                } else this.groundSpr('tran2', this.own('1'), 100, -t * 60, 160);
                break;
            case 2: // Kết Đan: kim đan bay quanh kéo vệt sáng
                this.goldenCores(g, fg, t, c1, c2);
                break;
            case 3: // Nguyên Anh: tiểu nhân trong suốt sau vai (thẻ chọn nhân vật chưa có Avatar)
                if (this.showRealmBack) this.realmBackSpirit(t);
                break;
            case 4: // Hoá Thần: vòng linh hoả
                if (!this.flameSprites(t, realm) && !this.wreathSprites(t)) this.flameWreath(g, t, realm, c1, c2, true);
                break;
            case 5: // Luyện Hư: bát quái + gợn sóng không gian (tàn ảnh: Avatar)
                if (!this.groundSpr('batquai', this.own('5'), 124, t * 28, 220)) this.bagua(g, t, realm, c1, c2);
                this.updateRipples(g, dt, realm, c1, c2);
                break;
            case 6: // Hợp Thể: pháp tướng khổng lồ sau lưng (thẻ chọn nhân vật chưa có Avatar)
                if (this.showRealmBack) this.realmBackGiant(t);
                break;
            case 7: { // Đại Thừa
                if (this.style === 'kiem') {
                    // Kiếm Tu: ngự kiếm phi hành — cự kiếm nằm ngang dưới chân
                    const bob = Math.sin(t * 5) * 1.4;
                    const sword = this.spr('kiem_sword', 'proj_bigsword', this.node, 150);
                    if (sword) {
                        sword.node.setPosition(0, FOOT + 6 + bob);
                        sword.node.angle = 90;
                        sword.color = this.tmp.set(230, 248, 255, 245);
                    }
                    // quầng kiếm quang + vệt gió dưới lưỡi
                    g.fillColor = this.c(c2, 45 + 20 * pulse);
                    g.ellipse(0, FOOT + 4 + bob, 78, 12);
                    g.fill();
                    g.lineWidth = 2;
                    g.strokeColor = this.c(c1, 150);
                    g.moveTo(-62, FOOT + 6 + bob); g.lineTo(62, FOOT + 6 + bob); g.stroke();
                    for (let i = 0; i < 3; i++) {
                        const k = (t * 2 + i / 3) % 1;
                        g.strokeColor = this.c(c2, 120 * (1 - k));
                        g.lineWidth = 2;
                        g.moveTo(-70 - k * 40, FOOT + 2 + i * 3); g.lineTo(-50 - k * 40, FOOT + 2 + i * 3); g.stroke();
                    }
                    break;
                }
                // Phù/Ma: ngai / bệ + hào quang
                const sen = this.spr('sen', this.own('7_sen'), this.node, 88);
                if (sen) {
                    const br = 1 + 0.04 * Math.sin(t * 2);
                    sen.node.setPosition(0, FOOT + 10);
                    sen.node.setScale(br, br, 1);
                    sen.color = this.tmp.set(255, 255, 255, 235);
                } else this.lotus(g, t, c1, c2);
                const halo = this.spr('halo', this.own('7_halo'), this.node, 80);
                if (halo) {
                    halo.node.setPosition(0, 30);
                    halo.node.angle = t * 20;
                    halo.color = this.tmp.set(255, 255, 255, 200 + 40 * pulse);
                } else this.sunHalo(g, t, realm, c1, c2);
                break;
            }
            case 8: // Độ Kiếp: lôi trận dưới chân + sóng kiếp quang
                this.kiepGround(g, t);
                break;
        }
        if (realm !== 2) this.trail.length = 0;
        if (realm !== 5) this.ripples.length = 0;

        // ---- hạt bốc lên: linh khí (Luyện Khí dày nhất) / lửa (Hoá Thần) ----
        this.updateMotes(g, dt, realm, c1, c2);

        // ---- lớp trước nhân vật ----
        if (realm === 4 && !this.hasWreathArt()) this.flameWreath(fg, t, realm, c1, c2, false); // có hình riêng thì flameSprites/wreathSprites đã vẽ cả nửa trước
        // cảnh 7 của Kiếm Tu giờ là ngự kiếm, không còn toà sen để rơi cánh
        this.petals.length = 0;
        if (realm === 8) this.storm(fg, dt, t, c1, c2);
        else { this.bolts.length = 0; this.flashT = 0; }
        // ẩn sprite aura không dùng trong khung này (vd. vừa lên cảnh giới mới)
        for (const k in this.sprs) {
            if (!this.used[k]) this.sprs[k].node.active = false;
        }
        this.used = {};
    }

    /** aura Thi Tu theo cảnh giới; false = dùng cách chung của mọi hệ */
    private thiAura(g: Graphics, fg: Graphics, dt: number, t: number, realm: number, c1: Color, c2: Color, pulse: number): boolean {
        if (Sprites.has('aura_thi_' + realm)) return false;
        switch (realm) {
            case 0: { // Dưỡng Thi: khói xác xoáy dưới chân
                for (let i = 0; i < 12; i++) {
                    const a = i * TAU / 12 + t * 0.8, R = 38 + 4 * Math.sin(t * 2 + i);
                    g.fillColor = this.c(i % 2 ? c1 : c2, 70 + 40 * Math.sin(t * 3 + i * 1.7));
                    g.ellipse(Math.cos(a) * R, FOOT + Math.sin(a) * R * 0.42, 9, 4.5);
                    g.fill();
                }
                return true;
            }
            case 1: { // Khu Thi: trận dây mực, hai khung vuông xoay ngược chiều
                for (const [R, rot, col, a] of [[46, t * 0.5, INK, 210], [32, -t * 0.7, c2, 170]] as [number, number, Color, number][]) {
                    g.lineWidth = 2;
                    g.strokeColor = this.c(col, a);
                    for (let k = 0; k <= 4; k++) {
                        const ang = rot + k * TAU / 4, x = Math.cos(ang) * R, y = FOOT + Math.sin(ang) * R * 0.42;
                        if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
                    }
                    g.stroke();
                }
                g.fillColor = this.c(c1, 40 + 30 * pulse);
                g.ellipse(0, FOOT, 22, 9); g.fill();
                return true;
            }
            case 2: { // Thiết Thi: ba chuông dẫn thi bay vòng quanh người, lắc qua lại như đang rung
                for (let i = 0; i < 3; i++) {
                    const a = t * 1.4 + i * TAU / 3, sy = Math.sin(a), sw = Math.sin(t * 9 + i * 2) * 0.25;
                    const x = Math.cos(a) * 40, y = 16 + sy * 14 + Math.sin(t * 4 + i) * 2, gr = sy > 0 ? g : fg;
                    const s = this.spr('chuong' + i, 'skill_thi_chuong', gr === fg ? this.front : this.node, 30);
                    if (s) {
                        gr.fillColor = this.c(c2, 60);
                        gr.circle(x, y, 13); gr.fill(); // quầng lân hỏa sau chuông
                        s.node.setPosition(x, y);
                        s.node.angle = sw * 57.3;
                    } else this.thiBell(gr, x, y, c2, 1.7, sw);
                }
                return true;
            }
            case 5: { // Dạ Xoa: sáu quan tài nhỏ xếp vòng dưới chân, gợn sóng không gian
                for (let i = 0; i < 6; i++) {
                    const a = i * TAU / 6 + t * 0.4, sy = Math.sin(a);
                    this.thiCoffin(sy > 0 ? g : fg, Math.cos(a) * 48, FOOT + 6 + sy * 20, 0.55, c1);
                }
                this.updateRipples(g, dt, realm, c1, c2);
                return true;
            }
            case 7: { // Kim Thân Thi: quan tài lớn dựng sau lưng, toả khí xác
                // thay khối elip đặc: quầng mờ nhiều lớp toả dần ra, vòng lân hỏa xoay quanh quan tài
                for (let i = 4; i >= 1; i--) {
                    g.fillColor = this.c(c2, (10 + 6 * pulse) * (5 - i) * 0.5);
                    g.circle(0, 36, 14 + i * 9); g.fill();
                }
                for (let i = 0; i < 10; i++) {
                    const a = t * 0.8 + i * TAU / 10, x = Math.cos(a) * 40, y = 36 + Math.sin(a) * 46;
                    const r = 2.2 + 0.8 * Math.sin(t * 6 + i * 1.3);
                    g.fillColor = this.c(c2, 70);
                    g.circle(x, y, r * 2.4); g.fill();
                    g.fillColor = this.c(Color.WHITE, 220);
                    g.circle(x, y, r); g.fill();
                }
                const s = this.spr('thiquan', 'skill_quan_tai', this.node, 96);
                if (s) {
                    s.node.setPosition(0, 34 + Math.sin(t * 1.5) * 2);
                    s.color = this.tmp.set(255, 255, 255, 215);
                } else this.thiCoffin(g, 0, 34, 2.2, c1);
                return true;
            }
        }
        return false;
    }

    /** chuông dẫn thi: quai trên, thân loe xuống, viền mực, tua đỏ; k phóng to, sw nghiêng (radian) */
    private thiBell(g: Graphics, x: number, y: number, c: Color, k = 1, sw = 0) {
        const cs = Math.cos(sw), sn = Math.sin(sw);
        // điểm (dx, dy) quanh quai chuông, xoay theo độ nghiêng
        const P = (dx: number, dy: number): [number, number] => [x + (dx * cs + dy * sn) * k, y + 8 * k + (dy * cs - dx * sn) * k];
        g.fillColor = this.c(c, 70);
        g.circle(x, y, 9 * k); g.fill();
        const body: [number, number][] = [P(-3, -2), P(3, -2), P(6, -11), P(7, -14), P(-7, -14), P(-6, -11)];
        g.fillColor = this.c(BRONZE, 245);
        body.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
        g.close(); g.fill();
        g.strokeColor = this.c(INK, 230);
        g.lineWidth = Math.max(1, k * 0.8);
        body.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
        g.close(); g.stroke();
        let [qx, qy] = P(0, 0);
        g.circle(qx, qy, 2 * k); g.stroke();
        [qx, qy] = P(0, -15.5);
        g.fillColor = this.c(c, 230);
        g.circle(qx, qy, 1.6 * k); g.fill();
        const [tx, ty] = P(0, -17), [ux, uy] = P(0, -21);
        g.strokeColor = this.c(TASSEL, 230);
        g.lineWidth = Math.max(1, k);
        g.moveTo(tx, ty); g.lineTo(ux, uy); g.stroke();
    }

    private thiCoffin(g: Graphics, x: number, y: number, k: number, glow: Color) {
        g.fillColor = this.c(glow, 60);
        g.ellipse(x, y, 13 * k, 18 * k); g.fill();
        g.fillColor = this.c(COFFIN_WOOD, 240);
        g.moveTo(x - 6 * k, y - 13 * k); g.lineTo(x + 6 * k, y - 13 * k); g.lineTo(x + 8 * k, y + 7 * k);
        g.lineTo(x, y + 12 * k); g.lineTo(x - 8 * k, y + 7 * k); g.close(); g.fill();
        g.strokeColor = this.c(INK, 230);
        g.lineWidth = Math.max(1, k);
        g.moveTo(x - 7 * k, y - 2 * k); g.lineTo(x + 7 * k, y + 2 * k); g.stroke();
    }

    /** sprite aura theo khoá; null nếu atlas chưa có hình (khi đó vẽ bằng code) */
    private spr(key: string, frame: string, layer: Node, size: number): Sprite | null {
        if (!Sprites.has(frame)) return null;
        let s = this.sprs[key];
        if (!s) s = this.sprs[key] = Sprites.make(layer, frame, size, size);
        if (s.node.parent !== layer) s.node.setParent(layer);
        Sprites.set(s, frame);
        s.node.active = true;
        this.used[key] = true;
        return s;
    }

    /** hình trận / vòng nằm trên mặt đất dưới chân, xoay rot độ trong mặt phẳng đất */
    private groundSpr(key: string, frame: string, size: number, rot: number, alpha: number, sc = 1): boolean {
        const s = this.spr(key, frame, this.groundNode, size);
        if (!s) return false;
        s.node.setPosition(0, 0);
        s.node.angle = rot;
        s.node.setScale(sc, sc, 1);
        s.color = this.tmp.set(255, 255, 255, alpha);
        return true;
    }

    /** Hoá Thần bằng hình riêng: 14 lưỡi lửa (dải aura_4_0..3) quanh chân, nửa trước đè lên người */
    private flameSprites(t: number, realm: number): boolean {
        let base = 'aura_4';
        // Thi Tu chưa có dải lửa riêng: mượn lửa Kiếm Tu, nhuộm lân hỏa
        const thi = this.style === 'thi' && !Sprites.has('aura_thi_4_0');
        if (this.style !== 'kiem' && !thi) {
            const own = 'aura_' + this.style + '_4';
            if (!Sprites.has(own + '_0')) return false; // hệ khác dùng hình đơn -> wreathSprites
            base = own;
        }
        if (!Sprites.has(base + '_0')) return false;
        const n = 14, R = 34 + realm * 2;
        for (let i = 0; i < n; i++) {
            const a = i * TAU / n + t * 0.6, sy = Math.sin(a);
            const front = sy <= 0; // nửa dưới quỹ đạo = gần người xem
            const fl = 0.75 + 0.25 * Math.sin(t * 11 + i * 2.1);
            const s = this.spr('lua' + i, base + '_' + (Math.floor(t * 10 + i * 1.7) % 4), front ? this.front : this.node, 26);
            if (!s) return false;
            s.node.setPosition(Math.cos(a) * R, FOOT + sy * R * 0.42 + 11 * fl);
            s.node.setScale(1, fl, 1);
            s.color = thi ? this.tmp.set(120, 255, 225, 235) : this.tmp.set(255, 255, 255, 235);
        }
        return true;
    }

    /** cảnh 4 của hệ khác: một hình đơn lặp quanh chân, nửa trước đè lên người */
    private wreathSprites(t: number): boolean {
        if (this.style === 'kiem') return false;
        const f = 'aura_' + this.style + '_4';
        if (!Sprites.has(f) || Sprites.has(f + '_0')) return false;
        const n = 10, R = 34;
        for (let i = 0; i < n; i++) {
            const a = i * TAU / n + t * 0.5, sy = Math.sin(a);
            const front = sy <= 0;
            const fl = 0.8 + 0.2 * Math.sin(t * 9 + i * 2);
            const s = this.spr('wr' + i, f, front ? this.front : this.node, 28);
            if (!s) return false;
            s.node.setPosition(Math.cos(a) * R, FOOT + sy * R * 0.42 + 8 * fl);
            s.node.setScale(1, fl, 1);
            s.color = this.tmp.set(255, 255, 255, 235);
        }
        return true;
    }

    // =====================================================================
    /**
     * Vòng aura dưới chân cho 4 cảnh giới đầu (Luyện Khí → Nguyên Anh).
     * Hình atlas của Luyện Khí / Trúc Cơ chỉ phủ quanh bàn chân nên bị nhân vật che gần hết;
     * Kết Đan và Nguyên Anh lại không có hình dưới đất. Vẽ thêm quầng + 2 vòng đồng tâm xoay
     * ngược chiều để cảnh giới nào cũng thấy rõ vòng aura, cả khi atlas thiếu hình.
     */
    private earlyRing(g: Graphics, t: number, realm: number, c1: Color, c2: Color, pulse: number) {
        // thẻ chọn nhân vật thu nhỏ sẵn (aura phóng 1.9): vòng nhỏ lại cho vừa khung
        const R = (this.compact ? 50 : 66) + realm * 4;
        g.fillColor = this.c(c1, 55 + 20 * pulse);
        g.ellipse(0, FOOT, R, R * 0.42);
        g.fill();
        g.lineWidth = 3;
        g.strokeColor = this.c(c1, 165 + 50 * pulse);
        g.ellipse(0, FOOT, R, R * 0.42);
        g.stroke();
        this.dashedRing(g, R * 0.72, t * (realm % 2 ? -0.9 : 0.6), c2, 190, 10 + realm * 2);
    }

    private dashedRing(g: Graphics, R: number, rot: number, c: Color, alpha: number, segs: number) {
        g.lineWidth = 2;
        g.strokeColor = this.c(c, alpha);
        for (let s = 0; s < segs; s++) {
            const a0 = rot + s * TAU / segs;
            for (let j = 0; j <= 4; j++) {
                const a = a0 + j * (TAU / segs) * 0.12;
                const x = Math.cos(a) * R, y = FOOT + Math.sin(a) * R * 0.42;
                if (j === 0) g.moveTo(x, y); else g.lineTo(x, y);
            }
        }
        g.stroke();
    }

    private bagua(g: Graphics, t: number, realm: number, c1: Color, c2: Color) {
        const R = 50 + realm * 2;
        g.lineWidth = 2;
        g.strokeColor = this.c(c1, 160);
        for (let i = 0; i <= 8; i++) {
            const a = t * 0.5 + i * TAU / 8;
            const x = Math.cos(a) * R, y = FOOT + Math.sin(a) * R * 0.42;
            if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
        // 8 quẻ: 3 vạch mỗi cạnh
        g.lineWidth = 2;
        g.strokeColor = this.c(c2, 200);
        for (let i = 0; i < 8; i++) {
            const a = t * 0.5 + (i + 0.5) * TAU / 8;
            const tx = -Math.sin(a) * 6, ty = Math.cos(a) * 6 * 0.42;
            for (let l = 0; l < 3; l++) {
                const rr = R * (0.86 - l * 0.08);
                const mx = Math.cos(a) * rr, my = FOOT + Math.sin(a) * rr * 0.42;
                const broken = ((i >> l) & 1) === 1; // hào đứt / liền
                if (broken) {
                    g.moveTo(mx - tx, my - ty); g.lineTo(mx - tx * 0.25, my - ty * 0.25);
                    g.moveTo(mx + tx * 0.25, my + ty * 0.25); g.lineTo(mx + tx, my + ty);
                } else {
                    g.moveTo(mx - tx, my - ty); g.lineTo(mx + tx, my + ty);
                }
            }
        }
        g.stroke();
        // âm dương ở tâm
        g.fillColor = this.c(c2, 60);
        g.ellipse(0, FOOT, 16, 16 * 0.42);
        g.fill();
    }

    private updateRipples(g: Graphics, dt: number, realm: number, c1: Color, c2: Color) {
        this.rippleT -= dt;
        if (this.rippleT <= 0) {
            this.rippleT = realm >= 8 ? 0.6 : 0.95;
            this.ripples.push({ t: 0 });
        }
        const LIFE = 1.3;
        for (let i = this.ripples.length - 1; i >= 0; i--) {
            const r = this.ripples[i];
            r.t += dt;
            if (r.t >= LIFE) { this.ripples.splice(i, 1); continue; }
            const k = r.t / LIFE;
            const R = 24 + k * (90 + realm * 4);
            g.lineWidth = 3 * (1 - k) + 1;
            g.strokeColor = this.c(k < 0.5 ? c2 : c1, 170 * (1 - k));
            g.ellipse(0, FOOT, R, R * 0.42);
            g.stroke();
        }
    }

    /** vòng lửa: các lưỡi lửa nhấp nháy quanh chân. back = nửa sau (vẽ dưới người), còn lại = nửa trước */
    private flameWreath(g: Graphics, t: number, realm: number, c1: Color, c2: Color, back: boolean) {
        const n = 14, R = 34 + realm * 2;
        for (let i = 0; i < n; i++) {
            const a = i * TAU / n + t * 0.6;
            const sy = Math.sin(a);
            if ((sy > 0) !== back) continue; // sin > 0: phía sau (xa người xem)
            const x = Math.cos(a) * R, y = FOOT + sy * R * 0.42;
            const fl = 0.6 + 0.4 * Math.sin(t * 11 + i * 2.1) * Math.sin(t * 7 + i);
            const h = (14 + realm * 2.2) * (0.7 + 0.5 * fl);
            const w = 5 + realm * 0.4;
            g.fillColor = this.c(c1, 150);
            g.moveTo(x - w, y); g.lineTo(x + w * 0.3 * Math.sin(t * 9 + i), y + h); g.lineTo(x + w, y); g.close();
            g.fill();
            g.fillColor = this.c(c2, 210);
            g.moveTo(x - w * 0.45, y); g.lineTo(x, y + h * 0.6); g.lineTo(x + w * 0.45, y); g.close();
            g.fill();
        }
    }

    private sunHalo(g: Graphics, t: number, realm: number, c1: Color, c2: Color) {
        const hx = 0, hy = 30, big = realm >= 8 ? 1.2 : 1;
        // quầng
        for (let i = 3; i >= 1; i--) {
            g.fillColor = this.c(c2, 22 * i);
            g.circle(hx, hy, (16 + i * 7) * big);
            g.fill();
        }
        // tia dài / ngắn xen kẽ xoay chậm
        g.lineWidth = 2.5;
        g.strokeColor = this.c(c2, 220);
        for (let i = 0; i < 16; i++) {
            const a = i * TAU / 16 + t * 0.35;
            const r0 = 20 * big, r1 = (i % 2 ? 30 : 42) * big * (0.95 + 0.05 * Math.sin(t * 3 + i));
            g.moveTo(hx + Math.cos(a) * r0, hy + Math.sin(a) * r0);
            g.lineTo(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1);
        }
        g.stroke();
        g.lineWidth = 3;
        g.strokeColor = this.c(c1, 230);
        g.circle(hx, hy, 18 * big);
        g.stroke();
    }

    /** toà sen 2 tầng cánh nở dưới chân */
    private lotus(g: Graphics, t: number, c1: Color, c2: Color) {
        const breathe = 1 + 0.04 * Math.sin(t * 2);
        const layers = [{ n: 10, R: 46, len: 22, col: c1, a: 170, rot: t * 0.15 }, { n: 8, R: 30, len: 18, col: c2, a: 220, rot: -t * 0.2 }];
        for (const L of layers) {
            for (let i = 0; i < L.n; i++) {
                const a = L.rot + i * TAU / L.n;
                const ux = Math.cos(a), uy = Math.sin(a) * 0.42;
                const bx = ux * L.R * 0.55 * breathe, by = FOOT + uy * L.R * 0.55 * breathe;
                const tx = ux * (L.R + L.len) * breathe, ty = FOOT + uy * (L.R + L.len) * breathe + 6; // mũi cánh hơi vểnh lên
                const px = -uy / 0.42 * 9, py = ux * 0.42 * 9;
                g.fillColor = this.c(L.col, L.a);
                g.moveTo(bx, by);
                g.quadraticCurveTo(bx + (tx - bx) * 0.5 + px, by + (ty - by) * 0.5 + py, tx, ty);
                g.quadraticCurveTo(bx + (tx - bx) * 0.5 - px, by + (ty - by) * 0.5 - py, bx, by);
                g.fill();
            }
        }
        g.fillColor = this.c(c2, 140);
        g.ellipse(0, FOOT, 22, 22 * 0.42);
        g.fill();
    }

    private updateMotes(g: Graphics, dt: number, realm: number, c1: Color, c2: Color) {
        // Luyện Khí: linh khí là biểu hiện chính nên dày; Hoá Thần: hạt lửa; còn lại thưa nhẹ
        const thi = this.style === 'thi'; // Thi Tu: lân hỏa bốc lên ở mọi cảnh giới
        const rate = realm === 0 ? 34 : realm === 4 ? 40 : thi ? 14 : 8;
        const flame = realm === 4 && this.style !== 'phu' && !thi; // Phù Tu không dùng hạt lửa ở cảnh Phù Tông
        this.acc += dt * rate;
        while (this.acc >= 1) {
            this.acc -= 1;
            const life = 0.8 + Math.random() * 0.7;
            this.motes.push({
                x: (Math.random() - 0.5) * (realm === 0 ? 56 : 40), y: -22 + Math.random() * 30,
                vx: (Math.random() - 0.5) * 8,
                vy: 20 + Math.random() * 30 + (flame ? 25 : 0),
                life, max: life,
                size: 1.2 + Math.random() * 1.4 + (flame ? 1.2 : 0),
                alt: Math.random() < 0.4, flame,
            });
        }
        for (let i = this.motes.length - 1; i >= 0; i--) {
            const m = this.motes[i];
            m.life -= dt;
            if (m.life <= 0) { this.motes[i] = this.motes[this.motes.length - 1]; this.motes.pop(); continue; }
            m.x += m.vx * dt; m.y += m.vy * dt;
            const k = m.life / m.max;
            const a = 230 * Math.min(1, (1 - k) * 5) * k;
            if (thi) { // đốm lân hỏa: quầng mờ, lõi sáng, lắc lư khi bay lên
                const x = m.x + Math.sin((m.max - m.life) * 5 + m.size * 7) * 5, r = m.size * (0.7 + 0.5 * k);
                g.fillColor = this.c(c2, a * 0.3);
                g.circle(x, m.y, r * 2.6); g.fill();
                g.fillColor = this.c(c2, a);
                g.circle(x, m.y, r * 1.2); g.fill();
                g.fillColor = this.c(Color.WHITE, a * 0.9);
                g.circle(x, m.y, r * 0.55); g.fill();
                continue;
            }
            g.fillColor = this.c(m.alt || this.style === 'thi' ? c2 : c1, a);
            if (m.flame) {
                const s = m.size * (0.5 + k * 0.7);
                g.moveTo(m.x - s, m.y); g.lineTo(m.x, m.y + s * 2.4); g.lineTo(m.x + s, m.y); g.close();
                g.fill();
                g.circle(m.x, m.y, s);
            } else {
                g.circle(m.x, m.y, m.size * (0.5 + 0.5 * k));
            }
            g.fill();
        }
    }

    /** kim đan: viên lớn có vệt sáng; nửa vòng phía trước vẽ đè lên người */
    private goldenCores(g: Graphics, fg: Graphics, t: number, c1: Color, c2: Color) {
        const n = 3, size = 1.15;
        // vệt sáng của viên đầu tiên
        const a0 = t * 2.2;
        this.trail.unshift(Math.cos(a0) * 32, 8 + Math.sin(a0) * 13);
        if (this.trail.length > 28) this.trail.length = 28;
        for (let i = 0; i < n; i++) {
            const a = a0 + i * TAU / n;
            const x = Math.cos(a) * 32, y = 8 + Math.sin(a) * 13;
            const gr = Math.sin(a) < 0 ? fg : g; // nửa dưới quỹ đạo = trước người
            if (i === 0) {
                for (let j = 2; j < this.trail.length; j += 2) {
                    const k = 1 - j / this.trail.length;
                    g.fillColor = this.c(c1, 120 * k);
                    g.circle(this.trail[j], this.trail[j + 1], 4.5 * k * size);
                    g.fill();
                }
            }
            const dan = this.spr('dan' + i, this.own('2'), gr === fg ? this.front : this.node, 20);
            if (dan) {
                dan.node.setPosition(x, y);
                gr.fillColor = this.c(c1, 60);
                gr.circle(x, y, 11 * size); gr.fill(); // quầng mờ sau viên đan
                continue;
            }
            gr.fillColor = this.c(c1, 80);
            gr.circle(x, y, 9 * size); gr.fill();
            gr.fillColor = this.c(c1, 220);
            gr.circle(x, y, 5 * size); gr.fill();
            gr.fillColor = this.c(c2, 255);
            gr.circle(x - 1.2, y + 1.2, 2.2 * size); gr.fill();
        }
    }

    /** thẻ chọn nhân vật: nguyên anh tiểu nhân sau vai, bán trong suốt, lơ lửng */
    private realmBackSpirit(t: number) {
        const s = this.spr('nguyenanh', this.own('3'), this.node, 30);
        if (!s) return;
        s.node.setPosition(-28, 20 + Math.sin(t * 2) * 1.6);
        s.color = this.tmp.set(255, 255, 255, 190 + 40 * Math.sin(t * 3));
    }

    /** thẻ chọn nhân vật: pháp tướng khổng lồ sau lưng, thở nhịp nhàng */
    private realmBackGiant(t: number) {
        const s = this.spr('phaptuong', this.own('6'), this.node, 84);
        if (!s) return;
        const breath = 1 + 0.03 * Math.sin(t * 1.6);
        s.node.setPosition(0, 7.5);
        s.node.setScale(breath, breath, 1);
        s.color = this.tmp.set(255, 255, 255, 155 + 25 * Math.sin(t * 1.6));
    }

    private updatePetals(fg: Graphics, dt: number, c2: Color) {
        this.petalT -= dt;
        if (this.petalT <= 0) {
            this.petalT = 0.18;
            const life = 1.6 + Math.random() * 0.8;
            const top = this.compact ? 50 : 80;
            this.petals.push({ x: (Math.random() - 0.5) * 120, y: top + Math.random() * 30, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 20, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 4, life, max: life });
        }
        for (let i = this.petals.length - 1; i >= 0; i--) {
            const p = this.petals[i];
            p.life -= dt;
            if (p.life <= 0) { this.petals.splice(i, 1); continue; }
            p.x += (p.vx + Math.sin(p.life * 3) * 15) * dt;
            p.y += p.vy * dt;
            p.rot += p.spin * dt;
            const k = p.life / p.max;
            const ux = Math.cos(p.rot) * 4, uy = Math.sin(p.rot) * 4;
            fg.fillColor = this.c(c2, 220 * Math.min(1, k * 2));
            fg.moveTo(p.x - ux, p.y - uy);
            fg.quadraticCurveTo(p.x - uy * 0.6, p.y + ux * 0.6, p.x + ux, p.y + uy);
            fg.quadraticCurveTo(p.x + uy * 0.6, p.y - ux * 0.6, p.x - ux, p.y - uy);
            fg.fill();
        }
    }

    /** lôi trận Độ Kiếp: trận văn tím xoay dưới chân, hai vòng đứt nét ngược chiều, sóng kiếp quang lan ra theo nhịp */
    private kiepGround(g: Graphics, t: number) {
        // có hình lôi trận riêng thì dùng nguyên màu; chưa có thì mượn trận văn Trúc Cơ nhuộm tím
        const own = this.groundSpr('kiep_tran', this.own('8_tran'), 160, t * 20, 235);
        // Thi Tu: vòng quan tài của Luyện Hư nhuộm tím kiếp lôi, cả nghĩa địa xoay quanh chân
        const alt = this.style === 'thi' ? this.own('5') : this.own('1');
        if (!own && this.groundSpr('kiep_tran', alt, this.style === 'thi' ? 170 : 150, t * 30, 220)) this.sprs['kiep_tran'].color = this.tmp.set(205, 175, 255, 220);
        this.dashedRing(g, 58, t * 0.9, KIEP_COL, 200, 12);
        this.dashedRing(g, 46, -t * 1.4, KIEP_HOT, 150, 8);
        for (let i = 0; i < 2; i++) {
            const k = (t * 0.7 + i * 0.5) % 1, r = 24 + 70 * k;
            g.lineWidth = 3 * (1 - k) + 1;
            g.strokeColor = this.c(KIEP_COL, 200 * (1 - k));
            g.ellipse(0, FOOT, r, r * 0.42);
            g.stroke();
        }
    }

    /** thiên lôi dồn dập giáng thẳng xuống người, lôi điện quấn thân dày đặc */
    private storm(fg: Graphics, dt: number, t: number, c1: Color, c2: Color) {
        // sét Độ Kiếp dùng tông tím-trắng, khác sét vàng-xanh của Thiên Lôi Kiếm Quyết
        c1 = KIEP_HOT; c2 = KIEP_COL;
        const sky = this.compact ? 90 : 130; // sét đánh từ trên cao xuống
        // sét giáng xuống người
        this.strikeT -= dt;
        if (this.strikeT <= 0) {
            this.strikeT = 0.55 + Math.random() * 0.6;
            this.addBolt((Math.random() - 0.5) * 50, sky, (Math.random() - 0.5) * 8, 18, 8, true);
            if (Math.random() < 0.4) this.addBolt((Math.random() - 0.5) * 70, sky, (Math.random() - 0.5) * 20, 10, 7, true);
            this.flashT = 0.25;
        }
        if (this.flashT > 0) {
            this.flashT -= dt;
            const k = Math.max(0, this.flashT / 0.25);
            fg.fillColor = this.c(c2, 120 * k);
            fg.circle(0, 6, 34 + (1 - k) * 30);
            fg.fill();
            fg.lineWidth = 3;
            fg.strokeColor = this.c(c2, 220 * k);
            fg.ellipse(0, FOOT, 30 + (1 - k) * 70, (30 + (1 - k) * 70) * 0.42);
            fg.stroke();
        }
        // lôi quấn thân
        this.boltT -= dt;
        if (this.boltT <= 0) {
            this.boltT = 0.05 + Math.random() * 0.06;
            const a = Math.random() * TAU;
            this.addBolt(Math.cos(a) * 12, 4 + Math.sin(a) * 12, Math.cos(a) * 40, 4 + Math.sin(a) * 34, 4, false);
        }
        for (let i = this.bolts.length - 1; i >= 0; i--) {
            const b = this.bolts[i];
            b.life -= dt;
            if (b.life <= 0) { this.bolts.splice(i, 1); continue; }
            const k = b.life / b.max;
            // viền tím dày, lõi trắng mảnh
            for (let pass = 0; pass < 2; pass++) {
                fg.lineWidth = b.big ? (pass ? 3 : 8) : (pass ? 1.2 : 3.5);
                fg.strokeColor = this.c(pass ? c1 : c2, 255 * k);
                fg.moveTo(b.pts[0], b.pts[1]);
                for (let j = 2; j < b.pts.length; j += 2) fg.lineTo(b.pts[j], b.pts[j + 1]);
                fg.stroke();
            }
        }
    }

    private addBolt(x0: number, y0: number, x1: number, y1: number, segs: number, big: boolean) {
        const pts: number[] = [x0, y0];
        const len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
        for (let i = 1; i < segs; i++) {
            const k = i / segs;
            pts.push(x0 + (x1 - x0) * k + (Math.random() - 0.5) * len * 0.25, y0 + (y1 - y0) * k + (Math.random() - 0.5) * len * 0.08);
        }
        pts.push(x1, y1);
        const life = big ? 0.22 : 0.13;
        this.bolts.push({ pts, life, max: life, big });
    }

    clear() {
        this.motes.length = 0;
        this.bolts.length = 0;
        this.ripples.length = 0;
        this.petals.length = 0;
        this.trail.length = 0;
        this.g.clear();
        this.fg.clear();
    }
}
