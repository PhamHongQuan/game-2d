---
name: game-planning
description: Use when defining a game's smallest playable slice, limiting feature scope or deciding whether a proposed loop has a meaningful player outcome.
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

# Game planning

Record existing genre, target device, input roles and selected modes before expansion. Keep the slice small enough to validate; do not add combat, locomotion, loot or progression merely to satisfy an action-game template.

## Slice contract

Publish:
- stable `slice_id` and `slice_revision`
- pillars and explicit scope exclusions
- target/device/input context
- core challenge or decision
- start and end conditions
- failure/retry or explicit no-failure policy
- dependent skill modes/versions
- acceptance evidence and untested remainder
- next milestone and exit criteria

The player understands the goal, completes one **core challenge or decision**, perceives its consequence, and knows what to do next. Combat is one possible loop; noncombat games are equally valid.

| Loop | Core challenge | Observable consequence |
|---|---|---|
| combat | win or survive an encounter | outcome and next opportunity |
| puzzle | solve with taught properties | changed room or new possibility |
| building/simulation | build or allocate a limited resource | visible system response |
| narrative | make an informed choice | acknowledged consequence or branch |
| rhythm/racing | finish a passage or lap | timing/line feedback and retry |

## Rules

1. Revisions change when scope, goal, acceptance or dependent modes materially change.
2. Evidence must name the exact slice/build/revision; a demo clip or debug setup cannot silently stand in for a natural clear.
3. Stabilize only the systems used by this slice before expanding content volume.
4. Preserve project facts and prior choices; ask only for consequential missing decisions.

## Acceptance

`gameplay-validation` can run the natural start-to-outcome chain against the published `slice_id`/revision and return pass/fail/blocked/not-run with evidence. Expansion follows demonstrated slice goals, not a genre checklist.
