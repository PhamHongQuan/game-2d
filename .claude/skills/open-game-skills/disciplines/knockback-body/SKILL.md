---
name: knockback-body
description: Use when a character or enemy must physically traverse knockback or launch motion without tunneling, embedding in walls, or losing deterministic floor/wall response.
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

# Knockback body

Pairs with `knockback-launch`: launch owns the intended trajectory parameters; this skill owns collision-safe body motion.

Use the gameplay collision proxy published for the actor. If knockback uses a different proxy from locomotion, declare why and test the transition; do not silently switch shapes because a costume is larger.

## Collision response

Sweep/continuous-test the displacement required by the target physics system rather than teleporting through geometry. Publish wall response as one of:

| Response | Result |
|---|---|
| stop | consume blocked component and stop/settle |
| slide | project remaining motion along the contact surface |
| splat-state | enter an authored wall reaction when speed/angle/state thresholds match |

`splat-state` is a reaction state, not a reference to a nonexistent skill. Its stun/recovery timing is owned by `hitstun-recover`.

Floor contact publishes the landing event consumed by `landing-lag`. Slopes, moving surfaces and corners need the same collision evidence as flat floor.

## Accept

Sweep representative launches into thin walls, corners, slopes and floor at the maximum supported displacement. The body never ends embedded or on the wrong side of geometry; wall response and landing tick are reproducible. Draw the collision proxy and contact normal at takeoff, impacts and landing.
