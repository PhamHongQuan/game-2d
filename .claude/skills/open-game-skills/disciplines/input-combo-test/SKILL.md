---
name: input-combo-test
description: Buttons that work alone can fail together. Ask tap-only vs move-look vs menu-vs-play vs unplug-mid. Browser and pad both need combo rows.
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

# Input combo test

Ask the column:

| Column | Pair to prove |
|---|---|
| tap-only | each verb once |
| move-look | walk + look / aim at once |
| menu-vs-play | inventory / pause does not eat attack |
| unplug-mid | pad or pointer lock drops mid-move |

## Rules

1. Phone that can walk but cannot look is a fail. See browser-input.
2. Menu open must park gameplay reads. Closing must not dump a buffered attack. See cutscene-handoff.
3. Reload and interact are different keys. Empty mag must not fire interact.
4. Two players / two pads: each pad owns one actor. See local-coop.
5. a11y hold-to-toggle is a published column, still needs the same combo rows.

## Accept

A tape shows move+look, attack then menu, menu then attack, and an unplug that recovers. Single-button greens are not enough.
