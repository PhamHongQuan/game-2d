---
name: knockback-launch
description: Use when hits need authored pushback, launch arcs, gravity, airborne stun, or juggle trajectories after the applicable hitstop policy resolves.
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

# Knockback launch

This skill owns intended launch parameters, not body collision response.

Choose:

| Mode | Output |
|---|---|
| ground-push | planar initial velocity/impulse plus decay or stop rule |
| launch-arc | initial velocity/impulse, gravity and airborne state |
| custom-trajectory | explicitly authored curve/solver when the project requires it |

Publish whether launch begins immediately or after participant hitstop reaches the required state. Store vector/impulse, gravity, air-stun and any air-control rule in gameplay data, not animation clip length.

`knockback-body` owns wall/floor sweeps and stop/slide/splat response. `hitstun-recover` owns action lock/recovery. `combo-design` owns juggle-route budgets. Player and enemy may share a formula, but symmetry is a project choice rather than a universal rule.

## Accept

For each representative launch, log initial state, launch tick, velocity/impulse, gravity and expected contact window; replay it at different render rates. The measured arc is stable, and changing animation duration does not change physics. Collision penetration is validated separately by `knockback-body`.
