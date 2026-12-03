---
name: quest-graph
description: Use when quests need stable node identities, prerequisites, branching dependencies, activation/completion conditions, parallel hooks, or graph-level progression without turning map pins into quest logic.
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

# Quest Graph

This skill owns **quest nodes, dependencies, branch conditions and graph-level activation/completion rules**. `quest-beat` owns the transactional lifecycle/recovery of an individual beat; `world-map` owns map markers.

## Modes

| Mode | Graph shape |
|---|---|
| one-hook | one highlighted/primary hook while other state may still exist |
| hub-board | several selectable quest roots from a hub/board |
| rumor-web | loosely connected discovered hooks and optional branches |

Each node has a stable ID, authored prerequisites, activation/completion/failure conditions, and declared rewards/effects. Save data references stable IDs rather than localized titles or array positions.

The number of simultaneously active hooks is project data. UI may highlight one primary objective, several tracked objectives, or none; do not confuse presentation limits with graph-state limits.

Parallel/optional branches may intentionally affect main progression when authored. Validate dependency cycles, unreachable nodes and orphaned prerequisites. Soft-lock/recovery semantics for an individual step belong to `quest-beat`.

## Acceptance

Given a saved graph snapshot, a tester can explain why each visible node is locked, available, active, completed, failed or hidden. Reorder serialized nodes and confirm stable IDs preserve state. Test branch convergence/divergence and missing prerequisite cases without relying on map arrows as logic.
