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

## Thứ bậc độ sáng
Luật quan trọng nhất: giữa trận đông quái, liếc một cái phải thấy ngay cái gì giết được mình. Từ nổi nhất đến chìm nhất:

| Bậc | Lớp | Độ sáng và tương phản | Màu |
|---|---|---|---|
| 1 | Đạn và vùng sát thương của quái | sáng nhất, viền rõ, bão hoà cao | đỏ `d8483a`, cam `ff9070`, tím `8a5ad8` |
| 2 | Người chơi | sáng, viền `1a1423` đậm, có hào quang | màu nhận diện của nhân vật |
| 3 | Quái | vừa, tối hơn người chơi một nấc | lục, nâu, xám; tinh anh thêm viền màu |
| 4 | Đồ rơi | nhỏ, lấp lánh nhẹ, không chói | linh thạch `7ec8f0`, vàng `f2cc62`, máu `ff9070` |
| 5 | Nền đất, cây đá, trang trí | tối và nhạt nhất, tương phản dưới 12% | xem `MAP.md` mục 2 |

- Chiêu của người chơi không được sáng hơn đạn quái. Đòn thường đã bị làm mờ bằng `BASIC_FX_DIM` trong `GameShared.ts`. Chiêu mới làm theo cách đó.
- Màu đỏ, cam chói dành cho thứ gây sát thương lên người chơi. Chiêu của người chơi dùng lam, trắng, vàng, lục.
- Cây đá chặn đường có viền tối rõ. Cỏ, hoa, sỏi đi xuyên được thì không viền và mờ hơn.
- Nền đất, nước và cây đá theo luật tương phản trong `MAP.md`.

## UI
Màu UI lấy từ `PAL` và `BTN` trong `assets/scripts/core/UI.ts`, không viết mã màu tay mới. Cần màu mới thì thêm vào `PAL` trước.
`tools/check.sh` báo lỗi ở `ui/`, `core/`, `game/Game*.ts` khi nút dùng mã màu tay, hoặc màu lệch dưới 24 mỗi kênh so với một màu `PAL`. Màu nhận diện cố ý khác, như màu từng vùng đất, tia sét, nút Google, thì thêm `// màu riêng` cuối dòng.

| Vai trò | Dùng |
|---|---|
| Tiêu đề, điểm nhấn, vàng | `PAL.gold`, nhạt hơn là `PAL.goldLight` |
| Chữ nội dung, chữ phụ, chú thích | `PAL.text`, `PAL.textDim`, `PAL.textMute` |
| Thông tin, linh khí | `PAL.sky` |
| Thành công, hồi máu | `PAL.jade` |
| Lỗi, thiếu điều kiện | `PAL.soft`; nguy hiểm gắt là `PAL.hot` |
| Nền khung, lớp tối phủ màn hình | `PAL.panel`, `PAL.panelDeep`, `PAL.dim` |
| Nút | `BTN.normal` mặc định, `BTN.back` quay lại hoặc đóng, `BTN.ok` xác nhận, `BTN.danger` bỏ ván, `BTN.gold` mua hoặc nhận thưởng, `BTN.purple` tính năng đặc biệt, `BTN.social` tính năng online, `BTN.tab` và `BTN.tabOff` tab đang chọn và tab khác |

**Khung:** vẽ bằng `panel()`, bo góc `RAD.big` 14 cho bảng lớn, `RAD.small` 8 cho ô nhỏ. Viền 2px màu điểm nhấn, viền trắng mờ khi không có điểm nhấn.

**Chữ:** font pixel VT323, có đủ dấu tiếng Việt. Cỡ chữ lấy từ `FS` trong `core/UI.ts`, tự đổi theo màn dọc:

| Loại | `FS` | PC | Màn dọc | Kiểu |
|---|---|---|---|---|
| Tiêu đề màn hình | `FS.title` | 40 | 26 | đậm, có viền, `PAL.gold` |
| Tiêu đề mục | `FS.section` | 30 | 24 | đậm, có viền |
| Nội dung | `FS.body` | 18 | 14 | thường |
| Chú thích | `FS.note` | 15 | 12 | `PAL.textMute` |
| Chữ nút | `FS.button` | 18 | 16 | đậm |

Màn cũ còn cỡ chữ tay. `tools/check.sh` đếm số đó, chỉ cho giảm, nên nhãn mới phải dùng `FS`.
Làm màn UI mới thì đọc skill `ui-director` trước.

Câu chữ theo mục UI text trong `AGENTS.md`.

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
python3 -I tools/slice_sheet.py art/src/actor2.png char_kiem_tu rows=4 d=0 l=1@1m r=1@1 u=0 atk_d=3.2 jmp_d=0.1 jmp_l=1.0 jmp_r=1.0m
python3 -I tools/slice_sheet.py art/src/actor2.png char_kiem_tu rows=4 wide=2 atk_r=2.5 atk_l=2.5m raise=3.5
python3 -I tools/slice_sheet.py art/src/actor3.png char_kiem_tu u=0 atk_u=0.0 jmp_u=0.1
python3 -I tools/build_art.py
```
