---
name: local-coop
description: Use when multiple local players share one game instance and the project needs stable player/device ownership, join/leave rules, camera policy and shared-state boundaries.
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

# Local co-op

Ask the presentation/control model: shared-camera, split-screen, take-turns, hybrid, or existing.

## Contract

Publish:
- stable `coop_session_id` and revision
- stable `player_id` and bound `device_id`
- join/leave request identity and eligibility
- camera/view policy per local player set
- shared versus per-player inventory/progression/input context
- respawn/reconnect behavior

## Ownership

This skill owns local player membership and device-to-player binding. `input-design` owns semantic actions, camera skills own camera behavior, inventory/progression own canonical state, and `performance-budget` owns presentation budgets.

## Rules

1. Join/leave/rebind requests are idempotent and cannot create duplicate players or leave one device controlling two unintended actors.
2. Shared-camera, split-screen and take-turns are project policies; presentation degradation strategy is owned by performance budgets, not hardcoded here.
3. Mid-session join may use onboarding, spectating or immediate control according to project policy; no universal re-tutorial rule.
4. Device disconnect preserves player identity long enough for the declared reconnect/fallback policy.
5. Shared resources use their owning transaction systems; local co-op does not invent a second inventory or progression truth.

## Acceptance

Given the same `coop_session_id`, membership revision and join/leave requests, the same player/device ownership results. A reviewer can identify camera policy, shared-state boundaries and reconnect behavior without inferring identity from screen index.
