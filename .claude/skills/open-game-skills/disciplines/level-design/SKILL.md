---
name: level-design
description: Use when rooms, hubs, overworld pockets, dungeons, or set pieces lack readable spatial choices, pacing, gating, landmarks, or measurable traversal structure before art polish.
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

# Level Design

This skill owns **spatial structure, pacing, gating, and navigation intent**. `level-blockout` owns greybox implementation; `level-teach` owns spatial teaching beats; `world-map` owns map UI.

## Modes

| Mode | Spatial emphasis |
|---|---|
| open-air | multiple routes, long sightlines, landmark navigation |
| room-gate | room sequence and authored gates |
| hub-spoke | safe hub with selectable spokes and returns |
| linear-setpiece | controlled pacing along a constrained route |

## Spatial contract

Write project metrics before decoration: traversal speeds, jump/climb reach, corridor/door widths, encounter footprint, camera clearance, sightline targets, checkpoint spacing, and any accessibility constraints that materially shape space.

Gates are explicit data: soft/resource, hard/key-or-ability, optional challenge, narrative/state, or project-specific variants. A gate should communicate why traversal is blocked through space, feedback, UI, or narrative according to the chosen presentation; invisible blockers are allowed only when the project deliberately uses them and validation supports the choice.

Decision density, rest spacing and landmark frequency are measured from the intended experience. Do not turn a heuristic such as “one decision every N seconds” into a universal law.

## Acceptance

Run representative routes without final art. Record path choice points, traversal time, gate reasons, dead ends, sightlines and recovery routes. Verify metrics against `locomotion`/`platform-jump` and observe players through `gameplay-validation`. A pretty screenshot or map overlay alone is not level-design evidence.
