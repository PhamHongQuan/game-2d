---
name: roster-select
description: Use when one or more players choose characters/loadouts from a roster and the project needs stable selection identity, availability predicates, ready/commit behavior and presentation-independent state.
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

# Roster select

Ask the selection model: single-pick, multi-pick, draft, random, blind, unlock-grid, custom, or existing.

## Contract

Publish:
- stable `roster_id` and roster revision
- stable character/loadout IDs
- stable `selection_id` per participant/request
- availability/eligibility predicate
- selection/change/cancel/random policy
- explicit `ready/commit` boundary
- tie/conflict policy when exclusivity exists

## Ownership

This skill owns selection state and commit lifecycle. Character gameplay data, unlock/progression state, cosmetics and input bindings remain with their owners.

## Rules

1. Selection/ready callbacks are idempotent by `selection_id` and request identity.
2. Blind, random, duplicate picks, bans and exclusivity are project modes; none are tied to one genre.
3. UI highlight, portrait order or color does not become canonical selection truth.
4. Roster revision changes define compatibility/migration for saved presets or pending selections.
5. A committed selection is immutable for that start request unless an explicit unready/reopen transition occurs.

## Acceptance

Given the same roster revision, eligibility state and selection requests, the same committed roster result occurs. Duplicate ready callbacks do not start twice, and presentation changes do not alter selected IDs.
