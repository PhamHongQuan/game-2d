# Ma Tu — Trần Huyết Vô — Prompt tạo hình

Tài liệu này là bộ prompt copy-paste để đưa vào Gemini tạo sprite cho Ma Tu.
Cần tạo **4 ảnh**: 1 ảnh mẫu và 3 ảnh sprite.

1. Ảnh nhân vật mẫu
2. Sheet đi bộ 4 hướng × 4 khung
3. Sheet hành động: đánh 4 hướng + nhảy 4 hướng
4. Một ảnh pose giơ tay cho Tuyệt Kỹ

Không cần tạo 8 bộ áo cảnh giới bằng AI. Áo Ma Tu rất tối nên việc đổi màu theo cảnh giới
sẽ làm lẫn với tóc và viền; cảnh giới sẽ được thể hiện bằng viền linh quang và aura, giống
cách game đang làm với các nhân vật khác.

---

## Hình dáng nhân vật

Chốt thiết kế để mọi prompt dùng cùng một nhân vật:

- Nam, dáng gầy, tuổi trẻ, da nhợt như xác chết, gân máu đỏ mờ trên mu bàn tay và bên cổ.
- Tóc đen dài thẳng, nửa búi cao buộc chỉ đỏ, phần còn lại xoã sau lưng.
- Mắt hẹp, tròng đỏ thẫm phát sáng nhẹ, thần sắc lạnh.
- Áo bào dài màu tím than gần đen, tay rộng, lót trong và viền cổ tay màu đỏ máu.
- Đai lưng đỏ thẫm, một khoá xương nhỏ trước ngực.
- Tay phải quấn vải đen, các ngón hơi cong như vuốt, quanh bàn tay có huyết khí đỏ hình móng vuốt.
- Ba lá phù đỏ thẫm khắc phù văn đen treo ở đai lưng. Đây là chi tiết để khớp `weapon: talisman` trong code.
- Không kiếm, không giáp, không khiên, không mũ.

Kỹ năng trong game để lấy cảm hứng cho tư thế: Huyết Trảo cào ba vệt máu, Ma Viêm phóng
lửa tà khí, Oán Hồn triệu hình bóng ma, Tuyệt Kỹ Nhập Ma Hóa Ma biến thành chân thân ma.

Hình riêng của từng chiêu và prompt tạo hình nằm trong `art/MA_TU_SKILLS.md`.

### Bảng màu

Chỉ dùng các màu có trong `art/palette.hex`. Script ép palette nên prompt càng sát bảng càng đẹp.

| Vai trò | Màu |
|---|---|
| Viền tối | `1a1423` |
| Tóc | `2b2238`, `3d3350` |
| Da | `f5d6b8`, `e0a888` |
| Áo bào | `2b2238`, `3d3350` |
| Lót áo, viền tay, đai | `8a2430` |
| Huyết khí, vuốt | `d8483a`, `ff9070` |
| Ma khí, phù văn | `8a5ad8`, `c8a0f0`, `4e2e88` |
| Khoá xương, điểm sáng | `d8dce8`, `9aa0b8` |

---

## Cách dùng nhanh

1. Dán **Prompt 0** vào Gemini, lưu ảnh mẫu.
2. Nếu Gemini cho đính kèm ảnh, đính kèm ảnh mẫu khi chạy **Prompt 1, 2, 3**.
3. Lưu đúng tên file:
   - `art/src/ref_ma_tu.png`
   - `art/src/actor_ma_tu.png`
   - `art/src/actor_ma_tu_actions.png`
   - `art/src/char_ma_tu_raise_src.png`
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
```

---

## Prompt 0 — Nhân vật mẫu

```text
Create a single full-body character reference for a 2D pixel-art game.

Character: a young male xianxia demonic cultivator. Lean build, pale ashen skin with faint crimson veins on the backs of his hands and the side of his neck. Long straight black hair, half tied in a high topknot with a crimson cord, the rest loose down his back. Sharp narrow crimson eyes with a faint glow, cold expression.

Outfit: a floor-length dark violet-black hanfu robe with wide sleeves, deep blood-red inner lining and red trim at the collar and cuffs, a crimson sash, a small bone clasp at the chest, black cloth wrapped around his right forearm. His right hand is held open with the fingers slightly curved like claws, wreathed in small blood-red claw-shaped energy. Three blood-red paper talismans with black seal runes hang from his sash.

Palette: dark outline #1a1423, hair #2b2238 and #3d3350, skin #f5d6b8 and #e0a888, robe #2b2238 and #3d3350, red trim #8a2430, blood energy #d8483a and #ff9070, dark magic #8a5ad8 and #c8a0f0, bone clasp #d8dce8 and #9aa0b8.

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

Character: the same young male demonic cultivator from the reference. Dark violet-black hanfu robe with wide sleeves, blood-red inner lining and trim, crimson sash, long black hair half tied in a high topknot, pale ashen skin, crimson eyes. The three red talismans stay attached at his sash. Keep the right hand relaxed at his side, no claw energy in the walk sheet.

Consistency: same character, same outfit, same colors, same head size and same body scale in every cell. Full body in every cell. Character centered. Feet on the same baseline. Keep a 10% empty margin inside each cell. No part of the character, sleeve, hair or talisman may cross a cell border.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, different outfit between frames, cropped feet, overlapping frames, character crossing cell borders, floating talismans, detached energy effects, blur, anti-aliasing, gradient, 3D render, realistic render, sword, katana, samurai, ninja, armor, shield, helmet.
```

---

## Prompt 2 — Sheet hành động: đánh 4 hướng + nhảy 4 hướng

Dùng ảnh mẫu từ Prompt 0 làm ảnh đính kèm.

```text
Using the attached character reference, create a 2D game action-pose spritesheet.

Layout: exactly 2 rows and 4 columns, 8 equal square cells. Clean white gutters between cells, no grid lines.

Row 1: attack pose in four directions: down, up, left, right.
Row 2: jump pose in four directions: down, up, left, right.

Character: the same young male demonic cultivator from the reference. Dark violet-black hanfu robe with wide sleeves, blood-red inner lining and trim, crimson sash, long black hair half tied in a high topknot, pale ashen skin, crimson eyes.

Attack pose: he rakes forward with his clawed right hand. Three short crimson slash marks glow right next to the hand, still touching the hand or sleeve so the pose stays one connected silhouette. The left sleeve swings back. For the up direction, show his back and the slash marks above his hand.

Jump pose: mid-air, knees slightly tucked, robe, sleeves and hair fluttering upward. Keep the whole body inside the cell.

Consistency: same character, outfit, colors, head size and scale in every cell. Full body. Centered. Keep a 10% empty margin inside each cell. No part crosses a cell border. The three talismans stay attached at the sash in every cell.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, different outfit between frames, cropped feet, overlapping frames, character crossing cell borders, long detached slash trails, floating talismans, blur, anti-aliasing, gradient, 3D render, realistic render, sword, katana, samurai, ninja, armor, shield, helmet.
```

---

## Prompt 3 — Pose giơ tay cho Tuyệt Kỹ

Dùng ảnh mẫu từ Prompt 0 làm ảnh đính kèm.

```text
Using the attached character reference, create one full-body ultimate casting pose for a 2D pixel-art game.

Pose: both arms raised above his head, fingers spread like claws, blood-red energy wisps curling around his hands and forearms, a faint dark-crimson rune ring on the ground under his feet, robe, sleeves and hair lifted by dark energy. He looks upward, cold and focused.

Character: the same young male demonic cultivator from the reference. Dark violet-black hanfu robe with wide sleeves, blood-red inner lining and trim, crimson sash, long black hair half tied in a high topknot, pale ashen skin, crimson eyes. No sword, no armor.

Layout: one character, full body, centered on a square canvas. Feet near the bottom with a small margin. Keep all energy close to the body and inside the canvas so nothing is cropped.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no arrows, no grid lines, no watermark.

Avoid: sword, katana, samurai, ninja, European armor, shield, helmet, extra limbs, extra fingers, cropped hands, cropped feet, floating detached talismans, large detached rune circles, blur, anti-aliasing, gradient, 3D render, realistic render.
```

---

## Prompt 4 — Màn chen hình Tuyệt Kỹ: `art/single/cutin_ma_tu.png`

Bấm Space: thế giới gần như đứng lại, chớp trắng, dải đỏ thẫm viền huyết chéo lao ngang màn hình, tranh Ma Tu cỡ lớn trượt vào từ phải, NHẬP MA đập từng chữ ở nửa dưới dải. Khoảng 1,1 giây thì dải khép, tên chiêu bay lên làm tiêu đề, rồi mới vào cảnh nhập ma, gầm và hồi máu. Tới lúc hóa ma chữ đổi thành HÓA MA như cũ. Thiếu hình thì code phóng to tư thế đánh nhìn thẳng.

Cỡ khung 128, hiển thị khoảng 420 điểm ảnh trên PC. Nhân vật nhìn sang trái vì tranh nằm bên phải màn hình. Phần dưới eo tan vào ma khí, không có mép cắt thẳng. Vệt mực sau chữ dùng chung `single/cutin_brush.png`, prompt ở `art/THI_TU.md`.

```text
A square 1:1 image with a pure white background, showing one character portrait by itself: a young male xianxia demonic cultivator seen from the waist up, turned three-quarters to the left, looking left with sharp narrow glowing crimson eyes and a cold faint smirk. Long straight black hair half tied in a high topknot with a crimson cord, the loose hair whipping to the right as if in a strong wind. Pale ashen skin with faint crimson veins on his neck and the back of his hand. He wears a dark violet-black hanfu robe with wide sleeves billowing to the right, deep blood-red inner lining and red trim at the collar, a crimson sash, a small bone clasp at the chest. His right hand is raised in front of him with the fingers curved like claws, wreathed in blood-red claw-shaped energy. Thin wisps of dark purple demonic smoke curl up behind his shoulders. Below the waist his body dissolves into swirling dark purple smoke and small blood-red sparks, with no hard edge at the bottom. Normal anime proportions, not chibi. Centered, the head near the top, filling most of the picture, with a thin white margin on every side. Detailed pixel art with clean square pixels, as if a 128x128 pixel image was scaled up. Dark 1px outline, cel shading with 3 to 4 tones, light from the top-left, a thin crimson rim light on his right side. Colors: outline #1a1423, hair #2b2238 and #3d3350, skin #f5d6b8 and #e0a888, robe #2b2238 and #3d3350, red trim #8a2430, blood energy #d8483a and #ff9070, dark smoke #8a5ad8 and #4e2e88, bone clasp #d8dce8. No writing, no real Chinese characters. Only this character on plain white.
```

Avoid: chibi, full body, feet, background, frame, border, horns, wings, sword, armor, hat, gore, skull, gradient, blur, anti-aliasing, 3D render, realistic render.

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
Avoid: text, watermark, logo, signature, labels, frame numbers, arrows, grid lines, checkerboard background, gray background, drop shadow, gradient, anti-aliasing, blur, 3D render, realistic render, extra limbs, extra fingers, inconsistent face, inconsistent outfit, different character between frames, sword, katana, samurai, ninja, European armor, shield, helmet, cropped feet, overlapping frames, character crossing cell borders, detached floating effects.
```

---

## Ảnh cần gửi

| Ảnh | Lưu thành | Ghi chú |
|---|---|---|
| Prompt 0 | `art/src/ref_ma_tu.png` | Ảnh mẫu, chỉ để tham chiếu |
| Prompt 1 | `art/src/actor_ma_tu.png` | Lưới 4 cột × 4 hàng |
| Prompt 2 | `art/src/actor_ma_tu_actions.png` | Lưới 4 cột × 2 hàng |
| Prompt 3 | `art/src/char_ma_tu_raise_src.png` | Một nhân vật trên nền vuông |

Gửi thẳng file PNG gốc, không cần thu nhỏ. Tôi sẽ xử lý phần cắt, ép pixel và build atlas.

---

## Sau khi có ảnh

### 1. Xoá lưới Gemini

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

clean('art/src/actor_ma_tu.png', 'art/src/actor_ma_tu_clean.png', 4)
clean('art/src/actor_ma_tu_actions.png', 'art/src/actor_ma_tu_actions_clean.png', 2)
PY
```

### 2. Cắt sheet đi bộ

```bash
python3 -I tools/slice_sheet.py art/src/actor_ma_tu_clean.png char_ma_tu rows=4 d=0 u=1 l=3 r=2
```

> Lưu ý: Gemini hay xếp hàng theo thứ tự xuống, lên, **phải, trái** — ngược với code.
> Vì vậy `l` lấy hàng 3 và `r` lấy hàng 2. Cắt xong phải xem lại `art/actors/char_ma_tu.png`:
> cột 2 nhìn sang trái, cột 3 nhìn sang phải, giống `char_kiem_tu.png`. Nếu Gemini xếp đúng
> thứ tự thì đổi thành `l=2 r=3`.

Kết quả:

```text
art/actors/char_ma_tu.png
```

### 3. Cắt pose đánh và nhảy

```bash
python3 -I tools/slice_sheet.py art/src/actor_ma_tu_actions_clean.png char_ma_tu rows=2 \
  atk_d=0.0 atk_u=0.1 atk_l=0.2 atk_r=0.3 \
  jmp_d=1.0 jmp_u=1.1 jmp_l=1.2 jmp_r=1.3
```

Kết quả ghi vào `art/single/`:

```text
char_ma_tu_atk_d.png
char_ma_tu_atk_u.png
char_ma_tu_atk_l.png
char_ma_tu_atk_r.png
char_ma_tu_jmp_d.png
char_ma_tu_jmp_u.png
char_ma_tu_jmp_l.png
char_ma_tu_jmp_r.png
```

### 4. Pose giơ tay

```bash
python3 -I tools/slice_sheet.py art/src/char_ma_tu_raise_src.png char_ma_tu rows=1 raise=0.0
```

Kết quả:

```text
art/single/char_ma_tu_raise.png
```

Nếu lệnh báo `lưới 1 hàng x 1 cột` là đúng. Nếu báo nhiều cột vì huyết khí tách rời khỏi
người, crop/pad thủ công ảnh gốc thành hình vuông rồi lưu thẳng vào
`art/single/char_ma_tu_raise.png`.

### 5. Build atlas

```bash
python3 -I tools/build_art.py
python3 -I tools/build_art.py --check
```

`char_ma_tu_*` là khung mới chưa có trong atlas cũ nên sẽ nằm trong danh sách "hình thêm mới".
Đó là bình thường. Mở Cocos preview, xem màn chọn nhân vật và chơi thử một ván.

### 6. Viền linh quang theo cảnh giới

Sau khi sprite vào atlas, tôi sẽ thêm khối Ma Tu vào `tools/build_art.py` để sinh
`char_ma_tu_glow_*` và `char_ma_tu_glow` giống Kiếm Tu, Phù Tu. Chưa có khối này thì nhân vật
vẫn hiện đúng hình, chỉ thiếu viền sáng đổi màu theo cảnh giới.

Không đổi màu áo theo cảnh giới: áo Ma Tu, tóc và viền dùng chung các màu tối trong palette,
recolor sẽ làm lẫn ba mảng với nhau.

### 7. Bộ hình hóa ma

Tuyệt Kỹ Hóa Ma dùng bộ sprite riêng. Prompt tạo hình nằm trong `art/MA_TU_DEMON.md`,
tên khung `char_ma_tu_demon`. Không cần tạo nếu chỉ muốn thử chiêu với hình thường.

---

## Checklist nhận ảnh

- [ ] Đúng số hàng/cột: đi bộ 4×4, hành động 4×2, pose giơ tay 1 hình.
- [ ] Không có chữ, số khung, mũi tên, lưới.
- [ ] Nền trắng đặc, không ca-rô.
- [ ] Cùng một nhân vật, cùng áo, cùng đầu, cùng tỉ lệ ở mọi khung.
- [ ] Chân không bị cắt, không tràn ô.
- [ ] Không có kiếm, giáp, khiên, mũ.
- [ ] Hướng trái/phải nhìn đúng chiều.
- [ ] Huyết khí và phù không tách rời thành mảng riêng.
- [ ] Giữ được 10% lề trong mỗi ô.
