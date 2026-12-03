---
name: party-follow
description: Use when AI companions follow, form up, split, catch up or recover around a leader and the project needs stable companion identity, navigation ownership and explicit recovery behavior.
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

# Party follow

Ask the follow model: leash, formation, combat-split, independent, off, or existing.

## Contract

Publish:
- stable `party_id` and party revision
- stable leader and `follower_id` values
- formation/follow target state
- locomotion/navigation owner references
- separation thresholds and `recovery policy`
- catch-up/warp/respawn rules if supported
- transition/request identity

## Ownership

This skill owns companion follow-state selection and recovery intent. Locomotion, nav/pathfinding, targeting and combat remain in their owning systems.

## Rules

1. Follower movement parameters are project/actor data; companions are not universally slower or identical to the leader.
2. Catch-up may wait, repath, warp, respawn, regroup or remain separated according to policy; no universal timer or teleport rule.
3. Recovery decisions use stable follower/party state and deterministic tie rules, not render/list order.
4. A repeated recovery request is idempotent and cannot warp/rebind a follower twice.
5. Path failures remain navigation evidence until controlled reproduction attributes another owner.

## Acceptance

Given the same `party_id`, revision, follower state and recovery request, the same follow/recovery decision occurs. A reviewer can separate follow policy from locomotion, navigation, targeting and presentation.
