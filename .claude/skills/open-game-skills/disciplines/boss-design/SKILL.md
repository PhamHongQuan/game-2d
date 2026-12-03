---
name: boss-design
description: Use when a boss or major encounter needs a clear exam, phase/state structure, authored risk/readability policy and recoverable transitions without copying a shipped encounter or forcing universal phase rules.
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

# Boss design

Ask the project role first: duel, puzzle-gate, hunt, raid, spectacle, hybrid, or existing.

## Contract

Publish:
- stable `boss_encounter_id` and revision
- exam/goal statement
- phase or state graph with stable state IDs
- entry/exit/fail/retry policy
- authored risk/readability policy
- arena dependencies and required taught verbs
- resource/reset rules owned by their respective systems

## Ownership

Boss design owns encounter composition and state transitions. `attack-tell` owns warning contracts, `enemy-kit-balance` owns move-kit tuning, `difficulty-design` owns difficulty policy, and camera/combat/resource skills retain their own truth.

## Rules

1. Telegraph/readability is authored from threat, pacing, player capability and accessibility needs; there is no universal damage-to-windup formula.
2. A phase may change space, goals, move combinations, resources, presentation or another authored dimension; it does not need to fit one template.
3. Required tools/verbs must have a recoverable availability path or an explicit fail/retry path.
4. Story placement, optionality and relative difficulty are project progression decisions, not boss invariants.
5. Phase transitions are idempotent and use stable transition identity so duplicate callbacks cannot advance twice.

## Acceptance

Given the same boss revision and starting state, a reviewer can identify the intended exam, legal state transitions, risk/readability policy, recovery path and which external skills own timing, targeting, resources and presentation.
