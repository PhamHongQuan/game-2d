---
name: death-carry
description: Use when a death/defeat transition must define what state is kept, transformed, dropped or reset and where recovery resumes without conflating presentation, checkpointing or run rules.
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

# Death carry

Ask the policy: keep-all, partial-carry, recoverable-drop, run-reset, custom, or existing.

## Contract

Publish:
- stable `death_policy_id` and revision
- stable `death_event_id`
- carry/reset/drop manifest by stable state ID
- respawn/checkpoint source
- `drop/recovery record` identity when recovery exists
- commit boundary and retry behavior

## Ownership

`death-carry` owns state transformation caused by the death event. `save-checkpoint` selects recovery anchors, `roguelike-run` owns run lifecycle, inventory/economy owns item/currency transactions, and presentation owns audio/VFX.

## Rules

1. Each `death_event_id` settles exactly once; retries/resume cannot duplicate drops, grants or resets.
2. Carry/reset policy is versioned project data, not tied to one genre.
3. Recovery records persist or expire according to explicit policy and never depend on display labels or render objects.
4. A death transition cannot mark unrelated quest/boss/run completion unless that owner emitted the corresponding event.
5. Save commit failures leave an inspectable pending/retry state rather than half-applying the carry manifest.

## Acceptance

Given one death event, policy revision and starting state, the same carry/reset/drop result is committed exactly once and the reviewer can identify the recovery anchor, recovery record and any pending persistence work.
