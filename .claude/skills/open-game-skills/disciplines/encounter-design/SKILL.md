---
name: encounter-design
description: Use when a room, arena, hunt, ambush or non-boss challenge needs an explicit state/beat graph, entry/exit rules, composition goals and evidence without forcing one universal encounter shape.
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

# Encounter design

Ask the intended role: traversal pressure, teaching, resource test, elite challenge, ambush, arena, hunt, hybrid, or existing.

## Contract

Publish:
- stable `encounter_id` and revision
- goal and completion condition
- state/beat graph with stable beat IDs
- participant/spawn references
- entry, fail, retry, reset and exit policy
- resource assumptions and rewards only if the project uses them
- evidence needed to prove the authored goal

## Ownership

Encounter design composes existing systems. `spawn-wave` owns dynamic spawn scheduling, `enemy-kit-balance` owns kits, `difficulty-design` owns scaling policy, and loot/economy systems own grants.

## Rules

1. An encounter may test one concept or several interacting concepts; composition is authored, not universally capped at one idea.
2. HP, count, geometry, information and resource pressure are valid only when tied to the stated goal and owner contracts.
3. Rewards are optional project data; do not require a drop to compensate a spend.
4. Reset/retry transitions are idempotent and do not duplicate participants or grants.
5. Record what was actually tested; a scripted setup does not prove a natural route into the encounter.

## Acceptance

Given the same `encounter_id`, revision and starting state, a reviewer can reproduce the legal beat transitions, identify completion/failure, and distinguish encounter composition from spawn, difficulty, combat and reward ownership.
