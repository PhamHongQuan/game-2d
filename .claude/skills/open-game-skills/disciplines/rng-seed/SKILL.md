---
name: rng-seed
description: Use when procedural generation, combat rolls, loot, replays, rollback, or deterministic tests require reproducible random streams that remain stable across refactors and resimulation.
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

# RNG seed

A seed is only one part of a reproducibility contract.

## Stream contract

Publish the RNG algorithm/version plus stable named streams for domains whose call order must not affect each other, for example `world`, `combat`, `loot`, `cosmetic`. Derive child stream seeds from stable semantic identifiers, not mutable container iteration order.

Each stream has serializable state or a counter/index that can be snapshotted. A replay or rollback snapshot restores the exact stream state/counter for the rewind tick; reseeding from a root seed and hoping the same number of calls occurred is not sufficient.

Random draws happen on the logical simulation path that owns the outcome. Render-only variation uses a separate presentation stream and must not mutate gameplay RNG.

## Replay identity

A reproducible replay records at least the game/simulation version, RNG algorithm/version, root/run identity, initial deterministic state/config, named stream derivation rules, logical tick/input trace, and any authoritative external events. If rules or algorithm change, treat old replays as a different compatibility version rather than silently producing new outcomes.

## Acceptance

Run the same recorded initial state + inputs twice and compare deterministic state hashes and every named RNG stream state at checkpoints. Insert an unrelated cosmetic random draw and verify combat/loot results do not change. Snapshot mid-run, restore, and reproduce subsequent draws exactly. Unrun engine/platform replays stay `not-run`.
