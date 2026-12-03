---
name: enemy-fire
description: Use when an enemy ranged attack needs an authored fire-pattern profile, stable burst/shot identity, target snapshot and deterministic spread/suppression behavior without owning target selection or hit resolution.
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

# Enemy fire

Ask: `burst | suppress | accurate`.

## Ownership

`enemy-fire` owns fire-pattern scheduling. `target-priority` supplies the target decision, `attack-tell` supplies authored warning contracts when required, `projectile-hitscan` resolves shots, and `rng-seed` owns replayable random streams.

## Contract

Publish:
- stable `fire_pattern_id` + revision
- `fire_sequence_id`
- target ID / aim snapshot source
- ordered shot IDs or shot slots
- timing/recovery data from the project gameplay clock
- spread/suppression parameters and RNG stream ID when stochastic
- interruption/cancel conditions

Burst length, suppression accuracy, first-shot warning policy, crouch/cover modifiers and reload behavior are project data. Do not assume one universal pattern.

## Runtime rules

1. A shot slot commits at most once for one fire sequence.
2. Stale target snapshots follow the project's retain/reacquire/cancel policy; render order is not authority.
3. Random spread consumes the declared RNG stream so replay can reproduce shot directions.
4. Player invulnerability/filtering remains with its gameplay owner.
5. Presentation muzzle flash/tracer does not schedule or confirm the shot.

## Acceptance

Given the same pattern revision, target snapshot, gameplay-clock state and RNG stream state, the same ordered shot requests are produced. Interrupted/retried sequences cannot duplicate committed shot slots.
