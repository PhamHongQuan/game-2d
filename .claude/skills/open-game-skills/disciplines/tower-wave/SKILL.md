---
name: tower-wave
description: Use when a tower/defense-style mode needs lane or wave schedule identity, deterministic progression and clear ownership between mode goals, spawning, paths and participant kits.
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

# Tower wave

Ask the schedule style: lane-path, budget-wave, endless-ramp, authored-sequence, hybrid, or existing.

## Contract

Publish:
- stable `wave_schedule_id` and `schedule_revision`
- ordered wave/phase IDs or generation policy
- lane/path references and path revision
- start, advance, completion and reset conditions
- allowed scaling profile
- RNG stream reference if schedule generation is stochastic
- evidence for the tested schedule revision

## Ownership

`tower-wave` owns mode-level wave progression and lane objectives. `spawn-wave` owns individual dynamic entry scheduling and spawn visibility policy. Navigation/path owners define legal movement paths; participant kits and perception remain in their own skills.

## Rules

1. Wave structure may use counts, budgets, timers, objectives, triggers or other authored conditions; no single count/interval shape is universal.
2. The same schedule revision plus deterministic inputs resolves the same phase/wave identities.
3. Path/lane revision changes are explicit and cannot silently reinterpret a saved or replayed schedule.
4. Scaling changes use a versioned profile rather than mutating another system's timing/controls.
5. Retry/reset is idempotent and cannot duplicate already committed schedule transitions.

## Acceptance

A reviewer can identify the `wave_schedule_id`, revision, current phase/wave, lane/path revision, spawn owner and completion rule. Replaying deterministic inputs reproduces the same schedule decisions without requiring the presentation layer to be the oracle.
