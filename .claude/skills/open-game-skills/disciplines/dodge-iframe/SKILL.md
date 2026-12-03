---
name: dodge-iframe
description: Use when a dodge, roll, step, dash, or similar defensive move needs explicit invulnerability timing and attack-class eligibility rules.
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

# Dodge iframe

Choose: `none` | `roll-iframe` | `step-iframe`.

Publish a half-open invulnerability interval on the logical dodge state, plus the attack classes it ignores (for example strike/projectile/throw). Invulnerability is an **eligibility rule** evaluated by hit resolution; do not require deleting hurtbox geometry, because hurtboxes may still be needed for debug, proximity, grabs or classes the dodge does not ignore.

Direction is sampled from the project's published input point (commonly dodge activation) and may be locked or steerable according to data. Camera/mouse look changes direction only when the selected control scheme says so. Resource cost belongs to `stamina-clock`.

Parry timing belongs to `parry-guard`, not this skill.

## Accept

Draw the dodge interval and eligibility mask on the logical clock. Test contact immediately before, at the start, at the end and immediately after the interval for every relevant attack class. A late dodge remains hittable; changing render FPS does not move the eligibility boundaries.
