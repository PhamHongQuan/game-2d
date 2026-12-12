import { Graphics, Color } from 'cc';
import { hex, rgba } from '../core/UI';
import type { WeaponKind } from './characters/Character';

/**
 * Hình vẽ tạm bằng code (placeholder). Sau này sẽ thay bằng sprite từ asset free:
 * chỉ cần thay nội dung các hàm này hoặc gắn Sprite thay cho Graphics.
 */

const SKIN = hex('#f6dcc2');
const SHADOW = rgba(0, 0, 0, 80);

function poly(g: Graphics, pts: number[]) {
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.close();
}

export interface CharPalette {
    robe: Color;
    robe2: Color;
    hair: Color;
    accent: Color;
    weapon: WeaponKind;
}

export function makePalette(robe: string, robe2: string, hair: string, accent: string, weapon: WeaponKind): CharPalette {
    return { robe: hex(robe), robe2: hex(robe2), hair: hex(hair), accent: hex(accent), weapon };
}

export const Art = {
    /** tu sĩ chibi, nhìn sang phải, gốc toạ độ ở giữa thân, chân ở y≈-22 */
    cultivator(g: Graphics, p: CharPalette) {
        g.fillColor = SHADOW;
        g.ellipse(0, -24, 15, 5);
        g.fill();
        // tóc dài phía sau
        g.fillColor = p.hair;
        g.ellipse(-9, 6, 4, 11);
        g.fill();
        if (p.weapon === 'sword') {
            // kiếm đeo sau lưng
            g.lineWidth = 3;
            g.strokeColor = hex('#d8e4f0');
            g.moveTo(10, -14); g.lineTo(-9, 24);
            g.stroke();
            g.strokeColor = hex('#7a4a22');
            g.moveTo(-9, 24); g.lineTo(-13, 32);
            g.stroke();
            g.strokeColor = p.accent;
            g.moveTo(-13, 21); g.lineTo(-5, 27);
            g.stroke();
        } else if (p.weapon === 'staff') {
            // tích trượng dựng bên phải, đầu có vòng khuyên
            g.lineWidth = 2.5;
            g.strokeColor = hex('#b08830');
            g.moveTo(16, -24); g.lineTo(16, 30);
            g.stroke();
            g.strokeColor = p.accent;
            g.lineWidth = 2;
            g.ellipse(16, 34, 5, 6);
            g.stroke();
        } else {
            // lá bùa bay sau lưng
            g.fillColor = hex('#ffe28a');
            g.rect(-22, 10, 7, 13); g.fill();
            g.rect(-17, 20, 7, 13); g.fill();
            g.strokeColor = hex('#d63a3a');
            g.lineWidth = 1.5;
            g.moveTo(-19, 21); g.lineTo(-18, 13); g.moveTo(-14, 31); g.lineTo(-13, 23);
            g.stroke();
        }
        // chân
        g.fillColor = hex('#2a2230');
        g.ellipse(-5, -22, 4.5, 2.5); g.fill();
        g.ellipse(6, -22, 4.5, 2.5); g.fill();
        // áo bào
        g.fillColor = p.robe;
        poly(g, [-14, -20, 14, -20, 9, 9, -9, 9]); g.fill();
        g.fillColor = p.robe2;
        poly(g, [-14, -20, 14, -20, 13, -16, -13, -16]); g.fill();
        // cổ áo chữ V
        poly(g, [-6, 9, 6, 9, 1, -2]); g.fill();
        g.fillColor = p.robe;
        poly(g, [-3, 9, 3, 9, 0.5, 3]); g.fill();
        // đai lưng
        g.fillColor = p.accent;
        g.rect(-11, -5, 22, 4); g.fill();
        poly(g, [2, -5, 5, -5, 6, -13, 3, -12]); g.fill();
        // tay áo
        g.fillColor = p.robe;
        g.ellipse(9, -1, 5, 8); g.fill();
        g.fillColor = p.robe2;
        g.ellipse(10.5, -7.5, 4, 2); g.fill();
        g.fillColor = SKIN;
        g.circle(12, -9, 2.6); g.fill();
        // đầu
        g.fillColor = p.hair;
        g.circle(-1, 20, 11.5); g.fill();
        g.fillColor = SKIN;
        g.circle(2, 17.5, 9.2); g.fill();
        g.fillColor = p.hair;
        poly(g, [-6, 27, 9, 26.5, 11, 21, 5, 23.5, 0, 21]); g.fill();
        // búi tóc + trâm
        g.circle(-3, 32, 5); g.fill();
        g.lineWidth = 2;
        g.strokeColor = p.accent;
        g.moveTo(-10, 33); g.lineTo(4, 31);
        g.stroke();
        // mắt + má hồng
        g.fillColor = hex('#1a1420');
        g.circle(5.5, 17, 1.4); g.fill();
        g.circle(9.5, 17, 1.4); g.fill();
        g.fillColor = rgba(255, 140, 150, 120);
        g.circle(7.5, 13.5, 1.8); g.fill();
    },

    /** quái — nhìn sang phải, bán kính r */
    enemy(g: Graphics, shape: string, c1: Color, c2: Color, r: number) {
        g.fillColor = SHADOW;
        g.ellipse(0, -r * 0.85, r * 0.9, r * 0.3);
        g.fill();
        switch (shape) {
            case 'wolf': {
                g.fillColor = c1;
                poly(g, [-r * 0.9, 0, -r * 1.5, r * 0.5, -r * 1.25, -r * 0.05]); g.fill();
                g.strokeColor = c2;
                g.lineWidth = 3;
                const legs = [-0.55, -0.25, 0.25, 0.5];
                for (let i = 0; i < legs.length; i++) { g.moveTo(legs[i] * r, -r * 0.2); g.lineTo(legs[i] * r, -r * 0.75); }
                g.stroke();
                g.fillColor = c1;
                g.ellipse(-r * 0.05, 0, r, r * 0.55); g.fill();
                g.fillColor = c2;
                g.ellipse(-r * 0.25, r * 0.25, r * 0.6, r * 0.2); g.fill();
                g.fillColor = c1;
                g.circle(r * 0.85, r * 0.35, r * 0.5); g.fill();
                poly(g, [r * 1.1, r * 0.45, r * 1.55, r * 0.2, r * 1.15, r * 0.05]); g.fill();
                poly(g, [r * 0.5, r * 0.7, r * 0.65, r * 1.2, r * 0.85, r * 0.75]); g.fill();
                poly(g, [r * 0.85, r * 0.75, r * 1.05, r * 1.2, r * 1.12, r * 0.65]); g.fill();
                g.fillColor = hex('#ff3b3b');
                g.circle(r * 1.0, r * 0.45, Math.max(1.5, r * 0.1)); g.fill();
                break;
            }
            case 'bat': {
                g.fillColor = c2;
                poly(g, [-r * 0.3, r * 0.2, -r * 1.8, r * 0.9, -r * 1.5, -r * 0.1, -r * 1.0, r * 0.15, -r * 0.8, -r * 0.3]); g.fill();
                poly(g, [r * 0.3, r * 0.2, r * 1.8, r * 0.9, r * 1.5, -r * 0.1, r * 1.0, r * 0.15, r * 0.8, -r * 0.3]); g.fill();
                g.fillColor = c1;
                g.circle(0, r * 0.1, r * 0.6); g.fill();
                poly(g, [-r * 0.4, r * 0.5, -r * 0.3, r * 0.95, -r * 0.1, r * 0.6]); g.fill();
                poly(g, [r * 0.4, r * 0.5, r * 0.3, r * 0.95, r * 0.1, r * 0.6]); g.fill();
                g.fillColor = hex('#ffe14a');
                g.circle(-r * 0.2, r * 0.2, 1.8); g.fill();
                g.circle(r * 0.2, r * 0.2, 1.8); g.fill();
                break;
            }
            case 'ghoul': {
                // cương thi đội mũ quan, dán bùa vàng
                g.fillColor = hex('#22243f');
                g.rect(-r * 0.35, -r * 0.85, r * 0.25, r * 0.3); g.fill();
                g.rect(r * 0.1, -r * 0.85, r * 0.25, r * 0.3); g.fill();
                g.fillColor = c1;
                g.rect(-r * 0.55, -r * 0.6, r * 1.1, r * 1.05); g.fill();
                g.fillColor = c2;
                g.rect(-r * 0.55, -r * 0.6, r * 1.1, r * 0.15); g.fill();
                g.rect(-r * 0.08, -r * 0.6, r * 0.16, r * 1.05); g.fill();
                g.fillColor = c1;
                g.rect(r * 0.1, r * 0.15, r * 1.0, r * 0.28); g.fill();
                g.fillColor = hex('#a9c99a');
                g.circle(r * 1.15, r * 0.29, r * 0.14); g.fill();
                g.circle(0, r * 0.75, r * 0.38); g.fill();
                g.fillColor = hex('#15151f');
                g.rect(-r * 0.42, r * 0.95, r * 0.84, r * 0.3); g.fill();
                g.rect(-r * 0.52, r * 0.92, r * 1.04, r * 0.09); g.fill();
                g.fillColor = hex('#d63a3a');
                g.circle(0, r * 1.3, r * 0.09); g.fill();
                g.fillColor = hex('#ffe066');
                g.rect(r * 0.0, r * 0.35, r * 0.22, r * 0.55); g.fill();
                g.strokeColor = hex('#d63a3a');
                g.lineWidth = 1.5;
                g.moveTo(r * 0.11, r * 0.85); g.lineTo(r * 0.06, r * 0.65); g.lineTo(r * 0.16, r * 0.5);
                g.stroke();
                break;
            }
            case 'ghost': {
                const body = new Color(c1.r, c1.g, c1.b, 205);
                g.fillColor = body;
                g.circle(0, r * 0.25, r * 0.7); g.fill();
                poly(g, [-r * 0.7, r * 0.25, r * 0.7, r * 0.25, r * 0.7, -r * 0.6, r * 0.45, -r * 0.35, r * 0.2, -r * 0.75,
                    -r * 0.05, -r * 0.4, -r * 0.3, -r * 0.8, -r * 0.5, -r * 0.4, -r * 0.7, -r * 0.7]);
                g.fill();
                g.fillColor = hex('#1b1030');
                g.ellipse(r * 0.1, r * 0.35, r * 0.11, r * 0.18); g.fill();
                g.ellipse(r * 0.42, r * 0.35, r * 0.11, r * 0.18); g.fill();
                g.fillColor = new Color(c2.r, c2.g, c2.b, 220);
                poly(g, [-r * 0.2, r * 0.9, 0, r * 1.45, r * 0.2, r * 0.9]); g.fill();
                break;
            }
            case 'golem': {
                g.fillColor = c1;
                poly(g, [-r * 0.9, -r * 0.7, -r, 0, -r * 0.7, r * 0.7, -r * 0.1, r, r * 0.6, r * 0.8, r, r * 0.1, r * 0.85, -r * 0.7]);
                g.fill();
                g.fillColor = c2;
                poly(g, [-r * 0.7, r * 0.6, -r * 0.1, r * 0.9, r * 0.5, r * 0.72, r * 0.2, r * 0.4, -r * 0.4, r * 0.35]);
                g.fill();
                g.fillColor = hex('#4f7a3a');
                g.ellipse(-r * 0.45, r * 0.75, r * 0.25, r * 0.1); g.fill();
                g.strokeColor = hex('#3a352f');
                g.lineWidth = 2;
                g.moveTo(-r * 0.3, -r * 0.5); g.lineTo(-r * 0.1, -r * 0.1); g.lineTo(-r * 0.3, r * 0.2);
                g.moveTo(r * 0.5, -r * 0.4); g.lineTo(r * 0.3, 0);
                g.stroke();
                g.fillColor = hex('#ff9a2a');
                g.circle(r * 0.35, r * 0.3, r * 0.1); g.fill();
                g.circle(r * 0.65, r * 0.3, r * 0.1); g.fill();
                break;
            }
            case 'tiger': {
                g.fillColor = rgba(160, 20, 20, 60);
                g.circle(0, 0, r * 1.3); g.fill();
                g.strokeColor = c2;
                g.lineWidth = 6;
                const legs = [-0.6, -0.3, 0.3, 0.6];
                for (let i = 0; i < legs.length; i++) { g.moveTo(legs[i] * r, -r * 0.2); g.lineTo(legs[i] * r, -r * 0.8); }
                g.stroke();
                g.fillColor = c1;
                poly(g, [-r * 0.9, r * 0.1, -r * 1.5, r * 0.7, -r * 1.35, r * 0.75, -r * 0.85, r * 0.3]); g.fill();
                g.ellipse(0, 0, r, r * 0.6); g.fill();
                g.strokeColor = c2;
                g.lineWidth = 4;
                for (let i = -2; i <= 2; i++) { g.moveTo(i * r * 0.28, r * 0.55); g.lineTo(i * r * 0.28 + r * 0.08, r * 0.1); }
                g.stroke();
                g.fillColor = c1;
                g.circle(r * 0.85, r * 0.4, r * 0.48); g.fill();
                g.fillColor = hex('#2a2a2a');
                poly(g, [r * 0.6, r * 0.75, r * 0.5, r * 1.25, r * 0.78, r * 0.85]); g.fill();
                poly(g, [r * 0.95, r * 0.85, r * 1.1, r * 1.3, r * 1.15, r * 0.75]); g.fill();
                g.fillColor = hex('#fff2b0');
                g.circle(r * 0.95, r * 0.5, r * 0.1); g.fill();
                g.fillColor = hex('#ff2a2a');
                g.circle(r * 0.97, r * 0.5, r * 0.05); g.fill();
                g.fillColor = hex('#ffffff');
                poly(g, [r * 1.1, r * 0.2, r * 1.2, r * 0.05, r * 1.25, r * 0.22]); g.fill();
                break;
            }
            default: {
                g.fillColor = c1;
                g.circle(0, 0, r); g.fill();
            }
        }
    },

    pickup(g: Graphics, kind: string) {
        switch (kind) {
            case 'xp1': Art.gem(g, 5, hex('#6fd3ff')); break;
            case 'xp2': Art.gem(g, 6.5, hex('#6fff9a')); break;
            case 'xp3': Art.gem(g, 8, hex('#d47bff')); break;
            case 'gold': {
                // đồng xu cổ lỗ vuông
                g.fillColor = rgba(255, 210, 80, 60);
                g.circle(0, 0, 11); g.fill();
                g.fillColor = hex('#b07d14');
                g.circle(0, 0, 7.5); g.fill();
                g.fillColor = hex('#ffd34d');
                g.circle(0, 0.6, 6.6); g.fill();
                g.fillColor = hex('#8a5a10');
                g.rect(-2, -1.4, 4, 4); g.fill();
                break;
            }
            case 'heal': {
                // đan dược
                g.fillColor = rgba(255, 90, 60, 70);
                g.circle(0, 0, 13); g.fill();
                g.fillColor = hex('#d8341f');
                g.circle(0, 0, 7); g.fill();
                g.fillColor = hex('#ff9a6a');
                g.circle(-2, 2.5, 2.4); g.fill();
                break;
            }
            case 'magnet': {
                // Thu Linh Phù
                g.fillColor = rgba(255, 230, 120, 70);
                g.circle(0, 0, 15); g.fill();
                g.fillColor = hex('#ffe066');
                g.rect(-5.5, -9, 11, 18); g.fill();
                g.strokeColor = hex('#d63a3a');
                g.lineWidth = 1.6;
                g.moveTo(0, 7); g.lineTo(-3, 3); g.lineTo(3, 0); g.lineTo(-3, -3); g.lineTo(0, -7);
                g.stroke();
                break;
            }
        }
    },

    gem(g: Graphics, s: number, c: Color) {
        g.fillColor = new Color(c.r, c.g, c.b, 55);
        g.circle(0, 0, s * 1.8); g.fill();
        g.fillColor = c;
        poly(g, [0, s * 1.4, s, 0, 0, -s * 1.4, -s, 0]); g.fill();
        g.fillColor = rgba(255, 255, 255, 170);
        poly(g, [0, s * 1.4, s * 0.35, s * 0.1, 0, -s * 0.2, -s * 0.35, s * 0.1]); g.fill();
    },

    projectile(g: Graphics, kind: string) {
        if (kind === 'sword' || kind === 'orbit') {
            const glow = kind === 'sword' ? rgba(140, 210, 255, 70) : rgba(255, 220, 120, 70);
            g.fillColor = glow;
            g.ellipse(-3, 0, 22, 6.5); g.fill();
            g.fillColor = hex('#eef8ff');
            poly(g, [-10, -2.3, 12, -2.3, 19, 0, 12, 2.3, -10, 2.3]); g.fill();
            g.strokeColor = rgba(150, 190, 230, 255);
            g.lineWidth = 1;
            g.moveTo(-9, 0); g.lineTo(15, 0);
            g.stroke();
            g.fillColor = hex('#ffd24a');
            g.rect(-13, -5.5, 3, 11); g.fill();
            g.fillColor = hex('#6b3f1d');
            g.rect(-20, -1.6, 7, 3.2); g.fill();
        } else if (kind === 'orb') {
            g.fillColor = rgba(170, 90, 255, 80);
            g.circle(0, 0, 11); g.fill();
            g.fillColor = hex('#b07aff');
            g.circle(0, 0, 6.5); g.fill();
            g.fillColor = hex('#f3e6ff');
            g.circle(-1.5, 1.5, 2.5); g.fill();
        } else if (kind === 'bossorb') {
            g.fillColor = rgba(255, 80, 30, 80);
            g.circle(0, 0, 13); g.fill();
            g.fillColor = hex('#ff5a1f');
            g.circle(0, 0, 8); g.fill();
            g.fillColor = hex('#ffe0a0');
            g.circle(-2, 2, 3); g.fill();
        } else if (kind === 'ma_viem') {
            // Ma Viêm: cầu lửa tà khí, đuôi lửa hướng theo góc bắn
            g.fillColor = rgba(138, 90, 216, 80);
            g.circle(0, 0, 13); g.fill();
            g.fillColor = hex('#8a5ad8');
            g.circle(0, 0, 8); g.fill();
            g.fillColor = hex('#e0a0ff');
            g.circle(-2, 2, 3); g.fill();
            g.fillColor = rgba(204, 51, 85, 190);
            g.moveTo(-8, 5); g.lineTo(-17, 0); g.lineTo(-8, -5); g.close(); g.fill();
        } else if (kind === 'ma_shadow') {
            // Tà Ảnh: móng bóng tối, ba vệt nhọn chỉ sang phải
            g.fillColor = rgba(58, 16, 80, 150);
            g.circle(0, 0, 11); g.fill();
            g.fillColor = hex('#1a0a12');
            g.circle(0, 0, 6); g.fill();
            g.fillColor = rgba(204, 51, 85, 220);
            for (const yy of [-5, 0, 5]) {
                g.moveTo(2, yy); g.lineTo(16, yy + (yy === 0 ? 0 : yy > 0 ? 3 : -3)); g.lineTo(2, yy + 2); g.close(); g.fill();
            }
        }
    },

    /** kiếm lớn cắm thẳng xuống (Thiên Kiếm Phá Không) — vẽ trực tiếp vào toạ độ thế giới */
    bigSwordDown(g: Graphics, x: number, y: number, s: number, glow: Color, blade: Color) {
        g.fillColor = glow;
        g.ellipse(x, y + 40 * s, 14 * s, 50 * s); g.fill();
        g.fillColor = blade;
        poly(g, [x, y, x + 6 * s, y + 14 * s, x + 6 * s, y + 70 * s, x - 6 * s, y + 70 * s, x - 6 * s, y + 14 * s]); g.fill();
        g.fillColor = hex('#ffd24a');
        g.rect(x - 14 * s, y + 70 * s, 28 * s, 5 * s); g.fill();
        g.fillColor = hex('#6b3f1d');
        g.rect(x - 3 * s, y + 75 * s, 6 * s, 16 * s); g.fill();
    },
};
