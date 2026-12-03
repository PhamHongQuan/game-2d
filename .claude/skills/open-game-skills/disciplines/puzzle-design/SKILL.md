---
name: puzzle-design
description: Use when a puzzle needs explicit legal verbs, properties, solution policy, reset behavior and evidence without assuming one room, one answer or one teaching sequence.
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

# Puzzle design

Ask the intended structure: authored-one, multi-solution, systemic-toy, sequence, hybrid, or existing.

## Contract

Publish:
- stable `puzzle_id` and revision
- legal verb/property set and their owners
- legal solution policy
- state variables and stable state IDs where needed
- fail/reset/leave policy
- hint policy and accessibility alternatives
- evidence for intended and allowed alternate solutions

## Rules

1. A puzzle may teach, test, combine or remix properties; the number of rooms or new combinations is project-authored.
2. An allowed improvised solution remains valid when it satisfies the published property/state rules.
3. Failure/reset behavior must avoid unrecoverable state unless that is an explicit project rule.
4. Hinting may range from none to explicit solution guidance; evaluate it against the project's learning/accessibility goal rather than declaring every direct hint a design failure.
5. Chemistry, physics, inventory, gates and narrative state stay owned by their respective skills.

## Acceptance

Given a `puzzle_id`, revision and start state, a reviewer can identify legal verbs/properties, accepted solution policy, reset path, hint policy and which outcomes are valid. Different presentation or room layout does not silently change the puzzle's rules.
