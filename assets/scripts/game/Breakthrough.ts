import { Graphics, Node, Sprite, Color, UITransform } from 'cc';
import { mkNode } from '../core/UI';
import { REALMS } from '../data/Realms';
import { Sprites } from './Sprites';
import { Fx } from './Fx';
import { Audio } from '../core/Audio';

/** tiếng đột phá cảnh giới, dùng chung mọi nhân vật: chỉ Độ Kiếp có sấm, các cảnh giới khác thêm tiếng thiên quang */
export function realmSfx(realm: number) {
    const loi = realm === 8;
    // tiếng sấm nhỏ hơn hẳn tiếng đột phá, phát cùng lúc thì bị át: hạ tiếng đột phá khi có sấm
    Audio.play('canh_gioi', loi ? 0.5 : 1);
    Audio.play(loi ? 'canh_gioi_loi' : 'canh_gioi_do_kiep');
}

/**
 * Hiệu ứng lên cảnh giới mới (breakthrough animation)
 * - Hiển thị hình ảnh cảnh giới kèm particle effects
 * - Animation 3 giai đoạn: xuất hiện, phóng to xoay, mờ dần
 * - Tổng thời gian: 1.0 giây
 */
export class Breakthrough {
    private node: Node;
    private fg: Graphics;
    private fx: Fx;

    private active = false;
    private t = 0;
    private duration = 1.0;
    private realm = 0;
    private x = 0;
    private y = 0;

    private sprite: Sprite | null = null;
    private spriteNode: Node | null = null;

    private onEnd?: () => void;

    constructor(parent: Node, fx: Fx) {
        this.node = mkNode('Breakthrough', parent);
        this.fg = this.node.addComponent(Graphics);
        this.fx = fx;
    }

    /**
     * Phát hiệu ứng lên cảnh giới thứ realm
     * @param realm 0-8 (Luyện Khí đến Độ Kiếp)
     * @param x vị trí X nhân vật
     * @param y vị trí Y nhân vật
     * @param callback hàm gọi khi animation kết thúc
     */
    play(realm: number, x: number = 0, y: number = 0, callback?: () => void): void {
        if (realm < 0 || realm >= REALMS.length) return;

        this.active = true;
        this.t = 0;
        this.realm = realm;
        this.x = x;
        this.y = y;
        this.onEnd = callback;

        // Khởi tạo sprite nếu chưa có
        this.createSprite();
    }

    private createSprite(): void {
        const frameName = `breakthrough_${this.realm}`;

        if (!Sprites.has(frameName)) {
            console.warn(`Breakthrough sprite not found: ${frameName}`);
            this.active = false;
            return;
        }

        // Tạo node và sprite nếu chưa có
        if (!this.spriteNode) {
            this.spriteNode = mkNode('BreakthroughSprite', this.node);
            this.sprite = Sprites.make(this.spriteNode, frameName, 200, 200);
        } else {
            if (!this.sprite) {
                this.sprite = Sprites.make(this.spriteNode, frameName, 200, 200);
            } else {
                Sprites.set(this.sprite, frameName);
            }
        }

        if (this.sprite && this.spriteNode) {
            this.spriteNode.setPosition(this.x, this.y);
            this.sprite.node.active = true;
        }
    }

    private getPhase(k: number): number {
        // k: 0-1 (0 = bắt đầu, 1 = kết thúc)
        if (k < 0.3) return 1; // Phase 1: 0-0.3
        if (k < 0.7) return 2; // Phase 2: 0.3-0.7
        return 3; // Phase 3: 0.7-1.0
    }

    update(dt: number): void {
        if (!this.active) return;

        this.t += dt;
        const k = Math.min(1, this.t / this.duration);

        const c1 = REALMS[this.realm].c1;
        const c2 = REALMS[this.realm].c2;
        const col1 = this.hexToColor(c1);
        const col2 = this.hexToColor(c2);

        // Vẽ hiệu ứng nền
        this.fg.clear();

        const phase = this.getPhase(k);

        if (phase === 1) {
            // Phase 1 (0-0.3): Xuất hiện, phát sáng
            const pk = k / 0.3; // 0-1
            this.updatePhase1(pk, col1, col2);
        } else if (phase === 2) {
            // Phase 2 (0.3-0.7): Phóng to, xoay, hạt bốc lên
            const pk = (k - 0.3) / 0.4; // 0-1
            this.updatePhase2(pk, col1, col2);
        } else {
            // Phase 3 (0.7-1.0): Mờ dần, flash cuối
            const pk = (k - 0.7) / 0.3; // 0-1
            this.updatePhase3(pk, col1, col2);
        }

        // Cập nhật sprite
        if (this.sprite && this.spriteNode) {
            const sc = this.getScale(k);
            const alpha = this.getAlpha(k);

            this.spriteNode.setScale(sc, sc, 1);
            this.spriteNode.angle = this.getRotation(k);

            const color = new Color(255, 255, 255, Math.round(255 * alpha));
            this.sprite.color = color;
        }

        // Kết thúc animation
        if (k >= 1) {
            this.active = false;
            if (this.sprite) this.sprite.node.active = false;
            this.fg.clear();
            if (this.onEnd) this.onEnd();
        }
    }

    private updatePhase1(k: number, col1: Color, col2: Color): void {
        // k: 0-1 (Phase 1)
        // Nhân vật phát sáng, hình ảnh xuất hiện từ từ

        // Vòng sáng mở rộng từ từ
        const radius = 30 + k * 50;
        const alpha = 150 * (1 - k);
        this.fg.lineWidth = 3;
        this.fg.strokeColor = this.c(col1, alpha);
        this.fg.circle(this.x, this.y, radius);
        this.fg.stroke();

        // Flash sáng lên
        const flashAlpha = 50 * (1 - k);
        this.fg.fillColor = this.c(col1, flashAlpha);
        this.fg.circle(this.x, this.y, 40);
        this.fg.fill();

        // Hạt linh lực bốc lên từ từ
        if (Math.random() < 0.6) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 60 + Math.random() * 40;
            this.fx.particle(
                this.x + Math.cos(angle) * 20,
                this.y + Math.sin(angle) * 20,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed * 0.5,
                0.3 + Math.random() * 0.3,
                2 + Math.random() * 2,
                col1,
                1.5
            );
        }
    }

    private updatePhase2(k: number, col1: Color, col2: Color): void {
        // k: 0-1 (Phase 2)
        // Hình ảnh phóng to, xoay, có particle bốc lên

        // Vòng sáng xoay
        for (let i = 0; i < 3; i++) {
            const r = 60 + i * 30 + k * 40;
            const alpha = 100 * (1 - k);
            this.fg.lineWidth = 2;
            this.fg.strokeColor = this.c(col2, alpha);
            this.fg.circle(this.x, this.y, r);
            this.fg.stroke();
        }

        // Burst hạt lửa/linh lực
        if (Math.random() < 0.8) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 100 + Math.random() * 60;
            const color = Math.random() < 0.5 ? col1 : col2;
            this.fx.particle(
                this.x + Math.cos(angle) * 30,
                this.y + Math.sin(angle) * 30,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed * 0.3,
                0.4 + Math.random() * 0.4,
                2 + Math.random() * 3,
                color,
                2
            );
        }

        // Vệt sáng tia
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2 + k * Math.PI * 2;
            const r0 = 60, r1 = 160;
            const x0 = this.x + Math.cos(angle) * r0;
            const y0 = this.y + Math.sin(angle) * r0;
            const x1 = this.x + Math.cos(angle) * r1;
            const y1 = this.y + Math.sin(angle) * r1;

            this.fg.lineWidth = 2;
            this.fg.strokeColor = this.c(col1, 100 * (1 - k));
            this.fg.moveTo(x0, y0);
            this.fg.lineTo(x1, y1);
            this.fg.stroke();
        }
    }

    private updatePhase3(k: number, col1: Color, col2: Color): void {
        // k: 0-1 (Phase 3)
        // Hình ảnh mở rộng, mờ dần, flash cuối

        // Flash chính khi kết thúc
        const flashSize = 100 + k * 150;
        const flashAlpha = 200 * (1 - k);
        this.fg.fillColor = this.c(col1, flashAlpha * 0.5);
        this.fg.circle(this.x, this.y, flashSize);
        this.fg.fill();

        // Vòng sáng mở rộng cuối cùng
        const ringRadius = 180 + k * 100;
        const ringAlpha = 150 * (1 - k);
        this.fg.lineWidth = 4;
        this.fg.strokeColor = this.c(col2, ringAlpha);
        this.fg.circle(this.x, this.y, ringRadius);
        this.fg.stroke();

        // Hạt khói tan đi
        for (let i = 0; i < 2; i++) {
            if (Math.random() < 0.6) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 40 + Math.random() * 60;
                this.fx.particle(
                    this.x + Math.cos(angle) * 50,
                    this.y + Math.sin(angle) * 50,
                    Math.cos(angle) * speed,
                    Math.sin(angle) * speed * 0.2,
                    0.2 + Math.random() * 0.3,
                    1 + Math.random() * 2,
                    col1,
                    1,
                    0.5
                );
            }
        }
    }

    private getScale(k: number): number {
        // Phase 1: 0.3 -> 1.0 (xuất hiện)
        // Phase 2: 1.0 -> 1.2 (phóng to)
        // Phase 3: 1.2 -> 0 (mờ dần)

        if (k < 0.3) return 0.3 + k / 0.3 * 0.7; // 0.3 -> 1.0
        if (k < 0.7) return 1.0 + (k - 0.3) / 0.4 * 0.2; // 1.0 -> 1.2
        return 1.2 * (1 - (k - 0.7) / 0.3); // 1.2 -> 0
    }

    private getAlpha(k: number): number {
        // Phase 1-2: fade in -> full
        // Phase 3: fade out
        if (k < 0.4) return k / 0.4; // fade in
        if (k < 0.8) return 1; // full
        return 1 - (k - 0.8) / 0.2; // fade out
    }

    private getRotation(k: number): number {
        // Phase 2 chủ yếu xoay
        return k * 360;
    }

    private hexToColor(hex: string): Color {
        const h = hex.replace('#', '');
        const r = parseInt(h.substring(0, 2), 16);
        const g = parseInt(h.substring(2, 4), 16);
        const b = parseInt(h.substring(4, 6), 16);
        return new Color(r, g, b, 255);
    }

    private c(col: Color, a: number): Color {
        const tmp = new Color();
        tmp.set(col.r, col.g, col.b, Math.max(0, Math.min(255, a)));
        return tmp;
    }

    clear(): void {
        this.active = false;
        this.fg.clear();
        if (this.sprite) this.sprite.node.active = false;
    }
}
