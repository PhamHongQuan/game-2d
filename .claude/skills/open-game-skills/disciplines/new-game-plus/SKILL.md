---
name: new-game-plus
description: Use when an eligible game state may start another cycle with project-defined carry, reset, scaling and entry conditions that must remain auditable across saves and revisions.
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

# New game plus

Ask the cycle policy: carry-most, selective-carry, flags-only, remix, custom, or existing.

## Contract

Publish:
- stable `cycle_id` and cycle revision
- explicit `entry predicate`
- versioned `carry_manifest` of kept/reset/transformed state IDs
- destination save/profile policy
- difficulty/content profile references
- migration/backward-compatibility behavior
- evidence required to start the cycle

## Ownership

This skill owns cycle transition and carry mapping. `save-systems`/`save-integrity` own persistence safety, `difficulty-design` owns difficulty policy, and individual progression/economy systems own their canonical state.

## Rules

1. Eligibility is an authored project-state predicate; no single completion gate is universal.
2. Cycle creation is an idempotent transaction keyed by request/cycle identity.
3. Carry/reset uses stable state IDs and schema revisions, never UI order or translated labels.
4. Temporary test state is carried only when the selected policy explicitly includes it.
5. A changed carry manifest or ruleset increments revision and must not silently reinterpret an existing cycle.

## Acceptance

A reviewer can identify the `cycle_id`, revision, entry predicate, carry manifest and destination profile. Replaying the same committed transition cannot duplicate or silently drop carried state.
