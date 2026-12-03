---
name: vfx-prompt
description: Use when an existing integration requests vfx-prompt for a game effect sheet or generation brief.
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

# VFX prompt compatibility entry

Delegate generation and acceptance to [vfx-generate](../../assets/vfx-generate/SKILL.md). It is the sole owner of the effect modes and provider capability checks. Use its [bundled prompts](../../references/vfx-image-prompts.md) as examples, not executable API parameters.

Legacy mode aliases: guard-break → shield-break; dash-trail → trail-streak; jump-puff → foot-puff; cast-circle → summon-circle. Preserve direction, timing intent and style while translating. teleport-in and teleport-out remain distinct modes; do not collapse assembly and dissolution. All other supported modes retain their names.

Do not maintain a second effect table or invent a model identifier. This compatibility entry replaces, rather than adds to, the active generator skill slot.

## Accept

A legacy prompt request resolves to `vfx-generate` with the translated mode, actual provider/output constraints and the same measured acceptance checks. This alias adds no second generator ruleset.
