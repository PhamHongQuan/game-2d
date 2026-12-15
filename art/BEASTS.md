# Linh thú Vạn Thú Các

5 linh thú bán ở Vạn Thú Các. Mỗi con **một bảng 12 khung hoạt ảnh**, dùng cho cả hai chỗ: hiện thân chuyển động trong màn chen hình Tuyệt Kỹ, và icon trong cửa hàng lấy khung đầu.
Code đã sẵn: thiếu dải thì Tuyệt Kỹ hiện quầng sáng màu linh thú kèm tên, cửa hàng hiện chấm màu.

## Đưa vào game
1. Bỏ ảnh vào `art/beasts/beast_<id>.png`, hoặc **GIF** `art/beasts/beast_<id>.gif`. Thư mục này **nằm ngoài atlas** vì atlas đã gần đầy.
   GIF bao nhiêu khung cũng được, script lấy đều 12 khung. Nền GIF để trắng hoặc trong suốt, con vật quay mặt sang phải.
2. Chạy `python3 -I tools/build_art.py`. Script thu mỗi khung về 128px, ép bảng màu, ghi ra `assets/resources/sprites/beasts/`.
3. Mở Cocos để nó tạo file `.meta`, mang linh thú cho một nhân vật, xem Tuyệt Kỹ ở **Luyện Công Trường**.

## Quy tắc chung
- **12 khung vuông bằng nhau, xếp lưới 4 cột × 3 hàng**, đọc trái sang phải rồi trên xuống dưới. Ảnh tỉ lệ 4:3, không kẻ viền giữa các khung.
- Script nhận ra lưới 4:3 rồi tự cắt, xếp lại thành dải 12 khung. Dải ngang hoặc ảnh vuông đơn vẫn dùng được.
- Hoạt ảnh **lặp vòng**: khung 12 nối liền về khung 1. Code chạy 12 khung mỗi giây, vừa một vòng trong màn chen hình.
- Con vật **ở giữa khung, cùng cỡ** qua mọi khung. Không di chuyển ngang trong khung, code tự cho lướt.
- Linh thú nằm **bên trái** màn hình, sau lưng tranh nhân vật, nên **quay mặt sang phải**.
- Nền **trắng trơn**, không chữ, không số khung.

## Danh sách
Mỗi prompt đã đủ, chép nguyên khối dán vào là dùng.

### Thanh Long: ghép đốt, không dùng dải khung
Rồng chuyển động bằng code: 30 đốt nối nhau bay theo đường số 8, thân gợn sóng. Chỉ cần 4 ảnh tĩnh, **nhìn ngang, hướng sang phải, bụng ở dưới**, mỗi ảnh 1 hình vuông, vẽ to rồi build tự thu nhỏ.
Chưa có ảnh thì game vẽ rồng tạm bằng code. Có `dragon_head` + `dragon_body` là đủ để ghép, `dragon_tail` và `dragon_claw` không bắt buộc.

**`art/single/dragon_head.png`**: đầu rồng, mõm chĩa sang phải, phần cổ cắt phẳng ở mép trái để nối với đốt thân
```
single sprite, side view head of an azure-green eastern chinese dragon facing right, open snout with fangs, flowing golden whiskers and mane streaming back to the left, two golden antler horns, glowing yellow eye, jade scales, the neck is cut off flat at the left edge, square canvas, pixel art, bold 1px dark outline #1a1423, limited palette, 3-tone shading, light from top-left, crisp pixels, plain white background, centered, no text, no numbers, no watermark
```

**`art/single/dragon_body.png`**: một đốt thân, cắt ngang, lưng ở trên bụng ở dưới, hai mép trái phải phẳng để xếp nối liền
```
single sprite, one short cylindrical segment of an eastern chinese dragon body seen from the side, jade green scales on top, golden plated belly stripe on the bottom, small golden dorsal fin spike on top, both left and right ends cut flat so identical segments tile seamlessly in a row, square canvas, pixel art, bold 1px dark outline #1a1423, limited palette, 3-tone shading, light from top-left, crisp pixels, plain white background, centered, no text, no numbers, no watermark
```

**`art/single/dragon_tail.png`**: chóp đuôi, mép trái phẳng nối với thân, phải là chùm lông đuôi
```
single sprite, side view tail tip of an eastern chinese dragon pointing right, tapering jade green scaled tail ending in a flowing white-and-gold flame-like tuft, left end cut flat to connect to the body, square canvas, pixel art, bold 1px dark outline #1a1423, limited palette, 3-tone shading, light from top-left, crisp pixels, plain white background, centered, no text, no numbers, no watermark
```

**`art/single/dragon_claw.png`**: một chân rồng, gốc chân ở trên, móng ở dưới chĩa sang phải
```
single sprite, one eastern chinese dragon leg seen from the side, green scaled upper leg at the top, golden scaled foot with four sharp white claws spread at the bottom pointing right, square canvas, pixel art, bold 1px dark outline #1a1423, limited palette, 3-tone shading, light from top-left, crisp pixels, plain white background, centered, no text, no numbers, no watermark
```

**`art/single/dragon_joint.png`**: khớp tròn, mặt cắt thân rồng nhìn thẳng từ đầu xuống đuôi. Đặt dưới mỗi chỗ nối hai đốt để lấp chỗ hở khi thân quay vào chiều sâu. Hình tròn kín, lưng xanh ở trên, bụng vàng ở dưới, cùng màu và cùng kiểu vảy với `dragon_body`.
```
single sprite, round cross-section of an eastern chinese dragon body seen end-on, a filled circle that fills the whole square canvas edge to edge, jade green scales on the upper two thirds, golden plated belly on the bottom third, same colors and scale pattern as the body segment, small golden dorsal fin spike at the top center, pixel art, bold 1px dark outline #1a1423, limited palette, 3-tone shading, light from top-left, crisp pixels, plain white background, centered, no text, no numbers, no watermark
```

### Bạch Hổ: `beasts/beast_bach_ho.png`
Hổ trắng sọc đen, ánh băng lam. Nhịp 12 khung theo thứ tự: 0 tới 3 đi rình, 4 tới 8 chồm lên gầm, 9 tới 11 hạ xuống. Màn Tuyệt Kỹ dùng đúng nhịp này: lao vào bằng khung đi rình, giữ lâu khung gầm, vồ ra bằng khung hạ xuống.
```
12-frame looping animation sprite sheet, 4 columns by 3 rows grid of 12 equal square frames, read left to right then top to bottom, no borders or gaps between frames, white tiger with black stripes and faint icy blue glow facing right, side view, frames 1 to 4 a low prowling walk cycle, frames 5 to 9 the tiger rears up on its hind legs with front paws raised and roars with the mouth wide open, frames 10 to 12 it lands back down into the prowl, the tiger stays the same size and in the same spot in every frame, consistent design across all frames, small mist clouds under the paws, mythical chinese guardian beast, pixel art, bold 1px dark outline #1a1423, limited palette, 3-tone shading, light from top-left, crisp pixels, plain white background, no text, no numbers, no watermark
```

### Chu Tước: `beasts/beast_chu_tuoc.png`
Màu chủ đạo đỏ cam `ff6a3a`.
```
12-frame looping animation sprite sheet, 4 columns by 3 rows grid of 12 equal square frames, read left to right then top to bottom, no borders or gaps between frames, the creature stays centered at the same size in every frame, vermilion phoenix bird facing right, two full wing flap cycles from wings raised high to wings swept down, head lifting to cry out in the middle frames, long tail feathers of fire rippling, crimson and orange plumage with gold tips, flames flickering along the wings, tail fading into embers and smoke, pixel art, mythical chinese guardian beast, bold 1px dark outline #1a1423, limited palette, 3-tone shading, light from top-left, crisp pixels, plain white background, no text, no numbers, no watermark
```

### Huyền Vũ: `beasts/beast_huyen_vu.png`
Màu chủ đạo lam sẫm `5a8fd8`.
```
12-frame looping animation sprite sheet, 4 columns by 3 rows grid of 12 equal square frames, read left to right then top to bottom, no borders or gaps between frames, the creature stays centered at the same size in every frame, black tortoise guardian facing right with a serpent coiled around its shell, the tortoise lifts its head and front legs slowly, the serpent unwinds, rises, sways side to side and strikes forward hissing, then recoils, rune patterns on the dark blue-black shell pulse with light, water spray swirling around, lower body fading into mist and water, pixel art, mythical chinese guardian beast, bold 1px dark outline #1a1423, limited palette, 3-tone shading, light from top-left, crisp pixels, plain white background, no text, no numbers, no watermark
```

### Kỳ Lân: `beasts/beast_ky_lan.png`
Màu chủ đạo vàng `ffd76a`.
```
12-frame looping animation sprite sheet, 4 columns by 3 rows grid of 12 equal square frames, read left to right then top to bottom, no borders or gaps between frames, the creature stays centered at the same size in every frame, golden qilin facing right, deer-like body with dragon scales, single horn, prancing in place: front hooves lift and land, the body rocks forward and back, head tosses, flowing golden mane and tail wave, auspicious clouds puff under the hooves, tail fading into clouds, pixel art, mythical chinese guardian beast, bold 1px dark outline #1a1423, limited palette, 3-tone shading, light from top-left, crisp pixels, plain white background, no text, no numbers, no watermark
```

## Mẹo
- Sinh cả 5 con **trong cùng một lượt** để nét vẽ đồng bộ.
- Máy sinh ảnh hay vẽ sai số khung, lệch lưới hoặc xê dịch con vật giữa các khung. Kiểm tra đủ 12 ô đều nhau trước khi bỏ vào, lệch thì cắt ghép lại cho đúng lưới.
- Rồng hay bị vẽ thân ngắn, cuộn tròn hoặc chỉ cử động đầu: sinh lại và nhấn mạnh thêm `extremely long body, body shape clearly different in each frame`.
- Con nào quay sang trái thì lật ngang cả bảng trước khi bỏ vào, thứ tự khung trong lưới sẽ bị đảo nên phải xếp lại.
- Muốn thử nhanh khi chưa có hoạt ảnh: bỏ một ảnh vuông đơn vào cùng chỗ, script coi là dải 1 khung.
