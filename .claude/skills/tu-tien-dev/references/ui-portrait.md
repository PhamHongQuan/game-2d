# UI in code and the portrait branch

No prefabs, no `Layout`, no `ScrollView`. Everything is nodes plus `Graphics`/`Label`/`Sprite`, coordinates computed by hand, origin at the parent's center.

## Factories in `core/UI.ts`

| Function | Returns | Notes |
|---|---|---|
| `mkNode(name, parent, x, y, w, h)` | `Node` | has `UITransform`, `layer = UI_2D`. **Always use this**, not `new Node()` |
| `mkGfx(name, parent, x, y)` | `Graphics` | empty node with `Graphics` for drawing |
| `mkLabel(parent, text, size, color, x, y, opts)` | `Label` | `opts`: `anchorX`, `anchorY`, `width`, `bold`, `outline`, `align` |
| `mkButton(parent, text, x, y, w, h, bgHex, onClick, fontSize?, enabled?)` | `Node` | handles touch and mouse, click sound, respects `dragGuard` |
| `panel(g, x, y, w, h, r, fill, stroke?, lw?)` | — | rounded frame drawn into `Graphics` |
| `hex('#rrggbb', a?)`, `rgba(r,g,b,a)`, `lighten(c, f)` | `Color` | |
| `labelHeight(l)` | `number` | calls `updateRenderData(true)` and returns real height |
| `arcPath(g, ...)` | — | polyline arc, avoids `arc` winding dependence |
| `fmtTime(sec)` | `string` | `mm:ss` |
| `setUiPortrait(p)` | — | sets line spacing: portrait 1.3, landscape 1.05 |

Text uses pixel font **VT323**, `PIXEL_FONT_SCALE = 1.3` since VT323 renders smaller than normal fonts at the same size. Always pass the **base** size; `applyFontSize` multiplies. Don't multiply by 1.3 yourself.

Pixel font has no faux bold: `opts.bold` only applies when falling back to the system font.

## Portrait detection

`GameRoot.start()` computes `window.innerHeight > window.innerWidth`, calls `view.setDesignResolutionSize` with the real size, then `setUiPortrait(...)`. Then:

- `Game` and `SelectScreen` store `portrait: boolean`.
- Other screens compute locally: `const P = h > w;` at the top of the build function.

Since logical resolution equals the real screen, `w`/`h` in portrait are the phone's real size — **don't assume 1280×720** in the portrait branch.

## Branching

Write `const P = h > w;` once at the top, then ternaries. The `:` side is **always the old value**, copied verbatim:

```ts
const P = h > w;
const cols = P ? 2 : 3;                          // 2-column grid instead of 3
const pw = P ? Math.min(520, w - 24) : 640;
mkLabel(ov, 'CHẾ ĐỘ DEV', P ? 20 : 26, ...);      // smaller text in portrait
mkButton(ov, r.name, bx, by, bw, 46, '#2a3448', cb, P ? 16 : 18);
```

When layouts differ structurally (not just numbers), split `if (P) { ... } else { ... }` and keep `else` exactly as the old code:

```ts
if (!this.portrait) {
    // landscape: one row, actives left, passives right
    ...
} else {
    // portrait: each group a multi-row block, passives below
    ...
}
```

Real examples to read: skill bar + cultivation bar and top-left HUD cluster in `game/GameHud.ts`, `ui/SelectScreen.ts`, `ui/PreviewScreen.ts` (grep for `portrait` / `P ?`).

## What shrinks in portrait

From existing code, apply to new screens:

- **Font size** down ~25–30% (`22` → `16`, `32` → `22`).
- **Panel width** from `w`, not constant: `Math.min(520, w - 24)`.
- **Columns** fewer: 3 → 2, 4 cards in a row → vertical list.
- **Playfield** camera pulled back: `PreviewScreen` sets `this.zm = 0.58`, `perPage = 4` in portrait to see the statues and skill range.
- **Skill slots** scale with slot count: `Math.min(48, Math.floor((w - 124 + 6) / Math.max(activeSlots, passiveSlots)) - 6)`.
- **Cultivation bar** thinner (8 instead of 16) to reduce the black band at top.

## Multi-line labels

A Label only wraps when given `width`, and needs `align`. Long text overflows easily in portrait, so size width to the panel:

```ts
mkLabel(ov, 'Nhân vật: ' + name, P ? 13 : 15, rgba(200, 210, 230), 0, y,
    { width: pw - 32, align: 'center' });
```

For post-wrap height to place the next element, use `labelHeight(l)`, don't guess. The Label isn't laid out on its first frame; `labelHeight` forces it.

`anchorY: 1` pins the top edge — wrapped text grows downward instead of both ways. Use for titles and description blocks.

## Checklist before reporting done

1. Landscape branch unchanged: re-check every `:` side and `else` block, no drive-by cleanup.
2. No parenthetical notes in text.
3. Narrowest phone you can test: no text overflow, no overlapping buttons, skill bar doesn't cover the pause button.
4. Buttons are finger-tappable: shortest side ≥ 44px, or acceptable with padding.
5. With drag-scrolling, `dragGuard.active` must be on while dragging so release doesn't trigger buttons.
6. Run `python3 .claude/skills/tu-tien-dev/scripts/check_project.py`.
