---
name: stealth-info
description: Use when stealth perception state needs readable cones, suspicion, sound/light indicators or threat lanes without letting HUD presentation create, widen or bypass the underlying perception truth.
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

# Stealth info

Ask: `cone-alert | suspicion-meter | full-sim-sound`.

## Ownership

`enemy-perception` owns detection/suspicion truth. `enemy-ai` owns state transitions after perception. `stealth-info` consumes authorized perception data and decides how much of it the player may see, hear or otherwise perceive.

## Contract

Publish:
- stable observer/target IDs
- perception revision
- authorized presentation channel IDs
- source reason categories such as visual, sound, light or project-defined
- optional normalized suspicion/threshold data from the perception owner
- display latency/smoothing policy that cannot alter source state

Detection is not universally `cone + light + noise`, stealth failure is not universally combat/reset, and instant failure is not universally disabled. Those are project design choices.

## Runtime rules

1. A HUD cone/meter is derived presentation, not a detection query.
2. Occluded/unknown information remains constrained by the perception owner's visibility policy.
3. Presentation smoothing may delay or interpolate a display but cannot feed back into the authoritative suspicion value.
4. Localization/color/audio alternatives preserve meaning without changing detection truth.
5. Stale observer/target revisions are discarded instead of presenting ghost threat state.

## Acceptance

For the same authorized perception snapshot and UI policy revision, the same canonical information is exposed. Disabling or changing HUD presentation does not change who detects whom, and evidence can name the authoritative perception reason separately from the display cue.
