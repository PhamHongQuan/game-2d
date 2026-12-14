# Hình công pháp Kiếm Tu

Gồm 11 hình phi kiếm / hiệu ứng chung, 6 hình riêng cho từng chiêu và 20 icon. Code đã sẵn: bỏ ảnh vào là game dùng.
Làm từng phần cũng được, phần chưa có vẫn dùng hình cũ.

Sau khi bỏ ảnh vào: `python3 -I tools/build_art.py`, rồi xem ở **Luyện Công Trường** (màn xem trước công pháp).

## Quy tắc chung
- Nền **trắng trơn**, không nền ca-rô, không chữ, không khung viền. Logo ngôi sao Gemini nhỏ ở góc thì script tự bỏ.
- **Dải hoạt ảnh**: các khung xếp **ngang một hàng**, khung vuông bằng nhau, **không kẻ viền giữa các khung**, hình nằm giữa khung.
- Gộp nhiều hình vào một ảnh như lần aura cũng được: mình sẽ viết script cắt riêng. Nhưng tách file sẵn thì đỡ một bước.
- Màu kiếm khí chủ đạo: xanh băng `c9f0ff` / `7ec8f0` / trắng, giống bộ Kiếm Tu.
- Thêm vào cuối mọi prompt:
  > pixel art, game VFX sprite, centered, plain white background, no text, no watermark, no frame borders, limited palette, crisp pixels

## 1. Phi kiếm (dùng chung nhiều chiêu)

| File | Cỡ khung | Dùng ở | Prompt |
|---|---|---|---|
| `single/proj_sword.png` | 48 | Phi Kiếm (đánh thường), mưa kiếm Tuyệt Kỹ, quạt kiếm Độ Kiếp | `straight chinese jian flying sword, silver blade with faint cyan glow, pointing straight UP, vertical, tip at top, hilt at bottom` |
| `single/proj_orbit.png` | 48 | Hộ Thể Kiếm Trận (kiếm bay quanh thân) | giống prompt trên, có thể thêm `golden hilt, golden aura` cho khác Phi Kiếm |
| `single/proj_bigsword.png` | 72 | Thiên Kiếm Phá Không, cự kiếm Tuyệt Kỹ | `giant ornate chinese greatsword, wide glowing blade with engraved runes, golden guard, pointing straight UP, vertical` |

Kiếm **phải chĩa thẳng lên** (mũi ở trên). Game tự xoay theo hướng bay.

## 2. Hiệu ứng (dải hoạt ảnh)

| File | Số khung | Cỡ khung | Dùng ở | Prompt |
|---|---|---|---|---|
| `strips/fx_slash.png` | 4 | 64 | Kiếm Khí Trảm, Hộ Thể, Kiếm Vực, Kiếm Hà | `4-frame animation of a crescent sword slash arc, cyan white energy, arc grows then fades` |
| `strips/fx_cslash.png` | 4 | 64 | Kiếm Khí Trảm, Đoạn Hồn Kiếm | `4-frame animation of an X-shaped cross slash, two crossing sword energy lines, white cyan, appear then fade` |
| `strips/fx_spark.png` | 5 | 64 | trúng đòn của Phi Kiếm, Thiên Lôi, Huyết Kiếm và nhiều chỗ khác | `5-frame hit spark animation, small star-shaped white flash with sparks flying out, then fade` |
| `strips/fx_thunder@2.png` | 6 | 56 | Thiên Lôi Kiếm Quyết | `6-frame animation of a vertical lightning bolt striking down, blue white electric, from thin to thick to fading` |
| `strips/fx_circle.png` | 4 | 64 | Thiên Kiếm Phá Không, Huyết Kiếm Ấn | `4-frame animation of a round energy shockwave burst seen from above, ring expanding outward then fading` |
| `strips/fx_rock@8.png` | 6 | 60 | cự kiếm cắm đất: Vạn Kiếm, Tuyệt Kỹ | `6-frame animation of ground impact explosion, rock debris and dust bursting outward from center, then settling` |
| `strips/fx_smoke.png` | 6 | 64 | Vạn Kiếm, Thời Không Đình Trệ | `6-frame animation of a puff of grey white smoke expanding and dissipating` |
| `strips/fx_runeburst.png` | 6 | 64 | Huyết Kiếm Ấn, Đoạn Hồn Kiếm, Tuyệt Kỹ | `6-frame animation of a burst of glowing taoist rune symbols exploding outward in a circle, then fading` |
| `strips/fx_shield.png` | 6 | 52 | Thời Không Đình Trệ (đóng băng quái) | `6-frame animation of a pale blue time-freeze crystal bubble forming around a target, hexagon pattern, then shattering` |

`@2` và `@8` trong tên file nghĩa là dải chỉ gồm các khung game thật sự dùng: sét là khung 2–7, mảnh đá là khung 8–13. Cứ đặt đúng tên như bảng.

## 3. Hình riêng cho từng chiêu

Chưa có hình thì chiêu dùng hình chung nhuộm màu như hiện nay.

| File | Số khung | Cỡ khung | Chiêu | Code dùng thế nào | Prompt |
|---|---|---|---|---|---|
| `single/skill_kiem_vuc.png` | 1 | 96 | Kiếm Vực | phủ đúng vùng gây sát thương quanh người, xoay chậm, bán trong suốt | `top-down circular sword domain, ring of small swords pointing inward around the rim, faint sword-intent runes inside, cyan white, mostly transparent center` |
| `strips/skill_kiem_ha.png` | 4 | 40 | Kiếm Hà Liệt Diễm | nhiều đoạn nối nhau thành dải lửa thẳng, cháy lặp khung | `4-frame looping animation of a horizontal flaming sword wave segment, fire flowing left to right, orange red with yellow core, seamless left and right edges` |
| `strips/skill_huyet_an.png` | 4 | 48 | Huyết Kiếm Ấn | ấn máu dưới chân quái bị đánh dấu, nhấp nháy lặp | `4-frame looping animation of a top-down crimson blood seal circle with a sword glyph in the center, pulsing glow` |
| `single/skill_huyet_giot.png` | 1 | 12 | Huyết Kiếm Ấn | giọt máu bay từ quái về người chơi | `single small glowing blood droplet, crimson` |
| `strips/skill_loi_tia.png` | 3 | 32 | Thiên Lôi Kiếm Quyết | tia sét lan giữa các quái: lát nhiều ô nối nhau, xoay theo hướng | `3-frame looping animation of a HORIZONTAL jagged lightning bolt segment crossing the frame left to right, blue white electric, seamless left and right edges` |
| `single/fx_runes_0.png` | 1 | 64 | nút Tuyệt Kỹ | phù văn trong nút tròn | `circular taoist rune sigil, golden glyphs in a ring, front view` |

Kiếm Hà và tia sét được **lát nối tiếp nhau**, nên mép trái và mép phải phải liền mạch (seamless).

Vẫn vẽ bằng code: vòng sáng, chớp sáng, hạt li ti và vệt sáng dùng chung cho mọi chiêu, cùng màn tối điện ảnh của Tuyệt Kỹ. Đây là hiệu ứng ánh sáng mờ, vẽ bằng code mượt hơn sprite pixel.

## 3b. Màn chen hình Tuyệt Kỹ: `single/cutin_kiem_tu.png`

Bấm Space: thế giới gần như đứng lại, chớp trắng, dải xanh đen chéo lao ngang màn hình, tranh Kiếm Tu cỡ lớn trượt vào từ phải, tên VẠN KIẾM QUY TÔNG đập từng chữ ở nửa dưới dải. Khoảng 1,1 giây thì dải khép, tên chiêu bay lên làm tiêu đề, rồi mới vào cảnh giơ cự kiếm. Thiếu hình thì code phóng to tư thế đánh nhìn thẳng.

Cỡ khung 128, hiển thị khoảng 420 điểm ảnh trên PC. Nhân vật nhìn sang trái vì tranh nằm bên phải màn hình. Phần dưới eo tan vào gió kiếm, không có mép cắt thẳng. Vệt mực sau chữ dùng chung `single/cutin_brush.png`, prompt ở `art/THI_TU.md`.

```text
A square 1:1 image with a pure white background, showing one character portrait by itself: a young male xianxia sword cultivator seen from the waist up, turned three-quarters to the left, looking left with sharp calm dark eyes and a determined expression. Black hair tied in a high topknot with a silver band, a few loose strands blowing to the right as if in a strong wind. He wears a long white robe with sky-blue trim and wide sleeves billowing to the right, a blue sash. His right arm is raised high, holding a straight silver jian sword pointing up to the sky, a thin blue glow running along the blade. His left hand is in front of his chest with two fingers raised in a sword-gesture. Three small glowing pale blue flying swords hover behind his shoulders, pointing upward. Below the waist his body dissolves into streaks of pale blue wind and a few tiny sword-light sparks, with no hard edge at the bottom. Normal anime proportions, not chibi. Centered, the head near the top, the raised sword tip close to the top edge, filling most of the picture, with a thin white margin on every side. Detailed pixel art with clean square pixels, as if a 128x128 pixel image was scaled up. Dark 1px outline, cel shading with 3 to 4 tones, light from the top-left, a thin pale blue rim light on his right side. Colors: robe #e8ecf4 and #b8c4d8, trim and sash #3a78c8, hair #1a1a2a, skin #f0c8a0 and #c89878, blade #e0f0ff and #9fd8ff, glow #9fd8ff, outline #141a28. No writing, no real Chinese characters. Only this character on plain white.
```

Avoid: chibi, full body, feet, background, frame, border, female, armor, helmet, hat, blood, gradient, blur, anti-aliasing, 3D render, realistic render.

## 4. Icon công pháp (20 icon, cỡ khung 48)

Mỗi icon là một file `single/icon_<id>.png`.
Prompt chung, thêm trước mô tả riêng:
> square skill icon, rounded dark frame, centered symbol, strong silhouette, readable at small size

| File | Công pháp | Mô tả riêng |
|---|---|---|
| `icon_phi_kiem` | Phi Kiếm | `a single flying sword diagonal, cyan glow, blue background` |
| `icon_kiem_khi` | Kiếm Khí Trảm | `crescent sword slash arc, white cyan, light blue background` |
| `icon_ho_the` | Hộ Thể Kiếm Trận | `two swords circling a center point, golden ring, amber background` |
| `icon_van_kiem` | Thiên Kiếm Phá Không | `three giant swords falling from the sky, sky blue background` |
| `icon_loi_kiem` | Thiên Lôi Kiếm Quyết | `sword struck by lightning bolt, electric blue, dark navy background` |
| `icon_kiem_vuc` | Kiếm Vực | `circular sword domain with swords around the rim, blue background` |
| `icon_kiem_ha` | Kiếm Hà Liệt Diễm | `flaming sword with fire trail, orange red background` |
| `icon_huyet_kiem` | Huyết Kiếm Ấn | `crimson sword with blood drop seal mark, dark red background` |
| `icon_doan_hon` | Đoạn Hồn Kiếm | `ghostly purple sword cutting a wisp of soul, purple background` |
| `icon_thoi_khong` | Thời Không Đình Trệ | `hourglass frozen in ice crystal, pale blue background` |
| `icon_phan_kiem` | Phân Kiếm Thuật | `one sword splitting into three, light blue background` |
| `icon_kim_cang` | Kim Cang Bất Hoại Thể | `golden vajra shield, bronze gold background` |
| `icon_truy_phong` | Truy Phong Bộ | `winged boot with wind streaks, mint green background` |
| `icon_kiem_y` | Kiếm Ý Thông Huyền | `sword with burning red sword intent aura, coral red background` |
| `icon_ngo_tinh` | Ngộ Tính | `open ancient scripture book glowing, violet background` |
| `icon_thanh_moc` | Thanh Mộc Quyết | `green leaf sprouting with healing glow, green background` |
| `icon_than_thuc` | Thần Thức | `glowing third-eye mind wave rings, sky blue background` |
| `icon_tinh_tam` | Tĩnh Tâm Quyết | `calm water droplet ripple, pale cyan background` |
| `icon_phap_tuong` | Pháp Tướng Thiên Địa | `giant golden deity silhouette behind small figure, gold background` |
| `icon_thien_nhan` | Thiên Nhãn | `single golden eye with star pupil, yellow background` |

Icon vật phẩm (`icon_item_hp`, `icon_item_heal`, `icon_item_gold`) để đợt vật phẩm.

## Đã làm
Tất cả lấy từ `art/congphap.png`. Cắt lại bằng:
```
python3 -I tools/cut_congphap.py && python3 -I tools/build_art.py
```
AI vẽ lệch so với yêu cầu ở vài chỗ, `tools/cut_congphap.py` đã tự sửa:
- nền xanh đen trong từng ô: tách theo độ sáng;
- phi kiếm vẽ chéo 45°: xoay cho thẳng đứng;
- số khung sai: nhân bản hoặc bỏ cho đủ, loại khung trống;
- chú thích sai: hai dải sét được ghép làm một, dải tia sét bị ghi nhầm là "skill_huyet_gi";
- bong bóng đóng băng bị vạch ngăn khung cắt giữa: đã vá;
- logo Gemini trên icon Thiên Nhãn: đã xoá.
- `fx_circle` AI vẽ thành mái vòm nhìn ngang, phóng to lúc đột phá trông lệch: đã thay bằng vòng sóng vẽ bằng code.
