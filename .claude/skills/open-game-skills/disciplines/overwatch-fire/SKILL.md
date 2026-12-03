---
name: overwatch-fire
description: Use when an actor reserves a lane, cone or authored reaction region and needs deterministic trigger eligibility, stable overwatch-session/event identity, resource consumption and one authoritative ranged action when a valid target event occurs.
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

# Overwatch fire

Ask: `cone-hold | suppress-lane | none`.

## Ownership

`overwatch-fire` owns reaction readiness and trigger selection. `target-priority`/team/filter systems supply target eligibility, `projectile-hitscan` resolves the resulting shot, and `stealth-info` may present authorized threat information.

## Contract

Publish:
- stable `overwatch_session_id`
- reaction-region ID/revision
- eligible target/filter policy
- trigger event/request ID
- authored priority/tie-break when multiple targets qualify
- resource/cooldown/action owner state
- resulting shot/action request ID

Do not assume the first render callback inside a cone is the winner. Entry, visibility, movement, attack, or another project event may trigger overwatch according to authored policy.

## Runtime rules

1. One trigger event consumes readiness at most once.
2. Multiple eligible targets resolve deterministically from project priority/tie-break data.
3. Occlusion and team/friendly rules come from authoritative filtering/perception data; threat visualization is not target truth.
4. Interrupt/cancel/death/state-change invalidates stale trigger events before firing.
5. The actual projectile/hitscan result remains with `projectile-hitscan`.

## Acceptance

Given the same session, region revision, eligibility state and trigger events, the same reaction request is selected or none is fired. Replayed or duplicated trigger callbacks cannot spend readiness or emit the same shot twice.
