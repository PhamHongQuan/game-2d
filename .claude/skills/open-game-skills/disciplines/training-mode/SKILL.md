---
name: training-mode
description: Use when a practice room, training sandbox, dummy behavior, input/frame display, record/replay, reset flow, or repeatable combat lab setup is needed without changing live gameplay rules.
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

# Training mode

This skill **owns the practice-room contract**. Combat timing, boxes, damage, movement and netcode stay with their live owners.

## Modes

| Mode | Dummy behavior | Typical observability |
|---|---|---|
| dummy-block | authored guard/stance response | input/history or outcome log as requested |
| dummy-wakeup | authored wakeup/tech response | wakeup timing/state evidence |
| dummy-record | record and replay a bounded response/input trace | recording/playback identity |
| lab-full | project-selected combination of dummy, reset and observability tools | project-defined overlays |

Modes are capabilities, not mandatory shipping requirements or defaults. A project may expose a smaller/larger training surface.

## Rules

1. Training consumes the same logical move, hitbox/hurtbox, hitstun, resource and movement contracts as live play. It may pause/reset/reposition for lab workflow, but does not author stronger moves or longer cancels.
2. Record/replay stores an input/action trace plus relevant configuration/seed/state identity. Playback cannot read future player input unless the project is explicitly testing an adaptive agent.
3. Reset publishes target state: position, facing, resources, dummy behavior, RNG/recording state and any stage state that must be restored. Reset is a training action, not inherently a menu or reload.
4. Frame/input/box displays are observability. Their numbers come from authoritative logical events and clocks; presentation delay does not rewrite them.
5. Leaving/restarting training clears or restores training-only overrides explicitly. Online practice, when supported, keeps the project network contract rather than silently hiding latency.

## Accept

Repeat the same configured lab case after reset/reload and obtain the same logical setup. A verified punish/string/interaction uses the same live gameplay contracts outside training, while training-only observability and reset tools do not leak into normal play.
