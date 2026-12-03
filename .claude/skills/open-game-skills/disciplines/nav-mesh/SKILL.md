---
name: nav-mesh
description: Use when AI or companion pathfinding needs an explicit traversability graph, agent profile, dynamic obstacle update, or reproducible path/no-path evidence. It owns navigation data, not physics collision or world rules.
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

# Nav mesh

Ask: `baked-static | dynamic-carve | off`.

## Ownership

`nav-mesh` owns agent traversability, path requests, authored traversal links, and nav revisions. Physics/collision stays with the engine or `collision-layers`; hazards stay `hazard-volume`; door/quest truth stays with its gameplay owner.

## Contract

For every navigation profile publish:
- `agent_profile_id`
- radius / height / step / slope limits
- movement capabilities such as walk, jump-link, climb-link, swim-link
- current `nav_revision`

For every path request publish `request_id`, start/end, profile, nav revision, result and first failure reason.

Static geometry may be baked. Runtime changes may use carving, tiled rebuilds, authored links, or another engine-supported update strategy. **Opening a door does not universally require a full rebuild.** Update only the connectivity representation the project actually uses.

A gap is traversable only when the selected agent profile and authored traversal data say so. Do not globally mark all jump gaps unreachable.

## Runtime rules

1. Path queries read one coherent nav revision.
2. Dynamic obstacle updates publish a new revision before new queries use it.
3. Stale path results are rejected or revalidated after a relevant revision change.
4. Off-mesh/traversal links have stable IDs and explicit entry/exit conditions.
5. A stuck agent records nav revision, path ID, position and movement capability before attribution.

## Acceptance

For the same nav revision, agent profile and endpoints, the project returns the same canonical path/no-path result. Opening/closing a dynamic passage changes connectivity only according to the configured update strategy, and a failed path names the blocking reason rather than being treated as difficulty evidence.
