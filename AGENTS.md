# Tu Tiên: Vạn Yêu Sinh Tồn — Agent Guide

Shared by all agents: Claude Code, OpenCode, Codex… `CLAUDE.md` only imports this file.

2D survivors game with a cultivation theme, **Cocos Creator 3.8 (TypeScript)**.
All UI is built in code; the project has only **1 scene + 1 root script** (`GameRoot.ts` on the Canvas).

## Structure

```
assets/scripts/
  GameRoot.ts           screen navigation (menu → game → results)
  core/UI.ts            factories for nodes, labels, buttons; PAL / BTN colors, FS font sizes, RAD radii; rules in art/STYLE.md
  core/Save.ts          localStorage: gold, characters, records
  core/SpatialGrid.ts   collision grid for enemies
  core/Audio.ts         sound
  core/Net.ts           backend client: login, cloud save sync, Thiên Bảng runs, WebSocket; PROD_API constant
  data/Balance.ts       ★ all balance numbers
  data/Realms.ts        9 realms × 5 stages, aura, appearance
  data/Enemies.ts       enemy defs, Yêu Vương bosses, boss skills
  data/Characters.ts    selectable characters
  data/Daily.ts         daily quests: pool, per-day pick, progress on run end, claim gold
  data/Beasts.ts        linh thú sold in Vạn Thú Các: price, stat bonus, owned / equipped per character
  data/AtlasData.ts     auto-generated atlas data, DO NOT read
  game/Types.ts         Enemy, Projectile, PlayerStats, GameApi
  game/Game.ts          run core: fields, constructor, update, player, damage (+ per-source tally dmgBy),
                        targeting, projectiles, pickups
  game/GameEnemy.ts     enemy spawn, spawner timing, enemy movement + contact damage, enemy animation
  game/GameFlow.ts      Hồi Sinh Đan offer, input, pause, codex, game over + damage stats panel
  game/GameShared.ts    constants + types shared by Game*.ts
  game/GameBoss.ts      Yêu Vương, Tâm Ma, Thiên Kiếp, arena, story, Thú Triều
  game/GameDeath.ts     enemy death, Tâm Ma dissolve scene, boss HP bar
  game/GameWorld.ts     camera, ground, trees, decoration
  game/GameHud.ts       HUD, skill bar, cooldowns, joystick, floating texts
  game/GameCards.ts     level-up cards, skill swap
  game/GameSave.ts      save / load run
  game/Skills.ts        ★ SKILLS table: name, desc, max level, which character owns it
  game/SkillBase.ts     base Skill class, SkillDef, skill icons, shared targeting helpers
  game/SkillsKiem.ts    Kiếm Tu skill logic
  game/SkillsPhu.ts     Phù Tu skill logic
  game/SkillsMa.ts      Ma Tu skill logic
  game/characters/      base Character.ts + KiemTu / PhuTu / MaTu; each class declares its own Tuyệt Kỹ (ult), incl. `ultPreview`.
                        Characters use only `CharHost`, never Game directly, so Luyện Công Trường runs the same code
  game/Breakthrough.ts  realm breakthrough effect
  game/Aura.ts Avatar.ts Fx.ts Sprites.ts Art.ts   visuals, aura, effects
  game/World.ts Obstacles.ts Ambient.ts            map gen, obstacles, ambience
  ui/PreviewScreen.ts   Luyện Công Trường (training ground): skill and realm preview
  ui/PreviewUlt.ts      PreviewHost: training ground posing as Game to run real character ults
  ui/OnlineScreen.ts    account panel, save conflict dialog, Thiên Bảng leaderboard, Đạo Hữu: world chat + online list
  ui/                   SelectScreen, CodexScreen, DexScreen, LoadingScreen
server/                 backend, Node 24 runs .ts directly, Postgres; own package.json + Dockerfile. See DEPLOY.md
web/                    Dockerfile + nginx.conf for the Cocos web build; tools/deploy-web.sh pushes to branch web-dist
  pwa/                  manifest + app icon, copied unhashed into the build root by deploy-web.sh
art/                    source spritesheets & atlas
  actors/               character/enemy sheets, 4 directions × 4 steps
  aura/                 realm auras + breakthrough images
  boss/                 Yêu Vương sheets (loaded at runtime)
  beasts/               linh thú animation strips, built to resources/sprites/beasts/ (loaded at runtime, not in atlas)
  single/               single images: icons, fx, proj, character poses
  strips/               horizontal animation strips
  src/                  AI originals / references, not in build
tools/                  build_art.py, generate scripts
```

## Mandatory rules

### UI text — no parentheses
No displayed string in the game (labels, descriptions, tags) may contain parenthetical notes `(...)`.
Write it as a plain phrase/sentence. Parentheses in code logic are fine.

### UI text — write like a person, not a chatbot
- Short. One idea per sentence; hints and tooltips fit on one line. Cut explanations the player can see for themselves.
- No filler lines that explain a screen, tab or system: no subtitles like "Ai sống lâu nhất đứng đầu", "Người chơi đang mở game lúc này", "Lưu tiến trình lên máy chủ", "Bước 1/2. Nhập email…", "Đang đồng bộ…", "Đã lưu lên máy chủ". The title, tabs, column headers, placeholders and buttons must carry the meaning. Keep text only when the player must act on it or learns a fact they can't see, like an error, a conflict or an empty list.
- No "bạn", no lecturing "Hãy…". Neutral or in-world voice; the player is "người chơi" only in Đồ Giám text.
- No `;` and no em dash `—` in sentences. Use `.` or `,`.
- No English jargon: AoE, build, buff → diện rộng, lối chơi, tăng.
- Decimals use a comma: `0,5 máu mỗi giây`, `1,2 giây`.
- No closing slogans ("Càng X, càng Y", "vạn giới run sợ"), no stacks of 3+ similes, no echoing the name ("Phù Quân: phù quân xuất thế").
- Upgrade lines are concrete (`+Sát thương, +phạm vi.`), never hype ("cực mạnh", "hủy diệt").

### Mobile vs PC — portrait branch
All phone (portrait) UI changes must live inside the `this.portrait` / `h > w` branch.
PC web (landscape) layout must stay pixel-identical.
Use ternary `P ? mobileValue : pcValue` or `if (P) { ... }`; the landscape branch keeps the old value.

### Do not create heavy assets
Agents **must not generate** images, spritesheets, atlases, sounds, music, video, fonts or other binary assets
(including via `tools/build_art.py`, image/audio generation APIs, or drawing pixels in code to export files).
When a request needs new assets: use existing ones or a code fallback (e.g. `Art.cultivator` when a sprite is missing),
then **tell the dev** what to make by hand: file name, path under `art/...`, size, frames/directions, content description.

### Read code sparingly
- Never Read a whole file > 500 lines (`Game.ts`, `PreviewScreen.ts`, `KiemTu.ts`…). `grep -n` the function, then Read with `offset`/`limit`.
- Check the Structure map before searching broadly.

### Large classes split across files
Class `Game` is split into `game/Game*.ts`. Each file exports an object of methods taking `this: Game`,
declares types via `declare module './Game' { interface Game {...} }`, and is merged into the prototype at the end of the root file.
When adding a method to a group, add its signature to that file's `interface` too. Class fields are public, no `private`.
Group files never import values from the root file, only `import type`, to avoid import cycles.

### Code style
- TypeScript, no `any` unless forced by the Cocos API.
- Don't create new files if an existing one fits, unless it's over ~1500 lines; then split by feature group.
- No dependencies — Cocos Creator built-ins only.
- Minimal comments, only when the WHY isn't obvious.

## Workflow per request

1. Use the Structure map to find files to touch. Don't wander into other files unless needed.
2. `grep -n "functionName" file`, then read only around that line.
3. Change as little as possible, match surrounding style. No renames, no cleanup outside scope.
4. Run `sh tools/check.sh`. It must print `OK`; on errors fix and rerun.
   It runs tsc plus `tools/check_project.py`: no parentheses in UI text, skill/enemy/boss-skill refs, `any` cap, file length cap, no dependencies.
   Never raise `MAX_ANY` / `MAX_LINES` to make it pass; fix the code instead.
5. Report: files changed, why, and what couldn't be verified because it needs Cocos.

Never: add `package.json` dependencies to the game (`server/` has its own), run `npm install` in the game root, edit `library/`, `temp/`, `*.meta`, `assets/*.scene`.

## Common recipes

### Add an active skill
1. Write a class in `game/SkillsKiem.ts`, `SkillsPhu.ts` or `SkillsMa.ts`:
   ```ts
   export class TenChieu extends Skill {
       update(dt: number, g: GameApi) {
           this.timer -= dt;
           if (this.timer > 0) return;
           const t = g.nearestEnemy(g.px, g.py, 520);
           if (!t) { this.timer = 0.15; return; }        // no target: retry soon
           this.timer = this.cd = 3.0 * g.stats.cdMult;  // cooldown, times cdMult
           for (const e of g.enemiesInRadius(t.x, t.y, 80 * g.stats.areaMult)) g.damageEnemy(e, 20 + 8 * (this.level - 1));
           g.fx.ring(t.x, t.y, 10, 80, new Color(255, 200, 120, 255), 0.4, 4);
           Audio.play('impact');
       }
   }
   ```
   Only call what `GameApi` in `game/Types.ts` exposes. Effect constants come from `SkillBase.ts` or `Fx.ts`.
2. Import the class in `game/Skills.ts` and add an entry to `SKILLS`:
   `id`, `name`, `short` (2 chars), `kind: 'active'`, `maxLevel: 6`, `color`, `chars: KT | PT | MT`,
   `desc` with 6 lines: line 0 describes learning it, line i is what level i+1 adds; `make: (d) => new TenChieu(d)`.
3. Descriptions use no parentheses.

### Add a passive skill
Just add a `SKILLS` entry with `kind: 'passive'` and `apply: (s, lv) => { s.crit += 0.05 * lv; }`. Fields of `s`: see `PlayerStats` in `game/Types.ts`.

### Add a character
1. `game/characters/Name.ts`: subclass of `Character`, copy the skeleton from `PhuTu.ts`. Characters only use `this.g` typed `CharHost`, never import `Game`.
2. Add the class to `CLASSES` in `data/Characters.ts`.
3. Own skills: file `game/SkillsName.ts` + `SKILLS` entries with `chars` = character id.
4. Ult (Tuyệt Kỹ): enable `hasUlt`, implement `beginUlt`/`updateUlt`/`stopUlt`, declare `ultPreview`.
   Use the shared cinematic helpers in `Character`: `openCine` / `cineDark` / `cineBars` / `cineTitle` / `closeCine`.
   Tier track (like Kiếm Đạo): declare `tierTrack` + `tierStyle`, call `addTierPts(n)`, override `tierStats()` and `tierNeed()`;
   the HUD badge, tier-up story, save/load and `setPreviewTier` come from `Character`. Story preview: `previewBase` + `previewFoes`.
5. Own aura: add the style to `AuraStyle` and `auraStyleOf` in `data/Realms.ts`, and in `Avatar.ts`.
6. Character sprite in atlas is named `char_<id>`; if missing, `Avatar.create` returns null and the game draws with `Art.cultivator`.

### Add a method to Game
Pick the right `game/Game*.ts` group, add `name(this: Game, ...): ReturnType { }` to the exported object,
and add the signature `name(...): ReturnType;` to `interface Game` in that file's `declare module`. Return type is mandatory.
If characters need it: add it to `CharHost` in `characters/Character.ts` and to `ui/PreviewUlt.ts`.

### Balance tuning
Shared numbers in `data/Balance.ts`, enemies in `data/Enemies.ts`, skill numbers inside the skill class.

## Engine: Cocos Creator 3.8

- Node tree built at runtime with `new Node()` + `addComponent()`.
- UI uses `UITransform`, `Label`, `Sprite`, `Button`, `Layout`, `ScrollView`.
- Coordinates: UI uses anchor + position relative to parent.
- Tween: `import { tween } from 'cc'` — no external animation lib.
- Input: `input.on(Input.EventType.TOUCH_START, ...)` or `Button` component.
- Timers: `Game`, `PreviewScreen`, characters and skills are **not Components**, so there is NO `this.schedule()` / `this.scheduleOnce()`.
  In Game use `this.after(fn, seconds)`; elsewhere `tween(node).delay(t).call(fn).start()` or count time in `update`.

## Installed skills

- **tu-tien-design** (`.claude/skills/`) — ideas, new features, balance proposals for this game
- **ui-director** (`.claude/skills/`, `.agents/skills/`) — load before any UI work so every screen matches: tokens, reference screens, checklist
- **ui-review** (`.claude/skills/`, `.agents/skills/`) — after UI work or on request: screenshots the preview on PC and phone, checks layout, consistency and copy that sounds like a chatbot
- **cocos-creator** (`.claude/skills/`, `.agents/skills/`) — Cocos Creator API reference, best practices, troubleshooting

## Pitfalls

- `SkillDef.desc` must have exactly `maxLevel` entries, or the level-up card shows empty.
- New `SaveData` field needs a value in `defaults()` in `core/Save.ts`, or old saves get `undefined`.
- Changing run-save structure (`GameSave.ts`, `v: 1`) needs a version bump, or old in-progress runs break on load.
- UI nodes: use `mkNode` / `mkGfx` from `core/UI.ts`, not bare `new Node()`, so the `UI_2D` layer is set.
- `AtlasData.ts` is generated; a missing sprite silently falls back to `Art.ts` drawings.

## Gameplay context

- 9 realms (Luyện Khí → Độ Kiếp), 5 stages each
- Each character has a basic attack + up to 5 active and 6 passive skills, and one Tuyệt Kỹ (ult)
- Map has 4 random regions, rivers/lakes block movement
- Yêu thú (beasts), elites, Thú Triều (beast tide), Yêu Vương bosses, Thiên Kiếp endgame
- Realm breakthrough: heal, stat boost, spirit wave + heavenly lightning + new aura
