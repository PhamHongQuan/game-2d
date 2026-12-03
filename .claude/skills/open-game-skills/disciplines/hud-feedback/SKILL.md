---
name: hud-feedback
description: Use when important gameplay state, action failure, danger, resource condition, objectives, or status changes are invisible, ambiguous, color-only, or buried behind menus.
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

# HUD Feedback

This skill owns **player-facing state communication**, not the underlying gameplay state or thresholds.

## Modes

| Mode | Information density |
|---|---|
| minimal | only project-defined critical state |
| combat-full | combat/resource/status state needed during action |
| sim-dials | denser simulation/management state |

Each HUD element names the authoritative source field/event and presentation priority. Thresholds such as low health, durability warning, ammo, heat or timer boundaries come from their owner (`durability-economy`, combat/resource systems, etc.); this skill does not hardcode them.

When an action fails, show an authored reason when useful: unavailable resource, cooldown, invalid target, blocked interaction, or another project state. Do not infer logic from animation alone.

Critical information is not encoded by color/hue alone when another distinguishable channel is required; use shape, icon, text, pattern, position, audio/haptic or another project-appropriate alternative. `a11y-controls` owns user preferences; `ui-hud-focus` owns interactive focus.

## Acceptance

Test critical states at their real source boundaries with color-reduced/no-audio/reduced-flash settings that the project supports. A player can identify the state and reason without opening an unrelated menu. Log source event/value and rendered indicator state; a screenshot alone does not prove timing correctness.
