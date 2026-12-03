---
name: status-ailment
description: Use when burn, poison, slow, stun, silence, buffs/debuffs or other actor statuses need stable instance identity, stacking, ticking/timebase, cleanse, expiry and gameplay-effect ownership.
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

# Status ailment

## Compatible modes

`none` | `timed-dot` | `crowd-control` | `mixed`

## Status instance contract

Each applied effect gets a stable **status instance ID** or deterministic key and publishes status type/source, magnitude, **stack** policy, duration/expiry, tick policy and declared **timebase**, affected gameplay properties, cleanse/dispel categories and end reason.

## Stack policy examples

`replace` | `refresh-duration` | `add-duration` | `add-stack-to-cap` | `independent-instances` | project-defined

The project chooses per status; do not infer stacking from repeated callbacks.

## Rules

1. Tick/duration timebase is explicit and defines pause/hitstop/slow/suspend behavior; statuses do not automatically use the combat logic clock.
2. Crowd-control/action denial routes to the authoritative movement/action/input-state owners through named effects rather than freezing arbitrary presentation systems.
3. Re-applying, cleansing and expiring are idempotent by status identity; duplicate network callbacks cannot double a tick or cleanse unrelated instances.
4. `cleanse` specifies target categories/instances and resulting legal state; presentation/HUD follows status events and is not the source of truth.
5. Chain/lock behavior is project balance data with explicit immunity/diminishing/escape policy where desired; do not mandate one universal anti-lock rule.

## Accept

Replay exact-boundary apply/tick/stack/refresh/cleanse/expiry plus duplicate callback and pause/timebase cases. Status instance IDs explain every resulting property/state change and end reason.
