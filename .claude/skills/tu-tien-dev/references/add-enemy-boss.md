# Thêm quái thường, Yêu Vương và hình pixel

## Quái thường

Khai báo trong `assets/scripts/data/Enemies.ts`, mảng `ENEMIES`.

```ts
{
    id: 'thu_moi', name: 'Tên Yêu Thú',
    desc: 'Một hai câu mô tả cho Đồ Giám. Viết như kể chuyện, không ngoặc đơn.',
    shape: 'wolf',                 // kiểu vẽ dự phòng trong Art.enemy
    hp: 30, speed: 100, dmg: 10, radius: 16, xp: 3,
    c1: '#7d8794', c2: '#4a515c',  // màu chính/phụ khi vẽ bằng code hoặc nhuộm
    minTime: 90,                   // giây bắt đầu xuất hiện
    maxTime: 480,                  // bỏ trống = xuất hiện tới hết ván
    weight: 4,                     // trọng số khi bốc ngẫu nhiên trong pool
    sprite: 'mon_lang', size: 64,  // tên khung trong atlas
    ranged: false, flying: false,  // ranged = bắn xa; flying = bay qua cây/đá/sông
},
```

Cách `Game.pickDef` chọn quái: lọc `currentPool()` theo `time >= minTime && (maxTime === undefined || time < maxTime)`, rồi bốc theo `weight`. Nên `weight` là tương quan trong **cùng khung thời gian**, không phải tỉ lệ tuyệt đối.

Quy ước nội dung đang dùng: mỗi loài có một "cửa sổ" thời gian riêng, loài sau thay loài trước (`lang` tắt ở 420 giây thì `lang2` mở từ 360). Giữ kiểu đó để độ khó leo đều.

## Yêu Vương

Ba chỗ phải sửa, thiếu một chỗ là boss im lặng hoặc không xuất hiện:

**1. Định nghĩa** — thêm vào `REALM_BOSSES` (đúng thứ tự cảnh giới) hoặc `FINAL_BOSS`:

```ts
REALM_BOSS({
    id: 'boss_ten', name: 'Tên Yêu Vương', shape: 'tiger',
    hp: 2600, speed: 86, dmg: 26, radius: 42, xp: 200,
    c1: '#8a8aa8', c2: '#14141e',
    sprite: 'boss_balrog',           // sheet trong resources/sprites/monsters
    size: 256, bossKind: 'beast',    // 'beast' | 'blood' | 'heart'
    realm: 2,                        // cảnh giới xuất hiện
    desc: 'Mô tả cho Đồ Giám, nêu rõ hai chiêu.',
}),
```

`REALM_BOSS()` tự điền `minTime: 0, weight: 0, flying: true, size: 192`; truyền `size` sau để ghi đè. `flying: true` là cố ý — Yêu Vương không bị chặn bởi địa hình.

**2. Bộ chiêu** — `BOSS_SKILLS` và `BOSS_SKILL_NAME`:

```ts
boss_ten: ['tenChieu1', 'tenChieu2'],
```
```ts
tenChieu1: 'Tên Chiêu Một', tenChieu2: 'Tên Chiêu Hai',
```

`Game.bossSkill` duyệt `BOSS_SKILLS[e.def.id]` luân phiên, hiện tên chiêu trên đầu boss rồi `switch (sk)`. Không có `case` thì chiêu chỉ hiện tên rồi không làm gì.

**3. Nhánh xử lý** — thêm `case` vào `switch` trong `Game.bossSkill`, khoảng dòng 1015–1200:

```ts
case 'tenChieu1': {          // mô tả ngắn cơ chế né
    const cx = this.px, cy = this.py;
    for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8;
        this.addStrike(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160, 50, 1.0, e.dmg, false, col, 'boom');
    }
    Audio.play('boom');
    break;
}
```

Công cụ có sẵn trong `Game`:

| Hàm | Dùng cho |
|---|---|
| `orbRing(e, n, offset, speed)` | vòng đạn toả tròn |
| `addStrike(x, y, r, delay, dmg, ...)` | vùng sát thương hẹn giờ, có vẽ vòng cảnh báo |
| `later(e, t, fn)` | chạy `fn` sau `t` giây, tự huỷ nếu boss chết hoặc hết trận |
| `spawnProjectile` | đạn bay thẳng/xiên |
| `fx.bolt`, `fx.ring`, `fx.spr` | tia sét, sóng xung kích, hiệu ứng sprite |
| `e.hitT['tenChieu']` | đồng hồ riêng cho từng chiêu, tránh trùng nhịp |

Nhịp chung: `BALANCE.bossShootCd`, `bossDashCd`, `bossOrbs`, `bossOrbDmg`. Số đạn tăng dần theo `bossKills`.

**Boss cuối `FINAL_BOSS`** (`tam_ma`) không đi qua `BOSS_SKILLS`. Nó chạy `heartAI(e)` với state machine ba giai đoạn, dùng `bossKind: 'heart'` và `sprite: 'mon_tamma'` (dải hoạt ảnh trong atlas, không phải sheet). Sửa nó phải đọc `heartAI` và `HEART_ROT`/`HEART_GAP`, không phải thêm `case`.

## Hình pixel

Hai đường khác nhau, đừng lẫn:

**Quái thường và nhân vật** → atlas, qua `art/`:

```
art/actors/<ten>.png     sheet 4 cột hướng (d, u, l, r) x 4 hàng bước  -> <ten>_<d|u|l|r><0..3>
art/strips/<ten>.png     dải hoạt ảnh ngang, số khung bằng atlas cũ    -> <ten>_<i>
art/single/<khung>.png   hình đơn, tên file = tên khung
art/realm.json           bảng màu 6 sắc x 8 cảnh giới cho Kiếm Tu
```

Sau khi bỏ file: `python3 -I tools/build_art.py`. Script ghi `assets/resources/sprites/atlas.png` và `assets/scripts/data/AtlasData.ts`. `--check` báo còn bao nhiêu khung đang dùng hình cũ. Hình mới chồng lên atlas cũ nên bỏ dở cũng chạy được.

**Yêu Vương** → sheet riêng, không vào atlas:

```
art/boss/<ten>.png  -> python3 -I tools/convert_boss_sheets.py
                    -> assets/resources/sprites/monsters/<ten>.png
```

`convert_boss_sheets.py` xoá nền ca-rô, cắt lưới 3 cột bước đi x 4 hàng hướng, thu về 256×256. Tên file phải khớp danh sách `BOSS_SHEETS` trong `game/Sprites.ts` — thêm boss mới dùng sheet mới thì thêm tên vào mảng đó, nếu không `Sprites` sẽ không nạp.

`Sprites` cắt sheet thành `<ten>_<d|u|l|r><0..3>` với bước 0,1,2,1 và gán `<ten>` = khung quay xuống, nên dùng `Sprites.dirAnim(base)` để lấy mảng 4 hướng.

Nếu chưa có hình, để `sprite` trỏ tới khung có sẵn và cho `tint` để phân biệt tạm (`boss_thien_loi` làm vậy với `boss_balrog`). Game vẫn chạy, chỉ là trùng hình.

## Sau khi sửa

```bash
python3 .claude/skills/tu-tien-dev/scripts/check_project.py
```

Script bắt: sprite không tồn tại, id trùng, Yêu Vương thiếu `BOSS_SKILLS`, `BOSS_SKILLS` thiếu `case`, `AtlasData.ts` lệch kích thước `atlas.png`. Sau đó mở Cocos Preview, vào ván, chờ tới mốc thời gian tương ứng để xem thật.

Mốc thời gian để thử: Yêu Vương đầu ở 300 giây (`BALANCE.firstBoss`), rồi mỗi 180 giây; Thiên Kiếp ở 1200 giây. Thử nhanh bằng nút dev trên màn chọn nhân vật thay vì chờ.
