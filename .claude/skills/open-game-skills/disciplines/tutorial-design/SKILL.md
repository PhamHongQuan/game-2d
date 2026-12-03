---
name: tutorial-design
description: Use when a game needs an onboarding sequence, mechanic introduction order, hint escalation, tutorial skip/replay policy, or progression from first exposure to independent use.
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

# Tutorial Design

This skill owns **onboarding sequence and progression across beats/sessions**. `level-teach` owns spatial teaching inside a room; `input-design` owns controls; mechanic-specific skills own the mechanic.

## Modes

| Mode | Presentation |
|---|---|
| diegetic | teaching embedded in world/state/character behavior |
| overlay-hint | contextual UI hints layered on play |
| separate-yard | dedicated practice space or tutorial flow |

## Sequence contract

For each tutorial objective, record prerequisite knowledge, first exposure, practice/test opportunities, hint escalation, failure recovery, skip/replay behavior and the point where assistance retires. The project may use show/safe/test/remix, observation-first, contextual hints, experimentation, narrative instruction, or another authored sequence.

Hints identify the relevant action/concept at the selected assistance level; they should not silently solve a challenge unless the project deliberately offers solution-level assistance.

Tutorial pause/time behavior is project data. If instruction needs to suspend gameplay, coordinate with `pause-timescale`; do not assume every tutorial must keep the combat clock running.

## Acceptance

Observe representative first-time users and record which objective was understood, performed independently, failed, skipped or required escalation. Re-test with tutorial skip/replay policies and alternate input/accessibility settings. A displayed text panel alone is not proof of onboarding success.
