---
name: tactics-stealth
description: Use when a real-time squad or multi-actor stealth game must compose perception, information, planning, movement and ranged/melee actions without hardcoding one specific cone model or command cadence.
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

# Tactics stealth

Ask which project modes already exist: perception model, information presentation, planning/queue mode, movement/stance model, ranged/melee action owners, and alert-sharing policy.

## Contract

Publish:
- stable `stealth_scenario_id` and revision
- actor/squad identities and authored role capabilities
- perception policy reference from `enemy-perception`
- information/presentation policy reference from `stealth-info`
- planning/commit policy from `plan-queue` when commands are queued
- action owners for movement, melee and ranged resolution
- alert/noise propagation policy and stable event identity
- fail/recovery/reset policy

## Ownership

`tactics-stealth` owns composition of a multi-actor stealth scenario. It does not redefine sight/hearing truth, shot resolution, queue timing, locomotion, HUD cones or enemy target selection.

## Rules

1. Inner/outer cones, continuous suspicion, light/noise fields or other perception models are project data; dual-cone stealth is not universal.
2. Crawl/stand visibility, stance speed and cover behavior come from the owning perception/locomotion policies rather than genre assumptions.
3. A noise or alert event affects only recipients selected by the authored propagation policy; one loud action does not universally alert the whole map.
4. Queued commands follow `plan-queue` commit ordering. They are not required to start on the same logical tick.
5. Melee, ranged, enemy-fire and targeting keep their own stable action/event identities and clocks.
6. Tactical UI may visualize authorized information but cannot grant NPCs knowledge or modify perception truth.

## Acceptance

Given the same scenario revision, actor state, perception/alert inputs and queued command set, the same scenario-level transitions and delegated action requests are produced. Changing tactical UI presentation or render cadence does not change who perceived what, which commands committed, or the authoritative action outcomes.
