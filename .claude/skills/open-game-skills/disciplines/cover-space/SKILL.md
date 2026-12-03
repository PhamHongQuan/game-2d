---
name: cover-space
description: Use when level geometry needs explicit cover affordances, stable anchors, stance/peek capabilities, occupancy and clearance evidence. It owns cover-space data, not input bindings, shooting, or the actor's cover state machine.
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

# Cover space

Ask: `geometry-only | stick-cover | none`.

## Ownership

`cover-space` owns authored/queryable cover affordances. `cover-shooter` consumes them for actor state transitions; `projectile-hitscan` owns shot resolution; `input-design` / `kb-mouse-map` own actions and bindings.

## Contract

Each cover affordance publishes:
- stable `cover_anchor_id`
- source geometry/collision revision
- supported stance/peek/fire-side capabilities
- usable approach/exit regions
- clearance and occupancy policy
- optional neighbor/link IDs

High/low, blind-fire, lean, vault or other capabilities are project data. Do not infer them only from rendered mesh height.

## Runtime rules

1. A cover query returns anchor ID + revision + capabilities.
2. Streaming/destruction/geometry changes invalidate or revise affected anchors.
3. Occupancy is explicit where required; two actors cannot silently claim an exclusive slot.
4. Input keys and mouse buttons never live in this skill.
5. Cover affordance does not grant invulnerability, alter health, or resolve shots.

## Acceptance

For one geometry revision and actor capability profile, the same query resolves the same valid cover anchors. A stale or blocked anchor is rejected before attachment, and cover presentation cannot make non-cover geometry authoritative.
