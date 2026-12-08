# Ma Tu — Hóa Ma — Prompt tạo hình dạng ma

Bộ hình thứ hai của Trần Huyết Vô: lúc tung Tuyệt Kỹ, hắn Nhập Ma rồi Hóa Ma, giữ chân
thân ma 12 tới 22 giây tùy tầng Ma Đạo. Tài liệu này là prompt copy-paste để tạo bộ sprite đó.

Cần tạo **4 ảnh**: 1 ảnh mẫu và 3 ảnh sprite.

1. Ảnh chân thân ma mẫu
2. Sheet đi bộ 4 hướng × 4 khung
3. Sheet hành động: đánh 4 hướng + nhảy 4 hướng
4. Một ảnh pose giơ tay

Dùng cùng layout và cùng quy trình với bộ hình thường trong `art/MA_TU.md`.

---

## Hình dáng chân thân ma

- Vẫn là Trần Huyết Vô, nhưng cao và vai rộng hơn hình người, đầu vẫn chiếm khoảng 40% chiều cao.
- Da đỏ sẫm, nứt thành các đường gân đỏ phát sáng.
- Hai sừng đen cong ra sau, tóc đen dài rối tung.
- Mắt vàng kim, con ngươi dọc, sáng rực.
- Áo bào tím than rách ở tay và gấu áo, lót trong đỏ máu, đai đỏ thắt lưng.
- Hai tay quấn vải đen, móng vuốt dài màu xương, quanh tay có huyết khí đỏ.
- Không kiếm, không giáp, không khiên, không mũ, không cánh.

### Bảng màu

| Vai trò | Màu |
|---|---|
| Viền tối | `1a1423` |
| Tóc, sừng tối | `1a1423`, `2b2238`, `3d3350` |
| Da ma | `8a2430`, `d8483a`, `ff9070` |
| Áo bào | `2b2238`, `3d3350` |
| Lót áo, đai | `8a2430` |
| Móng vuốt | `d8dce8`, `9aa0b8` |
| Mắt | `fff2b8`, `f2cc62` |
| Ma khí | `8a5ad8`, `c8a0f0` |

---

## Cách dùng nhanh

1. Dán **Prompt 0** vào Gemini, lưu ảnh mẫu.
2. Nếu Gemini cho đính kèm ảnh, đính kèm ảnh mẫu khi chạy **Prompt 1, 2, 3**.
3. Lưu đúng tên file:
   - `art/src/ref_ma_tu_demon.png`
   - `art/src/actor_ma_tu_demon.png`
   - `art/src/actor_ma_tu_demon_actions.png`
   - `art/src/char_ma_tu_demon_raise_src.png`
4. Chạy các lệnh cắt sheet ở cuối tài liệu.
5. Chạy `python3 -I tools/build_art.py`.

---

## Prompt 0 — Chân thân ma mẫu

```text
Create a single full-body character reference for a 2D pixel-art game.

Character: the demon-transformed form of a young male xianxia cultivator. He is slightly taller and broader than a normal human, with deep crimson skin cracked by glowing red veins. Two curved black horns sweep back from his forehead. Long wild black hair, half tied in a high topknot with a crimson cord. Sharp golden eyes with vertical slit pupils, cold expression. His hands are wrapped in black cloth and end in long bone-colored claws, with small blood-red claw energy around them.

Outfit: a dark violet-black hanfu robe, torn at the sleeves and hem, deep blood-red inner lining and trim, a crimson sash. The chest is partly open, showing cracked crimson skin. No sword, no armor, no wings.

Palette: dark outline #1a1423, hair and horns #1a1423 and #2b2238 and #3d3350, demon skin #8a2430 and #d8483a and #ff9070, robe #2b2238 and #3d3350, red trim #8a2430, claws #d8dce8 and #9aa0b8, eyes #fff2b8 and #f2cc62, dark magic #8a5ad8 and #c8a0f0.

Style: 32x32 logical pixel art, top-down 3/4 view, chibi proportions with the head about 40% of body height, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading with 3 tones per material, light from the top-left.

Layout: one character, full body, centered, feet near the bottom with a small margin.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark, no logo.

Avoid: sword, katana, samurai, ninja, European armor, shield, helmet, wings, extra limbs, extra fingers, gradient, blur, anti-aliasing, 3D render, realistic render.
```

---

## Prompt 1 — Sheet đi bộ 4 hướng × 4 khung

Dùng ảnh mẫu từ Prompt 0 làm ảnh đính kèm.

```text
Using the attached character reference, create a 2D game walk-cycle spritesheet.

Layout: exactly 4 columns and 4 rows, 16 equal square cells. Clean white gutters between cells, no grid lines.

Rows from top to bottom: facing down, facing up, facing left, facing right.
Columns from left to right: walk-cycle frames 0, 1, 2, 3.

Character: the same demon-transformed cultivator from the reference. Deep crimson cracked skin, two curved black horns, long wild black hair half tied in a high topknot, golden slit eyes, torn dark violet-black hanfu robe with blood-red inner lining and trim, crimson sash, long bone-colored claws. Keep the claws relaxed at his sides, no slash effects in the walk sheet. No wings, no sword, no armor.

Consistency: same character, same outfit, same colors, same head size and same body scale in every cell. Full body in every cell. Character centered. Feet on the same baseline. Keep a 10% empty margin inside each cell. No part of the character, horn, hair, sleeve or claw may cross a cell border.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, different outfit between frames, cropped horns, cropped feet, overlapping frames, character crossing cell borders, detached energy effects, blur, anti-aliasing, gradient, 3D render, realistic render, sword, katana, samurai, ninja, armor, shield, helmet, wings.
```

---

## Prompt 2 — Sheet hành động: đánh 4 hướng + nhảy 4 hướng

Dùng ảnh mẫu từ Prompt 0 làm ảnh đính kèm.

```text
Using the attached character reference, create a 2D game action-pose spritesheet.

Layout: exactly 2 rows and 4 columns, 8 equal square cells. Clean white gutters between cells, no grid lines.

Row 1: attack pose in four directions: down, up, left, right.
Row 2: jump pose in four directions: down, up, left, right.

Character: the same demon-transformed cultivator from the reference. Deep crimson cracked skin, two curved black horns, long wild black hair half tied in a high topknot, golden slit eyes, torn dark violet-black hanfu robe with blood-red inner lining and trim, long bone-colored claws. No wings, no sword, no armor.

Attack pose: he rakes forward with one clawed hand. Three short blood-red slash marks glow right next to the claws, still touching the hand or sleeve so the pose stays one connected silhouette. For the up direction, show his back and the slash marks above his hand.

Jump pose: mid-air, knees tucked, torn robe, sleeves and hair fluttering upward. Keep the whole body and horns inside the cell.

Consistency: same character, outfit, colors, head size and scale in every cell. Full body. Centered. Keep a 10% empty margin inside each cell. No part crosses a cell border.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, different outfit between frames, cropped horns, cropped feet, overlapping frames, character crossing cell borders, long detached slash trails, blur, anti-aliasing, gradient, 3D render, realistic render, sword, katana, samurai, ninja, armor, shield, helmet, wings.
```

---

## Prompt 3 — Pose giơ tay

Dùng ảnh mẫu từ Prompt 0 làm ảnh đính kèm.

```text
Using the attached character reference, create one full-body casting pose for a 2D pixel-art game.

Pose: both clawed arms raised above his head, fingers spread, blood-red energy wisps curling around his hands and forearms, a faint dark-crimson rune ring on the ground under his feet, torn robe, sleeves and hair lifted by dark energy. He looks upward, cold and focused.

Character: the same demon-transformed cultivator from the reference. Deep crimson cracked skin, two curved black horns, long wild black hair half tied in a high topknot, golden slit eyes, torn dark violet-black hanfu robe with blood-red inner lining and trim. No wings, no sword, no armor.

Layout: one character, full body, centered on a square canvas. Feet near the bottom with a small margin. Keep all energy close to the body and inside the canvas so nothing is cropped.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no arrows, no grid lines, no watermark.

Avoid: sword, katana, samurai, ninja, European armor, shield, helmet, wings, extra limbs, extra fingers, cropped hands, cropped horns, cropped feet, large detached rune circles, blur, anti-aliasing, gradient, 3D render, realistic render.
```

---

## Prompt sửa lỗi

Nếu Gemini thêm chữ, lưới, nhãn hoặc làm nhân vật khác nhau giữa các khung, dán prompt này kèm ảnh lỗi:

```text
Regenerate this spritesheet and fix the layout.

Keep exactly the same character, outfit, colors, head size and body scale in every frame.
Keep exactly the requested grid: [4 columns x 4 rows] or [2 rows x 4 columns].
Keep every frame inside its own cell with clean white gutters.
Remove all text, labels, frame numbers, arrows and grid lines.
Use a flat pure white background, not a checkerboard.
Keep the horns and feet inside the cell and do not crop the character.
Do not add shadows, gradients, blur or anti-aliasing.
```

---

## Sau khi có ảnh

### 1. Xoá lưới Gemini

```bash
python3 - <<'PY'
from PIL import Image

def clean(src, dst, rows):
    im = Image.open(src).convert('RGBA')
    px = im.load()
    w, h = im.size
    for c in range(1, 4):
        x0 = round(w * c / 4)
        for x in range(x0 - 6, x0 + 7):
            if 0 <= x < w:
                for y in range(h):
                    px[x, y] = (0, 0, 0, 0)
    for r in range(1, rows):
        y0 = round(h * r / rows)
        for y in range(y0 - 6, y0 + 7):
            if 0 <= y < h:
                for x in range(w):
                    px[x, y] = (0, 0, 0, 0)
    im.save(dst)

clean('art/src/actor_ma_tu_demon.png', 'art/src/actor_ma_tu_demon_clean.png', 4)
clean('art/src/actor_ma_tu_demon_actions.png', 'art/src/actor_ma_tu_demon_actions_clean.png', 2)
PY
```

### 2. Cắt sheet đi bộ

```bash
python3 -I tools/slice_sheet.py art/src/actor_ma_tu_demon_clean.png char_ma_tu_demon rows=4 d=0 u=1 l=3 r=2
```

Gemini hay xếp hàng theo thứ tự xuống, lên, **phải, trái**. Vì vậy mặc định `l=3 r=2`.
Cắt xong mở `art/actors/char_ma_tu_demon.png` kiểm tra cột 2 nhìn trái, cột 3 nhìn phải.
Nếu Gemini xếp đúng thì đổi thành `l=2 r=3`.

### 3. Cắt pose đánh và nhảy

```bash
python3 -I tools/slice_sheet.py art/src/actor_ma_tu_demon_actions_clean.png char_ma_tu_demon rows=2 \
  atk_d=0.0 atk_u=0.1 atk_l=0.2 atk_r=0.3 \
  jmp_d=1.0 jmp_u=1.1 jmp_l=1.2 jmp_r=1.3
```

### 4. Pose giơ tay

```bash
python3 -I tools/slice_sheet.py art/src/char_ma_tu_demon_raise_src.png char_ma_tu_demon rows=1 raise=0.0
```

### 5. Build atlas

```bash
python3 -I tools/build_art.py
python3 -I tools/build_art.py --check
```

`build_art.py` tự sinh viền linh quang cho cả `char_ma_tu_demon` và `char_ma_tu_demon_glow`.
Code tự dùng bộ hình này khi Ma Tu hóa ma; không cần sửa thêm.

---

## Checklist nhận ảnh

- [ ] Đúng số hàng/cột: đi bộ 4×4, hành động 4×2, pose giơ tay 1 hình.
- [ ] Không có chữ, số khung, mũi tên, lưới.
- [ ] Nền trắng đặc, không ca-rô.
- [ ] Cùng một nhân vật, cùng áo, cùng đầu, cùng tỉ lệ ở mọi khung.
- [ ] Sừng và chân không bị cắt, không tràn ô.
- [ ] Không có kiếm, giáp, khiên, mũ, cánh.
- [ ] Hướng trái/phải nhìn đúng chiều.
- [ ] Huyết khí và vuốt không tách rời thành mảng riêng.
