---
name: save-integrity
description: Use when debug, capture, training, cheats, recovery, or validation sessions could contaminate a player's natural story progress or trusted evidence.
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

# Save integrity

This skill owns trust boundaries between save classes. It does not define the underlying schema or atomic write algorithm (`save-systems`).

## Modes

| Mode | What may be stored |
|---|---|
| story-slot | natural player progress only |
| lab-slot | debug grants, teleports, forced phases, synthetic items |
| capture-slot | reproducible snapshot plus disclosure of overrides |
| settings-only | controls, language, audio, accessibility; no progress |

## Rules

1. Name the destination class before applying cheats or forced state.
2. Debug/capture mutations never autosave into a story slot.
3. Copying lab/capture state into story is an explicit developer action with confirmation and provenance, never an implicit merge.
4. Difficulty overrides and validation helpers use dedicated metadata rather than impersonating natural unlock flags.
5. Cloud sync preserves slot class and never upgrades lab/capture state into trusted story progress.
6. Recovery from a corrupt story save may choose an earlier verified story generation; it must not silently substitute a lab/capture slot.

## Acceptance

Run a debug session that teleports, grants items and changes difficulty, then verify the prior story generation is byte/logically unchanged. Export capture evidence and confirm override provenance is present. Simulate cloud/recovery selection and verify only matching trust classes are candidates.
