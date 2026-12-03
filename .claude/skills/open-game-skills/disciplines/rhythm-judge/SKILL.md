---
name: rhythm-judge
description: Use when timed input must be judged against a chart or action timeline and the project needs stable event identity, clock mapping, calibration and versioned judgement windows.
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

# Rhythm judge

Ask the timing model: audio/song-clock, simulation/action-clock, hybrid, or existing.

## Contract

Publish:
- stable `chart_id` and chart revision
- stable `note_event_id` / timing-event identity
- authoritative timing source plus explicit `clock mapping`
- input timestamp source
- judgement window table and revision
- device/user `calibration` offsets and limits
- pause/seek/resume policy

## Ownership

This skill owns timestamp-to-event judgement. Audio playback, input sampling, pause, gameplay actions and accessibility settings remain with their owners and provide mapped timestamps/configuration.

## Rules

1. Perfect/good/miss/other grades and window widths are project data; an off-window input is not universally one specific grade.
2. Calibration shifts timestamp mapping or authored windows according to policy; it does not mutate chart event times silently.
3. Clock discontinuities, seek/resume and device latency changes are explicit and versioned in evidence.
4. A `note_event_id` is judged at most once for one judgement attempt/request identity.
5. Rendering/audio visualization is not the timing oracle; use the declared clock mapping and captured timestamps.

## Acceptance

Given the same chart revision, event IDs, clock mapping, calibration and input timestamps, the same judgement results occur independent of render cadence. Evidence records early/late delta and the exact window revision used.
