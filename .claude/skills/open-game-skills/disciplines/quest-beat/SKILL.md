---
name: quest-beat
description: Use when an individual quest step can be accepted, progressed, failed, canceled, abandoned, turned in, or become unrecoverable because required state or items changed unexpectedly.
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

# Quest Beat

This skill owns the **transactional lifecycle and recoverability of one quest step**. `quest-graph` owns node dependencies; `dialogue-flags` owns dialogue branch facts; `world-map` owns pins.

## Modes

| Mode | Failure/recovery emphasis |
|---|---|
| one-hook | focused step with a clear current objective |
| hub-board | repeatable/parallel beat selected from a board/hub |
| fail-forward | failure advances to an alternate authored state |

Use a stable beat ID and explicit states such as unavailable, offered, accepted/active, completed, turned-in, failed, canceled, or abandoned as the project requires. Transitions are idempotent: duplicate callbacks, reloads or repeated interactions do not grant rewards twice or regress a completed beat.

For every destructive transition, identify recoverability: retry, respawn item, alternate route, fail-forward, abandon/reaccept, rollback to checkpoint, or intentionally permanent consequence. A “soft lock” claim requires evidence that no authored recovery path remains.

## Acceptance

Replay accept/progress/complete/fail/cancel/reload transitions including duplicate events. The same stable beat state and reward outcome must result. Test loss of a required resource/object and demonstrate the authored recovery or explicitly record an intentional permanent failure.
