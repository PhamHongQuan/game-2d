# Tu Tiên: Vạn Yêu Sinh Tồn — Agent Guide

Game 2D survivors chủ đề tu tiên, **Cocos Creator 3.8 (TypeScript)**.
Toàn bộ UI dựng bằng code, project chỉ có **1 scene + 1 script gốc** (`GameRoot.ts` gắn Canvas).

## Cấu trúc

```
assets/scripts/
  GameRoot.ts           điều hướng màn hình (menu → game → kết quả)
  core/UI.ts            factory cho node, label, nút, màu
  core/Save.ts          localStorage: vàng, nhân vật, kỷ lục
  core/SpatialGrid.ts   lưới va chạm cho quái
  core/Audio.ts         âm thanh
  data/Balance.ts       ★ toàn bộ thông số cân bằng
  data/Realms.ts        9 cảnh giới × 5 tầng, aura, ngoại hình
  data/Enemies.ts       định nghĩa quái, Yêu Vương, chiêu boss
  data/Characters.ts    danh sách nhân vật chọn được
  data/AtlasData.ts     dữ liệu atlas sinh tự động, KHÔNG đọc
  game/Types.ts         Enemy, Projectile, PlayerStats, GameApi
  game/Game.ts          lõi ván chơi: field, constructor, update, player, spawn quái,
                        di chuyển quái, damage, đạn, vật phẩm, input, pause, kết thúc
  game/GameShared.ts    hằng số + kiểu dùng chung của Game*.ts
  game/GameBoss.ts      Yêu Vương, Tâm Ma, Thiên Kiếp, đấu trường, cốt truyện, Thú Triều
  game/GameDeath.ts     quái chết, cảnh Tâm Ma tan biến, thanh máu boss
  game/GameWorld.ts     camera, nền đất, cây cối, trang trí
  game/GameHud.ts       HUD, thanh kỹ năng, hồi chiêu, joystick
  game/GameCards.ts     thẻ công pháp lên cấp, đổi chiêu
  game/GameSave.ts      lưu / tải ván
  game/Skills.ts        ★ bảng SKILLS: tên, mô tả, số cấp, chiêu thuộc nhân vật nào
  game/SkillBase.ts     class Skill gốc, SkillDef, icon chiêu, hàm chọn mục tiêu dùng chung
  game/SkillsKiem.ts    logic chiêu Kiếm Tu
  game/SkillsPhu.ts     logic chiêu Phù Tu
  game/SkillsMa.ts      logic chiêu Ma Tu
  game/characters/      Character.ts gốc + KiemTu / PhuTu / MaTu; mỗi lớp tự khai báo Tuyệt Kỹ, cả `ultPreview`.
                        Nhân vật chỉ dùng `CharHost`, không dùng thẳng Game, để Luyện Công Trường chạy chung code
  game/Breakthrough.ts  hiệu ứng đột phá cảnh giới
  game/Aura.ts Avatar.ts Fx.ts Sprites.ts Art.ts   hình ảnh, aura, hiệu ứng
  game/World.ts Obstacles.ts Ambient.ts            sinh bản đồ, vật cản, môi trường
  ui/PreviewScreen.ts   Luyện Công Trường: xem trước chiêu, cảnh giới
  ui/PreviewUlt.ts      PreviewHost: sân tập đóng vai Game để chạy Tuyệt Kỹ thật của nhân vật
  ui/                   SelectScreen, CodexScreen, DexScreen, LoadingScreen
art/                    spritesheet nguồn & atlas
  actors/               sheet nhân vật/quái 4 hướng × 4 bước
  aura/                 aura cảnh giới + hình đột phá
  boss/                 Yêu Vương sheet (nạp runtime)
  single/               hình đơn: icon, fx, proj, tư thế nhân vật
  strips/               dải hoạt ảnh ngang
  src/                  ảnh gốc AI / reference, không dùng trong build
tools/                  build_art.py, generate scripts
```

## Quy tắc bắt buộc

### UI text — không dùng ngoặc ()
Mọi chuỗi hiển thị trong game (label, mô tả, tag) **không được có chú thích trong ngoặc `(...)`**.
Viết gọn thành câu/cụm bình thường. Ngoặc trong code logic thì không ảnh hưởng.

### Mobile vs PC — tách nhánh portrait
Mọi chỉnh UI cho điện thoại (màn hình dọc) phải nằm trong nhánh `this.portrait` / `h > w`.
Layout PC web (ngang) giữ nguyên từng pixel — tuyệt đối không ảnh hưởng.
Dùng ternary `P ? mobileValue : pcValue` hoặc `if (P) { ... }`, giữ nhánh landscape = giá trị cũ.

### Đọc code tiết kiệm
- Không Read nguyên file > 500 dòng (`Game.ts`, `PreviewScreen.ts`, `KiemTu.ts`…). Dùng `grep -n` tìm hàm rồi Read theo `offset`/`limit`.
- Tra bản đồ ở mục Cấu trúc trước khi tìm kiếm rộng.

### Class lớn tách nhiều file
Class `Game` chia ra `game/Game*.ts`. Mỗi file export một object method nhận `this: Game`,
khai báo kiểu qua `declare module './Game' { interface Game {...} }`, rồi gộp vào prototype ở cuối file gốc.
Thêm method vào nhóm nào thì thêm cả chữ ký vào `interface` của file đó. Field của class để public, không dùng `private`.
File nhóm không import giá trị từ file gốc, chỉ `import type`, để tránh vòng import.

### Code style
- TypeScript, không dùng `any` trừ khi bắt buộc bởi Cocos API.
- Không tạo file mới nếu có thể thêm vào file có sẵn, trừ khi file đã quá ~1500 dòng thì tách theo nhóm chức năng.
- Kiểm tra kiểu: `node "/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents/Resources/resources/3d/engine/node_modules/typescript/lib/tsc.js" -p tsconfig.json --noEmit 2>&1 | grep "^assets"`
- Không thêm dependency — project chỉ dùng Cocos Creator built-in.
- Comment tối thiểu, chỉ khi WHY không rõ ràng.

## Engine: Cocos Creator 3.8

- Node tree dựng runtime bằng `new Node()` + `addComponent()`.
- UI dùng `UITransform`, `Label`, `Sprite`, `Button`, `Layout`, `ScrollView`.
- Coordinate: UI dùng anchor + position relative to parent.
- Tween: `import { tween } from 'cc'` — không cần thư viện animation ngoài.
- Input: `input.on(Input.EventType.TOUCH_START, ...)` hoặc `Button` component.
- Scheduling: `this.schedule()`, `this.scheduleOnce()`, hoặc `tween().delay()`.

## Skills đã cài

- **open-game-skills** (`.claude/skills/`) — game development patterns, sprite pipeline, gameplay systems
- **cocos-creator** (`.agents/skills/`) — Cocos Creator API reference, best practices, troubleshooting

## Gameplay context

- 9 cảnh giới (Luyện Khí → Độ Kiếp), mỗi cảnh giới 5 tầng
- Kiếm Tu có Phi Kiếm (mặc định) + tối đa 4 chiêu chủ động + 6 bị động
- Bản đồ 4 vùng ngẫu nhiên, có sông hồ chắn đường
- Yêu thú, tinh anh, Thú Triều, Yêu Vương boss, Thiên Kiếp endgame
- Đột phá cảnh giới: hồi máu, tăng stat, hiệu ứng sóng linh lực + thiên lôi + aura mới
