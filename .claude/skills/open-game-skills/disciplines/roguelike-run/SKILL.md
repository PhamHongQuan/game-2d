---
name: roguelike-run
description: Use when a run-based mode needs stable run identity, ruleset revision, seed/stream provenance, reset semantics and explicit meta carry without leaking temporary state between runs.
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

# Roguelike run

Ask the run model: reset-heavy, meta-progression, daily-seed, persistent-world-run, hybrid, or existing.

## Contract

Publish:
- stable `run_id` and `ruleset_revision`
- start snapshot/template revision
- seed plus owned `RNG stream` references
- explicit `meta carry policy`
- run-local versus persistent state IDs
- completion/reset/abandon predicates
- persistence/checkpoint integration

## Ownership

This skill owns run lifecycle boundaries and which state is run-local versus persistent. `rng-seed` owns RNG algorithm/stream state, `death-carry` owns death transformation, and save/progression systems own their canonical persistence.

## Rules

1. A run starts from the authored start template/persistent context; it does not have to be universally "clean."
2. Meta progression may affect future runs according to the published policy; mid-run changes require an explicit rule/revision rather than hidden mutation.
3. Daily/fixed/generated seeds publish enough stream provenance for replay.
4. Reset/abandon/completion transitions are idempotent and cannot grant or clear state twice.
5. A ruleset or start-template change increments revision so old replays/saves are not silently reinterpreted.

## Acceptance

A reviewer can identify `run_id`, ruleset revision, start template, RNG stream provenance, run-local state and meta carry policy. Replaying deterministic inputs does not inherit unrelated temporary state from another run.
