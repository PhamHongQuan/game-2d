---
name: level-teach
description: Use when a specific room or spatial beat must teach, reinforce, test, or remix a mechanic and the player is being asked to perform it before receiving sufficient in-world practice.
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

# Level Teach

This skill owns **spatial teaching beats for a mechanic already defined elsewhere**. `tutorial-design` owns the wider onboarding sequence; `level-design` owns the room/route structure.

## Modes

| Mode | Spatial objective |
|---|---|
| show | expose the mechanic, affordance, or consequence |
| safe-try | allow low-cost practice when the project needs it |
| test | require the mechanic under authored consequence |
| remix | combine known mechanics or add a new constraint |

The project chooses which modes are required and their order. `show → safe-try → test → remix` is a useful pattern, not a universal mandate. Some mechanics are self-evident, optional, discoverable, narrative-only, or intentionally learned through consequence.

Prompts reference semantic actions from `input-design`; they do not create another input mapping. `ability-gate` coordinates which side of a gate exposes/practices a required ability. `attack-tell`, traversal skills, puzzle rules, or other true owners define the mechanic itself.

## Acceptance

For the chosen teaching objective, identify the mechanic, prior knowledge, permitted failure cost and expected demonstration. Observe whether a representative player can perform the intended action afterward without hidden tester guidance. Mark omitted teaching phases explicitly rather than pretending they occurred.
