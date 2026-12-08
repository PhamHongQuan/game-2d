# Hình aura 9 cảnh giới

10 file. Code đã sẵn: file nào có trong atlas thì dùng hình đó, chưa có thì vẫn vẽ hiệu ứng cũ. Làm từng file cũng được.

Sau khi bỏ ảnh vào: `python3 -I tools/build_art.py` rồi mở Cocos preview.
Để xem nhanh mọi cảnh giới: màn chọn nhân vật / xem trước có aura thu nhỏ.

## Quy tắc chung
- Ảnh **vuông**, nền **trắng trơn hoặc trong suốt thật**, không nền ca-rô, không chữ, không logo. Logo ngôi sao Gemini nhỏ ở góc thì script tự bỏ.
- Hình **nằm giữa**, chiếm gần hết khung.
- Hình **nằm dưới đất** (trận, bát quái, sen): vẽ **nhìn thẳng từ trên xuống, tròn đều**. Code tự nén thành elip phối cảnh và tự xoay.
- Thêm vào cuối mọi prompt:
  > pixel art, game VFX sprite, centered, plain white background, no text, no watermark, limited palette, crisp pixels

## Danh sách

| Cảnh giới | File | Cỡ khung | Cách code dùng | Prompt |
|---|---|---|---|---|
| 0 Luyện Khí | `single/aura_0.png` | 64 | dưới chân, xoay chậm, nhấp nháy | `top-down circular swirl of pale cyan spiritual qi wisps, spiral vortex ring, empty center` |
| 1 Trúc Cơ | `single/aura_1.png` | 64 | dưới chân, 2 bản to nhỏ xoay ngược chiều | `top-down Chinese taoist magic circle, concentric rings with talisman runes and seal script glyphs, jade green glow` |
| 2 Kết Đan | `single/aura_2.png` | 16 | 3 viên bay vòng quanh người | `glowing golden elixir pill orb, round golden core with bright highlight, small` |
| 3 Nguyên Anh | `single/aura_3.png` | 24 | ngồi lơ lửng sau vai, bán trong suốt | `tiny golden translucent baby immortal sitting in lotus meditation pose, glowing spirit infant` |
| 4 Hoá Thần | `strips/aura_4.png` | 16 / khung | **dải ngang 4 khung** lưỡi lửa, 14 ngọn quanh chân | `4-frame horizontal animation strip of a single spirit flame tongue flickering, orange red core with yellow tip, each frame same size` |
| 5 Luyện Hư | `single/aura_5.png` | 64 | dưới chân, xoay | `top-down bagua diagram, eight trigrams around yin yang symbol in center, ethereal blue purple glow` |
| 6 Hợp Thể | `single/aura_6.png` | 64 | pháp tướng khổng lồ sau lưng, bán trong suốt | `giant spectral dharma avatar, translucent golden celestial warrior deity silhouette from the waist up, arms crossed, glowing` |
| 7 Đại Thừa | `single/aura_7_sen.png` | 64 | toà sen nhìn ngang đứng dưới chân, thở nhẹ | `blooming lotus throne, side view, layered pink and white petals opening in a circle, glowing` |
| 7 Đại Thừa | `single/aura_7_halo.png` | 48 | hào quang sau đầu, xoay | `buddhist sun wheel halo, golden radiant disc with sun rays, front view` |
| 8 Độ Kiếp | `single/aura_8.png` | 48 | 4 đám trôi trên đầu, loé sáng khi sét | `dark purple tribulation storm cloud, heavy swirling thundercloud with violet lightning glow inside, side view` |

Sét Độ Kiếp, cánh sen rơi, gợn sóng Luyện Hư và hạt linh khí vẫn vẽ bằng code, vì hiệu ứng ngẫu nhiên vẽ bằng code đẹp hơn sprite.
Kiếm Tu cảnh 7 Đại Thừa giờ ngự kiếm bằng `proj_bigsword` nằm ngang dưới chân; `aura_7_sen` / `aura_7_halo` chỉ còn là fallback cho Phù/Ma khi thiếu art riêng.

## Bộ riêng cho Phù Tu và Ma Tu

Mỗi hệ có bộ khung riêng theo cảnh giới, không dùng chung hình Kiếm Tu:

| Hệ | Aura | Đột phá |
|---|---|---|
| Phù Tu | `aura_phu_0..6`, `aura_phu_7_sen`, `aura_phu_7_halo` | `breakthrough_phu_0..7` |
| Ma Tu | `aura_ma_0..6`, `aura_ma_7_sen`, `aura_ma_7_halo` | `breakthrough_ma_0..7` |

Thiếu khung nào thì `Aura` tự rơi về bộ Kiếm Tu (`aura_0..8`, `breakthrough_0..8`) nên thêm ảnh từng đợt vẫn chạy.
Cảnh 9 Độ Kiếp dùng chung `aura_8` / `breakthrough_8` cho cả 3 hệ vì thiên kiếp là chung.
Aura hình vành có lõi trắng ở giữa sẽ được `tools/build_art.py` xoá loang từ tâm khi đóng gói.

## Cỡ hiển thị
Cỡ khung bằng nửa cỡ hiển thị, nên pixel aura to đúng bằng pixel nhân vật. Muốn hình chi tiết hơn: sửa `NEW_SIDE` trong `tools/build_art.py`, ví dụ 64 thành 96. Pixel sẽ nhỏ hơn nhân vật.

## Đã làm
Cả 10 hình lấy từ `art/aura.png` (một ảnh gộp, có chữ chú thích). Cắt lại bằng:
```
python3 -I tools/cut_aura.py && python3 -I tools/build_art.py
```
Đổi ảnh gộp khác thì sửa toạ độ `BOXES` trong `tools/cut_aura.py`.
