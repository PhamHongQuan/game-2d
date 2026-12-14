# Phù Tu — Prompt tạo hình cho Gemini

Tài liệu này là bộ prompt copy-paste để đưa vào Gemini tạo sprite cho Phù Tu.

Cần tạo **4 ảnh**: 1 ảnh mẫu và 3 ảnh sprite.

1. Ảnh nhân vật mẫu
2. Sheet đi bộ 4 hướng × 4 khung
3. Sheet hành động: đánh 4 hướng + nhảy 4 hướng
4. Một ảnh pose giơ tay cho Tuyệt Kỹ

Không cần tạo 8 bộ áo cảnh giới bằng AI. `build_art.py` sẽ recolor từ ảnh gốc để giữ đúng palette và nhất quán.

---

## Cách dùng nhanh

1. Dán **Prompt 0** vào Gemini, lưu ảnh mẫu.
2. Nếu Gemini cho đính kèm ảnh, đính kèm ảnh mẫu khi chạy **Prompt 1, 2, 3**.
3. Lưu đúng tên file:
   - `art/src/actor_phu_tu.png`
   - `art/src/actor_phu_tu_actions.png`
   - `art/src/char_phu_tu_raise_src.png`
4. Chạy các lệnh cắt sheet ở cuối tài liệu.
5. Chạy `python3 -I tools/build_art.py`.

### Cấu trúc thư mục

```text
art/
  src/        ảnh AI gốc, ảnh tham chiếu — KHÔNG pack vào atlas
  actors/     sheet 4 hướng đã xử lý — được pack
  single/     frame đơn đã xử lý — được pack
  strips/     dải hoạt ảnh đã xử lý — được pack
  aura/       ảnh đột phá cảnh giới — được pack
  boss/       ảnh gốc Yêu Vương cho converter
  monter/     ảnh gốc quái cho converter
```

Các sheet nguồn cũ `actor.png`, `actor2.png`, `actor3.png` đã được chuyển vào `art/src/` để `build_art.py` không pack nhầm.

---

## Prompt 0 — Nhân vật mẫu

```text
Create a single full-body character reference for a 2D pixel-art game.

Character: a chibi female xianxia talisman cultivator. Black hair in a high bun tied with a red ribbon, warm pale skin, large expressive eyes. She wears a golden-yellow hanfu robe with red trim, wide sleeves, a red sash and a small jade waist ornament. She carries a stack of yellow paper talismans with red seal-script runes; one or two talismans float near her sleeve. She is a fragile glass-cannon spellcaster: light build, no armor, no sword.

Palette: dark outline #1a1423, hair #2b2238 and #3d3350, skin #f5d6b8 and #e0a888, robe #f2cc62 and #c08a28, red accent #d8483a, gray trim #9aa0b8, light highlight #fff2b8.

Style: 32x32 logical pixel art, top-down 3/4 view, chibi proportions with the head about 40% of body height, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading with 3 tones per material, light from the top-left.

Layout: one character, full body, centered, feet near the bottom with a small margin.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark, no logo.

Avoid: sword, katana, samurai, ninja, European armor, shield, helmet, extra limbs, extra fingers, gradient, blur, anti-aliasing, 3D render, realistic render.
```

---

## Prompt 1 — Sheet đi bộ 4 hướng × 4 khung

Dùng ảnh mẫu từ Prompt 0 làm ảnh đính kèm.

```text
Using the attached character reference, create a 2D game walk-cycle spritesheet.

Layout: exactly 4 columns and 4 rows, 16 equal square cells. Clean white gutters between cells, no grid lines.

Rows from top to bottom: facing down, facing up, facing left, facing right.
Columns from left to right: walk-cycle frames 0, 1, 2, 3.

Character: the same chibi female talisman cultivator from the reference. Golden-yellow hanfu robe with red trim, wide sleeves, black hair in a high bun with a red ribbon, yellow paper talismans with red runes. No sword, no armor. Keep the talisman stack held close to the body; do not draw detached floating talismans in the walk sheet.

Consistency: same character, same outfit, same colors, same head size and same body scale in every cell. Full body in every cell. Character centered. Feet on the same baseline. Keep a 10% empty margin inside each cell. No part of the character, sleeve or talisman may cross a cell border.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, different outfit between frames, cropped feet, overlapping frames, character crossing cell borders, blur, anti-aliasing, gradient, 3D render, realistic render, sword, katana, samurai, ninja, armor, shield, helmet.
```

---

## Prompt 2 — Sheet hành động: đánh 4 hướng + nhảy 4 hướng

Dùng ảnh mẫu từ Prompt 0 làm ảnh đính kèm.

```text
Using the attached character reference, create a 2D game action-pose spritesheet.

Layout: exactly 2 rows and 4 columns, 8 equal square cells. Clean white gutters between cells, no grid lines.

Row 1: attack pose in four directions: down, up, left, right.
Row 2: jump pose in four directions: down, up, left, right.

Character: the same chibi female talisman cultivator from the reference. Golden-yellow hanfu robe with red trim, wide sleeves, black hair in a high bun with a red ribbon, yellow paper talismans with red runes. No sword, no armor.

Attack pose: she sweeps a wide sleeve and throws one yellow paper talisman forward. The red rune on the talisman glows. Keep the thrown talisman close to the hand or sleeve, not floating far away, so each pose stays one connected silhouette inside its cell. Dynamic but readable silhouette. For the up direction, show the back of the character and the talisman thrown upward.

Jump pose: mid-air, knees slightly tucked, robe and sleeves fluttering upward. Keep the whole body inside the cell.

Consistency: same character, outfit, colors, head size and scale in every cell. Full body. Centered. Keep a 10% empty margin inside each cell. No part crosses a cell border.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, different outfit between frames, cropped feet, overlapping frames, character crossing cell borders, blur, anti-aliasing, gradient, 3D render, realistic render, sword, katana, samurai, ninja, armor, shield, helmet.
```

---

## Prompt 3 — Pose giơ tay cho Tuyệt Kỹ

Dùng ảnh mẫu từ Prompt 0 làm ảnh đính kèm.

```text
Using the attached character reference, create one full-body ultimate casting pose for a 2D pixel-art game.

Pose: both hands raised above her head, five yellow paper talismans orbiting around her in a ring, a red seal-script rune circle glowing under her feet, sleeves and robe lifted by spiritual energy. She looks upward, focused.

Character: the same chibi female talisman cultivator from the reference. Golden-yellow hanfu robe with red trim, wide sleeves, black hair in a high bun with a red ribbon. No sword, no armor.

Layout: one character, full body, centered on a square canvas. Feet near the bottom with a small margin. Leave empty space around the talisman ring so nothing is cropped.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no arrows, no grid lines, no watermark.

Avoid: sword, katana, samurai, ninja, European armor, shield, helmet, extra limbs, extra fingers, cropped hands, cropped feet, blur, anti-aliasing, gradient, 3D render, realistic render.
```

---

## Prompt 4 — Màn chen hình Tuyệt Kỹ: `art/single/cutin_phu_tu.png`

Bấm Space: thế giới gần như đứng lại, chớp trắng, dải tím than viền đỏ son chéo lao ngang màn hình, tranh Phù Tu cỡ lớn trượt vào từ phải, tên NGŨ HÀNH THIÊN PHÙ TRẬN đập từng chữ ở nửa dưới dải. Khoảng 1,1 giây thì dải khép, tên chiêu bay lên làm tiêu đề, rồi mới vào cảnh niệm trận. Thiếu hình thì code phóng to tư thế đánh nhìn thẳng.

Cỡ khung 128, hiển thị khoảng 420 điểm ảnh trên PC. Nhân vật nhìn sang trái vì tranh nằm bên phải màn hình. Phần dưới eo tan vào giấy bùa bay, không có mép cắt thẳng. Vệt mực sau chữ dùng chung `single/cutin_brush.png`, prompt ở `art/THI_TU.md`.

```text
A square 1:1 image with a pure white background, showing one character portrait by itself: a young female xianxia talisman cultivator seen from the waist up, turned three-quarters to the left, looking left with large bright dark eyes and a confident small smile. Black hair in a high bun tied with a long red ribbon, the ribbon ends and a few loose strands whipping to the right as if in a strong wind. Warm pale skin. She wears a golden-yellow hanfu robe with red and gray trim, wide sleeves billowing to the right, a red sash and a small jade waist ornament. Her right hand is raised in front of her face holding one yellow paper talisman between two fingers, its red rune glowing. A fan of five yellow paper talismans floats in an arc around her left hand, each glowing in a different soft color: gold, green, blue, orange and brown. Below the waist her body dissolves into many flying yellow paper talismans and small red sparks, with no hard edge at the bottom. Normal anime proportions, not chibi. Centered, the head near the top, filling most of the picture, with a thin white margin on every side. Detailed pixel art with clean square pixels, as if a 128x128 pixel image was scaled up. Dark 1px outline, cel shading with 3 to 4 tones, light from the top-left, a thin warm gold rim light on her right side. Colors: robe #e8a830 and #b87818, trim #c03028 and #8a8a8a, hair #1a1a22, ribbon #c03028, skin #f4d0b0 and #d0a080, talisman paper #f0d860, rune #c02018, jade #5ab8a0, glow #ffe28a, outline #1a1410. Use abstract red squiggle runes, no real Chinese characters, no writing. Only this character on plain white.
```

Avoid: chibi, full body, feet, background, frame, border, sword, armor, hat, blood, gradient, blur, anti-aliasing, 3D render, realistic render.

## Prompt sửa lỗi

Nếu Gemini thêm chữ, lưới, nhãn hoặc làm nhân vật khác nhau giữa các khung, dán prompt này kèm ảnh lỗi:

```text
Regenerate this spritesheet and fix the layout.

Keep exactly the same character, outfit, colors, head size and body scale in every frame.
Keep exactly the requested grid: [4 columns x 4 rows] or [2 rows x 4 columns].
Keep every frame inside its own cell with clean white gutters.
Remove all text, labels, frame numbers, arrows and grid lines.
Use a flat pure white background, not a checkerboard.
Keep the feet inside the cell and do not crop the character.
Do not add shadows, gradients, blur or anti-aliasing.
```

---

## Negative prompt dùng chung

Có thể nối vào cuối mỗi prompt:

```text
Avoid: text, watermark, logo, signature, labels, frame numbers, arrows, grid lines, checkerboard background, gray background, drop shadow, gradient, anti-aliasing, blur, 3D render, realistic render, extra limbs, extra fingers, inconsistent face, inconsistent outfit, different character between frames, sword, katana, samurai, ninja, European armor, shield, helmet, cropped feet, overlapping frames, character crossing cell borders.
```

---

## Sau khi có ảnh

### 1. Lưu file

| Ảnh | Lưu thành |
|---|---|
| Prompt 0 | `art/src/ref_phu_tu.png` |
| Prompt 1 | `art/src/actor_phu_tu.png` |
| Prompt 2 | `art/src/actor_phu_tu_actions.png` |
| Prompt 3 | `art/src/char_phu_tu_raise_src.png` |

### 2. Xoá lưới Gemini

Gemini hay vẽ lưới đen giữa các ô. Lưới làm `slice_sheet.py` thấy cả ảnh là một cột. Xoá dải lưới trước khi cắt:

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

clean('art/src/actor_phu_tu.png', 'art/src/actor_phu_tu_clean.png', 4)
clean('art/src/actor_phu_tu_actions.png', 'art/src/actor_phu_tu_actions_clean.png', 2)
PY
```

### 3. Cắt sheet đi bộ

```bash
python3 -I tools/slice_sheet.py art/src/actor_phu_tu_clean.png char_phu_tu rows=4 d=0 u=1 l=3 r=2
```

> Lưu ý: sheet đi bộ của Gemini xếp hàng theo thứ tự xuống, lên, **phải, trái** — ngược với code.
> Vì vậy `l` lấy hàng 3 và `r` lấy hàng 2. Cắt xong phải xem lại `art/actors/char_phu_tu.png`:
> cột 2 nhìn sang trái, cột 3 nhìn sang phải, giống `char_kiem_tu.png`. Nếu Gemini đổi thứ tự thì chỉnh lại.

Kết quả:

```text
art/actors/char_phu_tu.png
```

### 4. Cắt pose đánh và nhảy

```bash
python3 -I tools/slice_sheet.py art/src/actor_phu_tu_actions_clean.png char_phu_tu rows=2 \
  atk_d=0.0 atk_u=0.1 jmp_d=1.0 jmp_u=1.1 jmp_l=1.2 jmp_r=1.3
python3 -I tools/slice_sheet.py art/src/actor_phu_tu_actions_clean.png char_phu_tu rows=2 wide=2 \
  atk_l=0.2 atk_r=0.3
```

`wide=2` cho đánh trái, phải: bùa thò xa, cắt vào ô gấp 2 cho khỏi mất, cỡ khung 64 đã khai trong `NEW_SIDE`.

Kết quả ghi vào `art/single/`:

```text
char_phu_tu_atk_d.png
char_phu_tu_atk_u.png
char_phu_tu_atk_l.png
char_phu_tu_atk_r.png
char_phu_tu_jmp_d.png
char_phu_tu_jmp_u.png
char_phu_tu_jmp_l.png
char_phu_tu_jmp_r.png
```

### 5. Pose giơ tay

Cắt ảnh pose giơ tay thành frame vuông chuẩn:

```bash
python3 -I tools/slice_sheet.py art/src/char_phu_tu_raise_src.png char_phu_tu rows=1 raise=0.0
```

Kết quả:

```text
art/single/char_phu_tu_raise.png
```

Nếu lệnh báo `lưới 1 hàng x 1 cột` là đúng. Nếu báo nhiều cột vì các lá phù bay tách rời, crop/pad thủ công ảnh gốc thành hình vuông rồi lưu thẳng vào `art/single/char_phu_tu_raise.png`.

### 6. Build atlas

```bash
python3 -I tools/build_art.py
python3 -I tools/build_art.py --check
```

Frame `atk` và `raise` đã được nối sẵn qua `GameApi.castPose`, không cần sửa code. Nếu ảnh chưa có pose, game vẫn chạy bình thường và bỏ qua pose.

### 7. Màu cảnh giới

`art/realm_phu_tu.json` đã có sẵn. `build_art.py` dùng palette trong file này cho các khung sprite mới, còn khung legacy vẫn dùng `PHU_SRC` / `PHU_PAL` cũ.

Nếu sprite Gemini dùng bộ màu khác với `art/realm_phu_tu.json`, sửa `src` và `pal` trong file đó, giữ đúng 16 màu theo thứ tự:

| # | Vai trò | Màu gợi ý |
|---|---|---:|
| 1 | Viền tối | `1a1423` |
| 2 | Tóc tối | `2b2238` |
| 3 | Tóc vừa | `3d3350` |
| 4 | Da sáng | `f5d6b8` |
| 5 | Da tối | `e0a888` |
| 6 | Áo sáng | `f2cc62` |
| 7 | Áo tối | `c08a28` |
| 8 | Đỏ | `d8483a` |
| 9 | Nẹp xám | `9aa0b8` |
| 10 | Sáng | `fff2b8` |
| 11 | Nâu vừa | `b08860` |
| 12 | Nâu tối | `6e4e34` |
| 13 | Đỏ nâu | `b07058` |
| 14 | Đỏ tối | `8a2430` |
| 15 | Đỏ sáng | `ff9070` |
| 16 | Vàng tối | `7a4e1c` |

---

## Checklist nhận ảnh

- [ ] Đúng số hàng/cột.
- [ ] Không có chữ, số khung, mũi tên, lưới.
- [ ] Nền trắng đặc, không ca-rô.
- [ ] Cùng một nhân vật, cùng áo, cùng đầu, cùng tỉ lệ ở mọi khung.
- [ ] Chân không bị cắt, không tràn ô.
- [ ] Không có kiếm, giáp, khiên, mũ.
- [ ] Hướng trái/phải nhìn đúng chiều.
- [ ] Giữ được 10% lề trong mỗi ô.
