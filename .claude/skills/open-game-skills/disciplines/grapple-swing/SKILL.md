---
name: grapple-swing
description: Use when an actor attaches to a point or body for pulling, swinging or traversal and the project needs stable latch identity, motion ownership, release semantics and collision-safe recovery.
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

# Grapple and swing

Ask the mode: latch-pull, pendulum, tow-object, tether, no-grapple, or existing.

## Contract

Publish:
- stable `grapple_session_id` and revision
- stable `latch_id` / target identity
- latch eligibility predicate and query owner
- explicit `motion owner` during attached states
- rope/constraint parameters owned by physics/project data
- `release request` identity and release velocity policy
- collision/fall/recovery behavior

## Ownership

This skill owns grapple state transitions and attachment intent. Aim/target query, physics constraints, character locomotion, camera collision and fall rules stay with their owners.

## Rules

1. Latch selection is deterministic for a declared candidate revision and cannot depend on render order.
2. While attached, exactly one system owns actor transform/velocity authority; character movement and rigid-body constraints do not fight each other.
3. Duplicate latch/release callbacks are idempotent by session/request identity.
4. Tagged-only, free-surface, assisted or authored targets are project modes, not universal defaults.
5. Release may land on navigation, dynamic geometry, water or another valid project surface; if not, the owning fall/recovery policy applies.

## Acceptance

Given the same `grapple_session_id`, latch candidate state and release request, the same target and state transitions occur. A reviewer can identify motion authority, release velocity source and which external owner resolves collision/recovery.
