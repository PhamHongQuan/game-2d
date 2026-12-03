---
name: plan-queue
description: Use when players pause or slow execution to author future commands and the project needs stable plan/command identity, validation, ordering and commit semantics without inventing a second simulation clock.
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

# Plan queue

Ask the planning mode: freeze-queue, soft-pause, live-plan, none, or existing.

## Contract

Publish:
- stable `plan_session_id` and plan revision
- stable `command_id` for each queued command
- actor/target/action references and authored parameters
- validation time and invalidation policy
- explicit `commit order` / concurrency semantics
- cancel/edit/confirm request identity
- execution owner and pause policy reference

## Ownership

`plan-queue` owns authored command intent and commit ordering. `pause-timescale` owns time policy. The action/combat/navigation system that receives a command owns whether and how it executes.

## Rules

1. Planning does not create another combat/simulation clock.
2. Commands may execute simultaneously, sequentially, dependency-ordered or actor-authored according to policy; same-tick execution is not universal.
3. Confirm/edit/cancel requests are idempotent by plan/request identity.
4. A command invalidated between planning and execution records a deterministic skip/replan/fallback result rather than silently retargeting.
5. Presentation order in the queue UI is not execution order unless explicitly authored.

## Acceptance

Given the same `plan_session_id`, revision, queued commands and confirm request, the same command set and commit order are produced. A reviewer can distinguish plan validity from the downstream systems that execute each action.
