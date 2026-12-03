---
name: hazard-volume
description: Use when lava, spikes, wind, pits, poison clouds, or other spatial gameplay hazards need authored volumes, stable overlap identity, tick/kill/push policy, and evidence independent from decorative meshes.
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

# Hazard volume

Ask: `tick-damage | instant-kill | push-field`.

## Ownership

The hazard owns its gameplay volume and effect policy. Decorative art is not the oracle. Hit filtering remains compatible with `hitbox-hurtbox` / `collision-layers`; recovery or fall policy may delegate to `fall-rules`.

## Contract

Publish:
- stable `hazard_id`
- authoritative volume shape/transform
- effect mode and project gameplay-clock policy
- target filters / immunity policy
- enter/stay/exit event identity
- cue/reference IDs used by presentation

For periodic effects, define the tick schedule from the project's gameplay clock and guarantee at-most-once application for one hazard/target/tick identity. Re-entering, pause/resume, streaming and rollback must not duplicate an already committed effect.

For instant-kill or forced recovery, the project defines the cue and recovery contract; this skill does not require one universal telegraph style.

## Acceptance

The same overlap event resolves once, independent of frame rate or decorative mesh overlap. The hazard's visible presentation may extend beyond the gameplay volume, but evidence can show the authoritative boundary, effect identity and target state that produced each application.
