# Bản đồ — cây cối, cỏ, núi, nước, sa mạc, tuyết

Spec cho phần thế giới: 4 vùng đất, sông hồ, cây cỏ, đá, di tích.
Bạn vẽ hình theo mục **4**, gửi vào `art/single/` đúng tên khung. Chưa có hình thì game vẫn chạy bằng hình cũ trong `tools/legacy/`.

---

## 1. Cách thế giới được ghép

Ô đất **64×64 px**. Thế giới sinh vô hạn theo toạ độ, cùng một hạt giống thì mọi máy ra cùng bản đồ.

| Lớp | Vẽ gì | Nguồn |
|---|---|---|
| 1. GroundTiles | một sprite cho mỗi ô 64px: nước hoặc nền đất | `groundTile()`, `waterTile()` |
| 2. GroundDetail | cỏ, hoa, sỏi rắc lên nền, chỉ ở Thanh Lâm | `detail_*` |
| 3. Decor | bụi, hoa, sỏi, xương: đi xuyên qua được | `collectDecor()`, không chặn |
| 4. Front | cây, đá, tượng, cổng: **chặn đường**, vẽ đè lên nhân vật khi đi ra sau | `isSolid()` |

Bốn vùng đất, mỗi vùng có bảng màu và bộ cây riêng:

| # | Vùng | Nền | Cây cỏ |
|---|---|---|---|
| 0 | Thanh Lâm | cỏ xanh | trúc, anh đào, cây xanh, phong đỏ, gốc cây, bụi, sen |
| 1 | Sa Mạc | cát | cọ, cỏ khô, bụi lăn, xương thú, đá nâu |
| 2 | Thạch Sơn | đất đá | đá xám lớn, thông, cây khô, sỏi |
| 3 | Tuyết Sơn | tuyết | thông tuyết, cây tuyết, đá tuyết, hồ băng |

Sông hồ cắt qua Thanh Lâm, Thạch Sơn, Tuyết Sơn. Sa Mạc không có sông, chỉ có ốc đảo.
Chỗ xuất phát luôn là Thanh Lâm, vùng 8×7 ô quanh gốc toạ độ không có nước.

## 2. Quy tắc hình

**Một khung = một file.** Tên file trùng tên khung trong `assets/scripts/data/AtlasData.ts`. Sai tên là hình không vào game.

| Loại | Khung hiện tại | Khung mới | Hiển thị | Vì sao |
|---|---|---|---|---|
| Nền đất, nước, chi tiết | 16 | **32** | 64 | gấp đôi mật độ pixel để bằng nhân vật |
| Cây, đá, di tích | 16–50 | **×2** | giữ nguyên | đẹp hơn mà không đổi kích thước trên màn hình |

Mật độ pixel hiện tại: nhân vật 32 khung hiển thị 64, tức **2×**. Nền đất đang là 16 khung hiển thị 64, tức **4×** — thô gấp đôi nhân vật. Đợt này kéo nền về 2× cho khớp.

**Chỉ dùng 32 màu trong `art/palette.hex`.** Script tự ép, nhưng chọn màu sẵn trong bảng thì kết quả sạch hơn.

Bốn màu xanh lá dùng cho cỏ:

| Màu | Dùng |
|---|---|
| `d8f0b0` | cỏ non, đỉnh sáng |
| `8ccf6a` | cỏ chính |
| `4a9a50` | cỏ tối, viền |
| `2a5e3c` | bóng cỏ, rêu |

## 3. Ghép liền mạch

Đây là phần dễ hỏng nhất. Nền đất hiện tại **mỗi ô chỉ 1 màu phẳng**, độ rung do `ground_f*` và `detail_*` tạo ra. Đó là lý do bản đồ đọc được dù có hàng nghìn ô cạnh nhau.

Vì vậy:

- `ground_0`, `sand_0`, `earth_0`, `snow_0`: **1 màu phẳng hoặc 2 màu rất sát nhau**. Không vân, không noise, không gradient.
- `ground_f1..f3`, `sand_1..4`, `earth_1..4`, `snow_1..4`: 2–4 màu, đốm thưa, độ tương phản dưới 12%. Vẽ rải rác sao cho **4 cạnh khớp với ô bên cạnh**, tức là mép trái phải trùng nhau và mép trên dưới trùng nhau.
- `detail_*`: nền trong suốt, hình **choán gần hết khung, chừa mép 2–4px**. Khung hiển thị đúng 64px và được đặt lệch trong ô, nên hình nhỏ quá sẽ thành một chấm không thấy.
- Không đặt bóng đổ ở mép ô nền.

Nếu bạn vẽ vân trên nền thì phải vẽ **liền mạch thật**: một ô 32×32 mà ghép 4 ô lại không thấy đường nối. Cách dễ nhất là vẽ đúng một ô 32×32 rồi lặp 3×3 để tự kiểm tra.

## 4. Danh sách hình

**Ảnh đầu vào:** vuông, cỡ nào cũng được, khuyến nghị 512 cho tile và 1024 cho cây to. Nền đất và nước phải **phủ kín khung, không có nền trong suốt**. Chi tiết và cây cối phải có **nền trong suốt thật hoặc trắng trơn** để script xoá nền.

### A. Nền đất — 20 khung, khung 32, hiển thị 64

`ground_1` có trong atlas nhưng code không dùng, bỏ qua.

| Khung | Vùng | Vai trò | Prompt |
|---|---|---|---|
| `ground_0` | Thanh Lâm | nền chính, 75% số ô | `flat pale jade green grass tile, top-down, extremely low contrast, seamless` |
| `ground_f1` | Thanh Lâm | cỏ lấm tấm, 8% | `grass tile with a few tiny darker green tufts, seamless, low contrast` |
| `ground_f2` | Thanh Lâm | cỏ lấm tấm, 8% | `grass tile with sparse tiny light blades and one small pebble, seamless` |
| `ground_f3` | Thanh Lâm | cỏ lấm tấm, 8% | `grass tile with faint mottling and tiny yellow speckles, seamless` |
| `ground_2` | Thanh Lâm | nền phụ, hiếm | `flat grass tile with two tones, very subtle diagonal variation, seamless` |
| `sand_0` | Sa Mạc | nền chính | `flat pale desert sand tile, top-down, no noise, seamless` |
| `sand_1` | Sa Mạc | biến thể | `sand tile with three tiny ripple lines, seamless` |
| `sand_2` | Sa Mạc | biến thể | `sand tile with a few tiny darker grains, seamless` |
| `sand_3` | Sa Mạc | biến thể | `sand tile with one small pebble and faint ripples, seamless` |
| `sand_4` | Sa Mạc | biến thể | `sand tile with sparse wind streaks, seamless` |
| `earth_0` | Thạch Sơn | nền chính | `flat grey-brown rocky earth tile, top-down, no noise, seamless` |
| `earth_1` | Thạch Sơn | biến thể | `earth tile with tiny grey gravel specks, seamless` |
| `earth_2` | Thạch Sơn | biến thể | `earth tile with a crack line, seamless` |
| `earth_3` | Thạch Sơn | biến thể | `earth tile with pale dust patches, seamless` |
| `earth_4` | Thạch Sơn | biến thể | `earth tile with two small stones, seamless` |
| `snow_0` | Tuyết Sơn | nền chính | `flat pale blue-white snow tile, top-down, no noise, seamless` |
| `snow_1` | Tuyết Sơn | biến thể | `snow tile with faint blue shadow hollows, seamless` |
| `snow_2` | Tuyết Sơn | biến thể | `snow tile with tiny sparkle dots, seamless` |
| `snow_3` | Tuyết Sơn | biến thể | `snow tile with one grey pebble showing through, seamless` |
| `snow_4` | Tuyết Sơn | biến thể | `snow tile with subtle wind drift ridges, seamless` |

### B. Chi tiết rắc lên nền — 8 khung, khung 32, hiển thị 64

Nền trong suốt. Hình nhỏ, nằm giữa khung.

| Khung | Dùng | Prompt |
|---|---|---|
| `detail_0` | cụm cỏ ngắn | `tiny tuft of three grass blades, pale green, transparent background, pixel art` |
| `detail_1` | cỏ + sỏi | `tiny grass tuft with two small pebbles, transparent background, pixel art` |
| `detail_2` | bụi cỏ thấp | `small low round moss clump, transparent background, pixel art` |
| `detail_3` | cỏ cao lẻ | `two tall thin grass blades leaning right, transparent background, pixel art` |
| `detail_4` | sỏi rải | `three small scattered pebbles, transparent background, pixel art` |
| `detail_5` | **hoa nở** | `small cluster of three pale pink wildflowers with tiny leaves, transparent background, pixel art` |
| `detail_6` | rêu đậm | `small dark moss patch, irregular shape, transparent background, pixel art` |
| `detail_7` | lá khô | `two fallen dry leaves, autumn brown, transparent background, pixel art` |

### C. Nước — 39 khung, khung 32, hiển thị 64

Ba loại bờ, mỗi loại 13 miếng ghép:

| Tiền tố | Bờ | Ghi chú |
|---|---|---|
| `water_wg_` | bờ cỏ | sông hồ ở Thanh Lâm và Thạch Sơn |
| `water_ws_` | bờ cát | ốc đảo ở Sa Mạc |
| `water_wi_` | hồ băng | Tuyết Sơn, đi lên được trên mặt băng |

13 miếng, đọc theo vị trí **cạnh nào giáp đất**:

```
     tl    t    tr          c  = nước giữa, không giáp đất
      ┌────┬────┬────┐
   l  │    │    │    │  r      t/b/l/r = giáp đất một cạnh
      ├────┼────┼────┤
      │    │ c  │    │         tl/tr/bl/br = giáp đất hai cạnh kề, góc LỒI
      ├────┼────┼────┤
   b  │    │    │    │         itl/itr/ibl/ibr = nước chèn vào góc LÕM
      └────┴────┴────┘
     bl    b    br
```

| Khung | Hình |
|---|---|
| `water_wg_c` | nước giữa, chỉ gợn sóng nhẹ |
| `water_wg_t` | nước, phía trên là bờ cỏ |
| `water_wg_b` | nước, phía dưới là bờ cỏ |
| `water_wg_l` | nước, phía trái là bờ cỏ |
| `water_wg_r` | nước, phía phải là bờ cỏ |
| `water_wg_tl` | góc lồi trên trái |
| `water_wg_tr` | góc lồi trên phải |
| `water_wg_bl` | góc lồi dưới trái |
| `water_wg_br` | góc lồi dưới phải |
| `water_wg_itl` | góc lõm trên trái, chỉ một góc nhỏ giáp đất |
| `water_wg_itr` | góc lõm trên phải |
| `water_wg_ibl` | góc lõm dưới trái |
| `water_wg_ibr` | góc lõm dưới phải |

Vẽ một miếng rồi đổi màu cho hai loại còn lại là được, miễn giữ đúng hình.

Quy ước cho cả ba loại:

- Dải bờ rộng **5–7 px** tính theo khung 32, mép ngoài là màu bờ, mép trong có 1px tối hơn để nước trông sâu. Phần bờ này trùng với vùng cạn lội qua được trong code, rộng khoảng 20/64 ô.
- Mặt nước 2 màu: sâu và sáng, cộng 1–2 gợn sóng màu `c9f0ff` hoặc `7ec8f0`.
- `_c` không có bờ, chỉ nước.
- Hồ băng `wi`: mặt trên là băng, màu sáng hơn, có 2–3 vết nứt.

### D. Cây cối, đá — 32 khung

Cột **khung** là cỡ hiện tại, **mới** là cỡ cần vẽ. Hiển thị bằng 4 lần khung cũ nên **không đổi** khi bạn vẽ lại.

**Thanh Lâm**

| Khung | Khung | Mới | Chặn | Prompt |
|---|---|---|---|---|
| `decor_tree1` | 48 | 96 | có | `cherry blossom tree, full tree with visible trunk and roots at bottom, pink canopy, side view, pixel art` |
| `decor_tree2` | 48 | 96 | có | `round green broadleaf tree, full tree with trunk at bottom, side view, pixel art` |
| `decor_autumn` | 48 | 96 | có | `maple tree with red and orange leaves, full tree with trunk, side view, pixel art` |
| `decor_bamboo` | 48 | 96 | có | `clump of bamboo stalks with leaves, roots at bottom, side view, pixel art` |
| `decor_stump` | 32 | 64 | có | `cut tree stump with moss, short, side view, pixel art` |
| `decor_column` | 32 | 64 | có | `broken stone pillar with carved runes, short, side view, pixel art` |
| `decor_plant` | 32 | 64 | không | `small green shrub with a few berries, transparent background, pixel art` |
| `decor_bush1` | 16 | 32 | không | `small round bush, top-down, pixel art` |
| `decor_bush2` | 16 | 32 | không | `flat leafy ground shrub, top-down, pixel art` |
| `decor_flower` | 16 | 32 | không | `patch of small white wildflowers, top-down, pixel art` |
| `decor_lotus` | 16 | 32 | không | `lotus leaf floating on water, top-down, pixel art` |

**Sa Mạc**

| Khung | Khung | Mới | Chặn | Prompt |
|---|---|---|---|---|
| `decor_palm` | 32 | 64 | có | `desert palm tree with curved trunk, side view, pixel art` |
| `decor_drybig` | 32 | 64 | không | `large dry thorn bush, side view, pixel art` |
| `decor_drybush` | 16 | 32 | không | `small dry grass tuft, pale brown, top-down, pixel art` |
| `decor_tumble` | 16 | 32 | không | `tumbleweed ball, pale brown twigs, pixel art` |
| `decor_bone1` | 14 | 28 | không | `animal ribcage half buried in sand, top-down, pixel art` |
| `decor_bone2` | 14 | 28 | không | `bleached skull of a beast, top-down, pixel art` |
| `decor_bone3` | 12 | 24 | không | `two long animal bones, top-down, pixel art` |
| `decor_brock` | 38 | 76 | có | `large brown desert boulder, side view, pixel art` |
| `decor_brock_s` | 16 | 32 | có | `small brown rock, side view, pixel art` |
| `decor_pebble_b` | 32 | 64 | không | `scatter of small brown pebbles, top-down, pixel art` |

**Thạch Sơn**

| Khung | Khung | Mới | Chặn | Prompt |
|---|---|---|---|---|
| `decor_grock` | 38 | 76 | có | `large grey stone boulder with moss, side view, pixel art` |
| `decor_grock_m` | 30 | 60 | có | `medium grey rock cluster, side view, pixel art` |
| `decor_grock_s` | 16 | 32 | có | `small grey stone, side view, pixel art` |
| `decor_pines` | 48 | 96 | có | `two pine trees together, dark green, trunk at bottom, side view, pixel art` |
| `decor_pine` | 32 | 64 | có | `single pine tree, dark green needles, side view, pixel art` |
| `decor_dead` | 32 | 64 | có | `dead bare tree with twisted branches, side view, pixel art` |
| `decor_pebble_g` | 32 | 64 | không | `scatter of grey gravel and pebbles, top-down, pixel art` |

**Tuyết Sơn**

| Khung | Khung | Mới | Chặn | Prompt |
|---|---|---|---|---|
| `decor_snowpine` | 32 | 64 | có | `snow covered pine tree, white snow on branches, side view, pixel art` |
| `decor_snowpine2` | 32 | 64 | có | `tall snow covered fir tree, side view, pixel art` |
| `decor_snowtree` | 48 | 96 | có | `bare winter tree with snow on branches, side view, pixel art` |
| `decor_snowrock` | 32 | 64 | có | `grey rock with snow cap, side view, pixel art` |

### E. Di tích — 10 khung

Rải theo ô lớn 1100px, ba kiểu cụm. Chỉ có ở những chỗ đất trống.

| Khung | Khung | Mới | Chặn | Prompt |
|---|---|---|---|---|
| `poi_torii` | 34 | 68 | 2 chân | `Chinese temple gate, wooden torii style with curved roof, front view, pixel art` |
| `poi_guard` | 50 | 100 | bệ | `stone guardian lion statue on a pedestal, front view, pixel art` |
| `poi_arch` | 46 | 92 | 2 chân | `ruined stone archway, weathered carved stone, front view, pixel art` |
| `poi_pillar` | 42 | 84 | thân | `standing stone pillar with chinese carvings, front view, pixel art` |
| `poi_frog` | 34 | 68 | bệ | `moss covered stone frog statue on a pedestal, front view, pixel art` |
| `poi_sbuddha` | 30 | 60 | bệ | `small stone buddha statue holding a glowing pearl, front view, pixel art` |
| `poi_buddha` | 30 | 60 | bệ | `stone buddha statue in meditation, front view, pixel art` |
| `poi_banner_r` | 32 | 64 | cột | `tall red silk banner on a wooden pole, front view, pixel art` |
| `poi_banner_g` | 32 | 64 | cột | `tall green silk banner on a wooden pole, front view, pixel art` |
| `poi_banner_p` | 32 | 64 | cột | `tall purple silk banner on a wooden pole, front view, pixel art` |

Di tích **không** dùng nền trong suốt bắt buộc, nhưng nên dùng: hình to, nền trơn sẽ bị cắt theo khung bao và có thể ăn mất mép.

## 5. Thứ tự làm

| Đợt | Nhóm | Vì sao trước |
|---|---|---|
| 1 | A. Nền đất 20 khung | đổi một lần là cả bản đồ đổi tông ngay |
| 2 | B. Chi tiết 8 khung | rẻ, làm nền đỡ phẳng |
| 3 | C. Nước 39 khung | nhiều nhưng cùng một mẫu, vẽ 13 rồi đổi màu |
| 4 | D. Cây cối 32 khung | chia theo vùng, vùng nào xong trước thì vùng đó đẹp trước |
| 5 | E. Di tích 10 khung | ít gặp, để cuối |

Gửi lẻ từng khung cũng được. Khung nào chưa có hình mới thì vẫn lấy hình cũ.

## 6. Phần code tự lo

- Sinh thế giới, chọn biome, ghép bờ nước, rải cây theo mật độ.
- Bóng đổ dưới chân cây, làm mờ vật ở mép màn hình.
- Vùng va chạm của từng loại cây đá.
- Tông màu tổng thể, độ tương phản.

## 7. Việc đã sửa để nhận hình

| File | Việc đã làm |
|---|---|
| `tools/build_art.py` | `TILE_FULL`: nền đất và nước giữ kín khung, **không cắt sát, không xoá nền** |
| `tools/build_art.py` | `TILE_ALPHA`: chi tiết rắc lên nền xoá nền nhưng không cắt sát |
| `tools/build_art.py` | `pixelize(..., no_bg=True)` cho tile nền |
| `tools/build_art.py` | xuất `ATLAS_DOUBLE` — danh sách khung đã vẽ lại |
| `game/World.ts` | `decorSize()` hiển thị ×2 với khung đã vẽ lại, ×4 với khung cũ |
| `game/Obstacles.ts` | vùng chạm viết tay nhân 2 khi khung đã vẽ lại |
| `data/AtlasData.ts` | tự sinh, không sửa tay |

Cỡ khung của nền, nước, chi tiết không cần khai báo: `side_of()` tự lấy `khung cũ × 2`, ra đúng 32.

Hiện `ATLAS_DOUBLE` rỗng vì chưa có hình bản đồ nào. Bạn gửi khung nào, chạy `python3 -I tools/build_art.py`, khung đó tự vào danh sách và cỡ hiển thị tự đúng.

## 8. Nghiệm thu

1. `python3 -I tools/build_art.py` chạy sạch.
2. `python3 .claude/skills/tu-tien-dev/scripts/check_project.py` báo 0 lỗi.
3. Đi qua đủ 4 vùng: không thấy đường nối giữa các ô nền.
4. Bờ sông, góc lồi, góc lõm khớp nhau, không hở nền.
5. Cây không lơ lửng, chân cây chạm đúng mặt đất.
6. Đi vòng quanh một cây to: khi ra sau thì tán cây che nhân vật, khi ra trước thì không.
7. Cây đá chặn đúng phần gốc, không chặn cả tán.
8. Sa Mạc không có nước chảy qua, chỉ có ốc đảo.

## 9. Trạng thái

| Nhóm | Số khung | Tình trạng |
|---|---|---|
| A. Nền đất | 21 | chưa có, đang dùng hình cũ |
| B. Chi tiết | 8 | chưa có, đang dùng hình cũ |
| C. Nước | 39 | chưa có, đang dùng hình cũ |
| D. Cây cối, đá | 32 | chưa có, đang dùng hình cũ |
| E. Di tích | 10 | chưa có, đang dùng hình cũ |

Toàn bộ phần bản đồ hiện vẫn là hình gốc của bộ Ninja Adventure, đã đổi tông màu bằng `tools/regrass.py`. Còn 206 khung cũ trên tổng 646, trong đó **110 khung là bản đồ** — khớp đúng 20 + 8 + 39 + 32 + 10 ở trên, cộng thêm `ground_1` không dùng. 96 khung cũ còn lại thuộc nhân vật và hiệu ứng, không thuộc tài liệu này.
