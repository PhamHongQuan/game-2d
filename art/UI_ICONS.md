# Icon menu chính

7 icon cho các ô ở màn chọn nhân vật. Code đã sẵn: bỏ ảnh vào `art/single/` là game dùng, thiếu file nào thì ô đó vẫn dùng hình mượn tạm.

Sau khi bỏ ảnh vào: `python3 -I tools/build_art.py`, rồi mở màn chọn nhân vật để xem.

## Quy tắc chung
- Mỗi icon **một file, một khung**, hình vuông. Vẽ to cỡ nào cũng được, script tự thu về khung 48px.
- Tên file đã khai báo trong `NEW_SIDE` của `tools/build_art.py`. Icon menu mới phải thêm tên vào đó, nếu không script sẽ xoá nhầm mảng tối chạm mép ảnh.
- Nền **trắng trơn**, không nền ca-rô, không chữ, không khung viền, không vòng tròn nền. Game tự vẽ huy hiệu tròn tối phía sau.
- Vật thể **nằm giữa, chiếm khoảng 80% khung**, hình khối rõ, đọc được khi nhỏ. Một vật chính, không cảnh nền.
- Góc nhìn chính diện hơi nghiêng, không top-down như nhân vật.
- Tông Đông Á tiên hiệp, bảng màu chung của game: vàng `f2cc62`, đỏ triện `d8483a`, ngọc `6fe39a`, lam `7ec8f0`, gỗ `8a5a3a`, viền tối `1a1423`.
- Thêm vào cuối mọi prompt:
  > pixel art game UI icon, single object, centered, front view, bold 1px dark outline #1a1423, limited palette, flat shading with 3 tones, light from top-left, crisp pixels, plain white background, no text, no letters, no watermark, no frame, no circle background

## Danh sách

| File | Ô | Prompt |
|---|---|---|
| `single/icon_board.png` | Thiên Bảng | `golden imperial ranking plaque, vertical lacquered wooden board with gold trim, small red silk ribbons hanging at both sides, three stacked bars on the plaque suggesting ranks` |
| `single/icon_tong_mon.png` | Tông Môn | `chinese sect gate, small pagoda roof with upturned curved eaves, red pillars, dark tiled roof, golden ornament on the ridge` |
| `single/icon_book.png` | Tàng Kinh Các | `ancient chinese thread-bound scripture book, slightly open, aged yellow pages, dark blue cover, faint jade glow from the pages` |
| `single/icon_quest.png` | Nhiệm Vụ | `half-unrolled paper scroll with wooden handles, cream paper, a red square seal stamp on it, a few ink brush strokes` |
| `single/icon_medal.png` | Thành Tích | `round jade medallion with carved cloud pattern, gold rim, hanging from a short red silk cord with a knot tassel` |
| `single/icon_week.png` | Sự kiện tuần | `tall red war banner on a wooden pole, swallowtail flag edge, gold trim, flag waving to the right` |
| `single/icon_friends.png` | Đạo Hữu | `two small chibi cultivator silhouettes standing side by side, one in white robe one in yellow robe, simple shapes, shoulders overlapping` |

## Mẹo
- Sinh cả 7 icon **trong một lượt, cùng một prompt khung**, chỉ đổi phần vật thể, để nét vẽ đồng bộ.
- Ảnh ra bị nhòe khi thu nhỏ: thêm `chunky pixels, low detail, readable at 32x32` vào prompt.
- Không thích màu: chỉ sửa phần vật thể, giữ nguyên câu đuôi.
