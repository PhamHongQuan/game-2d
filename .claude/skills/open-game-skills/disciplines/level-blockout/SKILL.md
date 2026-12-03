---
name: level-blockout
description: Use when a level needs a greybox that proves traversal metrics, encounter footprint, sightlines, gates, and pacing before art production or final set dressing begins.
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

# Level Blockout

This skill owns **greybox implementation and measurable spatial probes** for a level design. It does not require every room to teach a new mechanic.

## Modes

| Mode | Output |
|---|---|
| beat-sheet | ordered spatial beats and transition reasons |
| metric-kit | reusable greybox dimensions and traversal probes |
| greybox-play | playable blockout with temporary collision/markers |

Pull movement/camera metrics from the actual project (`locomotion`, `platform-jump`, `camera-anti-clip`) and design intent from `level-design`. When a room is intended to teach, use `level-teach`; combat, traversal, rest, narrative and connector spaces do not need fake teaching beats merely to justify their existence.

Art may begin when the project-defined blockout exit criteria are met. Those criteria can include navigation readability, traversal fit, encounter space, performance risk, streaming boundary, or stakeholder approval—not a universal “stranger must walk every room first” rule.

## Acceptance

Run the greybox with representative character/camera metrics and no dependency on final textures. Record collisions, unreachable surfaces, camera failures, traversal times and gate behavior. Use `gameplay-validation` for actual playability evidence. Concept art alignment does not override failed spatial metrics.

## Art replacement handoff

Pass movement/camera metrics, protected spawn/door/traversal envelopes and stable collider/gate identities to [scene-assembly](../scene-assembly/SKILL.md). Art replacement must preserve those constraints. Its static room-graph preflight does not replace this skill's runtime spatial probes or progression-aware validation.
