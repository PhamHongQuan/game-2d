# Hình quái vật — Tu Tiên: Vạn Yêu Sinh Tồn

Hiện tại quái thường đang 16×16, cần nâng lên **32×32** theo STYLE.md.
Boss Yêu Vương đã có sheet riêng trong `assets/resources/sprites/monsters/`.

## Quy tắc chung

- Pixel art **32×32** cho quái thường, **64×64** cho Thạch Yêu (to hơn hẳn).
- Sheet đi bộ: 4 cột hướng **xuống, lên, trái, phải** × 4 hàng bước đi (giống nhân vật).
- Đặt file: `art/actors/mon_<id>.png` — build_art.py tự cắt.
- Viền tối 1px `1a1423`, nguồn sáng trên trái, tối đa 3 sắc độ mỗi mảng.
- Chỉ dùng 32 màu trong `palette.hex`.
- Tỷ lệ chibi cho quái hình người (Cương Thi, Âm Hồn), quái thú giữ dáng thú.
- Nền trắng trơn, không chữ, không watermark.

Thêm vào cuối mọi prompt:
> pixel art, 32x32 sprite, top-down 3/4 view, 1px dark outline, limited palette, flat shading with 3 tones, light from top-left, plain white background, no text, no watermark, original creature design

## 1. Yêu Lang (`mon_lang`)

| Thuộc tính | Giá trị |
|---|---|
| Kích thước | 32×32 |
| Hiển thị | 64px |
| Mô tả | Sói yêu đầu đàn, lông xám xanh, mắt đỏ phát sáng |

**Hình dáng:** Sói bốn chân nhìn từ trên, thân dài, đuôi vểnh. Lông xám có ánh xanh lục ở vai và sống lưng — dấu hiệu đã hấp thụ linh khí. Mắt đỏ rực, hàm hé lộ nanh. Dáng đang chạy, chân trước duỗi về phía trước.

**Bảng màu:**
- Lông chính: `9aa0b8` (xám lam)
- Lông bụng/chân: `5e6480` (xám tối)
- Linh khí lưng: `4a9a50` (lục)
- Mắt: `d8483a` (đỏ)
- Viền: `1a1423`

**Prompt:**
`spirit wolf demon beast, grey-blue fur, green spirit flames on back, glowing red eyes, four legs, bushy tail, feral stance, facing right`

## 2. Huyết Bức (`mon_doi`)

| Thuộc tính | Giá trị |
|---|---|
| Kích thước | 32×32 |
| Hiển thị | 48px |
| Mô tả | Dơi hút máu, cánh màng đỏ sẫm, bay lơ lửng |

**Hình dáng:** Dơi xoè cánh nhìn từ trên, thân nhỏ tròn ở giữa, hai cánh màng rộng. Lông thân đỏ sẫm, cánh mỏng hơi trong. Mắt vàng phát sáng, hai nanh nhọn. Có bóng mờ phía dưới cho cảm giác bay.

**Bảng màu:**
- Thân: `8a2430` (đỏ sẫm)
- Cánh: `d8483a` (đỏ)
- Mắt: `f2cc62` (vàng)
- Nanh: `d8dce8` (trắng)
- Viền: `1a1423`

**Prompt:**
`vampire bat demon, dark red fur, spread membranous wings, glowing yellow eyes, two small fangs, hovering, seen from above`

## 3. Cương Thi (`mon_thi`)

| Thuộc tính | Giá trị |
|---|---|
| Kích thước | 32×32 |
| Hiển thị | 64px |
| Mô tả | Xác chết hoá yêu, da xanh xám, mũ quan, bùa vàng dán trán |

**Hình dáng:** Hình người chibi, tay duỗi thẳng về phía trước. Mặc áo quan phục cổ Trung Hoa màu lam tối, nẹp vàng. Đầu đội mũ ô sa đen, trán dán lá bùa vàng có phù văn đỏ. Da mặt xanh xám, mắt trắng dã không đồng tử. Chân nhảy cứng (không bước đi bình thường).

**Bảng màu:**
- Áo: `23508a` (lam tối)
- Nẹp áo: `f2cc62` (vàng)
- Mũ: `2b2238` (đen tím)
- Da: `4fc0b0` (xanh xám)
- Bùa: `fff2b8` (vàng nhạt), phù văn `d8483a` (đỏ)
- Viền: `1a1423`

**Prompt:**
`jiangshi chinese hopping vampire, stiff arms forward, dark blue mandarin robe with gold trim, black official hat, yellow talisman paper on forehead with red symbols, greenish pale skin, white blank eyes`

## 4. Âm Hồn (`mon_hon`)

| Thuộc tính | Giá trị |
|---|---|
| Kích thước | 32×32 |
| Hiển thị | 64px |
| Mô tả | Oan hồn lơ lửng, nửa trong suốt, bắn xa |

**Hình dáng:** Ma hình người chibi, nửa trên có đầu và hai tay, nửa dưới tan dần thành khói — không có chân. Phát sáng màu tím nhạt, hơi trong suốt. Mắt là hai hốc tối sâu hoắm. Miệng mở thành hình O tối. Xung quanh có vài đốm sáng lơ lửng (hồn hoả).

**Bảng màu:**
- Thân: `c8a0f0` (tím nhạt, bán trong suốt)
- Hồn hoả: `8a5ad8` (tím)
- Mắt/miệng: `2b2238` (tối)
- Viền: `4e2e88` (tím tối)

**Prompt:**
`ghost spirit wraith, translucent pale purple, humanoid upper body fading into wispy smoke below, dark hollow eyes, open mouth, small floating soul flames around it, ethereal glow`

## 5. Thạch Yêu (`mon_thach`)

| Thuộc tính | Giá trị |
|---|---|
| Kích thước | **64×64** |
| Hiển thị | 80px |
| Mô tả | Đá khổng lồ hoá yêu, to gấp đôi quái thường |

**Hình dáng:** Golem đá dáng người, to lớn cục mịch. Thân là những tảng đá chồng lên nhau, có rêu xanh mọc ở vai và đầu. Hai mắt là khe sáng cam giữa các tảng đá. Tay to bè bằng đá, chân ngắn chắc. Có vết nứt chạy dọc thân, bên trong hé ánh sáng cam.

**Bảng màu:**
- Đá chính: `9aa0b8` (xám)
- Đá tối: `5e6480` (xám tối)
- Rêu: `4a9a50` (lục)
- Mắt/vết nứt: `c08a28` (cam)
- Viền: `1a1423`

**Prompt (64×64):**
`stone golem earth elemental, bulky humanoid made of stacked rocks, green moss on shoulders, glowing orange eyes in rock crevice, orange cracks on body, short thick legs, very large and heavy`

## 6. Huyết Xà (`mon_lang2`)

| Thuộc tính | Giá trị |
|---|---|
| Kích thước | 32×32 |
| Hiển thị | 64px |
| Mô tả | Rắn độc khát máu, thay Yêu Lang ở giai đoạn sau |

**Hình dáng:** Rắn hổ mang cuộn tròn với phần đầu ngóc cao, bành mang mở. Vảy đỏ sẫm ở lưng, bụng vàng nhạt. Mắt vàng sáng, lưỡi chẻ đôi thè ra. Đuôi quấn phía sau. Trên vảy có hoa văn mờ hình mắt.

**Bảng màu:**
- Vảy lưng: `8a2430` (đỏ sẫm)
- Vảy bụng: `f2cc62` (vàng)
- Mắt: `fff2b8` (vàng sáng)
- Hoa văn: `d8483a` (đỏ)
- Viền: `1a1423`

**Prompt:**
`blood serpent cobra, coiled body with raised head, spread hood, dark red scales with eye-pattern markings, pale yellow belly, forked tongue, glowing yellow eyes, venomous fangs`

---

## Lệnh sau khi có ảnh

```bash
# Đặt file vào art/actors/, ví dụ: art/actors/mon_lang.png
# Sheet 4 cột (xuống, lên, trái, phải) × 4 hàng bước đi

# Build atlas
python3 -I tools/build_art.py

# Xem trong Đồ Giám hoặc chơi thử
```

## Tóm tắt

| ID | Tên | Cỡ sprite | Cỡ hiển thị | Đặc điểm nhận diện |
|---|---|---|---|---|
| `mon_lang` | Yêu Lang | 32 | 64 | Sói xám, linh khí lục ở lưng |
| `mon_doi` | Huyết Bức | 32 | 48 | Dơi đỏ, cánh xoè, bay |
| `mon_thi` | Cương Thi | 32 | 64 | Mũ quan, bùa vàng, tay duỗi |
| `mon_hon` | Âm Hồn | 32 | 64 | Ma tím trong suốt, không chân |
| `mon_thach` | Thạch Yêu | 64 | 80 | Golem đá, rêu xanh, nứt cam |
| `mon_lang2` | Huyết Xà | 32 | 64 | Rắn đỏ bành mang, vảy hoa văn |
