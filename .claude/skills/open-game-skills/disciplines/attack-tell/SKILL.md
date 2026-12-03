---
name: attack-tell
description: Use when an attack, grab, area hazard, projectile, or one-shot-capable action becomes active before players receive a readable and accessible warning through the intended sensory channels.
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

# Attack Tell

This skill owns the **warning contract before logical activation**. `enemy-kit-balance` owns move balance; `action-feel` owns logical move timing; `camera-shots`/lock systems own framing.

## Modes

| Mode | Primary warning channel |
|---|---|
| pose-only | silhouette/pose change |
| pose-audio | pose plus authored sound cue |
| marked-aoe | spatial floor/beam/volume mark before activation |
| color-flash | color flash only as an additional channel |

The mode is project data. Do not assign universal warning modes by attack class.

## Timing contract

Publish `tell_start_tick` and `activation_tick` (or equivalent logical events). The warning must begin before the harmful/grab/activation event by the authored interval. Presentation interpolation may smooth the tell but cannot move logical activation earlier.

Channels are explicit: pose/motion, spatial mark, audio, haptic, text/icon, color. Accessibility settings may suppress some channels, so critical warnings need the project's required redundant channel policy. Color alone should not be the only mandatory channel when color accessibility requires another cue.

Off-screen policy is project-specific: camera reframing, edge indicator, audio cue, attack suppression, spawn policy or intentional unseen threat can all be valid when authored and tested.

## Acceptance

Log tell start, activation and channel availability for representative attacks. Test immediately-before/at activation boundaries, sound-disabled and reduced-flash/color-accessibility settings, plus off-screen conditions supported by the project. A VFX flash that begins on the activation tick is accent, not evidence of an earlier tell.
