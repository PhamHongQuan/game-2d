# Style guide: hình riêng của Tu Tiên: Vạn Yêu Sinh Tồn

## Phong cách
- Pixel art **32×32** cho nhân vật và quái thường. Gấp đôi khung cũ: khung cũ 16 thì mới 32, khung 32 thì mới 64, tối đa 128.
- Góc nhìn top-down 3/4, giống game sinh tồn góc trên.
- Tiên hiệp Đông Á: áo bào dài, tay áo rộng, búi tóc, kiếm thẳng, mây, núi, phù văn. Không dùng giáp kiểu châu Âu, không samurai, không ninja.
- Viền tối 1px màu `1a1423` quanh mọi nhân vật, quái và vật thể.
- Nguồn sáng ở trên bên trái. Mỗi mảng màu tối đa 3 sắc độ: sáng, gốc, tối.
- Chỉ dùng 32 màu trong `palette.hex`. Script tự ép màu, nhưng prompt sát bảng màu thì ảnh đẹp hơn.
- Tỷ lệ chibi: đầu chiếm khoảng 40% chiều cao nhân vật.

## Màu nhận diện
| Đối tượng | Màu chủ đạo |
|---|---|
| Kiếm Tu | áo trắng `d8dce8`, nẹp lam `3f88c8`, tóc đen `2b2238`, kiếm bạc |
| Phù Tu | áo vàng `f2cc62`, viền đỏ `d8483a`, phù chú giấy vàng |
| Yêu thú thường | lục, nâu, xám |
| Ma vật, Tâm Ma | tím `8a5ad8` / `4e2e88`, đỏ `8a2430` |
| Hiệu ứng kiếm khí | `c9f0ff`, `7ec8f0`, trắng |
| Thiên lôi | `fff2b8`, `f2cc62` |

## Đặt file (xem đầu `tools/build_art.py`)
- `src/<tên>.png`: ảnh AI gốc và ảnh tham chiếu. **Không** được pack vào atlas.
- `actors/<tên>.png`: sheet 4 hướng **xuống, lên, trái, phải** × 4 hàng bước đi đã xử lý. Các ô cùng cỡ, nhân vật đứng giữa ô, chân cùng một đường.
- `strips/<tên>.png`: dải hoạt ảnh ngang đã xử lý, số khung giống bản cũ (xem bằng `python3 -I tools/build_art.py --check`).
- `single/<tên khung>.png`: hình đơn đã xử lý. Nền đặc hay trong suốt đều được.
- `realm.json`: 6 màu gốc của Kiếm Tu (áo sáng, áo tối, nẹp, tóc, khăn, dải) và 6 màu thay thế cho từng cảnh giới 1–8.
- `realm_phu_tu.json`: 16 màu gốc của Phù Tu và 16 màu thay thế cho từng cảnh giới 1–8.

## Mẫu prompt
Thêm vào cuối mọi prompt:
> pixel art, 32x32 sprite, top-down 3/4 view, chibi proportions, 1px dark outline, limited palette, flat shading with 3 tones, light from top-left, plain solid background, no text, no watermark, original character design

- **Nhân vật:** `Chinese xianxia sword cultivator, young man, long white robe with blue trim, wide sleeves, black hair in topknot, straight silver jian sword on back`
- **Sheet đi bộ:** dùng tính năng xoay 4 hướng và hoạt ảnh đi của PixelLab từ hình gốc. Xuất 4 hướng × 4 khung rồi ghép theo thứ tự xuống, lên, trái, phải.
- **Quái:** `spirit wolf demon beast, grey fur with green spirit flames, glowing eyes`
- **Cây, đá:** `single pine tree, ancient Chinese ink painting style colors, full tree with trunk visible at bottom`
- **Icon chiêu:** `skill icon, square, flying sword glowing cyan, dark rounded background`

## Duyệt
Mỗi đợt: bỏ ảnh vào `art/`, chạy `python3 -I tools/build_art.py`, mở Cocos preview và xem Đồ Giám rồi chơi thử một ván.

## Lệnh đã dùng để cắt sheet (chạy lại theo thứ tự nếu sửa ảnh gốc)
```
# Kiếm Tu (hàng 1 của actor2: khung 0 quay trái, khung 1-4 quay phải): đi xuống, ngang, chém, giơ kiếm từ actor2; đi lên từ actor3 (vẽ to hơn, tự quy về cùng cỡ ô)
python3 -I tools/slice_sheet.py art/src/actor2.png char_kiem_tu rows=4 d=0 l=1@1m r=1@1 u=0 atk_d=3.2 atk_r=2.5 atk_l=2.5m jmp_d=0.1 jmp_l=1.0 jmp_r=1.0m raise=3.5
python3 -I tools/slice_sheet.py art/src/actor3.png char_kiem_tu u=0 atk_u=0.0 jmp_u=0.1
python3 -I tools/build_art.py
```
