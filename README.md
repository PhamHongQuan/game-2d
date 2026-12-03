# Tu Tiên: Vạn Yêu Sinh Tồn

Game 2D sinh tồn (thể loại "survivors") chủ đề tu tiên, làm bằng **Cocos Creator 3.8 (TypeScript)**.
Mọi màn hình được dựng bằng code, nên project chỉ cần **1 scene + 1 script**.

## Cách chạy lần đầu

1. Mở **Cocos Dashboard** → tab **Editor** → cài **Cocos Creator 3.8.x** (khuyên dùng 3.8.6; 3.8.x bất kỳ đều được).
2. Tab **Projects** → **Add / Import** → chọn thư mục này (`Game 2d`).
   Creator sẽ tự sinh các thư mục `library/`, `temp/` và các file `.meta`.
3. Trong Creator, tạo scene:
   - Panel **Assets** → chuột phải `assets` → **Create → Scene**, đặt tên `Main` → double-click để mở.
   - Panel **Hierarchy** → chuột phải → **Create → UI Component → Canvas**.
4. Chọn node **Canvas** → panel **Inspector** → **Add Component** → gõ `GameRoot` → chọn.
5. `Ctrl + S` lưu scene.
   (Tuỳ chọn) **Project → Project Settings → Project Data**: Design Resolution `1280 × 720`, bật *Fit Height*.
6. Bấm nút ▶ **Preview** (chọn Browser) để chơi.

> Cocos Creator không có bản Linux chính thức. Nếu chạy Editor qua Wine bị lỗi,
> có thể mở project trên máy Windows/macOS. Code không phụ thuộc hệ điều hành.

## Điều khiển

| Hành động | Phím |
|---|---|
| Di chuyển | WASD / phím mũi tên / kéo chuột hoặc ngón tay (joystick ảo) |
| Chiêu thức | Tự động thi triển |
| Chọn công pháp khi lên cấp | Click, hoặc phím 1 / 2 / 3 |
| Tạm dừng | P / ESC / nút `II` góc phải dưới |
| Bật / tắt nhạc nền | M (hoặc nút trong menu tạm dừng / màn chọn nhân vật) |
| Bật / tắt âm thanh | N |

## Nội dung hiện có

- **Màn chọn nhân vật**: Lý Kiếm Phong (Kiếm Tu, chơi được) và Tô Linh Nhi (Phù Tu, *sắp ra mắt*, 3000 vàng).
- **Luyện Công Trường** (nút *XEM TRƯỚC* trên thẻ nhân vật): chọn từng công pháp (hoặc toàn bộ) ở cấp 1–6 để xem chiêu thức thật đánh vào tượng đá, kèm mô tả từng cấp; chọn 1 trong 9 cảnh giới để xem aura + ngoại hình.
- **Bản đồ ngẫu nhiên mỗi ván** (seed mới mỗi lần chơi): 4 vùng đất — Thanh Lâm (rừng trúc / anh đào / phong đỏ / bãi hoa), Sa Mạc (cát, cọ, xương thú, ốc đảo), Thạch Sơn (tảng đá lớn, rừng thông, cây khô), Tuyết Sơn (thông phủ tuyết, hồ băng đi qua được). Sông suối uốn lượn và hồ nước chặn đường người chơi lẫn quái đi bộ (có chỗ cạn để lội qua; quái bay vẫn bay qua). Chỗ xuất phát luôn là Thanh Lâm. Sang vùng mới sẽ hiện tên vùng.
- **Viền đỏ khi sắp hết máu**: dưới 35% máu rìa màn hình ửng đỏ, càng ít máu càng đậm và lan sâu; dưới 20% đập theo nhịp tim (nhanh dần).
- **9 cảnh giới**: Luyện Khí → Trúc Cơ → Kết Đan → Nguyên Anh → Hoá Thần → Luyện Hư → Hợp Thể → Đại Thừa → Độ Kiếp.
  - Mỗi cảnh giới có 5 tầng: Sơ Kỳ, Trung Kỳ, Hậu Kỳ, Đỉnh Phong, Đại Viên Mãn.
  - **Bình cảnh**: tầng Đại Viên Mãn cần gấp 1.8 lần tu vi để đột phá.
  - Khi đột phá: hồi đầy máu, tăng chỉ số, có sóng linh lực, thiên lôi giáng xuống (từ Kết Đan), và **aura mới**.
  - Aura tích luỹ dần: quầng sáng → vòng trận → kim đan bay quanh → nguyên anh sau vai → linh hoả → bát quái trận → vòng trận kép → hào quang sau đầu → lôi điện quấn thân.
  - Ngoại hình Kiếm Tu đổi theo cảnh giới: y phục đổi màu (lục → hoàng → tử → xích → lam → hồng → bạch y tóc bạc → kim bạch y tóc trắng), viền linh quang màu cảnh giới từ Trúc Cơ, lơ lửng từ Nguyên Anh, quạt kiếm sau lưng từ Hoá Thần (2 → 6 thanh). Bộ màu sinh trong `tools/build_atlas.py` (`REALM_PAL`).
- **Kiếm Tu**: luôn có Phi Kiếm (đánh thường). Vào ván **chọn 1 trong 2 chiêu khởi đầu** (ngẫu nhiên từ Kiếm Khí Trảm, Hộ Thể Kiếm Trận, Vạn Kiếm Quy Tông, Thiên Lôi Kiếm Quyết, Kiếm Vực). Lên cấp thì **chọn 1 trong 3**:
  - Chủ động: tối đa 4 chiêu chủ động (không tính Phi Kiếm), mỗi chiêu 6 cấp. Khi đã đủ 4, chiêu mới hiện thẻ **ĐỔI CHIÊU**: chọn chiêu nào trong 4 cái đang có sẽ bị thay.
  - Bị động: Phân Kiếm Thuật, Kim Cang Bất Hoại Thể, Truy Phong Bộ, Kiếm Ý Thông Huyền, Ngộ Tính, Thanh Mộc Quyết, Thần Thức, Tĩnh Tâm Quyết, Pháp Tướng Thiên Địa, Thiên Nhãn (tối đa 6).
- **Yêu thú**: Yêu Lang, Huyết Bức, Cương Thi, Âm Hồn (bắn xa), Thạch Yêu, Huyết Xà. Ngoài ra có tinh anh (mỗi 50 giây), **Thú Triều** (mỗi 2 phút), **Thiên Cẩu Yêu Vương** (phút 5, rồi mỗi 3 phút), và **Thiên Kiếp** từ phút 20 (quái cuồng bạo, ván nào cũng có hồi kết).
- **Vật phẩm rơi**: linh thạch (tu vi), đồng xu vàng, Hồi Nguyên Đan, Thu Linh Phù (hút toàn bộ linh thạch).
- **Hết máu thì thua**. Vàng được tính theo vàng nhặt + thời gian + số yêu diệt + cảnh giới + Yêu Vương đã trảm, rồi lưu lại để mở nhân vật mới.

## Cấu trúc code

```
assets/scripts/
  GameRoot.ts          script duy nhất gắn vào Canvas, điều hướng giữa các màn
  core/UI.ts           tạo node, label, nút bấm, màu sắc
  core/Save.ts         lưu vàng, nhân vật đã mở, kỷ lục (localStorage)
  core/SpatialGrid.ts  lưới va chạm nhanh cho hàng trăm quái
  data/Balance.ts      ★ toàn bộ thông số độ khó (chỉnh ở đây)
  data/Realms.ts       cảnh giới, màu aura, công thức tu vi
  data/Characters.ts   nhân vật và chỉ số
  data/Enemies.ts      các loại yêu thú
  game/Game.ts         vòng lặp gameplay, HUD, chọn công pháp, kết thúc ván
  game/Skills.ts       kỹ năng chủ động / bị động
  game/Aura.ts         hiệu ứng aura theo cảnh giới
  game/Sprites.ts      nạp atlas pixel art (lọc NEAREST giữ nét pixel)
  game/Art.ts          hình vẽ bằng code — chỉ dùng dự phòng khi atlas lỗi
  data/AtlasData.ts    vị trí từng sprite trong atlas (tự sinh)
  game/Fx.ts           hạt, sóng xung kích, tia sét, kiếm khí, hiệu ứng sprite
  game/Ambient.ts      viền tối màn hình + viền đỏ khi máu thấp (LOW_HP_START / LOW_HP_PULSE)
  game/Obstacles.ts    vật cản (cây, đá, tượng...) và va chạm trượt men theo
  game/World.ts        sinh bản đồ theo seed: biome, sông hồ (ghép bờ tự động), cây cối, di tích
  game/Avatar.ts       hình nhân vật + ngoại hình theo cảnh giới (dùng chung trận đấu & xem trước)
  ui/PreviewScreen.ts  Luyện Công Trường (xem trước kỹ năng, aura cảnh giới)
  core/Audio.ts        nhạc nền + hiệu ứng âm thanh (âm lượng từng tiếng chỉnh ở đầu file)
  ui/SelectScreen.ts   màn chọn nhân vật
```

## Cân bằng

Thông số trong `data/Balance.ts` đã được dò bằng mô phỏng hàng trăm ván với bot tự chơi (bot né quái, nhặt đồ, chọn skill):

- Chế độ bất tử: Độ Kiếp đến vào khoảng phút 16–20. Mỗi lần chỉ đột phá 1 cảnh giới.
- Bot thường: sống trung bình 6–8 phút. Build tốt trụ tới Thiên Kiếp (phút 20–27).
- Vàng: ván ngắn khoảng 350–550, ván dài tới Độ Kiếp khoảng 1.700–2.000.

## Đồ hoạ

Pixel art phong cách Á Đông lấy từ **Ninja Adventure Asset Pack** của pixel-boy & AAA (giấy phép **CC0**,
https://pixel-boy.itch.io/ninja-adventure-asset-pack), gộp vào `assets/resources/sprites/atlas.png` (1024×512, 290 khung).
- Nhân vật và yêu thú có hoạt ảnh bước đi 4 hướng; Thiên Cẩu Yêu Vương có dải hoạt ảnh 10 khung.
- Bản đồ vô tận sinh theo toạ độ: bãi cỏ hoa, rừng trúc / anh đào / cây xanh mọc thành cụm, và di tích (sơn môn có cổng torii + tượng canh, phế tích cổng đá, Phật đài) khoảng mỗi 1.100 bước.
- Viền tối mờ quanh màn hình.
- **Vật cản**: gốc cây, gốc trúc, tảng đá, tượng, cột, chân cổng chặn đường (đi vào thì trượt men theo). Cổng torii / cổng đá đi xuyên qua giữa được. Tán cây và phần trên tượng che nhân vật khi đi ra phía sau (tự mờ đi để vẫn thấy người). Quái bay (Huyết Bức, Âm Hồn, Thiên Cẩu) bay qua; đạn và chiêu thức không bị chặn. Vùng va chạm từng loại chỉnh trong `game/Obstacles.ts`.
- Hiệu ứng chém, sét, khói, pháp trận, tia sáng.
- Linh thạch được tự vẽ; aura cảnh giới vẫn vẽ bằng code.
Font chữ: **VT323** (SIL OFL 1.1), font pixel có đủ dấu tiếng Việt, nằm ở `assets/resources/fonts/`. Xem `assets/resources/sprites/CREDITS.md`.

## Âm thanh

Nhạc và tiếng lấy từ **Ninja Adventure Asset Pack** (CC0), nằm ở `assets/resources/audio/`:
- Nhạc nền: `menu` (Temple), `battle` (Mystical), `boss` (Fight — khi Yêu Vương xuất hiện), `tribulation` (Tension — Thiên Kiếp).
  Muốn đổi bài: chép file `.ogg` khác đè lên cùng tên.
- 25 hiệu ứng: phi kiếm, kiếm khí, thiên lôi, trúng đòn, yêu thú chết, nhặt linh thạch/vàng/đan, lên cấp, đột phá, Yêu Vương, Thú Triều, Thiên Kiếp, thua...
  Âm lượng đã được cân theo độ to thực của từng file; tiếng lặp nhiều (trúng đòn, nhặt đồ) bị giới hạn tần suất cho đỡ ồn.

## Lộ trình tiếp theo

1. Hoàn thiện nhân vật 2 (Phù Tu) cùng bộ skill riêng, rồi mở bán bằng vàng.
2. (Tuỳ chọn) Nâng cấp vĩnh viễn bằng vàng, thêm map, thêm boss.
