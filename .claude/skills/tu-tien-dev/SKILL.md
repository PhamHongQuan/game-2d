---
name: tu-tien-dev
description: Quy ước và bản đồ code của game "Tu Tiên: Vạn Yêu Sinh Tồn", game 2D survivors chủ đề tu tiên làm bằng Cocos Creator 3.8 và TypeScript, toàn bộ UI dựng bằng code. Dùng bất cứ khi nào làm việc trong repo này, kể cả khi người dùng không nêu tên project: thêm hay sửa chiêu thức/công pháp, yêu thú, Yêu Vương, cảnh giới và aura, HUD, màn chọn nhân vật, Luyện Công Trường, sprite atlas pixel, lưu game, cân bằng độ khó, hoặc chỉnh layout mobile. Kích hoạt khi nghe những câu như "thêm boss", "chỉnh độ khó", "chiêu này yếu quá", "màn hình điện thoại bị lệch".
---

# Tu Tiên: Vạn Yêu Sinh Tồn — dev skill

Game survivors 2D, Cocos Creator 3.8, TypeScript. Một scene, một script gắn vào Canvas (`GameRoot.ts`), mọi màn hình khác dựng bằng `new Node()` trong code.

## 0. Chạy kiểm tra trước khi sửa

```bash
python3 .claude/skills/tu-tien-dev/scripts/check_project.py
```

Project **không có `tsc`, không có test, không có `node_modules`** — nếu không chạy script này thì mọi lỗi cú pháp chỉ lộ ra khi mở Cocos Editor. Script kiểm tra: ngoặc lệch sau khi sửa, id chiêu/quái trùng, `startSkills` và `chars` trỏ sai, sprite không có trong atlas, Yêu Vương thiếu bộ chiêu, `BOSS_SKILLS` thiếu `case` trong `Game.ts`, `AtlasData.ts` lệch kích thước so với `atlas.png`, và chữ UI còn ngoặc đơn.

Lấy baseline trước khi sửa, chạy lại sau khi sửa. Mã thoát 1 = có lỗi thật, phải xử lý. Cảnh báo ngoặc đơn có thể là lỗi cũ có sẵn — đừng "sửa" chúng nếu người dùng không yêu cầu.

Giới hạn: script bắt lỗi cấu trúc, **không** bắt lỗi kiểu TypeScript, sai số logic, hay layout lệch. Những thứ đó phải xem bằng Cocos Preview.

## 1. Bốn bất biến của project

**Chữ hiển thị không dùng ngoặc đơn.** Không viết `Hồi máu (10%)` mà viết `Hồi máu 10%`. Ngoặc trong code thì bình thường. Lý do: font pixel VT323 ở cỡ nhỏ làm ngoặc dính vào chữ Việt có dấu, nhìn bẩn.

**Nhánh portrait không được đụng layout PC.** Mọi chỉnh cho màn hình dọc nằm trong `if (P)` hoặc ternary `P ? mobile : pc`. Nhánh landscape phải giữ **từng pixel** như cũ. Cách an toàn nhất là chép giá trị cũ sang vế `:`, không "dọn dẹp" nhân tiện.

**Không thêm dependency.** Chỉ `cc` built-in. Không npm, không thư viện animation, không thư viện state. Tween có sẵn trong `cc`.

**Không tạo file mới nếu file có sẵn chứa được.** `Game.ts` đã 4.300 dòng nhưng kiến trúc là cố ý: một class game, mọi logic ván nằm đó. Thêm file mới làm khó điều hướng hơn là giúp.

## 2. Sửa gì ở đâu

| Việc | File |
|---|---|
| Số cân bằng, nhịp sinh quái, boss timer, giá vàng | `data/Balance.ts` — chỉ số, không logic |
| Định nghĩa quái thường | `data/Enemies.ts` (`ENEMIES`) |
| Yêu Vương theo cảnh giới | `data/Enemies.ts` (`REALM_BOSSES`), `BOSS_SKILLS`, `BOSS_SKILL_NAME` |
| Chiêu chủ động dạng class, chiêu bị động `apply` | `game/Skills.ts` |
| Cảnh giới, màu aura, công thức tu vi | `data/Realms.ts` |
| Nhân vật, chỉ số gốc, chiêu khởi đầu | `data/Characters.ts` |
| Vòng lặp ván, HUD, thẻ lên cấp, thua/thắng | `game/Game.ts` |
| Aura và ngoại hình theo cảnh giới | `game/Aura.ts`, `game/Avatar.ts` |
| Vị trí sprite trong atlas | `data/AtlasData.ts` — **tự sinh, không sửa tay** |
| Nạp atlas, cắt sheet Yêu Vương | `game/Sprites.ts` |
| Thẻ menu, chọn nhân vật, Luyện Công Trường | `ui/SelectScreen.ts`, `ui/PreviewScreen.ts` |
| Lưu vàng, mở khoá, ván đang chơi dở | `core/Save.ts` |
| Factory UI | `core/UI.ts` |

## 3. `Game.ts` là một class khổng lồ

Hầu như không có method nhỏ: constructor dựng toàn bộ node, `update` chứa logic từng hệ, phần còn lại là các `private ten()` cục bộ. Vì vậy khi sửa phải **định vị bằng neo**, đừng đọc cả file.

Neo tương đối, số dòng sẽ trôi sau mỗi lần sửa:

| Khoảng dòng | Nội dung |
|---|---|
| ~130–420 | field của class, `portrait`, `zoom`, constructor |
| ~430–560 | màn mở đầu, chọn chiêu khởi đầu, `update` chính, state machine |
| ~830–960 | sinh quái, `spawnEnemy`, chọn Yêu Vương |
| ~960–1300 | AI Yêu Vương, `switch` từng chiêu boss |
| ~1600–1900 | collision, nhận sát thương, chết, kinh nghiệm |
| ~2100–2400 | Tuyệt Kỹ, phần thưởng |
| ~3150–3450 | dựng HUD, thanh kỹ năng, thanh tu vi |
| ~3500–3800 | thẻ lên cấp, `rollChoices`, `choiceFromKey`, đổi chiêu |
| ~3800–4120 | bảng tạm dừng, kết thúc ván, lưu ván |

`update` nhận `dt` từ `GameRoot.update`. Không có fixed timestep — đừng giả định nhịp cố định khi thêm logic tích luỹ.

## 4. Công thức

- Thêm/sửa chiêu chủ động, bị động → `references/add-skill.md`
- Thêm quái, thêm Yêu Vương, thêm chiêu boss, pipeline hình pixel → `references/add-enemy-boss.md`
- Dựng UI mới, chỉnh layout dọc, factory node/label/nút → `references/ui-portrait.md`

## 5. Cạm bẫy đã biết

- `MAX_ACTIVE = 5` trong `Game.ts` nhưng README và `CLAUDE.md` ghi 4. **Tin code**, đừng tin tài liệu.
- `desc` của `SkillDef` phải có đúng `maxLevel` phần tử. `desc[0]` là mô tả khi học mới, `desc[i]` là cái cộng thêm ở cấp `i+1`. Thiếu phần tử thì thẻ lên cấp hiện rỗng, không lỗi.
- `AtlasData.ts` do `tools/build_art.py` sinh. Sửa tay sẽ mất ở lần build sau.
- Sprite thiếu trong atlas không crash: `Sprites.has()` trả false và code rơi về hình vẽ bằng `game/Art.ts`. Nghĩa là "chạy được" chưa chắc "hiện đúng hình".
- `Save.data` được merge với `defaults()`, nên thêm field vào `SaveData` phải thêm cả giá trị mặc định, nếu không save cũ sẽ có `undefined`.
- Ván đang chơi dở dùng `RUN_KEY` riêng với version `v: 1`. Đổi cấu trúc run-save thì phải tăng version, nếu không người chơi cũ nạp vào sẽ vỡ.
- Mọi node UI phải `layer = UI_2D`; dùng `mkNode`/`mkGfx` từ `core/UI.ts` thay vì `new Node()` trần.
- Nhãn nhiều dòng: đo bằng `labelHeight()` sau khi set chữ, không dùng chiều cao ước lượng, vì khung hình đầu tiên Label chưa layout xong.
