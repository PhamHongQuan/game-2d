---
name: ghost-line
description: Use when a recorded path, replay or racing ghost must be reproduced against a specific track/ruleset while remaining presentation-only and isolated from the live player's simulation truth.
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

# Ghost line

Ask the source: own-best, downloaded, event-pack, debug-replay, off, or existing.

## Contract

Publish:
- stable `ghost_replay_id` and replay schema revision
- source build/ruleset ID
- `track_revision` / world revision
- versioned `input_schema` or state-sample schema
- RNG/seed references when required
- explicit `compatibility` predicate and fallback
- presentation/collision policy

## Ownership

This skill owns ghost/replay compatibility and playback intent. Vehicle/gameplay simulation remains with its owning systems; `gameplay-harness` may provide deterministic tape infrastructure where appropriate.

## Rules

1. A ghost may replay semantic inputs, canonical state samples or another authored replay format; input replay is not universal.
2. Incompatible track/ruleset/schema revisions are rejected, migrated or clearly degraded according to policy; geometry mismatch alone does not dictate one universal response.
3. Ghost presentation cannot alter live-player speed, collision, targeting, rewards or timing unless the project explicitly defines a competitive interaction mode elsewhere.
4. Replay order uses recorded logical identity/timestamps, never render interpolation as truth.
5. Download/source identity and integrity are recorded so evidence can distinguish stale data from a gameplay defect.

## Acceptance

Given the same `ghost_replay_id`, compatible revisions and deterministic inputs, playback follows the same canonical replay data. A compatibility failure is explicit, and changing ghost opacity/interpolation does not alter the live simulation.
