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
  data/Balance.ts       ★ toàn bộ thông số cân bằng
  data/Realms.ts        9 cảnh giới × 5 tầng, aura, ngoại hình
  game/                 logic ván chơi (Player, Enemy, Weapon, Map…)
  ui/                   các màn hình UI (CharSelect, PauseMenu, LuyenCongTruong…)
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

### Code style
- TypeScript, không dùng `any` trừ khi bắt buộc bởi Cocos API.
- Không tạo file mới nếu có thể thêm vào file có sẵn.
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
