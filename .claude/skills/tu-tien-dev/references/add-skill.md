# Thêm hoặc sửa chiêu thức

Toàn bộ nằm trong `assets/scripts/game/Skills.ts`. Không cần sửa `Game.ts` cho chiêu thường — `SKILLS` là nguồn duy nhất, `Game.ts` tự lọc theo `chars` và `kind`.

## Vòng đời một chiêu

`SkillDef.make(def)` được gọi khi người chơi học chiêu. Trả về instance `Skill`, `level` bắt đầu bằng 1. Mỗi frame `Game.update` gọi `skill.update(dt, gameApi)`.

```ts
export class Skill {
    def: SkillDef;
    level = 1;
    timer = 0;
    /** thời gian hồi chiêu đầy đủ của lần thi triển gần nhất; 0 = chiêu duy trì, HUD không vẽ vòng hồi */
    cd = 0;
    update(dt: number, g: GameApi): void { }
    destroy(): void { }
}
```

`timer` bắt đầu bằng 0 nên chiêu bắn ngay ở frame đầu. Muốn trễ thì tự set `this.timer` trong constructor.

## `GameApi` — tất cả những gì chiêu được dùng

Định nghĩa ở `game/Types.ts`. Chiêu **không** được với vào `Game` trực tiếp; chỉ dùng mặt API này để còn test được và không phá đóng gói.

| Thành viên | Ý nghĩa |
|---|---|
| `time`, `px`, `py` | giây đã sống, toạ độ người chơi |
| `stats` | `PlayerStats` sau khi cộng cảnh giới và bị động |
| `fx` | `Fx` — `spr()`, `particle()`, `add()`, ring, bolt |
| `projLayer`, `underLayer` | node cha để gắn hình đạn / hình nền |
| `nearestEnemy(x, y, maxR)` | quái gần nhất **trong màn hình** |
| `visible(e)` | quái có trong khung hình không |
| `inReach(e, k?)` | quái có trong vùng tự nhắm không, `k` nới rộng vùng |
| `enemiesInRadius(x, y, r)` | mảng quái trong bán kính |
| `randomEnemyNear(x, y, r)` | một quái ngẫu nhiên trong bán kính |
| `damageEnemy(e, base, kx?, ky?)` | gây sát thương, tự áp `dmgMult`, chí mạng, số nổi, đẩy lùi |
| `spawnProjectile(spec)` | bắn đạn theo `ProjectileSpec` |
| `shake(amount)` | rung màn hình |
| `heal(v)` | hồi máu, chặn trần |

Sát thương truyền vào `damageEnemy` là **sát thương gốc**, đừng tự nhân `stats.dmgMult` — sẽ nhân đôi.

## Mẫu chiêu chủ động

```ts
/** Mô tả một dòng: chiêu làm gì, cảm giác ra sao */
class TenChieu extends Skill {
    private col = hex('#9fd8ff');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;

        const lv = this.level;
        const R = (90 + 8 * (lv - 1)) * g.stats.areaMult;   // phạm vi ăn areaMult
        const t = g.nearestEnemy(g.px, g.py, R + 160);
        if (!t) { this.timer = 0.15; return; }               // không có mục tiêu: thử lại sớm

        this.timer = this.cd = (2.4 - 0.2 * (lv - 1)) * g.stats.cdMult;

        const dmg = 20 + 8 * (lv - 1);
        for (const e of g.enemiesInRadius(g.px, g.py, R)) {
            if (!e.alive) continue;
            g.damageEnemy(e, dmg, 0, 0);
        }

        g.fx.spr(SLASH, g.px, g.py, Math.round(R * 2), 0.3, { tint: this.col });
        g.shake(2);
        Audio.play('slash');
    }
}
```

Những điểm dễ sai:

- `this.timer = this.cd = ...` — **cả hai**. `timer` là đồng hồ chạy, `cd` là giá trị đầy đủ để HUD vẽ cung hồi chiêu. Quên `cd` thì HUD luôn hiện đầy.
- Khi không có mục tiêu, đặt `this.timer` ngắn (0.1–0.2), đừng trả về mà không set — chiêu sẽ thử lại mỗi frame gây tốn.
- Hồi chiêu nhân `g.stats.cdMult` (nhỏ hơn 1 = nhanh hơn). Đừng tự cộng trừ.
- Phạm vi nhân `g.stats.areaMult`. `KiemKhi` cố ý chỉ ăn 40% (`1 + (areaMult - 1) * 0.4`) để lưỡi chém không phình bằng màn hình — cân nhắc khi chiêu có hình lớn.
- Chiêu nào cũng phải chịu được `lv` từ 1 đến `maxLevel`, không có ngoại lệ.

## Đăng ký vào `SKILLS`

Thêm vào đúng khu vực (chủ động Kiếm Tu ở đầu, bị động ở cuối file):

```ts
{
    id: 'ten_chieu', name: 'Tên Chiêu', short: 'TC', kind: 'active',
    maxLevel: 6, color: '#9fd8ff', chars: KT,
    desc: [
        'Mô tả khi học mới.',
        '+Sát thương.',
        'Hồi chiêu nhanh hơn.',
        '+1 mục tiêu.',
        '+Phạm vi.',
        'Đại thành: sát thương tăng mạnh.',
    ],
    make: (d) => new TenChieu(d),
},
```

- `desc` phải đúng `maxLevel` phần tử. `desc[0]` dùng cho thẻ "chiêu khởi đầu"/"mới lĩnh ngộ", `desc[i]` cho thẻ nâng cấp lên cấp `i+1`.
- `short` là 2 ký tự hiện trên thanh kỹ năng ở màn dọc. Quá 2 ký tự sẽ tràn.
- `chars: KT` giới hạn cho Kiếm Tu. Bỏ trống = mọi nhân vật. Alias nhân vật khai báo ngay trước `SKILLS` (`const KT = ['kiem_tu']`).
- `id` trùng với tên class nhưng không bắt buộc; icon lấy theo `'icon_' + id`.

Sau khi thêm, kiểm tra chéo:

```bash
python3 .claude/skills/tu-tien-dev/scripts/check_project.py
```

## Chiêu bị động

Rẻ hơn nhiều: chỉ cần một dòng `apply`, không class, không `make`.

```ts
{
    id: 'ten_bi_dong', name: 'Tên Bị Động', short: 'BD', kind: 'passive',
    maxLevel: 5, color: '#8affc8',
    desc: ['+8% tốc độ di chuyển.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.'],
    apply: (s, lv) => { s.speed *= 1 + 0.08 * lv; },
},
```

`apply(s, lv)` nhận `PlayerStats` và **cấp hiện tại** (không phải cấp vừa lên). `recalcStats()` dựng lại stats từ đầu rồi gọi lại toàn bộ `apply`, nên phải viết dạng **nhân từ gốc**, không cộng dồn vào giá trị đã sửa:

```ts
apply: (s, lv) => { s.speed *= 1 + 0.08 * lv; },   // đúng
// s.speed *= 1.08;                                 // sai: gọi lại sẽ nhân chồng mãi
```

Chín chỉ số có thể sửa: `maxHp`, `speed`, `armor`, `dmgMult`, `cdMult`, `areaMult`, `xpMult`, `regen`, `pickup`, `crit`, `projBonus`.

## Icon

Thứ tự ưu tiên trong `skillIcon()`:

1. Có `icon_<id>` trong atlas → dùng sprite. Thêm file `art/single/icon_ten_chieu.png` rồi chạy `python3 -I tools/build_art.py`.
2. Không có → `skillGlyph()` vẽ bằng Graphics theo màu `def.color`. Nếu hình vẽ mặc định (một chấm tròn) không diễn tả được chiêu, thêm một nhánh `else if (id === 'ten_chieu')` trong `skillGlyph`.

Đừng tạo icon bằng cách hard-code node trong màn hình — luôn đi qua `skillIcon()` để màn chọn, HUD và Luyện Công Trường hiển thị giống nhau.

## Tự động nhận ở đâu

Thêm vào `SKILLS` là đủ để chiêu xuất hiện ở: thẻ chọn chiêu khởi đầu, thẻ lên cấp, bảng đổi chiêu, thanh kỹ năng HUD, và Luyện Công Trường (`PreviewScreen` tự lọc `kind === 'active'`). Không phải sửa danh sách nào khác.

Giới hạn: `MAX_ACTIVE = 5` chiêu chủ động (không tính Phi Kiếm), `MAX_PASSIVE = 6`. Khi đầy, chiêu mới hiện thẻ ĐỔI CHIÊU thay vì học thẳng.

## Nếu chiêu là đánh thường

`startSkills[0]` của nhân vật là chiêu đánh thường, luôn có, không nằm trong giới hạn ô. `chosenActives()` lọc nó ra. Thêm nhân vật mới thì `startSkills` phải có ít nhất một phần tử trỏ tới một `id` thật trong `SKILLS`.
