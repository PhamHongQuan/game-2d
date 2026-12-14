# Phật Tu, Giác Minh thiền sư: prompt tạo hình

Môn phái Lôi Âm Tự. Biểu tượng là chuông đồng, vũ khí là tích trượng sáu vòng.
Code đọc đúng tên file trong tài liệu này. Thiếu hình nào thì game vẽ tạm bằng code, nên làm từng đợt được.

Sau khi bỏ ảnh vào: `python3 -I tools/build_art.py`, rồi xem ở **Luyện Công Trường**.

## Quy tắc chung
- Nền **trắng trơn**, không ca-rô, không chữ, không khung viền.
- Dải hoạt ảnh: khung vuông bằng nhau, xếp **ngang một hàng**, không kẻ vạch giữa khung.
- Hình nằm dưới đất như sen, chú luân: vẽ **nhìn thẳng từ trên xuống, tròn đều**. Code tự nén thành elip.
- Không vẽ chữ vạn 卍 ở bất cứ đâu. Chữ Phạn thì vẽ thành nét trang trí, không phải chữ thật.
- Màu chủ đạo: vàng nghệ `e8a33c`, nâu đỏ cà sa `a8402e`, đồng chuông `c08a28` / `7a4e1c`, ánh vàng `ffe28a`.
- Thêm vào cuối mọi prompt hiệu ứng:
  > pixel art, game VFX sprite, centered, plain white background, no text, no watermark, no frame borders, limited palette, crisp pixels, no swastika

---

## A. Nhân vật

Cần 4 ảnh, giống quy trình Phù Tu trong `art/PHU_TU.md`.

### Prompt 0: nhân vật mẫu

```text
Create a single full-body character reference for a 2D pixel-art game.

Character: a chibi young male xianxia buddhist monk. Clean shaven head with six small ordination dots on the scalp, calm gentle eyes, warm pale skin. He wears a saffron-yellow monk robe with a red-brown kasaya draped over the left shoulder, wide sleeves, a long string of dark wooden prayer beads around his neck, and a small bronze bell hanging at his waist. In his right hand he holds a tall golden khakkhara monk staff, taller than his head, topped with a pointed loop holding six metal rings. Sturdy, grounded stance: a tank who fights up close.

Palette: dark outline #1a1423, skin #f5d6b8 and #e0a888, robe #e8a33c and #b8741f, kasaya #a8402e and #6e2a22, staff gold #ffd76a and #b08830, bronze bell #c08a28 and #7a4e1c, beads #6e4e34, gray trim #9aa0b8, light highlight #fff2b8.

Style: 32x32 logical pixel art, top-down 3/4 view, chibi proportions with the head about 40% of body height, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading with 3 tones per material, light from the top-left.

Layout: one character, full body, centered, feet near the bottom with a small margin. The whole staff fits inside the canvas.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark, no logo.

Avoid: hair, hat, sword, katana, samurai, ninja, armor, shield, helmet, swastika, extra limbs, extra fingers, gradient, blur, anti-aliasing, 3D render, realistic render.
```

### Prompt 1: đi bộ 4 hướng × 4 khung

Đính kèm ảnh mẫu.

```text
Using the attached character reference, create a 2D game walk-cycle spritesheet.

Layout: exactly 4 columns and 4 rows, 16 equal square cells. Clean white gutters between cells, no grid lines.

Rows from top to bottom: facing down, facing up, facing left, facing right.
Columns from left to right: walk-cycle frames 0, 1, 2, 3.

Character: the same chibi bald buddhist monk from the reference. Saffron robe, red-brown kasaya over the left shoulder, prayer beads, small bronze bell at the waist, golden six-ring khakkhara staff held upright in the right hand, staff base touching the ground on frames 0 and 2.

Consistency: same character, outfit, colors, head size and body scale in every cell. Full body in every cell. Centered. Feet on the same baseline. Keep a 10% empty margin inside each cell. No part of the character or staff may cross a cell border.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, different outfit between frames, hair, cropped feet, cropped staff, overlapping frames, character crossing cell borders, blur, anti-aliasing, gradient, 3D render, sword, armor, shield, helmet, swastika.
```

### Prompt 2: đánh 4 hướng + nhảy 4 hướng

Đính kèm ảnh mẫu.

```text
Using the attached character reference, create a 2D game action-pose spritesheet.

Layout: exactly 2 rows and 4 columns, 8 equal square cells. Clean white gutters between cells, no grid lines.

Row 1: attack pose in four directions: down, up, left, right.
Row 2: jump pose in four directions: down, up, left, right.

Character: the same chibi bald buddhist monk from the reference. Saffron robe, red-brown kasaya, prayer beads, bronze bell at the waist, golden six-ring khakkhara staff.

Attack pose: a wide horizontal sweep with the khakkhara staff held in both hands, the six rings swinging, a short golden arc trail close to the staff head. Keep the staff inside the cell. For the up direction show his back.

Jump pose: mid-air, knees tucked, robe and kasaya fluttering upward, staff held diagonally.

Consistency: same character, outfit, colors, head size and scale in every cell. Full body. Centered. Keep a 10% empty margin inside each cell. No part crosses a cell border.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no frame numbers, no arrows, no grid lines, no watermark.

Avoid: inconsistent character between frames, hair, cropped feet, cropped staff, overlapping frames, blur, anti-aliasing, gradient, 3D render, sword, armor, shield, helmet, swastika.
```

### Prompt 3: pose Tuyệt Kỹ Kim Chung Tráo

Đính kèm ảnh mẫu.

```text
Using the attached character reference, create one full-body ultimate casting pose for a 2D pixel-art game.

Pose: he stands firmly, left palm raised vertically in front of his chest in a buddhist prayer gesture, right hand planting the golden khakkhara staff on the ground, the six rings ringing with small golden sound ripples. Eyes closed, serene. NO halo, NO glow behind the head: the bald head keeps a clear 1px dark outline all around, the whole skull fully visible.

Character: the same chibi bald buddhist monk from the reference. Saffron robe, red-brown kasaya, prayer beads, bronze bell at the waist.

Layout: one character, full body, centered on a square canvas. Feet near the bottom with a small margin. Nothing cropped.

Style: 32x32 logical pixel art, crisp square pixels, 1px dark outline, limited 32-color palette, flat shading, light from the top-left.

Background: flat pure white #ffffff, no shadow, no checkerboard.

No text, no labels, no arrows, no grid lines, no watermark.

Avoid: halo, aura, glow, hair, sword, armor, shield, helmet, swastika, extra limbs, extra fingers, cropped head, cropped hands, cropped feet, blur, anti-aliasing, gradient, 3D render.
```

### Prompt 4: màn chen hình Tuyệt Kỹ, `art/single/cutin_phat_tu.png`

Bấm Space: thế giới gần như đứng lại, chớp trắng, dải nâu sẫm viền cam cà sa chéo lao ngang màn hình, tranh Phật Tu cỡ lớn trượt vào từ phải, KIM CHUNG TRÁO đập từng chữ ở nửa dưới dải. Khoảng 1,1 giây thì dải khép, tên chiêu bay lên làm tiêu đề, rồi chuông vàng mới rơi xuống. Thiếu hình thì code phóng to tư thế đánh nhìn thẳng.

Cỡ khung 128, hiển thị khoảng 420 điểm ảnh trên PC. Nhân vật nhìn sang trái vì tranh nằm bên phải màn hình. Phần dưới eo tan vào ánh vàng, không có mép cắt thẳng. Vệt mực sau chữ dùng chung `single/cutin_brush.png`, prompt ở `art/THI_TU.md`.

```text
A square 1:1 image with a pure white background, showing one character portrait by itself: a young male xianxia buddhist monk seen from the waist up, turned three-quarters to the left, looking left with calm half-open eyes and a serene faint smile. Clean shaven head with six small ordination dots on the scalp, warm pale skin. He wears a saffron-yellow monk robe with a red-brown kasaya draped over the left shoulder, wide sleeves billowing to the right as if in a strong wind, a long string of dark wooden prayer beads around his neck swinging to the right. His left hand is raised upright in front of his chest in a single-palm prayer gesture. His right hand grips a tall golden khakkhara monk staff held diagonally, its top with six metal rings near the top right corner. A faint round golden halo glows behind his head. Below the waist his body dissolves into soft golden light and a few small drifting lotus petals, with no hard edge at the bottom. Normal anime proportions, not chibi. Centered, the head near the top, filling most of the picture, with a thin white margin on every side. Detailed pixel art with clean square pixels, as if a 128x128 pixel image was scaled up. Dark 1px outline, cel shading with 3 to 4 tones, light from the top-left, a thin warm gold rim light on his right side. Colors: outline #1a1423, skin #f5d6b8 and #e0a888, robe #e8a33c and #b8741f, kasaya #a8402e and #6e2a22, staff gold #ffd76a and #b08830, beads #6e4e34, halo #fff2b8, petals #f0b0a0. No writing, no real Chinese characters. Only this character on plain white.
```

Avoid: chibi, full body, feet, background, frame, border, hair, beard, sword, armor, hat, blood, gradient, blur, anti-aliasing, 3D render, realistic render.

### Lưu file và cắt

| Ảnh | Lưu thành |
|---|---|
| Prompt 0 | `art/src/ref_phat_tu.png` |
| Prompt 1 | `art/src/actor_phat_tu.png` |
| Prompt 2 | `art/src/actor_phat_tu_actions.png` |
| Prompt 3 | `art/src/char_phat_tu_raise_src.png` |

Xoá lưới Gemini nếu có: dùng đoạn script ở mục "Xoá lưới Gemini" trong `art/PHU_TU.md`, đổi `phu_tu` thành `phat_tu`. Sau đó:

```bash
python3 -I tools/slice_sheet.py art/src/actor_phat_tu_clean.png char_phat_tu rows=4 d=0 u=1 l=2 r=3
python3 -I tools/slice_sheet.py art/src/actor_phat_tu_actions.png char_phat_tu rows=2 wide=2 \
  atk_d=0.0 atk_u=0.1 atk_l=0.2 atk_r=0.3
python3 -I tools/slice_sheet.py art/src/actor_phat_tu_actions.png char_phat_tu rows=2 \
  jmp_d=1.0 jmp_u=1.1 jmp_l=1.2 jmp_r=1.3
python3 -I tools/slice_sheet.py art/src/char_phat_tu_raise_src.png char_phat_tu rows=1 cols=1 raise=0.0
```

`wide=2`: tích trượng thò xa, cắt vào ô gấp 2 cho khỏi mất, cỡ khung 64 đã khai trong `NEW_SIDE`. `cols=1`: tích trượng đứng tách khỏi người, không có thì chỉ cắt được cây gậy.

Sheet hiện tại: hàng 2 nhìn trái, hàng 3 nhìn phải nên `l=2 r=3`. Cắt xong mở `art/actors/char_phat_tu.png` kiểm tra lại.

---

## B. Hình chiêu

| File | Khung | Cỡ khung | Chiêu | Code dùng thế nào | Prompt |
|---|---|---|---|---|---|
| `single/skill_chuong.png` | 1 | 64 | Chung Âm, Cộng Minh Chung | chuông nhỏ hiện trên đầu khi ngân, chuông đồng đặt dưới đất | `small bronze buddhist temple bell, bell shape with rounded top loop, engraved bands, warm bronze with golden rim highlight, 3/4 front view` |
| `single/skill_dai_chuong.png` | 1 | 128 | Tuyệt Kỹ Kim Chung Tráo | chuông lớn rơi từ trời úp lên người, bán trong suốt khi đã úp | `giant golden temple bell, large dharma bell with lotus engravings and rows of round studs, glowing golden aura, 3/4 front view, open bottom` |
| `single/proj_kim_cang_xu.png` | 1 | 48 | Kim Cang Xử | chày bay xoay, game tự xoay theo hướng | `golden vajra ritual weapon, double-ended with five curved prongs on each end, pointing straight UP, vertical` |
| `single/proj_trang_hat.png` | 1 | 16 | Tràng Hạt | hạt bay vòng quanh người | `single round dark wooden prayer bead with faint golden glow, small` |
| `single/skill_mo.png` | 1 | 32 | Mõ Tụng | mõ gỗ lơ lửng cạnh vai, nảy theo nhịp gõ | `buddhist wooden fish drum, round red-brown carved wooden block shaped like a stylized fish, small wooden mallet beside it` |
| `single/skill_phat_thu.png` | 1 | 96 | Phật Thủ Ấn | bàn tay đè xuống, nhìn từ trên | `colossal divine golden buddha palm slamming down toward the viewer, open right hand with fingers together pointing straight up, palm facing the viewer, glowing dharma wheel seal in the center of the palm, thick bold dark-bronze outline, bright gold body with strong highlights and deep amber shading, a ring of blazing golden flame-like aura around the whole hand, short radiating light rays and speed lines behind it, upright, centered, fills the frame, fully opaque, no arm, no sleeve` |
| `single/skill_lien_hoa.png` | 1 | 64 | Liên Hoa Tọa | sen nở dưới đất, xoay chậm | `top-down blooming lotus flower, layered pink and golden petals in a perfect circle, glowing golden center` |
| `single/skill_dai_bi.png` | 1 | 96 | Đại Bi Chú | vòng chú dưới đất, xoay quanh người | `top-down circular golden mantra ring, decorative abstract glyph strokes along a double ring, lotus petals on the rim, mostly transparent center` |
| `single/skill_dinh.png` | 1 | 24 | Định, Trấn | dấu nhỏ trên đầu quái bị Định hoặc boss bị Trấn | `small golden dharma wheel with eight spokes, front view, thick dark outline, NO glow, NO halo, NO background disc, empty gaps between spokes` |
| `single/skill_la_han.png` | 1 | 48 | độ hóa trong Tuyệt Kỹ | tượng thay chỗ quái bị độ hóa, đứng yên 10 giây | `small golden bronze arhat statue sitting in lotus meditation pose on a round stone base, bald, serene face, golden glow, 3/4 front view` |
| `strips/skill_su_tu_hong.png` | 4 | 64 | Sư Tử Hống | tiếng gầm hình nón, code xoay theo hướng gầm | `4-frame animation of a golden spirit lion head roaring to the RIGHT, cone of golden sound waves spreading to the right, appear, grow, fade` |
| `strips/fx_thien_truong.png` | 4 | 64 | Thiền Trượng, đòn thường | vệt quét vòng cung, code xoay theo hướng đánh | `4-frame animation of a crescent sweep arc of golden energy only, NO staff, NO weapon, NO hands, the arc opens to the RIGHT and stays at the same position and angle in every frame, frame 1 thin sliver, frame 2 full crescent, frame 3 widest and brightest with small ring sparks, frame 4 broken fading fragments` |

Vẫn vẽ bằng code: các vòng sóng chuông, thanh Âm, vòng Kim Thân, hạt sáng, sen nở khi đột phá.
Lý do: đây là hiệu ứng ánh sáng mờ, đổi bán kính liên tục, vẽ bằng code mượt hơn sprite.

---

## C. Icon chiêu, cỡ khung 48

Mỗi icon là `single/icon_<id>.png`. Thêm trước mô tả riêng:
> square skill icon, rounded dark frame, centered symbol, strong silhouette, readable at small size

| File | Chiêu | Mô tả riêng |
|---|---|---|
| `icon_thien_truong` | Thiền Trượng | `golden six-ring khakkhara staff head, diagonal, saffron background` |
| `icon_su_tu_hong` | Sư Tử Hống | `golden lion head roaring with sound wave arcs, orange background` |
| `icon_trang_hat` | Tràng Hạt | `circle of wooden prayer beads, golden glow, brown background` |
| `icon_mo_tung` | Mõ Tụng | `red-brown wooden fish drum with mallet, dark red background` |
| `icon_phat_thu_an` | Phật Thủ Ấn | `giant golden palm pressing down, gold background` |
| `icon_kim_cang_xu` | Kim Cang Xử | `golden vajra with motion arc, bronze background` |
| `icon_lien_hoa_toa` | Liên Hoa Tọa | `blooming pink lotus, pale pink background` |
| `icon_du_am` | Dư Âm | `bronze bell with echo ripples spreading out, teal background` |
| `icon_cong_minh_chung` | Cộng Minh Chung | `two bronze bells linked by golden sound wave, amber background` |
| `icon_dai_bi_chu` | Đại Bi Chú | `golden mantra ring around a glowing dot, violet background` |
| `icon_phat_y` | Phật Ý Thông Huyền | `golden halo disc with light rays, warm yellow background` |
| `icon_hong_chung_quyet` | Hồng Chung Quyết | `large temple bell struck by a wooden log beam, bronze background` |

---

## D. Aura và đột phá

Theo quy tắc trong `art/AURA.md`. Thiếu file nào thì tự rơi về bộ Kiếm Tu.

| Cảnh giới | File | Cỡ khung | Prompt |
|---|---|---|---|
| 0 Luyện Khí | `aura/aura_phat_0.png` | 64 | `top-down circular swirl of soft golden light motes, gentle ring, empty center` |
| 1 Trúc Cơ | `aura/aura_phat_1.png` | 64 | `top-down golden ring of lotus petals with faint glyph strokes, saffron glow` |
| 2 Kết Đan | `aura/aura_phat_2.png` | 16 | `single glowing golden prayer bead orb, bright highlight, small` |
| 3 Nguyên Anh | `aura/aura_phat_3.png` | 24 | `tiny translucent golden child monk sitting in meditation, glowing` |
| 4 Hoá Thần | `aura/aura_phat_4.png` | 32 | `single small upright golden flame shaped like a lotus bud, tall and narrow, soft golden tips, pointing up, no ground, no circle` |
| 5 Luyện Hư | `aura/aura_phat_5.png` | 64 | `top-down large circle of floating bronze bells and golden ripples, empty center` |
| 6 Hợp Thể | `aura/aura_phat_6.png` | 64 | `giant translucent golden arhat avatar from the waist up, palms together in prayer, glowing` |
| 7 Đại Thừa | `aura/aura_phat_7_sen.png` | 64 | `golden lotus throne, side view, layered petals opening in a circle, glowing` |
| 7 Đại Thừa | `aura/aura_phat_7_halo.png` | 48 | `buddhist golden halo disc with concentric rings and soft rays, front view` |

Đột phá không cần hình: game chỉ vẽ vòng sáng bằng code theo màu cảnh giới, `Game.breakthrough`.

---

## E. Màu cảnh giới

Mình sẽ tạo `art/realm_phat_tu.json` theo bảng 16 màu dưới đây. Nếu sprite Gemini lệch màu thì sửa `src` trong file đó.

| # | Vai trò | Màu |
|---|---|---:|
| 1 | Viền tối | `1a1423` |
| 2 | Da sáng | `f5d6b8` |
| 3 | Da tối | `e0a888` |
| 4 | Áo sáng | `e8a33c` |
| 5 | Áo tối | `b8741f` |
| 6 | Cà sa | `a8402e` |
| 7 | Cà sa tối | `6e2a22` |
| 8 | Trượng sáng | `ffd76a` |
| 9 | Trượng tối | `b08830` |
| 10 | Đồng | `c08a28` |
| 11 | Đồng tối | `7a4e1c` |
| 12 | Tràng hạt | `6e4e34` |
| 13 | Nẹp xám | `9aa0b8` |
| 14 | Sáng | `fff2b8` |
| 15 | Bóng da | `b07058` |
| 16 | Đỏ sáng | `ff9070` |

---

## Checklist nhận ảnh
- [ ] Đầu trọc ở mọi khung, không tóc, không mũ.
- [ ] Trượng sáu vòng luôn nằm trọn trong ô.
- [ ] Không có chữ vạn, không chữ thật.
- [ ] Đúng số hàng, cột, nền trắng đặc, không lưới.
- [ ] Hướng trái/phải nhìn đúng chiều.
