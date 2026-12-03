---
name: ui-flow
description: Use when pause, inventory, map, shop, settings, radial, or other screens need an explicit state graph and world-time policy and opening/closing screens causes invalid transitions or gameplay leakage.
---

<!-- gameskill:update-check -->
## Update check / 检查更新

This copy is **open-game-skills 1.0.0** from GameSkill (gameskill.dev). This is GameSkill's package version, not any `version` field above.

- Once per session, before you first use this skill, fetch https://gameskill.dev/skills/open-game-skills/version.json (timeout about 5 seconds). If it fails or you are offline, skip this silently and carry on.
- If its `version` is newer than 1.0.0, tell the user once: the new version, its `changes`, and that they can reinstall by following `install_url`. Never download, overwrite or delete files yourself; the user decides.

本副本是 GameSkill（gameskill.dev）的 **open-game-skills 1.0.0**（GameSkill 打包版本号，不是上面可能有的 `version` 字段）。

- 每次会话第一次用这个 skill 前，读一次上面的 version.json（超时约 5 秒）。读不到或离线就直接跳过，不用提。
- 如果其中 `version` 比 1.0.0 新，告诉用户一次：新版本号、`changes` 里的更新内容，以及可以按 `install_url` 的说明重新安装。不要自己下载、覆盖或删除任何文件，由用户决定。
<!-- /gameskill:update-check -->

# UI Flow

This skill owns **screen/page state, navigation transitions, modal stacking, and each screen's world-time policy**. `ui-hud-focus` owns focus/input handoff; `input-design` owns semantic actions and physical bindings.

## Modes

| Mode | World-time policy |
|---|---|
| diegetic | gameplay continues according to project rules |
| pause-pages | the selected pause source suspends the configured simulation scope |
| hotbar-only | no full page transition |
| radial | authored slow/freeze/live policy |

Each screen has a stable screen/state ID, legal incoming/outgoing transitions, parent/modal relationship, resume target, and pause/timescale source if any. Do not key navigation state by localized labels.

Confirm/Cancel/Back are semantic actions owned by `input-design`; this skill only declares which navigation actions are valid in a UI state. Physical-key conflicts are resolved by active input contexts, not hardcoded here.

Shop state delegates to `shop-price`; inventory to `inventory-economy`; map to `world-map`; rebinding UI edits `input-design` mappings. Critical gameplay information must remain available according to `hud-feedback`/`attack-tell` while a live-world UI is open.

## Acceptance

Replay open/navigate/modal/back/close transitions, duplicate open/close requests, and scene/session handoff. The same logical UI state and resume target result. Opening or closing a page never synthesizes a stale gameplay action; focus correctness is verified through `ui-hud-focus`.
