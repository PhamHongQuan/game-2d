---
name: day-night
description: Use when world time changes lighting, schedules, availability, stealth, spawning or other systems and the project needs one versioned clock contract with explicit consumers.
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

# Day night

Ask the mode: cosmetic, scheduled-world, gameplay-linked, externally-driven, hybrid, or existing.

## Contract

Publish:
- stable `time_cycle_id` and revision
- clock source and time scale/pause policy
- canonical time state and boundary definitions
- stable transition identity for dawn/day/dusk/night or project equivalents
- persistence/suspend behavior
- list of authorized effect consumers

## Ownership

`day-night` owns canonical world-time state and transition events. Lighting, spawn schedules, stealth, weather, quests and audio consume that state through their own skills. It does not rewrite combat clocks or save bytes.

## Rules

1. A transition is emitted once for a given state boundary/revision; resume or duplicate callbacks cannot replay it accidentally.
2. Time skips, sleeps and scripted jumps declare source and resulting transition sequence.
3. Save/load restores canonical time plus policy revision; presentation interpolations are not the source of truth.
4. Systems may ignore world time or depend on it according to project policy; neither choice is universal.

## Acceptance

Given the same `time_cycle_id`, revision, clock source and start state, the same canonical time and transition identities result. Consumers can change presentation or schedules without becoming a second time owner.
