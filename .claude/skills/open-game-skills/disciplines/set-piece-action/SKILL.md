---
name: set-piece-action
description: Use when an authored action sequence changes camera, control scope, movement constraints or staging and must hand control back deterministically without creating a second gameplay ruleset.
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

# Set-piece action

Ask the control model: full-control, constrained-control, rail, observation, hybrid, or existing.

## Contract

Publish:
- stable `set_piece_id` and revision
- entry/exit conditions
- control/handoff policy
- active gameplay owners during each state
- camera/presentation mode references
- retry/skip policy where applicable
- stable transition IDs and evidence

## Ownership

The set piece composes existing gameplay and presentation systems. It may narrow or transfer control according to project policy, but it does not redefine targeting, timing, traversal, collision or input semantics.

## Rules

1. Player input may be full, partial, contextual or absent for authored intervals; that is project data, not a universal requirement.
2. Control transitions consume fresh semantic input edges and do not replay held actions across handoff unless explicitly authored.
3. Presentation visibility does not define runtime legality; simulation behavior remains with its owning systems and the project's readability rules.
4. Duplicate transition callbacks are idempotent and cannot enter/exit the piece twice.
5. Skip/retry preserves legal game state and names any setup overrides used for testing.

## Acceptance

Given the same `set_piece_id`, revision and entry state, the same control owners and legal handoff transitions occur. A reviewer can tell when gameplay authority changes and whether the piece returned to the intended state without stale input or duplicated transitions.
