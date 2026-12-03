---
name: gameplay-capture
description: Use when gameplay video, screenshots, store/trailer footage, QA evidence, or completion claims need capture provenance that distinguishes natural play, assisted/debug setup, and edited presentation.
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

# Gameplay capture

Capture is evidence/presentation plumbing; it does not decide whether gameplay is correct.

## Capture record

Assign a stable **capture ID** and record:

```text
capture ID
build ID + commit/version
target/device/input
claim type: natural-play | assisted/QA | feature-demo | presentation-only
configuration/difficulty/loadout
QA/debug session ID when applicable
source take references
edit manifest: cuts, retimes, overlays, compositing, audio replacement
export artifact + format
```

## Flow

1. State the claim the capture is allowed to support before recording.
2. Use `debug-slate`/`save-integrity` provenance for modified state instead of inferring legitimacy from the picture.
3. Preflight picture/audio/resolution/storage and capture-device capability.
4. Preserve source take references. Recorder control may be integrated or separate; do not hardcode one button/control topology.
5. Record every material edit. An edited promotional sequence is valid presentation evidence but is not silently reused as an unedited gameplay-clear claim.

Automation, navigation, session or recorder failures are capture/setup failures unless a different owner proves a gameplay defect.

## Accept

A reviewer can trace the exported artifact back to capture ID, exact build, source take(s), state provenance and edits, and can tell which claims the artifact does and does not support.
