# Hình Yêu Vương — Tu Tiên: Vạn Yêu Sinh Tồn

Hiện boss dùng hình từ Stendhal RPG (không khớp style tiên hiệp pixel art).
Cần thay bằng hình riêng theo đúng phong cách game.

## Quy tắc chung

- Sheet **3 cột × 4 hàng**, ô vuông. Hàng = hướng **xuống, lên, trái, phải**; cột = 3 bước đi.
- Code cắt tự động: đặt file vào `assets/resources/sprites/monsters/<tên>.png`.
- Tên file phải trùng với `sprite` trong `data/Enemies.ts`.
- Nền trong suốt, không viền ô, không chữ.
- Pixel art, viền tối 1px `1a1423`, nguồn sáng trên trái, tối đa 3 sắc độ mỗi mảng.
- Chỉ dùng 32 màu trong `palette.hex`.
- Boss to hơn quái thường nhiều, hiển thị 192–300px trong game.

Thêm vào cuối mọi prompt:
> pixel art, sprite sheet, 3 columns x 4 rows, top-down 3/4 view, 1px dark outline, limited palette, flat shading with 3 tones, light from top-left, transparent background, no text, no watermark, no grid lines, original creature design, xianxia fantasy

## 1. Xích Diện Ma Vương (`boss_balrog`)

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | ~128×128 |
| Hiển thị | 300px |
| Cảnh giới | Luyện Khí |
| Chiêu | Hoả Châu Hoàn, Hoả Ngục Trận |

**Hình dáng:** Ma vương khổng lồ dáng quỷ, da đỏ sẫm như máu khô, sừng cong như lưỡi hái mọc từ đầu. Cao gấp ba người thường. Mắt vàng rực, miệng há lộ nanh lửa. Mặc giáp xương cổ xưa trên vai và ngực. Tay to bè có móng vuốt. Xung quanh bốc hoả khí đỏ cam.

**Bảng màu:**
- Da: `d8483a` (đỏ), `8a2430` (đỏ sẫm)
- Sừng/giáp xương: `b08860` (nâu vàng), `6e4e34` (nâu tối)
- Lửa/mắt: `ff9070` (cam), `f2cc62` (vàng)
- Viền: `1a1423`

**Prompt:**
`giant demon king, dark red skin like dried blood, curved scythe-like horns, bone armor on shoulders and chest, yellow glowing eyes, fangs with fire, clawed hands, surrounded by red-orange fire aura, towering, menacing pose`

## 2. Hồng Long Ma Vương (`boss_red_dragon`)

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | ~96×96 |
| Hiển thị | 240px |
| Cảnh giới | Trúc Cơ |
| Chiêu | Long Viêm Thổ Tức, Thiên Hoả Lưu Tinh |

**Hình dáng:** Rồng phương Đông hai chân, vảy đỏ thẫm, cánh như hai lá cờ máu. Thân dài uốn lượn, bốn vuốt sắc. Bành mang có gai đỏ, bụng vàng cam. Mắt vàng sáng, miệng phun khói.

**Bảng màu:**
- Vảy: `d8483a` (đỏ), `8a2430` (đỏ sẫm)
- Bụng: `ff9070` (cam), `f2cc62` (vàng)
- Cánh: `8a2430` (đỏ sẫm), `d8483a` (đỏ)
- Viền: `1a1423`

**Prompt:**
`eastern dragon with two legs and bat wings, dark red scales, wings like blood banners, long serpentine body, yellow glowing eyes, smoke from mouth, red spines on back, orange-yellow underbelly, flying pose`

## 3. Hắc Ám Tử Thần (`boss_black_death`)

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | ~96×96 |
| Hiển thị | 256px |
| Cảnh giới | Kết Đan |
| Chiêu | Tử Liêm Hoành Tảo, Quỷ Ảnh Thuấn Bộ |

**Hình dáng:** Tử thần trong áo choàng đen kín người, mũ trùm sâu — bên trong chỉ có bóng tối, không có mặt. Tay xương nắm lưỡi hái dài sáng bạc. Áo choàng tua rua phía dưới như tan vào khói tối. Xung quanh có hồn phách bay lơ lửng.

**Bảng màu:**
- Áo choàng: `2b2238` (đen tím), `3d3350` (tím tối)
- Lưỡi hái: `d8dce8` (bạc), `9aa0b8` (xám)
- Hồn phách: `c8a0f0` (tím nhạt)
- Viền: `1a1423`

**Prompt:**
`grim reaper death figure, full black hooded cloak, no face visible under hood only darkness, skeletal hands holding long silver scythe, cloak fraying into dark smoke at bottom, small ghost wisps floating around, ethereal`

## 4. Bạch Cốt Ma Tôn (`boss_high_lich`)

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | ~72×72 |
| Hiển thị | 186px |
| Cảnh giới | Nguyên Anh |
| Chiêu | Cốt Binh Phục Sinh, Huyết Hồn Xoáy |

**Hình dáng:** Bộ xương mặc áo choàng đỏ máu dài, đầu đội vương miện xương. Mắt là hai hốc lửa xanh lục. Tay xương giơ cao đang triệu hồi. Ngực áo có phù văn sáng. Lơ lửng, không chạm đất.

**Bảng màu:**
- Xương: `d8dce8` (trắng), `9aa0b8` (xám)
- Áo choàng: `8a2430` (đỏ sẫm), `d8483a` (đỏ)
- Vương miện: `f2cc62` (vàng), `c08a28` (vàng tối)
- Mắt lửa: `8ccf6a` (lục sáng)
- Viền: `1a1423`

**Prompt:**
`skeleton lich king, long blood-red robe, bone crown on skull, green fire in eye sockets, skeletal arms raised summoning, glowing rune on chest, floating above ground, tattered cape`

## 5. Ngưu Ma Vương (`boss_mino_king`)

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | ~72×72 |
| Hiển thị | 192px |
| Cảnh giới | Hoá Thần |
| Chiêu | Chấn Thiên Đạp Địa, Cuồng Ngưu Tam Xung |

**Hình dáng:** Minotaur khổng lồ, sừng trắng dài, da xanh lam như sắt nguội. Mặc giáp vương giả vàng trên vai và ngực. To như núi, cơ bắp cuồn cuộn. Tay nắm đại phủ (rìu lớn). Mắt đỏ hung dữ. Chân có móng guốc.

**Bảng màu:**
- Da: `3f88c8` (lam), `23508a` (lam tối)
- Sừng: `d8dce8` (trắng), `9aa0b8` (xám)
- Giáp: `f2cc62` (vàng), `c08a28` (vàng tối)
- Mắt: `d8483a` (đỏ)
- Viền: `1a1423`

**Prompt:**
`minotaur demon king, long white horns, blue-steel skin, golden royal armor on shoulders and chest, massive muscular build, holding great battle axe, red fierce eyes, hooved feet, imposing stance`

## 6. Vạn Xà Ma Vương (`boss_king_cobra`)

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | ~96×96 |
| Hiển thị | 240px |
| Cảnh giới | Luyện Hư |
| Chiêu | Vạn Độc Phún Vụ, Độc Nha Liên Xạ |

**Hình dáng:** Mãng xà chúa khổng lồ, thân cuộn, đầu ngóc cao với bành mang mở rộng. Vảy lam sẫm, bụng nhạt hơn. Trên bành mang có hoa văn mắt vàng đe doạ. Nanh độc dài nhỏ giọt nọc xanh. Mắt vàng xẻ dọc. Thân to bằng thân cây cổ thụ.

**Bảng màu:**
- Vảy: `23508a` (lam tối), `3f88c8` (lam)
- Bụng: `4fc0b0` (lam nhạt)
- Hoa văn/mắt: `f2cc62` (vàng), `c08a28` (vàng tối)
- Nọc độc: `8ccf6a` (lục)
- Viền: `1a1423`

**Prompt:**
`giant king cobra serpent, coiled massive body, raised head with wide spread hood, dark blue scales, eye-pattern on hood in yellow, long venomous fangs dripping green venom, yellow slit eyes, thick as a tree trunk`

## 7. Song Đầu Thanh Giao (`boss_twin_head_dragon`)

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | ~112×112 |
| Hiển thị | 284px |
| Cảnh giới | Hợp Thể |
| Chiêu | Song Long Hồi Toàn, Thuỷ Long Thập Tự |

**Hình dáng:** Giao long hai đầu, sải cánh lớn. Vảy lam xanh, bụng trắng ngà. Hai cổ dài uốn cong, mỗi đầu có sừng ngắn và mắt đỏ. Cánh rộng màng xanh. Đuôi dài có vây. Nước chảy quanh thân.

**Bảng màu:**
- Vảy: `3f88c8` (lam), `23508a` (lam tối)
- Bụng: `d8dce8` (trắng ngà)
- Cánh màng: `4fc0b0` (xanh ngọc)
- Mắt: `d8483a` (đỏ)
- Viền: `1a1423`

**Prompt:**
`two-headed sea dragon, wide bat-like wings with cyan membrane, blue-green scales, ivory underbelly, two long necks curving outward, short horns and red eyes on each head, finned tail, water swirling around body`

## 8. Cốt Long Đại Thừa (`boss_bone_dragon`)

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | ~96×96 |
| Hiển thị | 244px |
| Cảnh giới | Đại Thừa |
| Chiêu | Cốt Thứ Liên Hoàn, Tử Khí Hấp Hồn |

**Hình dáng:** Long xương — cự long chỉ còn bộ xương trắng, không da không thịt. Cánh xương gãy nửa, sọ rồng miệng mở. Hốc mắt cháy lửa tím. Xung quanh bốc tử khí tím đen. Vẫn bay được nhờ ma lực.

**Bảng màu:**
- Xương: `d8dce8` (trắng), `9aa0b8` (xám)
- Lửa mắt/tử khí: `8a5ad8` (tím), `4e2e88` (tím tối)
- Viền: `1a1423`

**Prompt:**
`undead bone dragon skeleton, bare bones no flesh, broken half-wings of bone, dragon skull with open jaw, purple fire in eye sockets, surrounded by dark purple death miasma, flying by dark magic, ancient and decayed`

## 9. Lôi Hống Ma Tôn (`boss_loi_hong`)

Dùng hình riêng `boss_loi_hong.png`.

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | ~96×96 |
| Hiển thị | 256px |
| Cảnh giới | Độ Kiếp |
| Chiêu | Thiên Lôi Liên Hoàn, Lôi Vòng Phong Toả |

**Hình dáng:** Ma tôn hình người cao lớn, thân quấn tia sét tím. Giáp đen sẫm có phù văn sét. Tóc dựng đứng bốc điện. Mắt sáng trắng lóa. Tay nắm chuỳ sét. Mây giông xoáy quanh chân.

**Bảng màu:**
- Giáp/thân: `3d3350` (tím tối), `2b2238` (đen tím)
- Sét: `c8a0f0` (tím sáng), `8a5ad8` (tím)
- Mắt/phù văn: `fff2b8` (vàng sáng), `d8dce8` (trắng)
- Viền: `1a1423`

**Prompt:**
`thunder demon lord, tall humanoid, dark armor with lightning rune engravings, hair standing up crackling with purple electricity, white glowing eyes, holding thunder mace, purple lightning bolts wrapped around body, storm clouds swirling at feet`

## 10. Kiếp Ma Thiên Tôn (`mon_tamma`)

Trùm cuối, dùng sheet riêng `mon_tamma.png` trong `monsters/` (thay cho dải 96×96 cũ trong atlas).

| Thuộc tính | Giá trị |
|---|---|
| Cỡ ô | 256×256 |
| Hiển thị | 256px |
| Xuất hiện | Sau Cửu Trọng Thiên Kiếp |
| Chiêu | 3 giai đoạn |

**Hình dáng:** Tâm ma của chính người tu đạo — quỷ tướng song đao. Dáng giống Kiếm Tu nhưng méo mó tà ác: áo bào đen rách, tóc trắng bay loạn, mắt đỏ rực. Hai tay cầm hai đao cong đen. Aura đỏ tím bùng cháy quanh thân. Nửa thực nửa hư.

**Bảng màu:**
- Áo bào: `2b2238` (đen tím), `3d3350` (tím tối)
- Tóc: `d8dce8` (trắng)
- Đao: `5e6480` (xám tối), `3d3350` (tím tối)
- Mắt/aura: `d8483a` (đỏ), `8a5ad8` (tím)
- Viền: `1a1423`

**Prompt:**
`dark mirror doppelganger demon, corrupted sword cultivator, torn black robe, wild white hair, burning red eyes, dual curved black dao swords, red-purple evil aura blazing around body, half-transparent ghostly, menacing stance`

---

## Đặt file

```bash
# Ảnh nguồn 2048x2048, nền ca-rô, 3 cột × 4 hàng (hướng d, u, l, r)
# Đặt vào: art/boss/<sprite_name>.png  rồi chạy:
python3 -I tools/convert_boss_sheets.py
# -> assets/resources/sprites/monsters/<sprite_name>.png (768x1024, nền trong suốt)
# Không cần chạy build_art.py — Sprites.ts nạp trực tiếp.

# Boss mới dùng sheet mới thì phải thêm tên vào BOSS_SHEETS trong Sprites.ts
```

## Tóm tắt

| # | Sprite | Tên | Cỡ hiển thị | Cảnh giới | Đặc điểm |
|---|---|---|---|---|---|
| 1 | `boss_balrog` | Xích Diện Ma Vương | 300 | Luyện Khí | Quỷ đỏ sừng cong, hoả khí |
| 2 | `boss_red_dragon` | Hồng Long Ma Vương | 240 | Trúc Cơ | Rồng đỏ cánh máu |
| 3 | `boss_black_death` | Hắc Ám Tử Thần | 256 | Kết Đan | Tử thần áo đen, lưỡi hái |
| 4 | `boss_high_lich` | Bạch Cốt Ma Tôn | 256 | Nguyên Anh | Xương mặc áo đỏ, vương miện |
| 5 | `boss_mino_king` | Ngưu Ma Vương | 256 | Hoá Thần | Minotaur lam, giáp vàng |
| 6 | `boss_king_cobra` | Vạn Xà Ma Vương | 240 | Luyện Hư | Mãng xà lam, bành mang |
| 7 | `boss_twin_head_dragon` | Song Đầu Thanh Giao | 284 | Hợp Thể | Giao long hai đầu lam |
| 8 | `boss_bone_dragon` | Cốt Long Đại Thừa | 244 | Đại Thừa | Long xương, tử khí tím |
| 9 | `boss_loi_hong` | Lôi Hống Ma Tôn | 256 | Độ Kiếp | Ma tôn sét tím |
| 10 | `mon_tamma` | Kiếp Ma Thiên Tôn | 256 | Final | Quỷ tướng song đao đen, sheet riêng |

Mọi sheet Yêu Vương giờ là 256×256 mỗi ô, nên `Sprites.snapSize` kéo cỡ hiển thị về bội số 256 khi lệch không quá 20%. Vì vậy cỡ 240, 244, 284, 288, 300 đều hiện thành 256; chỉ 186 và 192 cũ là không snap, đã nâng lên 256 cho đồng bộ.
