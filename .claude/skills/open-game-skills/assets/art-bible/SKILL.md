---
name: art-bible
description: Use when a project lacks a stable visual-style contract across silhouettes, palettes, generated art, UI, enemies, or cosmetic skins.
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

# Art bible

Ask the column:

| Column | Lock |
|---|---|
| silhouette-family | one body read at a glance |
| palette-lock | published colors, no surprise neon |
| generated-draft | generated art stays draft until type-appropriate validation passes |

## Rules

1. Enemies of the same job share a silhouette family so attack-tell still reads.
2. UI fonts and combat text follow game-localization, not the key-art typeface if it goes tofu.
3. Generated textures get a compress pass then a pose/collision check (model-pipeline rule 9).
4. Skins in sprite-skin stay inside the palette-lock.
5. Do not paste a franchise style guide. Columns only.

## Accept

A new elite is readable as "elite" in graybox. A generated asset stays draft until the validation appropriate to its type is complete; generated meshes use model-pipeline cleanup/retopo when required.
