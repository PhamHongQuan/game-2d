---
name: move-tell
description: Use when an existing integration requests the legacy move-tell entry or pose-audio, color-flash, both, or none modes and the request must map to the canonical attack warning contract.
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

# Move tell compatibility entry

This is a **compatibility entry**. [attack-tell](../attack-tell/SKILL.md) owns warning timing, channel availability, accessibility and activation-boundary evidence.

## Legacy mapping

| Legacy mode | Canonical handling |
|---|---|
| pose-audio | `attack-tell`: pose-audio |
| color-flash | `attack-tell`: color-flash as an authored additional/eligible channel |
| both | `attack-tell`: use the project's required multi-channel warning policy |
| none | no warning contract is requested for this move; invalid if another project rule requires one |

Do not keep a second frame threshold, “human reaction” constant, tell duration, screen-coverage rule or move-class policy here. Move balance stays with its design owner and logical activation stays with `action-feel`/the move state.

## Accept

The legacy mode resolves to `attack-tell` or an explicit no-warning project decision, with no duplicated timing/accessibility rules in this alias.
