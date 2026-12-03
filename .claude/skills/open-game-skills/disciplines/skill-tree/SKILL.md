---
name: skill-tree
description: Use when a progression graph unlocks verbs, modifiers or capabilities and the project needs stable node identity, prerequisites, cost transactions, respec rules and migration-safe revisions.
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

# Skill tree

Ask the graph model: linear, branch, web, loadout-grid, hybrid, or existing.

## Contract

Publish:
- stable `tree_id` and tree revision
- stable `node_id` for every node
- versioned `prerequisite graph`
- cost/resource references and unlock effects
- respec/refund policy
- persistence/migration behavior
- evidence for locked/unlocked boundary states

## Ownership

This skill owns progression graph eligibility and unlock transaction intent. Currency/inventory owners settle costs, gameplay skills own the unlocked effects, and save systems own persistence bytes.

## Rules

1. A node may unlock verbs, modifiers, recipes, permissions, slots or other authored effects; no single node type is universal.
2. Spend plus unlock is atomic from the player's perspective: failure cannot consume cost without the corresponding committed node state.
3. Duplicate unlock requests for the same transaction/node identity are idempotent.
4. Prerequisite evaluation uses stable node IDs and revision, never UI position or translated names.
5. Tree revisions include migration rules so existing profiles are not silently invalidated.

## Acceptance

Given the same `tree_id`, revision, resource state and unlock request, the same eligibility and committed node result occurs. A reviewer can identify prerequisites, cost owner, effect owner and refund/respec behavior.
