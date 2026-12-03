---
name: matchmaking
description: Use when players or parties need to enter a local/online/private/ranked pool with explicit ticket identity, compatibility constraints and deterministic match assignment separate from netcode and gameplay balance.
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

# Matchmaking

Ask the queue model: casual, ranked, private, local-only, custom, or existing.

## Contract

Publish:
- stable `match_ticket_id` and request revision
- stable `match_ruleset_id` and revision
- party/member IDs if grouped
- explicit `compatibility predicate` (build/protocol/region/input/policy as applicable)
- ranking/search expansion policy where used
- cancellation/timeout/retry semantics
- assigned match/session identity

## Ownership

This skill owns queue/ticket lifecycle and compatible assignment. `netcode-feel` owns transport/prediction, balance systems own gameplay tuning, and party/local-coop systems own member identity before ticket creation.

## Rules

1. Enqueue, cancel and assignment callbacks are idempotent by ticket/request identity.
2. Ranking, skill estimates, input segmentation, region widening and queue-time tradeoffs are project policies; none are universally required or forbidden.
3. The same compatibility revision cannot silently pair clients that fail its published predicate.
4. Queue delays and assignment failures are setup/service evidence, not permission to mutate gameplay rules.
5. Private/direct matching uses stable room/session identity and explicit access policy rather than display names.

## Acceptance

A reviewer can trace one `match_ticket_id` from enqueue through cancel/timeout/assignment, identify the `match_ruleset_id` and compatibility predicate, and show that duplicate callbacks do not create multiple matches or silently change gameplay policy.
