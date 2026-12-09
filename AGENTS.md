# Tu Tiên: Vạn Yêu Sinh Tồn — Agent Guide

File này dùng chung cho mọi agent: Claude Code, OpenCode, Codex… `CLAUDE.md` chỉ import file này.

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
- Không thêm dependency — project chỉ dùng Cocos Creator built-in.
- Comment tối thiểu, chỉ khi WHY không rõ ràng.

## Quy trình làm một yêu cầu

1. Tra bản đồ ở mục Cấu trúc để biết file nào cần đụng. Không đọc lan sang file khác nếu chưa cần.
2. `grep -n "tênHàm" file` rồi chỉ đọc đoạn quanh dòng đó.
3. Sửa ít nhất có thể, giữ nguyên style xung quanh. Không đổi tên, không dọn code ngoài phạm vi yêu cầu.
4. Chạy `sh tools/check.sh`. Phải in `OK` mới coi là xong; có lỗi thì sửa rồi chạy lại.
5. Báo lại: đã sửa file nào, vì sao, và điều gì chưa kiểm tra được vì phải chạy trong Cocos.

Không được: tạo `package.json` dependency, chạy `npm install`, sửa `library/`, `temp/`, `*.meta`, `assets/*.scene`.

## Công thức thường gặp

### Thêm chiêu chủ động
1. Viết class trong `game/SkillsKiem.ts`, `SkillsPhu.ts` hoặc `SkillsMa.ts`, theo mẫu:
   ```ts
   export class TenChieu extends Skill {
       update(dt: number, g: GameApi) {
           this.timer -= dt;
           if (this.timer > 0) return;
           const t = g.nearestEnemy(g.px, g.py, 520);
           if (!t) { this.timer = 0.15; return; }        // chưa có mục tiêu: thử lại sớm
           this.timer = this.cd = 3.0 * g.stats.cdMult;  // hồi chiêu, nhân cdMult
           for (const e of g.enemiesInRadius(t.x, t.y, 80 * g.stats.areaMult)) g.damageEnemy(e, 20 + 8 * (this.level - 1));
           g.fx.ring(t.x, t.y, 10, 80, new Color(255, 200, 120, 255), 0.4, 4);
           Audio.play('impact');
       }
   }
   ```
   Chỉ gọi những gì có trong `GameApi` ở `game/Types.ts`. Hằng số hiệu ứng lấy từ `SkillBase.ts` hoặc `Fx.ts`.
2. Import class đó vào `game/Skills.ts` và thêm một mục vào mảng `SKILLS`:
   `id`, `name`, `short` 2 chữ, `kind: 'active'`, `maxLevel: 6`, `color`, `chars: KT | PT | MT`,
   `desc` gồm 6 câu: câu 0 mô tả khi học, câu i là cấp i+1 được thêm gì; `make: (d) => new TenChieu(d)`.
3. Mô tả không dùng ngoặc `()`.

### Thêm chiêu bị động
Chỉ thêm mục vào `SKILLS` với `kind: 'passive'` và `apply: (s, lv) => { s.crit += 0.05 * lv; }`. Các field của `s` xem `PlayerStats` trong `game/Types.ts`.

### Thêm nhân vật
1. `game/characters/TenNhanVat.ts`: lớp con của `Character`, copy khung từ `PhuTu.ts`. Nhân vật chỉ dùng `this.g` kiểu `CharHost`, không import `Game`.
2. Thêm lớp vào `CLASSES` trong `data/Characters.ts`.
3. Chiêu riêng: file `game/SkillsTen.ts` + mục trong `SKILLS` với `chars` là id nhân vật.
4. Tuyệt Kỹ: bật `hasUlt`, cài `beginUlt`/`updateUlt`/`stopUlt`, khai báo `ultPreview`, `setPreviewTier`.
5. Aura riêng: thêm kiểu vào `AuraStyle` và `auraStyleOf` trong `data/Realms.ts`, và trong `Avatar.ts`.
6. Sprite nhân vật trong atlas tên `char_<id>`; chưa có thì `Avatar.create` trả null và game tự vẽ bằng `Art.cultivator`.

### Thêm method vào Game
Chọn file `game/Game*.ts` đúng nhóm, thêm method `ten(this: Game, ...): KieuTraVe { }` vào object export,
và thêm chữ ký `ten(...): KieuTraVe;` vào `interface Game` trong `declare module` đầu file đó. Bắt buộc ghi kiểu trả về.
Nếu nhân vật cần gọi method đó: thêm vào `CharHost` trong `characters/Character.ts`, và vào `ui/PreviewUlt.ts`.

### Chỉnh cân bằng
Số liệu chung ở `data/Balance.ts`, quái ở `data/Enemies.ts`, chiêu nằm thẳng trong class chiêu.

## Engine: Cocos Creator 3.8

- Node tree dựng runtime bằng `new Node()` + `addComponent()`.
- UI dùng `UITransform`, `Label`, `Sprite`, `Button`, `Layout`, `ScrollView`.
- Coordinate: UI dùng anchor + position relative to parent.
- Tween: `import { tween } from 'cc'` — không cần thư viện animation ngoài.
- Input: `input.on(Input.EventType.TOUCH_START, ...)` hoặc `Button` component.
- Hẹn giờ: `Game`, `PreviewScreen`, nhân vật, chiêu **không phải Component**, nên KHÔNG có `this.schedule()` / `this.scheduleOnce()`.
  Trong Game dùng `this.after(fn, giây)`; nơi khác dùng `tween(node).delay(t).call(fn).start()` hoặc đếm giờ trong `update`.

## Skills đã cài

- **open-game-skills** (`.claude/skills/`) — game development patterns, sprite pipeline, gameplay systems
- **cocos-creator** (`.agents/skills/`) — Cocos Creator API reference, best practices, troubleshooting

## Gameplay context

- 9 cảnh giới (Luyện Khí → Độ Kiếp), mỗi cảnh giới 5 tầng
- Mỗi nhân vật có đánh thường + tối đa 5 chiêu chủ động + 6 bị động, và một Tuyệt Kỹ
- Bản đồ 4 vùng ngẫu nhiên, có sông hồ chắn đường
- Yêu thú, tinh anh, Thú Triều, Yêu Vương boss, Thiên Kiếp endgame
- Đột phá cảnh giới: hồi máu, tăng stat, hiệu ứng sóng linh lực + thiên lôi + aura mới
