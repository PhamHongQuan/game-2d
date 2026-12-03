---
name: visual-novel-ui
description: Use when dialogue presentation needs portraits, nameplates, text advance, auto-play, skip, backlog, choice UI, or read-state behavior and those controls can skip choices, lose line identity, or diverge after localization.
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

# Visual Novel UI

This skill owns **dialogue presentation and reading controls**, not narrative branch facts. `dialogue-flags` owns persistent branch outcomes; `game-localization` owns localized strings; `ui-hud-focus` owns interactive focus.

## Modes

| Mode | Reading control |
|---|---|
| page-click | explicit advance action |
| auto-play | authored auto-advance timing with user stop/pause |
| backlog | read-history viewer |

Every displayed line/choice references stable dialogue/line/choice IDs; localized text and screen position are presentation, not identity. Backlog records the seen line identity plus the locale/text version needed by project policy.

Skip/auto operate only over states marked skippable/read by the narrative system. A pending choice is an interactive state and cannot be auto-accepted or silently skipped. Choice focus/confirm/cancel follows `ui-hud-focus` and `input-design`.

Portrait/nameplate/speaker indicators reference stable speaker/asset IDs and localized labels through `game-localization`. Runtime language changes preserve current line/choice identity and branch state.

## Acceptance

Test manual advance, auto stop/resume, skip into a pending choice, backlog after localization switch, duplicate input edge and save/reload at a choice. The same stable line/choice IDs and `dialogue-flags` state remain intact; auto/skip never commits a choice without the authored action.
