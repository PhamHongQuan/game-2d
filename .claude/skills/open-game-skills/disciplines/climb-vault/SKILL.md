---
name: climb-vault
description: Use when characters need ledge mantle, vault, or sustained climb states with explicit geometry probes, attach/detach transitions, stamina policy, and failure recovery.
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

# Climb and vault

Choose:

| Column | Capability |
|---|---|
| mantle | short ledge transition |
| full-climb | sustained surface traversal |
| vault | cross a low authored obstacle |
| no-climb | no climb transition |

## Rules

1. Detect candidates with declared geometry evidence: reach volume, surface normal/slope, ledge clearance and destination body clearance. A visual edge alone is not a valid mantle target.
2. Attach, traverse, crest and detach are logical movement states with explicit interrupt/failure paths. Do not teleport directly from ground to roof because an animation looks correct.
3. Optional stamina/resource drain is published through `stamina-clock` or another explicit owner; running out transitions to a legal detach/fall state.
4. Physical button mapping and whether jump/interact share a control are owned by `input-design`. This skill requests semantic actions such as `jump`, `interact`, `climb` and does not mandate a physical key layout.
5. `camera-anti-clip` still validates the final camera near walls; `fall-rules` owns consequences after a failed detach.

## Accept

Test reachable/unreachable ledges, too-steep surfaces, blocked destination volume, moving geometry if supported, resource exhaustion and interruption. The actor never snaps through a blocker or becomes stuck in an attached state. Debug output shows the candidate surface, destination clearance and state transition reason.
