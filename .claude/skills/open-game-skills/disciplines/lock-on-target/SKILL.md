---
name: lock-on-target
description: Use when a character needs soft or hard target locking with stable target/session identity, deterministic candidate selection, retention/drop rules and explicit consumers for facing, attacks, HUD and camera.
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

# Lock-on target

Ask: `soft-lock | hard-lock | none`.

## Ownership

`lock-on-target` owns selected target identity and lock lifecycle. Target eligibility comes from authoritative target/perception state. Camera, facing, attack aim and HUD may consume the selected target according to their own modes; they are not required to share identical behavior in every project.

## Contract

Publish:
- stable `lock_session_id`
- selected `target_id`
- candidate-set / targeting revision
- acquire/retain/switch/drop reason
- authored ranking, tie-break and hysteresis policy
- consumer policy for camera/facing/attack/HUD

Cycle input is a semantic action from `input-design`; mouse/stick bindings are not hardcoded here.

## Runtime rules

1. Candidate ordering is deterministic for equal scores and never depends on render iteration order.
2. Visibility, range, state or other eligibility changes are evaluated from the targeting owner, not from the lock pip.
3. A stale target revision cannot restore a dropped target.
4. Switching produces one new selected target per committed request; duplicate cycle requests are idempotent when they share request identity.
5. Camera assistance still obeys camera ownership/collision; lock selection never bypasses `camera-anti-clip`.

## Acceptance

Given the same candidate revision, actor state and switch request, the same target is selected or no target is returned. HUD/camera presentation can change independently without changing target identity, and a removed/ineligible target cannot persist as a ghost lock.
