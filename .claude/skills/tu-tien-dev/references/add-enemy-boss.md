# Add regular enemies, Yêu Vương and pixel art

## Regular enemies

Declared in `assets/scripts/data/Enemies.ts`, array `ENEMIES`.

```ts
{
    id: 'thu_moi', name: 'Tên Yêu Thú',
    desc: 'Một hai câu mô tả cho Đồ Giám. Viết như kể chuyện, không ngoặc đơn.',
    shape: 'wolf',                 // fallback draw style in Art.enemy
    hp: 30, speed: 100, dmg: 10, radius: 16, xp: 3,
    c1: '#7d8794', c2: '#4a515c',  // primary/secondary color for code drawing or tint
    minTime: 90,                   // second it starts appearing
    maxTime: 480,                  // omit = appears until run ends
    weight: 4,                     // random pick weight within the pool
    sprite: 'mon_lang', size: 64,  // frame name in atlas
    ranged: false, flying: false,  // ranged = shoots; flying = passes trees/rocks/rivers
},
```

How `Game.pickDef` picks: filter `currentPool()` by `time >= minTime && (maxTime === undefined || time < maxTime)`, then pick by `weight`. So `weight` is relative **within the same time window**, not absolute.

Content convention: each species has its own time window, the next replaces the previous (`lang` ends at 420s, `lang2` starts at 360). Keep that so difficulty climbs smoothly.

## Yêu Vương (boss)

Three places to edit; miss one and the boss is silent or never appears:

**1. Definition** — add to `REALM_BOSSES` (in realm order) or `FINAL_BOSS`:

```ts
REALM_BOSS({
    id: 'boss_ten', name: 'Tên Yêu Vương', shape: 'tiger',
    hp: 2600, speed: 86, dmg: 26, radius: 42, xp: 200,
    c1: '#8a8aa8', c2: '#14141e',
    sprite: 'boss_balrog',           // sheet in resources/sprites/monsters
    size: 256, bossKind: 'beast',    // 'beast' | 'blood' | 'heart'
    realm: 2,                        // realm it appears in
    desc: 'Mô tả cho Đồ Giám, nêu rõ hai chiêu.',
}),
```

`REALM_BOSS()` fills `minTime: 0, weight: 0, flying: true, size: 192`; pass `size` to override. `flying: true` is intentional — Yêu Vương ignore terrain.

**2. Skill set** — `BOSS_SKILLS` and `BOSS_SKILL_NAME`:

```ts
boss_ten: ['tenChieu1', 'tenChieu2'],
```
```ts
tenChieu1: 'Tên Chiêu Một', tenChieu2: 'Tên Chiêu Hai',
```

`Game.bossSkill` cycles `BOSS_SKILLS[e.def.id]`, shows the skill name above the boss, then `switch (sk)`. No `case` = name shows, nothing happens.

**3. Handler** — add a `case` to the `switch` in `Game.bossSkill`:

```ts
case 'tenChieu1': {          // short note on how to dodge
    const cx = this.px, cy = this.py;
    for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8;
        this.addStrike(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160, 50, 1.0, e.dmg, false, col, 'boom');
    }
    Audio.play('boom');
    break;
}
```

Helpers available in `Game`:

| Function | Use |
|---|---|
| `orbRing(e, n, offset, speed)` | radial bullet ring |
| `addStrike(x, y, r, delay, dmg, ...)` | delayed damage zone with warning circle |
| `later(e, t, fn)` | run `fn` after `t` s, auto-cancel if boss dies or run ends |
| `spawnProjectile` | straight/angled bullets |
| `fx.bolt`, `fx.ring`, `fx.spr` | lightning, shockwave, sprite fx |
| `e.hitT['tenChieu']` | per-skill timer to avoid overlapping beats |

Shared tempo: `BALANCE.bossShootCd`, `bossDashCd`, `bossOrbs`, `bossOrbDmg`. Bullet count scales with `bossKills`.

**Final boss `FINAL_BOSS`** (`tam_ma`) doesn't use `BOSS_SKILLS`. It runs `heartAI(e)`, a 3-phase state machine, with `bossKind: 'heart'` and `sprite: 'mon_tamma'` (an atlas strip, not a sheet). To change it read `heartAI` and `HEART_ROT`/`HEART_GAP`, don't add a `case`.

## Pixel art

Two separate pipelines, don't mix them:

**Regular enemies and characters** → atlas, via `art/`:

```
art/actors/<name>.png    sheet 4 direction columns (d, u, l, r) x 4 step rows -> <name>_<d|u|l|r><0..3>
art/strips/<name>.png    horizontal anim strip, frame count = old atlas       -> <name>_<i>
art/single/<frame>.png   single image, file name = frame name
art/realm.json           palette 6 colors x 8 realms for Kiếm Tu
```

After dropping files: `python3 -I tools/build_art.py`. Writes `assets/resources/sprites/atlas.png` and `assets/scripts/data/AtlasData.ts`. `--check` reports how many frames still use old art. New art overlays the old atlas so partial work still runs.

**Yêu Vương** → own sheet, not in atlas:

```
art/boss/<name>.png -> python3 -I tools/convert_boss_sheets.py
                    -> assets/resources/sprites/monsters/<name>.png
```

`convert_boss_sheets.py` removes the checkerboard background, slices a 3 walk-column x 4 direction-row grid, scales to 256×256. File name must match `BOSS_SHEETS` in `game/Sprites.ts` — new sheet means adding the name there, or `Sprites` won't load it.

`Sprites` slices the sheet into `<name>_<d|u|l|r><0..3>` with steps 0,1,2,1 and maps `<name>` = down-facing frame; use `Sprites.dirAnim(base)` for the 4-direction array.

No art yet: point `sprite` at an existing frame and set `tint` to tell them apart (`boss_thien_loi` does this with `boss_balrog`). Game runs, just duplicate art.

(Per AGENTS.md, agents don't generate art themselves — list what the dev needs to make.)

## After editing

```bash
python3 .claude/skills/tu-tien-dev/scripts/check_project.py
```

Catches: missing sprites, duplicate ids, Yêu Vương missing `BOSS_SKILLS`, `BOSS_SKILLS` missing `case`, `AtlasData.ts` vs `atlas.png` size mismatch. Then open Cocos Preview and play to the matching time.

Test timings: first Yêu Vương at 300s (`BALANCE.firstBoss`), then every 180s; Thiên Kiếp at 1200s. Use the dev button on character select instead of waiting.
