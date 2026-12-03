---
name: squad-tactics
description: Use when a controllable multi-character squad needs distinct roles, coordinated actions, shared verbs, or planning/execution rules and one character dominates or coordination becomes unreadable.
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

# Squad Tactics

This skill owns **player-controlled or allied squad role composition and coordination contracts**. It does not prescribe camera genre, squad size, or weapon policy.

## Modes

| Mode | Coordination focus |
|---|---|
| role-kit | distinct authored role/tool identities |
| ghost-clear | stealth-oriented coordination when the project chooses it |
| loud-fail | loud-response/failure-pressure variant when the project chooses it |

The project defines squad size, viewpoint, pause/real-time rules and combat/stealth balance. Top-down, isometric, over-the-shoulder and other presentations can all use the same role contract.

## Role contract

For each controllable body, publish unique capabilities plus shared baseline actions needed to avoid dead-end composition. A unique verb should create a decision, not force a character to exist only for one scripted cameo.

Cross-character actions declare prerequisites, ordering, ownership transfer and interruption behavior. If actions can be queued, integrate with `plan-queue`; perception/stealth information comes from `enemy-perception`/`stealth-info` when relevant.

Weapons/noise are authored project rules. If a shot creates a noise event, publish it through the same perception contract; do not assume ranged combat must always be last resort.

## Acceptance

Test at least two squad compositions supported by the project, including one missing a preferred specialist. A tester can explain each role, shared fallback verbs, and at least one interaction requiring coordination. Interrupt/reorder a coordinated action and verify ownership/state recovery. Camera angle or squad headcount alone is not acceptance evidence.
