# Thi Tu, Âm Cửu U: prompt tạo hình

Môn phái Luyện Thi Tông. Biểu tượng là quan tài đen, tay cầm chuông dẫn thi và đấu mực. Đòn đánh là dây mực, không dùng phù để khác Phù Tu.
Code đọc đúng tên file trong tài liệu này. Thiếu hình nào thì game vẽ tạm bằng code, nên làm từng đợt được.

Sau khi bỏ ảnh vào: `python3 -I tools/build_art.py`, rồi xem ở **Luyện Công Trường**.

## Quy tắc chung
- Nền **trắng trơn**, không ca-rô, không chữ, không khung viền.
- Thi Tu **không ném phù**. Đòn đánh là sợi dây mực đen búng ra từ đấu mực. Vài dải giấy treo trên quan tài chỉ để trang trí, không vẽ chữ Hán thật.
- Không máu me, không xác thối, không lòi xương. Thi binh có hình riêng `single/thi_binh.png`, xem mục B.
- Màu chủ đạo: áo xanh rêu tối `3c4a36` / `1e2a20`, tóc xám bạc `c8c8b0`, dải phù vàng nhạt `f0e0a0`, mực đen `1a1a1a`, gỗ quan tài `4a3020`, khí xác `8fbf7a`.
- Thêm vào cuối mọi prompt hình chiêu:
  > pixel art, game VFX sprite, centered, plain white background, no text, no watermark, no frame borders, limited palette, crisp pixels

---

## A. Nhân vật

Cần 4 ảnh, cùng quy trình với Phật Tu trong `art/PHAT_TU.md`.

### Prompt 0: nhân vật mẫu

```text
Create a single full-body character reference for a 2D pixel-art game.

Character: a chibi young female xianxia taoist corpse-herder. Long pale gray-silver hair tied in a low ponytail with a few loose strands framing her face, delicate face, half-closed cold eyes, pale grayish skin. She wears a dark moss-green taoist robe with black trim and wide sleeves, a black sash, and straw sandals. A small black lacquered coffin is strapped upright on her back with rope. In her left hand she holds a small bronze hand bell with a faded red tassel. In her right hand she holds a carpenter's ink-line reel: a small worn wooden box with a spool, a thin black ink-soaked string trailing from it. A few long narrow pale-yellow paper strips with black ink strokes hang from the rope of the coffin. Her hands hold no talismans. Slender build, a commander who stays behind her troops.

Palette: dark outline #141a14, skin #d8d0c0 and #a8a090, hair #c8c8b0 and #8a8a78, robe #3c4a36 and #1e2a20, trim #0e140c, paper strip #f0e0a0 and #c8b878, black ink #1a1a1a, tassel #8a3028, coffin wood #4a3020 and #2a1a10, bell bronze #c08a28, pale green glow #8fbf7a.

Style: 32x32 logical pixel art, top-down 3/4 view, chibi proportions with the head about 40% of body height, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading with 3 tones per material, light from the top-left.

Layout: one character, full body, centered, feet near the bottom with a small margin. The coffin on her back fits inside the canvas.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark, no logo.

Avoid: male, beard, holding talismans, fan of talismans, red runes, real chinese characters, blood, gore, skull, sword, armor, helmet, hat, revealing outfit, extra limbs, extra fingers, gradient, blur, anti-aliasing, 3D render, realistic render.
```

### Prompt 1: đi bộ 4 hướng × 4 khung

Đính kèm ảnh mẫu.

```text
Using the attached character reference, create a 2D game walk-cycle spritesheet.

Layout: exactly 4 columns and 4 rows, 16 equal square cells. Clean white gutters between cells, no grid lines.

Rows from top to bottom: facing down, facing up, facing left, facing right.
Columns from left to right: walk-cycle frames 0, 1, 2, 3.

Character: the same chibi taoist corpse-herder from the reference. Long gray-silver ponytail, dark moss-green robe, black coffin strapped on her back with pale paper strips hanging from its rope, bronze hand bell in the left hand, small wooden ink-line reel in the right hand. For the up direction the coffin covers most of her back.

Consistency: same character, outfit, colors, head size and body scale in every cell. Full body in every cell. Centered. Feet on the same baseline. Keep a 10% empty margin inside each cell. No part of the character or coffin may cross a cell border.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, different outfit between frames, male, missing coffin, cropped feet, overlapping frames, character crossing cell borders, blur, anti-aliasing, gradient, 3D render, sword, armor, hat.
```

### Prompt 2: quất dây mực 4 hướng + nhảy 4 hướng

Đính kèm ảnh mẫu. Game dùng hàng 1 cho cả đòn thường và lúc niệm chiêu.

```text
Using the attached character reference, create a 2D game action-pose spritesheet.

Layout: exactly 2 rows and 4 columns, 8 equal square cells. Clean white gutters between cells, no grid lines.

Row 1: ink-line lashing pose in four directions: down, up, left, right.
Row 2: jump pose in four directions: down, up, left, right.

Character: the same chibi taoist corpse-herder from the reference. Long gray-silver ponytail, dark moss-green robe, black coffin on her back, bronze hand bell, wooden ink-line reel.

Lashing pose: the right arm snaps forward holding the wooden ink-line reel, and a thin black ink-soaked string whips out ahead of the hand in a short curved line with a tiny ink splash at its tip. The left hand lifts the bell. Keep the whole string inside the cell. No paper, no talisman flying. For the up direction show her back and the coffin.

Jump pose: mid-air, knees tucked, sleeves fluttering upward, coffin still on her back, ponytail flying.

Consistency: same character, outfit, colors, head size and scale in every cell. Full body. Centered. Keep a 10% empty margin inside each cell. No part crosses a cell border.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, male, fan of talismans, red runes, missing coffin, cropped feet, overlapping frames, blur, anti-aliasing, gradient, 3D render, sword, armor, hat, real chinese characters.
```

### Prompt 3: pose Tuyệt Kỹ Bách Quan Khai

Đính kèm ảnh mẫu.

```text
Using the attached character reference, create one full-body ultimate casting pose for a 2D pixel-art game.

Pose: she stands with both arms raised high, the bronze bell lifted in the left hand mid-ring, the right hand pulling the black ink-line taut above her head so it snaps in a straight line. The black coffin on her back has its lid slightly open with faint pale green mist leaking out. Eyes open, cold stare. NO halo, NO glow behind the head.

Character: the same chibi taoist corpse-herder from the reference. Long gray-silver ponytail, dark moss-green robe.

Layout: one character, full body, centered on a square canvas. Feet near the bottom with a small margin. Nothing cropped.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no arrows, no grid lines, no watermark.

Avoid: male, fan of talismans, red runes, halo, aura, blood, skull, sword, armor, hat, extra limbs, extra fingers, cropped head, cropped hands, cropped feet, blur, anti-aliasing, gradient, 3D render.
```

### Lưu file và cắt

| Ảnh | Lưu thành |
|---|---|
| Prompt 0 | `art/src/ref_thi_tu.png` |
| Prompt 1 | `art/src/actor_thi_tu.png` |
| Prompt 2 | `art/src/actor_thi_tu_actions.png` |
| Prompt 3 | `art/src/char_thi_tu_raise_src.png` |

Xoá lưới Gemini nếu có: dùng đoạn script ở mục "Xoá lưới Gemini" trong `art/PHU_TU.md`, đổi `phu_tu` thành `thi_tu`. Sau đó:

```bash
python3 -I tools/slice_sheet.py art/src/actor_thi_tu_clean.png char_thi_tu rows=4 d=0 u=1 l=2 r=3
python3 -I tools/slice_sheet.py art/src/actor_thi_tu_actions_clean.png char_thi_tu rows=2 \
  atk_d=0.0 atk_u=0.1 atk_l=0.2 atk_r=0.3 \
  jmp_d=1.0 jmp_u=1.1 jmp_l=1.2 jmp_r=1.3
python3 -I tools/slice_sheet.py art/src/char_thi_tu_raise_src.png char_thi_tu rows=1 raise=0.0
```

Nếu sheet ra hàng nhìn phải trước hàng nhìn trái thì đổi thành `l=3 r=2`. Cắt xong mở `art/actors/char_thi_tu.png` kiểm tra lại.

---

## B. Hình chiêu

| File | Khung | Cỡ khung | Chiêu | Code dùng thế nào | Prompt |
|---|---|---|---|---|---|
| `single/skill_quan_tai.png` | 1 | 48×64 | Dưỡng Thi Quan, Tuyệt Kỹ | quan tài đứng thẳng trên đất. Tuyệt Kỹ tầng 5 tự nhuộm vàng một cái | `small upright black lacquered chinese coffin standing on its end, hexagonal coffin shape wider at the shoulders, dark wood with faint grain, black ink lines snapped diagonally across the lid like carpenter's chalk lines, rope tied around it, 3/4 front view, taller than wide` |

### Chuông dẫn thi: `single/skill_thi_chuong.png`

Cỡ khung 32. Dùng chung cho hai chỗ: Dẫn Thi Linh lắc chuông trên đầu, hiển thị 44px, và aura Kim Đan có 3 chuông bay quanh người, hiển thị 30px. Code tự xoay cho chuông lắc, nên vẽ chuông **đứng thẳng, quai ở trên**. Chưa có hình thì code vẽ tạm.

```text
A square 1:1 image with a pure white background, showing one object by itself: a small bronze taoist hand bell hanging straight down. A round loop handle on top wrapped in faded red cord, a bell body that widens toward the bottom like a tulip, a flared rim, a small round clapper visible just under the rim, and a short red silk tassel hanging below the clapper. Warm bronze with darker engraved bands around the body and a bright highlight on the left side. Seen from the front. The whole bell is visible from the handle to the tassel, centered, with white margin on every side. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Bold simple shapes, dark 1px outline, flat shading with 3 tones, light from the top-left. Colors: bronze #c08a28 and #8a5a18 and #f0c868, outline #2a1a10, cord and tassel #8a3028. Only this one object on plain white.
```

### Màn chen hình Tuyệt Kỹ: `single/cutin_thi_tu.png`

Bấm Space: thế giới gần như đứng lại, chớp trắng, một dải xanh đen chéo lao ngang màn hình, tranh Thi Tu cỡ lớn trượt vào từ phải, vệt tốc độ lướt qua dải. Khoảng 1,1 giây thì dải khép, tên chiêu hiện, rồi mới vào cảnh lắc chuông. Thiếu hình thì code phóng to tư thế đánh nhìn thẳng.

Cỡ khung 128, hiển thị khoảng 420 điểm ảnh trên PC. Code đặt mép dưới tranh ngang mép dưới dải, đầu nhô lên khỏi dải. Nhân vật nhìn sang trái vì tranh nằm bên phải màn hình. Phần dưới eo tan vào dải giấy và khói, không có mép cắt thẳng. Nhân vật khác dùng cùng khung này, đặt tên `cutin_<id>.png`.

```text
A square 1:1 image with a pure white background, showing one character portrait by itself: a young female taoist corpse-herder seen from the waist up, turned three-quarters to the left, looking left with half-closed cold pale eyes and a faint calm smile. Long pale gray-silver hair in a low ponytail whipping to the right as if in a strong wind, a few loose strands across her face. Pale grayish skin, delicate face. She wears a dark moss-green taoist robe with black trim and wide sleeves billowing to the right, a black sash. Her left arm is raised high in front of her, shaking a small bronze hand bell with a faded red tassel. Her right hand holds a small wooden ink-line reel with a thin black ink string flying out in a curve. The top of a black lacquered coffin shows above her right shoulder, strapped to her back. Below the waist her body dissolves into a few long pale-yellow paper strips with black ink strokes and wisps of pale green mist, with no hard edge at the bottom. Normal anime proportions, not chibi. Centered, the head near the top, filling most of the picture, with a thin white margin on every side. Detailed pixel art with clean square pixels, as if a 128x128 pixel image was scaled up. Dark 1px outline, cel shading with 3 to 4 tones, light from the top-left, a thin turquoise rim light on her right side. Colors: skin #d8d0c0 and #a8a090, hair #c8c8b0 and #8a8a78, robe #3c4a36 and #1e2a20, trim #0e140c, paper #f0e0a0, ink #1a1a1a, bell #c08a28, tassel #8a3028, coffin #2a1a10, mist #8fbf7a, rim light #5ef0d0. No writing, no real Chinese characters. Only this character on plain white.
```

Avoid: chibi, full body, feet, background, frame, border, sword, hat, talismans in hand, blood, skull, gradient, blur, anti-aliasing, 3D render, realistic render.

Tên chiêu nằm trên dải, nghiêng theo dải, từng chữ đập xuống, lúc dải khép thì bay lên chỗ tiêu đề. Có thể thêm vệt mực bút lông sau chữ, dùng chung mọi nhân vật: `single/cutin_brush.png`, cỡ khung 128. Code kéo theo bề ngang tên chiêu, giữ tỉ lệ. Chưa có thì chữ nằm thẳng trên dải.

```text
A square 1:1 image with a pure white background, showing one thing by itself: a single wide horizontal stroke of black ink made with a large calligraphy brush, crossing the picture from left to right through the middle. The stroke is about one quarter of the picture tall, thick and wet at the left where the brush pressed down, tapering and splitting into dry bristle streaks at the right end, with a few small ink splatter dots around it. Only the stroke, no letters. The stroke spans almost the full width with a thin white margin at both ends, and plain white above and below it. Chunky pixel art with big square pixels, as if a 128x128 pixel image was scaled up. Colors: ink #141414 and #2a2a2a, dry streaks #4a4a4a. No writing, no Chinese characters. Only this brush stroke on plain white.
```

### Mở màn Tuyệt Kỹ Bách Quan Khai

Bấm Space: Thi Tu lắc chuông trên đầu, một trận dây mực hiện ra dưới đất quanh người, lửa ma bừng lên ở từng chỗ quan tài sắp cắm. Khoảng 0,7 giây sau quan tài mới rơi. Trận nằm lại dưới đất tới hết chiêu. Cần 3 hình, thiếu hình nào thì phần đó vẽ bằng code:

| File | Cỡ khung | Hiển thị | Code dùng thế nào |
|---|---|---|---|
| `single/skill_thi_chuong.png` | 32 | 44 | chuông lắc trên đầu, prompt ở mục chuông dẫn thi phía trên |
| `single/skill_thi_tran.png` | 128 | 360 | trận dưới đất, code tự nén dẹt theo mặt đất, xoay chậm, hiện dần |
| `single/skill_lan_hoa.png` | 32 | 36 | lửa ma đứng ở chỗ quan tài sắp cắm, code tự lắc và chập chờn |

**Trận Bách Quan** `single/skill_thi_tran.png`. Vẽ tròn đều nhìn thẳng từ trên xuống, code tự nén dẹt. Giữa để trống vì nhân vật đứng ở đó.

```text
A square 1:1 image with a pure white background, showing one magic circle by itself, seen straight down from directly above. It is a round taoist corpse-summoning array drawn on the ground. An outer ring made of taut black ink string, with sixteen small dark coffin-shaped marks spaced evenly around it, each coffin pointing toward the center. Just inside, a thinner second ring with short pale-yellow paper strips tied along it at even spacing. Inside that, a thin eight-sided star made of straight black ink lines. Faint turquoise ghost light glows along every line. The center is a large empty white circle. Perfectly round and symmetric, centered, filling most of the picture, with a thin white margin on every side. Chunky pixel art with big square pixels, as if a 128x128 pixel image was scaled up. Clean lines, few colors. Colors: ink #1a1a1a, paper #f0e0a0, glow #5ef0d0 and #8fbf7a, coffin wood #4a3020. No writing, no real Chinese characters. Only this circle on plain white.
```

**Lửa ma** `single/skill_lan_hoa.png`

```text
A square 1:1 image with a pure white background, showing one thing by itself: a small ghost flame floating just above the ground, the will-o-wisp of a graveyard. A teardrop-shaped flame with a wavy pointed tip leaning slightly, bright white-turquoise core, turquoise middle, darker sea-green outer edge, and two tiny detached flame sparks above it. Seen from the front. Centered, filling most of the picture, with a thin white margin on every side. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Dark 1px outline only on the outer edge, flat shading with 3 tones. Colors: core #e8fff8, middle #5ef0d0, edge #2a8a78, outline #0e2a24. Only this flame on plain white.
```

Vẽ bằng code, không cần hình: dây mực của đòn thường và Mặc Đẩu Tuyến, khí độc, vòng sáng, xác giả của Hoán Thi, Đồng Thi màu đồng.
Thi binh: quái chết dựng dậy đều dùng chung hình `single/thi_binh.png`, không dùng lại hình của quái, để nhìn là biết quân mình. Code tự quấn hai vòng dây mực ngang thân. Kim Thân Thi nhuộm vàng, Đồng Giáp Thi nhuộm đồng, lúc sắp tan nhuộm xám. Chưa có hình thì code vẽ tạm một thi binh áo xanh rêu.

| File | Khung | Cỡ khung | Code dùng thế nào |
|---|---|---|---|
| `single/thi_binh.png` | 1 | 32×32, hiển thị 64 | mọi thi binh, quay mặt sang **phải**, code tự lật khi đi sang trái |

Ảnh nên giữ màu sáng và rõ, vì Kim Thân Thi và Đồng Giáp Thi nhuộm chồng màu lên chính hình này.

```text
A square 1:1 image with a pure white background, showing one character by itself: a small chibi undead soldier raised by a taoist corpse-herder. It stands stiffly facing right in side view, both arms stretched straight forward at shoulder height, legs together. It wears a plain dark moss-green taoist robe with black trim and a black sash, straw sandals, messy short dark hair, pale grey-green skin, and two small glowing pale green eyes. Two loops of black ink string are tied tightly around its chest. A narrow pale-yellow paper strip with faint black ink strokes hangs from the string on its back. No hat. Seen from the side and a little above. The whole body is visible from head to feet, centered, with white margin on every side including below the feet. Chunky pixel art with big square pixels, as if a 32x32 pixel image was scaled up. Head about 40% of body height. Dark 1px outline, flat shading with 3 tones, light from the top-left. Colors: robe #3c4a36 and #1e2a20, skin #a8b0a0, hair #2a2e2a, ink #1a1a1a, paper #f0e0a0, eyes #b8ff9a. Only this one character on plain white.
```

Nón quan và lá bùa dán trán là dấu hiệu của quái Cương Thi, đừng vẽ lên thi binh kẻo lẫn.

---

## C. Icon chiêu, cỡ khung 48

Mỗi icon là `single/icon_<id>.png`. Thêm trước mô tả riêng:
> square skill icon, rounded dark frame, centered symbol, strong silhouette, readable at small size

| File | Chiêu | Mô tả riêng |
|---|---|---|
| `icon_cau_thi_tuyen` | Câu Thi Tuyến | `black ink line lashing diagonally like a whip from a small wooden ink reel, ink splash at the tip, dark green background` |
| `icon_khoi_thi` | Khởi Thi | `pale gray hand rising out of cracked earth, faint green mist, dark brown background` |
| `icon_thi_bao` | Thi Bạo | `small gray hunched corpse silhouette bursting into green explosion, dark background` |
| `icon_dan_thi_linh` | Dẫn Thi Linh | `small bronze hand bell ringing with sound arcs, faded red tassel, dark olive background` |
| `icon_hoan_thi` | Hoán Thi Thuật | `two silhouettes swapping places with curved arrows of green mist, gray background` |
| `icon_muc_tuyen` | Mặc Đẩu Tuyến | `taut black ink line snapping between two wooden pegs, ink splash, pale paper background` |
| `icon_thi_doc_vu` | Thi Độc Vụ | `swirling sickly green poison cloud, dark green background` |
| `icon_duong_thi_quan` | Dưỡng Thi Quan | `upright black coffin crossed with black ink lines, soft green glow around it, dark background` |
| `icon_dong_giap` | Đồng Giáp Thi | `bulky hunched figure covered in bronze armor plates, bronze background` |
| `icon_am_khi` | Âm Khí Quán Thể | `green mist streams flowing into a glowing heart shape, dark teal background` |
| `icon_thi_trieu` | Thi Triều | `many gray hands rising from cracked ground in a row, dark brown background` |
| `icon_thi_y` | Thi Ý Thông Huyền | `pale green eye with a black ink line slashing across it, dark background` |
| `icon_thi_khi` | Thi Khí Hộ Thân | `figure wrapped in a ring of pale green mist, shield shape, dark gray background` |
| `icon_ult_bach_quan` | Tuyệt Kỹ Bách Quan Khai | `circle of black coffins with lids flying open, green light bursting out, dark background` |

---

## D. Aura

Aura Thi Tu đã vẽ bằng code, không cần hình. Muốn thay bằng hình thì làm 3 file dưới và pháp tướng Hợp Thể, đưa prompt vào Gemini, thêm đuôi chung như `art/AURA.md`:
> pixel art, game VFX sprite, centered, plain white background, no text, no watermark, limited palette, crisp pixels

| File | Cỡ | Code dùng | Prompt |
|---|---|---|---|
| `aura/aura_thi_0.png` | 64 | dưới chân, xoay | `top-down ring of swirling pale green corpse mist wisps, empty center` |
| `aura/aura_thi_1.png` | 64 | dưới chân, 2 bản xoay ngược | `top-down circular corpse-guiding array, a ring of taut black ink string with eight small bronze bells tied evenly around it, a thin inner octagon of ink lines, faint turquoise glow along the strings, large empty center, perfectly round and symmetric` |
| `aura/aura_thi_5.png` | 64 | dưới chân, xoay | `top-down circle of six small black coffins lying head to center, pale green glow between them` |

Ảnh vuông, nhìn thẳng từ trên xuống. Có file nào thì cảnh giới đó tự dùng hình, bỏ bản vẽ code.

### Pháp tướng Hợp Thể: `aura/aura_thi_6.png`

Cỡ khung 64. Đứng sau lưng nhân vật, phóng to 1,8 lần, thở nhịp nhàng. Code tự làm bán trong suốt, nên vẽ **đục, màu sáng**, đừng tự vẽ mờ.
Chưa có hình thì game phóng to bóng nhân vật làm pháp tướng. Có hình thì game tự dùng, cả trong trận lẫn thẻ chọn nhân vật.

Ảnh này đứng sau người, không nhìn từ trên xuống như 3 hình trên. Không dùng đuôi chung ở trên, copy nguyên khối dưới:

```text
A square 1:1 image with a pure white background, showing one figure by itself: a giant spirit avatar of a taoist corpse lord, seen from the front, from the waist up. A tall gaunt figure in a long dark moss-green taoist robe with wide sleeves and black trim, long pale silver hair flowing down, a calm cold face with half-closed glowing pale green eyes. Both arms are raised and stretched forward like a commanding corpse master, black ink strings trailing from the fingers. A large black lacquered coffin stands upright behind its shoulders, with narrow pale-yellow paper strips hanging from the coffin rope. Silver-white skin with a soft turquoise glow outlining the whole figure. The figure fills most of the picture, centered, with a thin white margin on every side. Chunky pixel art with big square pixels, as if a 64x64 pixel image was scaled up. Dark 1px outline, flat shading with 3 tones, light from the top-left. Colors: robe #3c4a36 and #1e2a20, hair and skin #e0e0d0 and #a8a898, glow #8fbf7a and #5ef0d0, coffin #4a3020, paper #f0e0a0, ink #1a1a1a. Only this one figure on plain white.
```

Không vẽ nón quan, không bùa dán trán, không máu, không xương lộ ra.

## E. Hình hiệu ứng chiêu

Không bắt buộc. Chưa có hình thì chiêu dùng hiệu ứng hiện tại. Giữ mức 12+: không máu, không xương, không tay chân rữa.

| File | Loại, cỡ | Dùng cho |
|---|---|---|
| `strips/skill_thi_day.png` | dải ngang 4 khung, mỗi khung 64 | thi binh đứng dậy |
| `strips/skill_thi_bao.png` | dải ngang 4 khung, mỗi khung 96 | Thi Bạo, nổ xác |
| `strips/skill_thi_doc.png` | dải ngang 4 khung, mỗi khung 64 | mây Thi Độc Vụ |
| `single/skill_lan_hoa.png` | ảnh đơn 24 | đốm âm khí, dấu dây mực |
| `single/skill_dong_an.png` | ảnh đơn 96 | ấn Đồng Giáp Thi |

**skill_thi_day**
```
4-frame horizontal animation strip, top-down view, the ground cracks open in a small circle and a column of turquoise ghost-fire and grey dust rises from the crack, frame 1 small cracks, frame 2 cracks glow, frame 3 tall ghost-fire column, frame 4 fading wisps, each frame same size, no blood, no bones, no body parts, pixel art, game VFX sprite, centered, plain white background, no text, no watermark, limited palette, crisp pixels
```

**skill_thi_bao**
```
4-frame horizontal animation strip of a magic burst, turquoise ghost-fire explosion with grey smoke puffs and small dark ink splashes, frame 1 bright core, frame 2 expanding blast, frame 3 large smoke ring, frame 4 fading smoke, each frame same size, no blood, no bones, no gore, pixel art, game VFX sprite, centered, plain white background, no text, no watermark, limited palette, crisp pixels
```

**skill_thi_doc**
```
4-frame looping animation strip of a low drifting mist cloud, pale turquoise mist with tiny glowing bubbles, soft rounded edges, gently changing shape each frame, each frame same size, pixel art, game VFX sprite, centered, plain white background, no text, no watermark, limited palette, crisp pixels
```

**skill_lan_hoa**
```
single small will-o'-wisp spirit flame, turquoise flame with a white core, round and cute, floating, pixel art, game VFX sprite, centered, plain white background, no text, no watermark, limited palette, crisp pixels
```

**skill_dong_an**
```
top-down round bronze seal disc with simple ancient square glyph patterns, slightly cracked, glowing amber edges, flat circular design, pixel art, game VFX sprite, centered, plain white background, no text, no watermark, limited palette, crisp pixels
```

---

## Checklist nhận ảnh
- [ ] Nhân vật là nữ ở mọi khung, cùng gương mặt, cùng tóc.
- [ ] Quan tài sau lưng có mặt ở mọi khung.
- [ ] Tay cầm chuông và đấu mực, không cầm xấp phù.
- [ ] Tư thế đánh là quất dây mực, không có phù bay.
- [ ] Không máu me, không đầu lâu.
- [ ] Đúng số hàng, cột, nền trắng đặc, không lưới.
- [ ] Hướng trái/phải nhìn đúng chiều.
