---
name: stamina-clock
description: Use when sprint, dodge, charge, climb or other actions consume/regenerate a stamina-like resource and need explicit transaction identity, timebase and interruption/recovery policy.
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

# Stamina clock

## Compatible modes

`none` | `shared-bar` | `per-verb`

## Resource contract

Publish resource ID, min/max, action cost policy, spend/commit boundary, regeneration/decay **timebase**, delay/conditions, interruption behavior and UI event source.

Every spend/refund/regen grant is a named **transaction** or deterministically derived event identity. Retry/re-simulation/duplicate callbacks are **idempotent** for the same logical transaction.

## Rules

1. Action owners request/reserve/commit/cancel stamina; this skill does not decide whether an attack/dodge/sprint is otherwise legal.
2. Insufficient-resource behavior is project/action data: deny start, partial/alternate action, debt, exhaustion or another declared result.
3. Regeneration timebase is explicit (gameplay tick/time, real time, state-driven event, etc.) and obeys pause/hitstop policies chosen by the project rather than an implicit clock.
4. Interruption/refund policy is explicit so an action cannot spend twice or refund after a committed irreversible boundary.
5. HUD/accessibility presentation consumes authoritative resource/change events and cannot create resource state.

## Accept

Replay start/cancel/commit, exact-cost, insufficient, duplicate callback and pause/interruption cases. Ledger/trace balances reconcile from stable transaction IDs and the declared timebase.
