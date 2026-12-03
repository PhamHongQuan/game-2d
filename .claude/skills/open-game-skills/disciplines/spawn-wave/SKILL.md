---
name: spawn-wave
description: Use when dynamic participants enter an encounter from authored points, budgets or director pressure and the project needs stable wave identity, scheduling, visibility policy and replayable stop conditions.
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

# Spawn wave

Ask the scheduling mode: placed-only, authored-pack, wave-budget, director-pressure, hybrid, or existing.

## Contract

Publish:
- stable `wave_id` and `wave_revision`
- spawn-point/source IDs
- participant pool/table revision
- cadence/budget/stop conditions
- `spawn_visibility_policy`
- deterministic ordering/tie rules where multiple points are legal
- replay seed/stream reference when randomness is used
- completion/reset semantics

## Ownership

This skill owns when and where a scheduled participant enters. Encounter goals stay in `encounter-design`; difficulty may choose an allowed budget profile; RNG state stays in `rng-seed`; participant behavior stays with its own systems.

## Rules

1. Visibility and proximity policy is project data: off-camera, gated, telegraphed, diegetic, visible arrival or another authored mode can all be valid.
2. A point rejected by occupancy/collision/streaming checks is skipped or retried deterministically; never fall through to an arbitrary list order.
3. Duplicate schedule callbacks for the same request/wave identity cannot create duplicate entries.
4. Budget/cadence changes produce a new revision and preserve enough evidence to reproduce the tested sequence.
5. Debug/scripted population changes are labeled as setup evidence, not natural encounter flow.

## Acceptance

Given the same `wave_id`, revision, start state and RNG stream, the same legal scheduling decisions occur. The project can change pacing or visibility policy without silently changing participant identity, completion rules or another system's timing contract.
