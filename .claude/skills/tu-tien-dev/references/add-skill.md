# Add or edit skills

Registered in `assets/scripts/game/Skills.ts`. Regular skills need no `Game.ts` changes — `SKILLS` is the single source; `Game.ts` filters by `chars` and `kind`.

## Skill lifecycle

`SkillDef.make(def)` runs when the player learns the skill. Returns a `Skill` instance, `level` starts at 1. Each frame `Game.update` calls `skill.update(dt, gameApi)`.

```ts
export class Skill {
    def: SkillDef;
    level = 1;
    timer = 0;
    /** full cooldown of the last cast; 0 = sustained skill, HUD draws no cooldown arc */
    cd = 0;
    update(dt: number, g: GameApi): void { }
    destroy(): void { }
}
```

`timer` starts at 0 so the skill fires on frame one. To delay, set `this.timer` in the constructor.

## `GameApi` — everything a skill may use

Defined in `game/Types.ts`. Skills **must not** reach into `Game` directly; only this API, to stay testable and encapsulated.

| Member | Meaning |
|---|---|
| `time`, `px`, `py` | seconds survived, player position |
| `stats` | `PlayerStats` after realm and passives |
| `fx` | `Fx` — `spr()`, `particle()`, `add()`, ring, bolt |
| `projLayer`, `underLayer` | parent nodes for projectile / ground visuals |
| `nearestEnemy(x, y, maxR)` | nearest enemy **on screen** |
| `visible(e)` | enemy is in view |
| `inReach(e, k?)` | enemy is in auto-aim range, `k` widens it |
| `enemiesInRadius(x, y, r)` | enemies within radius |
| `randomEnemyNear(x, y, r)` | one random enemy within radius |
| `damageEnemy(e, base, kx?, ky?)` | deal damage; applies `dmgMult`, crit, floating number, knockback |
| `spawnProjectile(spec)` | fire a `ProjectileSpec` |
| `shake(amount)` | screen shake |
| `heal(v)` | heal, capped |

Damage passed to `damageEnemy` is **base damage**; don't multiply by `stats.dmgMult` yourself — it'd double.

## Active skill template

```ts
/** One line: what it does, how it feels */
class TenChieu extends Skill {
    private col = hex('#9fd8ff');

    update(dt: number, g: GameApi) {
        this.timer -= dt;
        if (this.timer > 0) return;

        const lv = this.level;
        const R = (90 + 8 * (lv - 1)) * g.stats.areaMult;   // range uses areaMult
        const t = g.nearestEnemy(g.px, g.py, R + 160);
        if (!t) { this.timer = 0.15; return; }               // no target: retry soon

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

Common mistakes:

- `this.timer = this.cd = ...` — **both**. `timer` is the running clock, `cd` the full value for the HUD arc. Forget `cd` and the HUD always shows full.
- With no target, set a short `this.timer` (0.1–0.2); returning without setting retries every frame, wasteful.
- Cooldown multiplies `g.stats.cdMult` (below 1 = faster). Don't add/subtract.
- Range multiplies `g.stats.areaMult`. `KiemKhi` intentionally takes only 40% (`1 + (areaMult - 1) * 0.4`) so the slash doesn't grow screen-sized — consider this for big-visual skills.
- Every skill must handle `lv` from 1 to `maxLevel`, no exceptions.

## Register in `SKILLS`

Put it in the right section (Kiếm Tu actives first, passives at the end):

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

- `desc` must have exactly `maxLevel` entries. `desc[0]` is for the "starting skill"/"newly learned" card, `desc[i]` for the upgrade card to level `i+1`.
- `short` is 2 chars shown on the portrait skill bar. Longer overflows.
- `chars: KT` restricts to Kiếm Tu. Omit = all characters. Character aliases are declared just before `SKILLS` (`const KT = ['kiem_tu']`).
- `id` often matches the class name but needn't; icon is looked up as `'icon_' + id`.

Then cross-check:

```bash
python3 .claude/skills/tu-tien-dev/scripts/check_project.py
```

## Passive skills

Much cheaper: just an `apply` line, no class, no `make`.

```ts
{
    id: 'ten_bi_dong', name: 'Tên Bị Động', short: 'BD', kind: 'passive',
    maxLevel: 5, color: '#8affc8',
    desc: ['+8% tốc độ di chuyển.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.', '+8% tốc độ.'],
    apply: (s, lv) => { s.speed *= 1 + 0.08 * lv; },
},
```

`apply(s, lv)` gets `PlayerStats` and the **current level** (not the level just gained). `recalcStats()` rebuilds stats from scratch and reruns every `apply`, so write it **relative to base**, not accumulating:

```ts
apply: (s, lv) => { s.speed *= 1 + 0.08 * lv; },   // right
// s.speed *= 1.08;                                 // wrong: compounds on every recalc
```

Editable stats: `maxHp`, `speed`, `armor`, `dmgMult`, `cdMult`, `areaMult`, `xpMult`, `regen`, `pickup`, `crit`, `projBonus`.

## Icons

Priority in `skillIcon()`:

1. `icon_<id>` exists in atlas → sprite. Needs `art/single/icon_ten_chieu.png` + `python3 -I tools/build_art.py` (art is made by the dev, see AGENTS.md).
2. Otherwise `skillGlyph()` draws with Graphics in `def.color`. If the default glyph (a dot) doesn't fit, add an `else if (id === 'ten_chieu')` branch in `skillGlyph`.

Never hard-code icon nodes in a screen — always go through `skillIcon()` so select screen, HUD and Luyện Công Trường look the same.

## Picked up automatically

Adding to `SKILLS` is enough for the skill to appear in: starting skill cards, level-up cards, swap panel, HUD skill bar, and Luyện Công Trường (`PreviewScreen` filters `kind === 'active'`). No other list to edit.

Limits: `MAX_ACTIVE = 5` actives (Phi Kiếm excluded), `MAX_PASSIVE = 6`. When full, a new skill shows the ĐỔI CHIÊU (swap) card instead of being learned directly.

## Basic attack skills

A character's `startSkills[0]` is its basic attack: always present, outside slot limits. `chosenActives()` filters it out. A new character's `startSkills` needs at least one entry pointing to a real `SKILLS` `id`.
