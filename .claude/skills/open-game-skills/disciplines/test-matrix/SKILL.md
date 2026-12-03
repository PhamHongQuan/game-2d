---
name: test-matrix
description: Use when an existing prompt or workflow asks for a test matrix and needs to be routed to the canonical QA pass taxonomy and combination coverage without maintaining a second QA rule set.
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

# Test matrix

This is a **compatibility entry**. `game-qa` owns smoke, functional, regression, combination, playtest, soak, device/input and interrupt pass semantics.

## Map legacy requests

| Legacy request | Canonical owner |
|---|---|
| smoke / functional / regression / playtest | `game-qa` matching pass |
| combo / interaction matrix | `game-qa` combination pass + `input-combo-test` when input-specific |
| devices / platforms | `game-qa` device-matrix + `platform-targets` |
| real completion | `gameplay-validation` evidence consumed by `game-qa` |

Do not invent fixed pass durations, universal device sets, or a second result format here. Preserve the caller's named build, target, configuration and risk boundaries when delegating.

## Accept

A matrix request resolves to `game-qa` evidence rows with stable case IDs and an explicit untested remainder. This compatibility entry adds no conflicting QA taxonomy.
