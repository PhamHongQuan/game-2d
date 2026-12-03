---
name: pixel-animation
description: Use when sprite animation disagrees with attack timing, hitstop skips cells, or pixel-art clips need an explicit gameplay-frame mapping.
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

# Pixel animation

A hitbox is the attack volume; a hurtbox is the vulnerable volume. Do not switch vulnerability on only because a slash is active. Author each volume independently on the gameplay timeline; sprites illustrate those decisions.

## Implementation

Map each cell to a pose and a positive duration in logical ticks. A cell may last several ticks; sheet FPS is not the simulation frequency. Publish startup, active and recovery intervals independently of presentation blends. The visible contact pose must agree with the active hitbox on the same gameplay tick.

Hitstop holds the current pose for the affected actor. Input sampling continues under [action-feel](../../disciplines/action-feel/SKILL.md). Smears and palette swaps do not change active intervals, vulnerability or invulnerability unless explicitly authored as gameplay data.

## Accept

Step through the attack with both volumes visible: startup and recovery have the declared hurtboxes, and the attack hitbox is active only in its interval. Hold a cell for multiple ticks without producing duplicate hits. Change render FPS and confirm the logical contact tick is unchanged. Hitstop resumes the held pose without skipping to idle.
