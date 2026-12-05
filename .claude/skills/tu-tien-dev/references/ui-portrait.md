# Dựng UI bằng code và tách nhánh portrait

Không có prefab, không `Layout`, không `ScrollView`. Mọi thứ là node cộng `Graphics`/`Label`/`Sprite`, toạ độ tính tay, gốc toạ độ ở giữa node cha.

## Bộ factory trong `core/UI.ts`

| Hàm | Trả về | Ghi chú |
|---|---|---|
| `mkNode(name, parent, x, y, w, h)` | `Node` | đã gắn `UITransform`, gán `layer = UI_2D`. **Luôn dùng cái này**, đừng `new Node()` |
| `mkGfx(name, parent, x, y)` | `Graphics` | node rỗng kèm `Graphics` để vẽ |
| `mkLabel(parent, text, size, color, x, y, opts)` | `Label` | `opts`: `anchorX`, `anchorY`, `width`, `bold`, `outline`, `align` |
| `mkButton(parent, text, x, y, w, h, bgHex, onClick, fontSize?, enabled?)` | `Node` | tự xử lý touch lẫn mouse, tự bấm âm thanh, tôn trọng `dragGuard` |
| `panel(g, x, y, w, h, r, fill, stroke?, lw?)` | — | khung bo góc, vẽ vào `Graphics` |
| `hex('#rrggbb', a?)`, `rgba(r,g,b,a)`, `lighten(c, f)` | `Color` | |
| `labelHeight(l)` | `number` | gọi `updateRenderData(true)` rồi trả chiều cao thật |
| `arcPath(g, ...)` | — | cung tròn dạng polyline, tránh phụ thuộc chiều quay `arc` |
| `fmtTime(sec)` | `string` | `mm:ss` |
| `setUiPortrait(p)` | — | đặt giãn dòng: dọc 1.3, ngang 1.05 |

Chữ dùng font pixel **VT323**, `PIXEL_FONT_SCALE = 1.3` vì VT323 hiển thị nhỏ hơn font thường cùng cỡ. Luôn truyền cỡ chữ **gốc**, để `applyFontSize` tự nhân. Đừng tự nhân 1.3.

Font pixel không dùng đậm giả: `opts.bold` chỉ có tác dụng khi rơi về font hệ thống.

## Phát hiện màn hình dọc

`GameRoot.start()` tính `window.innerHeight > window.innerWidth`, gọi `view.setDesignResolutionSize` với kích thước thật, rồi `setUiPortrait(...)`. Từ đó:

- `Game` và `SelectScreen` lưu `private portrait: boolean`.
- Các màn khác tự tính tại chỗ: `const P = h > w;` ở đầu hàm dựng.

Vì độ phân giải logic bằng màn hình thật, `w`/`h` trong portrait là chiều rộng/cao thật của điện thoại — **đừng giả định 1280×720** trong nhánh dọc.

## Cách tách nhánh

Viết `const P = h > w;` một lần ở đầu hàm, rồi ternary. Vế `:` **luôn là giá trị cũ**, chép nguyên văn:

```ts
const P = h > w;
const cols = P ? 2 : 3;                          // lưới 2 cột thay vì 3
const pw = P ? Math.min(520, w - 24) : 640;
mkLabel(ov, 'CHẾ ĐỘ DEV', P ? 20 : 26, ...);      // chữ nhỏ hơn trên dọc
mkButton(ov, r.name, bx, by, bw, 46, '#2a3448', cb, P ? 16 : 18);
```

Khi bố cục khác hẳn nhau (không chỉ khác số), tách khối `if (P) { ... } else { ... }` và để nhánh `else` y nguyên code cũ:

```ts
if (!this.portrait) {
    // màn ngang: một hàng, chủ động bên trái, bị động bên phải
    ...
} else {
    // màn dọc: mỗi nhóm một khối nhiều hàng, bị động ở dưới
    ...
}
```

Ví dụ thật nên đọc theo thứ tự: `Game.ts:3310–3400` (thanh kỹ năng + thanh tu vi), `Game.ts:3158–3175` (cụm HUD góc trái), `Game.ts:2107`, `ui/SelectScreen.ts:317` và `:374`, `ui/PreviewScreen.ts:139–150`.

## Những gì phải co lại trong portrait

Kinh nghiệm từ code hiện có, áp cho màn mới:

- **Cỡ chữ** giảm khoảng 25–30% (`22` → `16`, `32` → `22`).
- **Bề rộng panel** theo `w`, không hằng số: `Math.min(520, w - 24)`.
- **Cột** giảm: 3 cột → 2 cột, 4 thẻ ngang → danh sách dọc.
- **Sân chơi** lùi camera: `PreviewScreen` đặt `this.zm = 0.58`, `perPage = 4` cho dọc, để thấy hết tượng đá và tầm chiêu.
- **Ô kỹ năng** co theo số ô: `Math.min(48, Math.floor((w - 124 + 6) / Math.max(activeSlots, passiveSlots)) - 6)`.
- **Thanh tu vi** mỏng hơn (8 thay vì 16) để bớt khoảng đen trên đầu.

## Nhãn nhiều dòng

Chỉ khi truyền `width` thì Label mới xuống dòng, và phải kèm `align`. Trong portrait chữ dài dễ tràn, nên đặt bề rộng theo panel:

```ts
mkLabel(ov, 'Nhân vật: ' + name, P ? 13 : 15, rgba(200, 210, 230), 0, y,
    { width: pw - 32, align: 'center' });
```

Cần biết chiều cao sau khi wrap để đặt phần tử kế tiếp thì dùng `labelHeight(l)`, đừng đoán. Khung hình đầu tiên Label chưa tính layout, `labelHeight` ép tính lại.

`anchorY: 1` giữ mép trên cố định — chữ xuống dòng sẽ mọc xuống dưới thay vì lan cả lên trên. Dùng cho tiêu đề và khối mô tả.

## Checklist trước khi báo xong

1. Nhánh landscape không đổi: soát lại mọi dòng trong `:` và trong `else`, không "dọn dẹp" nhân tiện.
2. Chữ không có ngoặc đơn chú thích.
3. Điện thoại hẹp nhất bạn test được: chữ không tràn, nút không chồng, thanh kỹ năng không đè nút tạm dừng.
4. Nút vẫn bấm được bằng ngón tay: cạnh ngắn nhất ≥ 44px, hoặc chấp nhận được vì đã có vùng đệm.
5. Nếu có cuộn kéo, `dragGuard.active` phải được bật trong lúc kéo để thả tay không kích hoạt nút.
6. Chạy `python3 .claude/skills/tu-tien-dev/scripts/check_project.py`.
