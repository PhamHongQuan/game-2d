---
name: ui-director
description: UI director for "Tu Tiên: Vạn Yêu Sinh Tồn". Use before writing or changing any in-game UI so every screen looks like one game - new screen, panel, popup, HUD element, button, tab, label, shop, dialog, or "UI bị lạc quẻ", "làm lại giao diện", "thêm bảng", "sửa nút".
---

# UI director

One job: every screen must look like it came from the same hand. Reuse before you draw.
Reply in Vietnamese. Rules below win over your own taste.

## Source of truth

| What | Where |
|---|---|
| Colors | `PAL`, `BTN` in `assets/scripts/core/UI.ts` |
| Font sizes | `FS` in `core/UI.ts`: `title`, `section`, `body`, `note`, `button`. Portrait sizes are built in |
| Corner radius | `RAD.big` for large panels, `RAD.small` for cells |
| Factories | `mkNode`, `mkGfx`, `mkLabel`, `mkButton`, `mkOverlay`, `panel`, `statBar` in `core/UI.ts` |
| Rules and tables | `art/STYLE.md` section UI, and the brightness hierarchy above it |
| Copy | AGENTS.md "UI text" rules |

Need a color or size that is not there? Add it to `PAL` / `FS` first, with a one-line comment on its role. Never inline it.

## Before writing

1. Find the closest existing screen and copy its structure. Usual reference:
   - full screen with header and back: `ui/PreviewScreen.ts`, `ui/DexScreen.ts`
   - popup over the game: `mkOverlay` + `panel` with `PAL.panel`, border 2px of the accent color, e.g. `ui/OnlineScreen.ts`
   - in-run HUD: `game/GameHud.ts`
2. Decide the one accent color of the screen: gold for rewards and titles, sky for info, jade for success, violet for special. One accent per screen.
3. Sketch the hierarchy in words: title, then the one thing the player came for, then actions. If two things compete for attention, demote one to `FS.note` + `PAL.textMute`.

## Fixed patterns

- **Back / close**: top-left, `BTN.back`, text `← Quay lại`. Confirm: `BTN.ok`. Buy or claim: `BTN.gold`. Quit run: `BTN.danger`.
- **Tabs**: `BTN.tab` for the active one, `BTN.tabOff` for the rest, same width, gap 12.
- **Screen title**: `FS.title`, `PAL.gold`, bold, outline.
- **Panel**: `panel(g, x, y, w, h, RAD.big, PAL.panel, accent)`. Cells inside use `RAD.small`.
- **Dim behind popups**: `mkOverlay`, default `PAL.dim`.
- **Disabled**: `mkButton(..., enabled = false)`, never a hand-made grey.
- **Spacing**: multiples of 4, same gap between siblings. Take padding from the reference screen.
- **Numbers**: decimals with a comma, gold amounts in `PAL.gold`.

## Platform

- Portrait = `h > w`. All portrait tweaks go in the `P ? mobile : pc` branch. PC must stay pixel-identical.
- `FS` already switches by orientation, so new labels need no ternary for size.
- Touch targets at least 36 px high in portrait. Scroll areas must respect `dragGuard`.

## Brightness

In battle, enemy bullets are the brightest thing, then the player. HUD and popups must not use red or orange that reads as danger unless it is danger (`PAL.hot`, `PAL.soft`).

## After writing, check

- [ ] `sh tools/check.sh` prints `OK`. It blocks inline colors near `PAL`, hand colors on buttons, parentheses in text, and new hand font sizes. New labels must use `FS`.
- [ ] No new `hex(...)` / `rgba(...)` in `ui/`, `core/`, `game/Game*.ts` unless marked `// màu riêng` with a real reason.
- [ ] Same pattern as the reference screen for back button, title, tabs.
- [ ] PC branch values unchanged in the diff.
- [ ] Copy follows AGENTS.md: short, no "bạn", no `;` or `—`.

When you touch an old screen, move its labels in that screen to `FS` only if the size already matches a step. Otherwise leave PC pixels alone, then lower `MAX_RAW_FONT` in `tools/check_project.py` if the count dropped.

Report: which reference screen you followed, any token you added, and what needs a look in Cocos.
