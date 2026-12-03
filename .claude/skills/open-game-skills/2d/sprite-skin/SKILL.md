---
name: sprite-skin
description: Use when a 2D character needs cosmetic atlas-slot, skeletal-skin, or palette swaps while gameplay collision, timing, and stats must remain unchanged.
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

# Sprite skin

Ask the column:

| Column | What swaps |
|---|---|
| atlas-slot | one region in a sprite sheet |
| spine-skin | Spine skin / slot attachment |
| palette-swap | colors only |

Use with [spine-skeletal](../spine-skeletal/SKILL.md). Do not load a missing `spine-2d` path.

## Rules

1. Skin is paint. Hitbox/hurtbox geometry is owned by `hitbox-hurtbox`; collision filters/layers are owned by `collision-layers`.
2. A paid skin is cosmetic. See game-monetization. No paid i-frames.
3. Atlas pack by draw order. Missing attachment falls back to a published default, not a crash.
4. After swap, re-check socket names (weapon, hand) against model-pipeline / character-rig contracts.
5. Pixel-animation sheets use atlas-slot, not a second skeleton.

## Accept

Swap skin in the pause menu: same hitbox, same cancel window. A missing slot shows the default arm, not a hole in the hurtbox.
