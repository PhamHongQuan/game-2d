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
| `ground_0` | Thanh Lâm | nền chính, 75% số ô |`Short pale jade green grass, almost one flat color with a barely visible second shade, pixel art` |
| `ground_f1` | Thanh Lâm | cỏ lấm tấm, 8% |`Pale jade green grass with a few tiny darker green tufts spread far apart, pixel art` |
| `ground_f2` | Thanh Lâm | cỏ lấm tấm, 8% |`Pale jade green grass with a few tiny lighter grass blades and one small grey pebble, pixel art` |
| `ground_f3` | Thanh Lâm | cỏ lấm tấm, 8% |`Pale jade green grass with faint mottling and a few tiny yellow specks, pixel art` |
| `ground_2` | Thanh Lâm | nền phụ, hiếm |`Pale jade green grass in two very close shades with a faint diagonal variation, pixel art` |
| `sand_0` | Sa Mạc | nền chính |`Pale golden desert sand, almost one flat color, pixel art` |
| `sand_1` | Sa Mạc | biến thể |`Pale golden desert sand with three thin soft ripple lines, pixel art` |
| `sand_2` | Sa Mạc | biến thể |`Pale golden desert sand with a few tiny darker grains spread far apart, pixel art` |
| `sand_3` | Sa Mạc | biến thể |`Pale golden desert sand with one small pebble and faint ripples, pixel art` |
| `sand_4` | Sa Mạc | biến thể |`Pale golden desert sand with a few faint wind streaks, pixel art` |
| `earth_0` | Thạch Sơn | nền chính |`Grey-brown rocky dirt, almost one flat color, pixel art` |
| `earth_1` | Thạch Sơn | biến thể |`Grey-brown rocky dirt with tiny grey gravel specks spread far apart, pixel art` |
| `earth_2` | Thạch Sơn | biến thể |`Grey-brown rocky dirt with one short thin crack in the middle, pixel art` |
| `earth_3` | Thạch Sơn | biến thể |`Grey-brown rocky dirt with a few pale dust patches, pixel art` |
| `earth_4` | Thạch Sơn | biến thể |`Grey-brown rocky dirt with two small stones lying on it, pixel art` |
| `snow_0` | Tuyết Sơn | nền chính |`Pale blue-white snow, almost one flat color, pixel art` |
| `snow_1` | Tuyết Sơn | biến thể |`Pale blue-white snow with a few faint blue shadow hollows, pixel art` |
| `snow_2` | Tuyết Sơn | biến thể |`Pale blue-white snow with a few tiny white sparkle dots, pixel art` |
| `snow_3` | Tuyết Sơn | biến thể |`Pale blue-white snow with one small grey pebble poking through, pixel art` |
| `snow_4` | Tuyết Sơn | biến thể |`Pale blue-white snow with soft low wind drift ridges, pixel art` |

### B. Chi tiết rắc lên nền — 8 khung, khung 32, hiển thị 64

Nền trắng trơn. Hình to, choán gần hết khung.

| Khung | Dùng | Prompt |
|---|---|---|
| `detail_0` | cụm cỏ ngắn |`a tiny tuft of three pale green grass blades, pixel art` |
| `detail_1` | cỏ + sỏi |`a tiny green grass tuft with two small grey pebbles, pixel art` |
| `detail_2` | bụi cỏ thấp |`a small low round clump of green moss, pixel art` |
| `detail_3` | cỏ cao lẻ |`two tall thin green grass blades leaning to the right, pixel art` |
| `detail_4` | sỏi rải |`three small grey pebbles lying close together, pixel art` |
| `detail_5` | **hoa nở** |`a small cluster of three pale pink wildflowers with tiny green leaves, pixel art` |
| `detail_6` | rêu đậm |`a small irregular patch of dark green moss, pixel art` |
| `detail_7` | lá khô |`two fallen dry autumn leaves in brown and orange, pixel art` |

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
| `decor_tree1` | 48 | 96 | có |`cherry blossom tree with a thick brown trunk and a full rounded pink canopy, pixel art` |
| `decor_tree2` | 48 | 96 | có |`round leafy green tree with a brown trunk, pixel art` |
| `decor_autumn` | 48 | 96 | có |`maple tree with a red and orange canopy and a brown trunk, pixel art` |
| `decor_bamboo` | 48 | 96 | có |`clump of tall green bamboo stalks with narrow leaves, pixel art` |
| `decor_stump` | 32 | 64 | có |`short cut tree stump with green moss on top, pixel art` |
| `decor_column` | 32 | 64 | có |`short broken grey stone pillar with faint carved patterns, pixel art` |
| `decor_plant` | 32 | 64 | không |`small green shrub with a few red berries, pixel art` |
| `decor_bush1` | 16 | 32 | không |`small round green bush, pixel art` |
| `decor_bush2` | 16 | 32 | không |`a low flat leafy green shrub, pixel art` |
| `decor_flower` | 16 | 32 | không |`a small patch of white wildflowers with green leaves, pixel art` |
| `decor_lotus` | 16 | 32 | không |`one round green lotus leaf with a small pink bud, pixel art` |

**Sa Mạc**

| Khung | Khung | Mới | Chặn | Prompt |
|---|---|---|---|---|
| `decor_palm` | 32 | 64 | có |`desert palm tree with a slightly curved trunk and green fronds, pixel art` |
| `decor_drybig` | 32 | 64 | không |`large dry thorny bush with pale brown branches, pixel art` |
| `decor_drybush` | 16 | 32 | không |`small tuft of dry pale brown grass, pixel art` |
| `decor_tumble` | 16 | 32 | không |`round tumbleweed made of tangled pale brown twigs, pixel art` |
| `decor_bone1` | 14 | 28 | không |`an animal ribcage half buried in a small mound of sand, pixel art` |
| `decor_bone2` | 14 | 28 | không |`a bleached horned beast skull, pixel art` |
| `decor_bone3` | 12 | 24 | không |`two long crossed animal bones, pixel art` |
| `decor_brock` | 38 | 76 | có |`large rounded brown desert boulder, pixel art` |
| `decor_brock_s` | 16 | 32 | có |`small brown rock, pixel art` |
| `decor_pebble_b` | 32 | 64 | không |`a loose scatter of small brown pebbles, pixel art` |

**Thạch Sơn**

| Khung | Khung | Mới | Chặn | Prompt |
|---|---|---|---|---|
| `decor_grock` | 38 | 76 | có |`large grey boulder with patches of green moss, pixel art` |
| `decor_grock_m` | 30 | 60 | có |`cluster of three medium grey rocks, pixel art` |
| `decor_grock_s` | 16 | 32 | có |`small grey stone, pixel art` |
| `decor_pines` | 48 | 96 | có |`pair of dark green pine trees side by side with brown trunks, pixel art` |
| `decor_pine` | 32 | 64 | có |`single dark green pine tree with a brown trunk, pixel art` |
| `decor_dead` | 32 | 64 | có |`dead bare tree with twisted grey branches, pixel art` |
| `decor_pebble_g` | 32 | 64 | không |`a loose scatter of grey gravel and pebbles, pixel art` |

**Tuyết Sơn**

| Khung | Khung | Mới | Chặn | Prompt |
|---|---|---|---|---|
| `decor_snowpine` | 32 | 64 | có |`pine tree with white snow on its branches, pixel art` |
| `decor_snowpine2` | 32 | 64 | có |`tall narrow fir tree covered in snow, pixel art` |
| `decor_snowtree` | 48 | 96 | có |`bare winter tree with snow along its branches, pixel art` |
| `decor_snowrock` | 32 | 64 | có |`grey rock with a thick cap of snow, pixel art` |

### E. Di tích — 10 khung

Rải theo ô lớn 1100px, ba kiểu cụm. Chỉ có ở những chỗ đất trống.

| Khung | Khung | Mới | Chặn | Prompt |
|---|---|---|---|---|
| `poi_torii` | 34 | 68 | 2 chân |`Chinese paifang gate with two thick red lacquered wooden pillars on small stone bases, one wooden crossbeam, a dark green tiled roof with gently upturned corners and a blank gold plaque under the roof, a wide open passage between the pillars, symmetrical and wider than tall, pixel art` |
| `poi_guard` | 50 | 100 | bệ |`Chinese stone guardian lion sitting upright on a square stone pedestal, one front paw resting on a carved ball, curly carved mane, grey stone with darker cracks, pixel art` |
| `poi_arch` | 46 | 92 | 2 chân |`ruined stone archway made of two weathered grey pillars and a cracked lintel with one top corner broken off, a few fallen stone chunks at its feet, patches of moss and one hanging vine, a wide open passage in the middle, wider than tall, pixel art` |
| `poi_pillar` | 42 | 84 | thân |`tall square grey stone stele with faint carved swirl patterns, a cracked top, moss at its foot and a small stone base block, narrow and tall, pixel art` |
| `poi_frog` | 34 | 68 | bệ |`squat three-legged toad statue carved from grey-green stone, holding a round coin in its mouth, sitting on a low round stone pedestal, patches of moss, wide and low, pixel art` |
| `poi_sbuddha` | 30 | 60 | bệ |`small seated stone Buddha statue on a lotus pedestal, both hands holding a round jade green pearl in front of the chest, calm closed eyes, smooth grey stone, pixel art` |
| `poi_buddha` | 30 | 60 | bệ |`seated stone Buddha statue in meditation on a square stone base, hands resting in the lap, closed eyes, simple robe folds, weathered grey stone with a little moss, pixel art` |
| `poi_banner_r` | 32 | 64 | cột |`tall banner pole: a straight dark wooden pole in a small stone base, with a narrow vertical red silk flag with a gold border hanging from a short crossbar at the top, plain cloth without symbols, very tall and thin, pixel art` |
| `poi_banner_g` | 32 | 64 | cột |`tall banner pole: a straight dark wooden pole in a small stone base, with a narrow vertical jade green silk flag with a gold border hanging from a short crossbar at the top, plain cloth without symbols, very tall and thin, pixel art` |
| `poi_banner_p` | 32 | 64 | cột |`tall banner pole: a straight dark wooden pole in a small stone base, with a narrow vertical purple silk flag with a gold border hanging from a short crossbar at the top, plain cloth without symbols, very tall and thin, pixel art` |

Prompt đầy đủ của mọi khung ở `MAP_PROMPTS.md`. Cột Prompt ở các bảng trên chỉ là ý chính.

Vật đứng phải chừa mép trắng cả dưới chân: script xoá nền bằng cách loang từ 4 góc ảnh, cổng 2 chân chạm đáy khung sẽ kẹt lại một mảng trắng giữa 2 chân.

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
2. `sh tools/check.sh` báo OK.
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
