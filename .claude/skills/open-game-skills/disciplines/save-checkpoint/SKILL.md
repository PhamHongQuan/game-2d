---
name: save-checkpoint
description: Use when a game needs explicit checkpoint timing, respawn anchors or run-persistence policy while storage integrity, cloud conflict and bytes remain owned elsewhere.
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

# Save checkpoint

Ask the policy: auto, authored-rest, manual-safe, run-boundary, suspend, hybrid, or existing.

## Contract

Publish:
- stable `checkpoint_policy_id` and revision
- checkpoint/anchor IDs and eligibility predicates
- write trigger and respawn selection policy
- pending/committed checkpoint state
- interaction with run/death policy
- evidence for quit/load/retry behavior

## Ownership

This skill decides **when and where** progression is checkpointed. `save-systems` owns atomic serialization/migration, `save-integrity` owns trust/recovery, and `cloud-save` owns remote revision/conflict behavior.

## Rules

1. Checkpoint timing and loss window are project policy; no universal duration is acceptable or unacceptable.
2. A checkpoint becomes authoritative only after the owning save transaction commits successfully.
3. Duplicate trigger callbacks with the same checkpoint request identity do not create multiple writes or advance twice.
4. Respawn/death carry uses stable checkpoint identity, not scene array order or UI labels.
5. Suspend can request a checkpoint or separate suspend snapshot according to platform/project policy.

## Acceptance

A reviewer can identify the active checkpoint policy/revision, last committed checkpoint ID, pending write state and respawn selection. Local/cloud/storage failures are attributed to their owning save systems rather than silently changing checkpoint rules.
