---
name: survival-needs
description: Use when hunger, thirst, fatigue, temperature, shelter or similar needs affect play and the project needs explicit meters, timebase, thresholds and delegated consequences.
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

# Survival needs

Ask which needs exist and whether they are cosmetic, advisory, gating, attritional, fail-state, hybrid, or existing.

## Contract

Publish:
- stable `needs_policy_id` and revision
- meter/state IDs and ranges
- declared timebase and pause/suspend policy
- threshold/effect policy for each state
- source/sink transaction identity where resources are consumed
- persistence behavior and UI/accessibility signals

## Ownership

This skill owns need-state progression and threshold events. `rest-site`, inventory/economy, health/damage, weather and durability remain separate owners and consume those events through explicit mappings.

## Rules

1. Depletion consequences are project data: warning, debuff, gating, resource conversion, fail state or no consequence are all valid when declared.
2. Need progression does not silently use render time or a different combat clock.
3. Pause, hitstop, sleep, fast-forward and suspend behavior are explicit per policy.
4. Duplicate consumption/tick events with the same identity do not double-apply.
5. UI meter presentation is not the canonical meter value.

## Acceptance

A reviewer can identify the needs policy/revision, timebase, threshold/effect mapping, persistence and source transactions. Replaying the same canonical ticks/events produces the same need-state transitions independent of HUD rendering.
