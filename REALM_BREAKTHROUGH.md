# Realm Breakthrough Animation Integration

## Tổng quan
Khi nhân vật lên cấp độ cảnh giới mới (mỗi cảnh giới 5 cấp độ, cấp 5/10/15/.../45 là breakthrough sang cảnh giới tiếp theo), sẽ hiển thị một animation đặc trưng cho cảnh giới vừa lên.

## Cấu trúc hiện tại

### Realms.ts
- 9 cảnh giới (REALMS array)
- Mỗi cảnh giới có: name, c1 (màu chính), c2 (màu phụ), desc
- Helper: `realmOfLevel(lv)` - lấy cảnh giới từ level
- Helper: `isBottleneck(lv)` - kiểm tra có phải lên cảnh giới mới không

### Aura.ts
- Vẽ aura riêng cho mỗi cảnh giới liên tục (không phải lúc breakthrough)
- Sử dụng: `update(dt, realm, t)` - realm index, t là game time

### Fx.ts
- Hệ thống hiệu ứng: spr(), particle(), burst(), ring(), streak(), flash(), bolt()
- Graphics vẽ lại mỗi frame
- Sprite layer cho hiệu ứng pixel từ atlas

## Hiệu ứng lên cảnh giới cần tạo

### Hình ảnh yêu cầu
Cần **9 hình** (1 cho mỗi cảnh giới), đặt vào **`art/single/`**:
```
art/single/breakthrough_0.png      (Luyện Khí)
art/single/breakthrough_1.png      (Trúc Cơ)
art/single/breakthrough_2.png      (Kết Đan)
art/single/breakthrough_3.png      (Nguyên Anh)
art/single/breakthrough_4.png      (Hoá Thần)
art/single/breakthrough_5.png      (Luyện Hư)
art/single/breakthrough_6.png      (Hợp Thể)
art/single/breakthrough_7.png      (Đại Thừa)
art/single/breakthrough_8.png      (Độ Kiếp)
```

**Yêu cầu hình**:
- Khía cạnh: animation frame hoặc sprite sheet dạng hình tròn/nhân vật
- Kích cỡ: 512x512px hoặc lớn hơn (sẽ scale về ~200px lúc hiển thị)
- Transparent PNG: hỗ trợ alpha channel
- Tâm hình: nhân vật/aura ở giữa, có thể mở rộng lên/xuống/ra

### Animation hiệu ứng Breakthrough

Mỗi cảnh giới sẽ có:
1. **Phase 1 (0-0.3s)**: Nhân vật phát sáng, hình ảnh cảnh giới mới xuất hiện từ từ, phóng to từ nhỏ
2. **Phase 2 (0.3-0.7s)**: Hình ảnh phóng to, xoay, có thể có particle xung quanh (màu c1, c2)
3. **Phase 3 (0.7-1.0s)**: Hình ảnh mờ dần, flash cuối + khói tan

Mỗi breakthrough có:
- **Thời gian**: 1.0 giây
- **Màu chính**: c1 từ Realms.ts
- **Màu phụ**: c2 từ Realms.ts
- **Hình riêng**: breakthrough_X_name.png

## Cấu trúc code cần thêm

### 1. Thêm vào Realms.ts
```typescript
// Thêm 1 trường vào Realm interface
export interface Realm {
    name: string;
    c1: string;      // màu chính
    c2: string;      // màu phụ
    desc: string;
    breakthrough?: string;  // animation quá trình đột phá (optional)
}

// Helper mới
export function realmName(r: number): string {
    return REALMS[Math.min(r, REALMS.length - 1)].name;
}
```

### 2. Tạo Breakthrough.ts
Tệp mới `assets/scripts/game/Breakthrough.ts`:
```typescript
import { Graphics, Node, Sprite, Color, UITransform } from 'cc';
import { mkNode } from '../core/UI';
import { REALMS } from '../data/Realms';
import { Sprites } from './Sprites';
import { Fx } from './Fx';

export class Breakthrough {
    // - Phát nổ hiệu ứng khi lên cảnh giới
    // - Chiếu hình ảnh cảnh giới mới
    // - Animation: phóng to, xoay, mờ dần
    // - Hạt bốc lên theo màu realm
    
    constructor(parent: Node, fx: Fx) {
        this.node = mkNode('Breakthrough', parent);
        this.fg = this.node.addComponent(Graphics);
        this.fx = fx;
    }
    
    play(realm: number, x: number = 0, y: number = 0): void {
        // Phát hiệu ứng lên cảnh giới thứ realm
        // realm: 0-8 (Luyện Khí đến Độ Kiếp)
        // x, y: vị trí nhân vật
    }
    
    update(dt: number): void {
        // Cập nhật animation từng khung
    }
}
```

### 3. Tích hợp vào Game.ts
```typescript
// Trong Game class
private breakthrough: Breakthrough;

// Lúc khởi tạo
this.breakthrough = new Breakthrough(this.node, this.fx);

// Khi lên cấp
if (isBottleneck(oldLv) && realmOfLevel(newLv) !== realmOfLevel(oldLv)) {
    this.breakthrough.play(realmOfLevel(newLv), avatarX, avatarY);
}
```

## Atlas sprite cần thêm
Thêm vào atlas game sprites (Cocos Creator):
- Drag 9 file từ `art/single/breakthrough_*.png` vào atlas
- Sprite frames sẽ tự động là: `breakthrough_0`, `breakthrough_1`, ..., `breakthrough_8`
- Hoặc: Editor → Asset → Art folder → Select all breakthrough_*.png → Drag to Atlas

## Mô tả chi tiết animation (mỗi cảnh giới)

| Cảnh Giới | Hiệu ứng Phụ | Màu | Hình Yêu Cầu |
|-----------|-------------|------|------------|
| Luyện Khí | Linh khí bốc lên + hạt xanh nước | c1: #9fd8ff (xanh) | Phương vòng xanh, linh khí |
| Trúc Cơ | Trận văn 2 vòng xoay + sánh | c1: #6fe39a (xanh lá) | Hình trận văn hoặc hình đại diện |
| Kết Đan | 3 kim đan bay xung quanh + vệt sáng | c1: #ffcf4a (vàng) | Kim đan hoặc hình tròn vàng |
| Nguyên Anh | Avatar tiểu nhân phía sau + sánh hồng | c1: #b98bff (tím) | Avatar tiểu nhân hoặc tím tứ nhân |
| Hoá Thần | Vòng lửa cháy + hạt lửa bay | c1: #ff7a45 (cam) | Lửa cháy vòng hoặc thiên địa |
| Luyện Hư | Bát quái + gợn sóng mờ dần | c1: #4fc3ff (xanh sáng) | Bát quái xanh |
| Hợp Thể | Pháp tướng khổng lồ + halo | c1: #ff5aa8 (hồng) | Pháp tướng khổng lồ hồng |
| Đại Thừa | Toà sen + cánh hoa + mặt trời | c1: #f4f4ff (trắng) | Toà sen hoặc halo mặt trời |
| Độ Kiếp | Mây kiếp + sét giáng + lôi quấn | c1: #fff07a (vàng sét) | Mây kiếp hoặc sét lôi |

## Flow lên cấp tiến trình

```
Player.addExp(exp)
  ↓
Nếu level cũ % 5 == 0 (cấp 5/10/15/.../45) và lên được level mới
  ↓
realmOld = realmOfLevel(levelCũ)
realmNew = realmOfLevel(levelMới)
  ↓
Nếu realmOld !== realmNew → LÊN CẢNH GIỚI MỚI
  ↓
this.breakthrough.play(realmNew, avatarX, avatarY)
  ↓
UI: Hiển thị notification "Lên: Trúc Cơ cấp 1"
```

## Các file cần sửa/tạo

1. **Tạo**: `assets/scripts/game/Breakthrough.ts` - class Breakthrough
2. **Sửa**: `assets/scripts/data/Realms.ts` - thêm trường breakthrough? (optional)
3. **Sửa**: `assets/scripts/game/Game.ts` - khởi tạo Breakthrough, gọi play()
4. **Sửa**: `assets/scripts/game/Avatar.ts` hoặc `Player.ts` - gọi callback lên cấp
5. **Thêm**: 9-10 hình ảnh vào `assets/aura/breakthrough_*.png`
6. **Sửa**: Asset Atlas - thêm sprites breakthrough

## Hình ảnh sẽ được nhuộm lại

Vì mỗi cảnh giới đã có c1, c2, không cần tạo 9 hình riêng màu khác nhau. Có 2 cách:

**Cách 1** (Đơn giản): Tạo 1 hình trắng/xám, lúc vẽ nhuộm màu c1 bằng Sprite.color
- Hình có thể là grayscale hoặc white PNG
- Lúc runtime: set sprite.color = hex(c1) → tự động nhuộm đúng màu

**Cách 2** (Phức tạp): Tạo 9 hình riêng màu (mỗi cảnh giới 1 hình)
- Hình full color theo c1 đã tối ưu
- Không cần nhuộm lại, hiển thị trực tiếp

**Khuyến nghị**: Cách 1 vì tiết kiệm hình, dễ cập nhật màu sau

## Quy trình tạo hình

1. **AI/Figma/Canvas**: Tạo hình animation cảnh giới (512x512, center nhân vật)
2. **Edit** (nếu cần): Làm trong 2 màu:
   - Grayscale/White (để nhuộm bằng code với c1) hoặc
   - Full color (c1 đã tối ưu)
3. **Export**: PNG 32-bit (hỗ trợ alpha, transparent background)
4. **Đặt vào**: `art/single/breakthrough_0.png`, `breakthrough_1.png`, ..., `breakthrough_8.png`
5. **Atlas**: Mở Atlas Editor → Drag 9 file từ `art/single/` vào atlas
   - Sprite frame tự động: `breakthrough_0` → `breakthrough_8`

## Ghi chú kỹ thuật

- Animation chạy trong 1.0 giây (1 frame update)
- Sử dụng `Fx` class để vẽ hiệu ứng (hạt, ring, flash, v.v.)
- Sprite từ atlas (nếu có) hoặc fallback vẽ bằng code
- Position: nhân vật hiện tại (x, y) truyền vào
- Callback: `breakthrough.onEnd()` - gọi khi animation xong
- Scale: hình sẽ từ 0.3→1.2→0 (phóng to rồi mờ dần)

---

**Sẵn sàng để nhận hình ảnh**. Sau khi có hình, sẽ tích hợp vào code.
