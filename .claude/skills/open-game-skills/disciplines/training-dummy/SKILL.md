---
name: training-dummy
description: Use when an existing integration requests the legacy training-dummy entry or its dummy-block, record-replay, frame-display, or off modes and must map them to the canonical practice-room owner.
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

# Training dummy compatibility entry

This is a **compatibility entry**. [training-mode](../training-mode/SKILL.md) owns the practice-room contract, dummy state, record/replay, reset policy and training evidence.

## Legacy mapping

| Legacy mode | Canonical request |
|---|---|
| dummy-block | `training-mode`: dummy-block |
| record-replay | `training-mode`: dummy-record |
| frame-display | `training-mode` with frame/input display enabled by project data |
| off | no training-mode runtime behavior requested |

Preserve the live combat owners (`action-feel`, `hitbox-hurtbox`, `hitstun-recover`, etc.). Do not evolve cancel windows, hitboxes, dummy AI, reset behavior or frame formulas here.

## Accept

The legacy request resolves to `training-mode` plus the same live gameplay contracts; this alias adds no second training ruleset.
