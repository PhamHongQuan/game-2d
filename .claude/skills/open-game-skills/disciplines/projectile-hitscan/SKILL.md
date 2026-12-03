---
name: projectile-hitscan
description: Use when ranged attacks need authoritative hitscan, projectile, or beam query identity, stable shot/projectile events, collision filtering and replayable hit evidence independent from tracers, reticles or aim assistance.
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

# Projectile / hitscan

Ask: `hitscan | projectile | beam`.

## Ownership

This skill owns ranged query/impact resolution. `aim-assist` and `fps-feel` may supply handled aim intent; `collision-layers` supplies filtering; `action-feel` supplies action timing; `juice-vfx` renders muzzle/tracer/impact presentation.

## Contract

For every fire request publish:
- stable `shot_id`
- source actor / weapon / action IDs
- fire-confirm logical frame or project time identity
- authoritative origin/direction or projectile initial state
- collision/filter revision
- optional `projectile_id`
- ordered hit/impact event IDs
- exactly one terminal event per `projectile_id`, with a reason (impact, blocked, mutual cancel, expiry, out-of-bounds, owner/round reset)

Hitscan resolves its query at the authoritative fire confirm. A projectile advances using the project simulation and resolves contacts by projectile/event identity. A beam defines an authored occupancy/sample policy and applies each target/sample identity at most once as specified.

Do not use a universal number of self-ignore frames. Self/friendly filtering comes from explicit source identity, layer/team rules, spawn geometry policy, or other project data.

## Runtime rules

1. One `shot_id` cannot commit the same impact twice.
2. Presentation tracers, muzzle flashes and impact particles never author damage or collision.
3. Network prediction/correction delegates to `netcode-feel`; this skill preserves shot/projectile identity across reconciliation.
4. Random spread is provided by its handling/RNG owner and is recorded as part of the authoritative shot request.
5. A stale collision/filter revision is rejected or reconciled explicitly.
6. Projectile-vs-projectile cancellation is an explicit resolution policy. It states which classes cancel, how it orders against actor contacts in the same step, and that a consumed projectile cannot also commit an actor impact in that step. Both projectiles publish terminal events.
7. Per-owner projectile limits release on the terminal event, so a cancelled projectile frees its slot exactly once. Presentation (`juice-vfx`, `audio-feel`) ends entity-bound effects from the same terminal events.

## Acceptance

The same authoritative shot request and collision state produce the same canonical ordered impact results. Changing only tracer length, camera shake, reticle or other presentation cannot alter hit/no-hit truth.

Replay a mutual-cancel trace. Each projectile publishes one terminal event, none remains live, no actor impact is committed, and both owners can fire again under their limits.
