# Linh thú Vạn Thú Các

5 linh thú bán ở Vạn Thú Các. Mỗi con **một bảng 12 hoặc 24 khung hoạt ảnh**, dùng cho cả hai chỗ: hiện thân chuyển động trong màn chen hình Tuyệt Kỹ, và icon trong cửa hàng lấy khung đầu.
Code đã sẵn: thiếu dải thì Tuyệt Kỹ hiện quầng sáng màu linh thú kèm tên, cửa hàng hiện chấm màu.

## Đưa vào game
1. Bỏ ảnh vào `art/beasts/beast_<id>.png`, hoặc **GIF** `art/beasts/beast_<id>.gif`. Thư mục này **nằm ngoài atlas** vì atlas đã gần đầy.
   GIF bao nhiêu khung cũng được, script lấy đều tối đa 24 khung. Nền GIF để trắng hoặc trong suốt, con vật quay mặt sang phải.
2. Chạy `python3 -I tools/build_art.py`. Script thu mỗi khung về 128px, ép bảng màu, ghi ra `assets/resources/sprites/beasts/`.
3. Mở Cocos để nó tạo file `.meta`, mang linh thú cho một nhân vật, xem Tuyệt Kỹ ở **Luyện Công Trường**.

## Quy tắc chung
- **12 khung xếp lưới 4 cột × 3 hàng, ảnh tỉ lệ 4:3**, hoặc **24 khung xếp lưới 6 cột × 4 hàng, ảnh tỉ lệ 3:2**. Khung vuông bằng nhau, đọc trái sang phải rồi trên xuống dưới, không kẻ viền giữa các khung.
- Script nhận ra lưới theo tỉ lệ ảnh rồi tự cắt, xếp lại thành dải. Dải ngang hoặc ảnh vuông đơn vẫn dùng được.
- Hoạt ảnh **lặp vòng**: khung cuối nối liền về khung đầu. Code chạy 12 khung mỗi giây: 12 khung là một vòng 1 giây, 24 khung là 2 giây.
- Màn Tuyệt Kỹ chia dải làm ba đoạn: một phần ba đầu để lao vào, tới ba phần tư để đứng gầm, phần còn lại để vồ ra. Vẽ hành động theo đúng ba đoạn này.
- Con vật **ở giữa khung, cùng cỡ** qua mọi khung. Không di chuyển ngang trong khung, code tự cho lướt.
- Linh thú nằm **bên trái** màn hình, sau lưng tranh nhân vật, nên **quay mặt sang phải**.
- Nền **trắng trơn**, không chữ, không số khung.

## Danh sách
Mỗi prompt đã đủ, chép nguyên khối dán vào là dùng.

### Thanh Long: `beasts/beast_thanh_long.png`, 24 khung
Rồng xanh ngọc `4fd8a0`. Ảnh tỉ lệ 3:2, lưới 6 cột × 4 hàng. Nhịp 24 khung:
- Khung 1 tới 8: bay tới, thân uốn hình chữ S, sóng uốn chạy dọc thân từ đầu tới đuôi, lặp được.
- Khung 9 tới 12: thân cuộn lại, ngóc đầu lên cao.
- Khung 13 tới 18: ngửa đầu gầm há miệng, râu và bờm bay, móng vuốt dang ra, mây và tia sét nhỏ quanh thân.
- Khung 19 tới 24: duỗi thân lao tới phía trước, về lại dáng bay như khung 1.

Màn Tuyệt Kỹ: bay vào bằng khung 1 tới 8, giữ lâu khung 9 tới 18, lao ra bằng khung 19 tới 24.
```
A 3:2 image with a pure white background, divided into an invisible grid of 6 columns and 4 rows, making 24 equal square cells with no lines or gaps between them. Each cell shows the same azure-green eastern chinese dragon at the same size and in the same spot, seen from the side and facing right, so the cells play as one smooth looping animation when read left to right, then top to bottom. The dragon has a long serpentine body with jade green scales, a golden plated belly, a row of small golden fins along the back, four short legs with sharp claws, two golden antler horns, long flowing golden whiskers and mane, glowing yellow eyes, and a tail ending in a white and gold flame-like tuft. Its long body bends in a big S curve so the whole dragon fits inside the cell. Cells 1 to 8 show it flying forward with a smooth wave rolling along its body from head to tail, the body shape clearly different in each cell. Cells 9 to 12 show it coiling its body and lifting its head high. Cells 13 to 18 show it roaring with the mouth wide open and head thrown back, whiskers and mane streaming, claws spread, small clouds and thin lightning sparks around its body. Cells 19 to 24 show it stretching out and lunging forward, then returning to the flying pose of cell 1. Every cell has the whole dragon inside it with white margin around, from horns to tail tip. Chunky pixel art with big square pixels, as if each cell was a 128x128 pixel image scaled up. Dark 1px outline #1a1423, flat shading with 3 tones, light from the top-left. Only the dragon on plain white in every cell.
```

### Bạch Hổ: `beasts/beast_bach_ho.png`, 24 khung
Hổ trắng sọc đen, ánh băng lam. Ảnh tỉ lệ 3:2, lưới 6 cột × 4 hàng. Nhịp 24 khung:
- Khung 1 tới 8: đi rình, một vòng bước đủ bốn chân, lặp được.
- Khung 9 tới 12: hạ thấp người rồi chồm lên hai chân sau.
- Khung 13 tới 18: đứng trên hai chân sau, vuốt trước giơ cao cào không khí, ngửa đầu gầm há miệng.
- Khung 19 tới 24: hạ hai chân trước xuống, về lại dáng đi rình như khung 1.

Màn Tuyệt Kỹ: lao vào bằng khung 1 tới 8, giữ lâu khung 9 tới 18, vồ ra bằng khung 19 tới 24.
```
A 3:2 image with a pure white background, divided into an invisible grid of 6 columns and 4 rows, making 24 equal square cells with no lines or gaps between them. Each cell shows the same white tiger at the same size and in the same spot, seen from the side and facing right, so the cells play as one smooth looping animation when read left to right, then top to bottom. The tiger has white fur with bold black stripes, a faint icy blue glow around its body, glowing pale cyan eyes and the black stripe mark shaped like the character 王 on its forehead. It is a strong heavy mythical guardian tiger with thick muscular legs and big paws. Cells 1 to 8 show a low prowling walk, one full step cycle of all four legs, with the tail swaying. Cells 9 to 12 show the tiger crouching low and then rising up onto its hind legs. Cells 13 to 18 show it standing tall on its hind legs with both front paws raised and claws out, head thrown back, roaring with the mouth wide open and fangs showing. Cells 19 to 24 show it bringing the front paws back down and returning to the prowling pose of cell 1. Small mist clouds curl under the paws. Every cell has the whole tiger inside it with white margin around, from nose to tail tip. Chunky pixel art with big square pixels, as if each cell was a 128x128 pixel image scaled up. Dark 1px outline #1a1423, flat shading with 3 tones, light from the top-left. Only the tiger on plain white in every cell.
```

### Chu Tước: `beasts/beast_chu_tuoc.png`, 24 khung
Phượng lửa đỏ cam `ff6a3a`. Ảnh tỉ lệ 3:2, lưới 6 cột × 4 hàng. Nhịp 24 khung:
- Khung 1 tới 8: bay tới, hai vòng vỗ cánh đều, đuôi lửa gợn sóng, lặp được.
- Khung 9 tới 12: ngóc đầu, dang rộng hai cánh lên cao.
- Khung 13 tới 18: cánh dang hết cỡ, lửa bùng quanh người, ngửa đầu kêu vang.
- Khung 19 tới 24: cụp cánh, chúi người lao tới, về lại dáng bay như khung 1.

Màn Tuyệt Kỹ: bay vào bằng khung 1 tới 8, giữ lâu khung 9 tới 18, lao ra bằng khung 19 tới 24.
```
A 3:2 image with a pure white background, divided into an invisible grid of 6 columns and 4 rows, making 24 equal square cells with no lines or gaps between them. Each cell shows the same vermilion phoenix at the same size and in the same spot, seen from the side and facing right, so the cells play as one smooth looping animation when read left to right, then top to bottom. The phoenix has crimson and orange plumage with gold tips, a golden beak, a small flame crest on its head, glowing golden eyes, and long trailing tail feathers made of fire that fade into embers. It is a proud mythical guardian bird with large strong wings. Cells 1 to 8 show it flying forward with two full wing flap cycles, wings going from raised high to swept down, the fire tail rippling. Cells 9 to 12 show it lifting its head and spreading both wings wide upward. Cells 13 to 18 show it with wings fully spread, flames flaring up around its whole body, head thrown back, beak wide open crying out. Cells 19 to 24 show it folding the wings back, leaning forward into a dive, and returning to the flying pose of cell 1. Every cell has the whole phoenix inside it with white margin around, from beak to the end of the tail. Chunky pixel art with big square pixels, as if each cell was a 128x128 pixel image scaled up. Dark 1px outline #1a1423, flat shading with 3 tones, light from the top-left. Only the phoenix on plain white in every cell.
```

### Huyền Vũ: `beasts/beast_huyen_vu.png`, 24 khung
Rùa đen quấn rắn, lam sẫm `5a8fd8`. Ảnh tỉ lệ 3:2, lưới 6 cột × 4 hàng. Nhịp 24 khung:
- Khung 1 tới 8: rùa bước chậm nặng nề, rắn trên mai đung đưa, lặp được.
- Khung 9 tới 12: rùa ngóc đầu và nhấc hai chân trước, rắn trườn lên cao.
- Khung 13 tới 18: rùa gầm, phù văn trên mai sáng rực, sóng nước cuộn quanh, rắn vươn cao rít lên.
- Khung 19 tới 24: rùa hạ chân xuống, rắn mổ tới phía trước rồi rút về, về lại dáng như khung 1.

Màn Tuyệt Kỹ: bước vào bằng khung 1 tới 8, giữ lâu khung 9 tới 18, rắn mổ ra bằng khung 19 tới 24.
```
A 3:2 image with a pure white background, divided into an invisible grid of 6 columns and 4 rows, making 24 equal square cells with no lines or gaps between them. Each cell shows the same black tortoise with a serpent coiled around its shell, at the same size and in the same spot, seen from the side and facing right, so the cells play as one smooth looping animation when read left to right, then top to bottom. The tortoise is huge and ancient with a dark blue-black domed shell covered in glowing pale blue rune patterns, thick scaly legs and a stern head with glowing eyes. The serpent is dark teal with a pale belly and glowing eyes, wrapped once around the shell, its head rising above the tortoise. Cells 1 to 8 show the tortoise taking slow heavy steps forward, one full step cycle of all four legs, while the serpent sways gently. Cells 9 to 12 show the tortoise lifting its head and front legs as the serpent uncoils and rises high. Cells 13 to 18 show the tortoise roaring with its mouth open, the runes on the shell blazing bright, swirling water spray rising around it, and the serpent stretched up tall hissing with fangs bared. Cells 19 to 24 show the tortoise setting its front legs down while the serpent strikes forward and then pulls back, returning to the pose of cell 1. Every cell has the whole tortoise and serpent inside it with white margin around. Chunky pixel art with big square pixels, as if each cell was a 128x128 pixel image scaled up. Dark 1px outline #1a1423, flat shading with 3 tones, light from the top-left. Only the tortoise and serpent on plain white in every cell.
```

### Kỳ Lân: `beasts/beast_ky_lan.png`, 24 khung
Kỳ lân vàng `ffd76a`. Ảnh tỉ lệ 3:2, lưới 6 cột × 4 hàng. Nhịp 24 khung:
- Khung 1 tới 8: phi nước kiệu nhẹ trên mây, đủ một vòng bước bốn chân, bờm và đuôi bay, lặp được.
- Khung 9 tới 12: dừng lại, chồm lên hai chân sau.
- Khung 13 tới 18: đứng chồm, hai vó trước đạp không khí, ngửa đầu hí vang, sừng sáng rực, mây lành tỏa quanh.
- Khung 19 tới 24: hạ vó trước xuống, phóng tới phía trước, về lại dáng như khung 1.

Màn Tuyệt Kỹ: phi vào bằng khung 1 tới 8, giữ lâu khung 9 tới 18, phóng ra bằng khung 19 tới 24.
```
A 3:2 image with a pure white background, divided into an invisible grid of 6 columns and 4 rows, making 24 equal square cells with no lines or gaps between them. Each cell shows the same golden qilin at the same size and in the same spot, seen from the side and facing right, so the cells play as one smooth looping animation when read left to right, then top to bottom. The qilin has a deer-like body covered in golden dragon scales, a single curved horn, a dragon-like head with glowing eyes, cloven hooves, and a flowing golden mane and tail with soft flame-like tips. It is a graceful but strong mythical guardian beast. Cells 1 to 8 show it trotting forward on small auspicious clouds, one full step cycle of all four legs, the mane and tail flowing. Cells 9 to 12 show it stopping and rising up onto its hind legs. Cells 13 to 18 show it rearing tall with both front hooves kicking the air, head thrown back and mouth open crying out, the horn glowing bright and swirling auspicious clouds spreading around it. Cells 19 to 24 show it bringing the front hooves down, leaping forward, and returning to the trotting pose of cell 1. Every cell has the whole qilin inside it with white margin around, from horn to tail tip. Chunky pixel art with big square pixels, as if each cell was a 128x128 pixel image scaled up. Dark 1px outline #1a1423, flat shading with 3 tones, light from the top-left. Only the qilin on plain white in every cell.
```

## Mẹo
- Sinh cả 5 con **trong cùng một lượt** để nét vẽ đồng bộ.
- Máy sinh ảnh hay vẽ sai số khung, lệch lưới hoặc xê dịch con vật giữa các khung. Kiểm tra đủ 12 ô đều nhau trước khi bỏ vào, lệch thì cắt ghép lại cho đúng lưới.
- Rồng hay bị vẽ thân ngắn, cuộn tròn hoặc chỉ cử động đầu: sinh lại và nhấn mạnh thêm `extremely long body, body shape clearly different in each cell`.
- Con nào quay sang trái thì lật ngang cả bảng trước khi bỏ vào, thứ tự khung trong lưới sẽ bị đảo nên phải xếp lại.
- Muốn thử nhanh khi chưa có hoạt ảnh: bỏ một ảnh vuông đơn vào cùng chỗ, script coi là dải 1 khung.
