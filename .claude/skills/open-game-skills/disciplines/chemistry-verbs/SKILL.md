---
name: chemistry-verbs
description: Use when verbs, materials or environmental properties combine into systemic reactions and the project needs a versioned reaction table with deterministic ownership and replayable outcomes.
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

# Chemistry verbs

Ask the simulation model: authored-reactions, property-table, systemic-sim, hybrid, or existing.

## Contract

Publish:
- stable `reaction_table_id` and revision
- stable property/material/verb IDs
- stable `reaction_id` for each authored or resolved reaction
- predicates, priority/tie rules and resulting state changes
- source event identity and idempotency policy
- RNG stream reference for stochastic outcomes

## Ownership

This skill owns reaction resolution from declared properties. Rendering, damage, navigation, inventory, puzzle and weather systems own their own resulting state; chemistry emits versioned reaction events rather than mutating unrelated systems ad hoc.

## Rules

1. New verbs/properties are added when they serve the project; there is no required multiplication count or maximum table size.
2. Multiple matching reactions resolve by explicit priority/tie policy, never container/render order.
3. The same source event/reaction identity cannot apply its consequence twice.
4. Puzzle teaching/solution policy remains in `puzzle-design`; the reaction table stays valid outside a specific puzzle unless scoped otherwise.

## Acceptance

Given the same table revision, source state and deterministic inputs, the same `reaction_id` and canonical outcome events are produced. Presentation changes do not alter the reaction result.
