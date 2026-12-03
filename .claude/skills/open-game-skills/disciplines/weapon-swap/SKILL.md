---
name: weapon-swap
description: Use when equipped weapon/tool identity can change during play and swap start/commit/cancel, sockets, action interruption, ammo/resources and presentation handoff need an explicit state contract.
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

# Weapon swap

## Compatible modes

`instant-holster` | `commit-swap` | `no-swap`

Timing values are project data; “instant-holster” is a behavior direction, not a universal frame count.

## Swap contract

Publish source **weapon ID**, target weapon ID, requested/committed equipped state, start/commit/end/cancel boundaries, legal action/cancel conditions, **interruption** behavior, socket/attachment requirement, ammo/resource ownership and fallback if the target asset/socket is unavailable.

## Rules

1. Whether swap is represented as a move/state/instant transaction is project/action data. `action-feel`/input state owners decide interaction with attacks/blocks/charges.
2. Held/charge/block state transfer or cancellation is explicit per action/weapon; do not assume all held state dies.
3. Gameplay hitboxes/projectiles use the committed weapon/action state and their own active windows, not the presentation moment a model becomes visible.
4. `model-pipeline`/`character-rig` owns **socket** compatibility. Missing required asset/socket follows declared fallback/error and cannot silently float.
5. HUD, animation and audio consume swap state/events and may present with latency/blending; they do not have to “swap on the same logic frame” to be correct.
6. Duplicate swap requests and interruption races settle deterministically to one equipped weapon/state.

## Accept

Test swap/cancel/interruption/focus loss/asset failure and duplicate requests from each allowed source state. Log committed weapon ID, state boundary and socket/resource outcome; no stuck action or double equip occurs.
