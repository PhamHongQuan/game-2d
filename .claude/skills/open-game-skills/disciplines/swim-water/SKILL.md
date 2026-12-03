---
name: swim-water
description: Use when entering water must switch buoyancy, surface, dive, breath, movement, camera, attack, or exit rules through an explicit water-volume state.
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

# Swim and water

Choose:

| Column | Capability |
|---|---|
| no-swim | block, hazard, or authored failure response |
| surface-only | buoyant surface locomotion |
| dive | 3-axis underwater locomotion with optional breath/resource |

## Rules

1. A water volume publishes enter/exit events and surface information. Movement state changes are logical transitions, not render-height guesses.
2. Surface buoyancy, dive depth, vertical authority and exit/ledge rules are authored data. `locomotion` integrates the selected water movement policy.
3. Breath/oxygen may use its own meter or a declared shared resource. Publish warning thresholds and failure behavior; do not assume stamina is always the correct owner.
4. `camera-anti-clip` handles **solid geometry** around/under water. The water surface itself is not universally treated as a solid camera collider; above/below-water presentation is a separate camera/render policy.
5. Water attack/cancel availability is an explicit graph subset. Do not automatically reuse land cancels.
6. `fall-rules` owns fall consequences; water may modify them only through published landing/volume rules.

## Accept

Test shallow/deep entry, surface transition, dive/no-dive boundary, low breath warning, exit with blocked clearance, and leaving/re-entering the volume in one logical interval. The movement/camera state follows volume data without getting stuck, and no invisible solid water plane blocks a valid camera unless the project explicitly authors one.
