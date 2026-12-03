---
name: soak-stability
description: Use when long-running play, idle/resume, repeated loading, saving, audio, networking, or content cycles may reveal leaks, hitch growth, corruption, or cumulative state drift that short tests miss.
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

# Soak stability

Choose duration and workload from the product risk, not a universal hour count.

| Mode | Example workload |
|---|---|
| active-loop | repeat representative gameplay/content cycles |
| overnight | long mixed active/idle run |
| idle-resume | suspend, background/tab-out, resume repeatedly |

## Measurement

Pin build/device/scene route/settings. Sample memory/resident resources, object/resource counts, frame-time p50/p95/p99 (or the project's percentiles), hitch counts, load/save outcomes and subsystem-specific counters over time.

Judge **trend/slope**, not only start-versus-end. Warm-up/cache growth may plateau; a persistent positive memory/resource slope or increasing hitch percentile after repeated cycles needs investigation.

Repeat save/load against the selected test slot/profile from `save-integrity`/`save-systems`; do not hardcode slot 0. Preserve the previous good generation when injecting failures. Repeated audio/network/listener setup must not accumulate duplicate handlers or loops. Effect pools, voices, timers, overlays and generated caches plateau across repeated round/scene cycles and background/resume.

Automation may drive the soak, but label it as automation and do not equate endurance with a human usability/clear test.

## Acceptance

Publish duration, workload count, restart/resume events, memory/resource trend, p95/p99 frame-time or hitch trend, save/load success/failure and any recovery actions. Resume must restore valid input/lifecycle state. A run passes only the measured stability contract; it does not prove unrelated gameplay quality.
