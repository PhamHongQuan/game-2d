---
name: balance-design
description: Use when comparing options, matchups, roles, economies or catch-up systems and the project needs explicit balance goals, metrics, tradeoffs and versioned evidence instead of universal fairness rules.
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

# Balance design

Choose the project goal before changing numbers.

## Contract

Publish:
- stable `balance_policy_id` and revision
- population/mode/build scope
- primary metric definition and denominator
- secondary guardrails
- compared option or matchup IDs
- authored tradeoffs and allowed asymmetry
- evidence window and confidence/coverage limits

Balance may target viability, role separation, pacing, accessibility, competitive parity, progression, spectacle, or another stated project goal. No one target is universal.

## Ownership

This skill owns balance policy and evidence interpretation. It consumes combat/economy/race/system values from their true owners; it does not silently rewrite hitstop, input timing, camera, collision, grants or other system contracts.

## Rules

1. Compare like-for-like contexts; a global average without mode/rank/loadout denominator is not evidence.
2. Distinguish intentional asymmetry from accidental dominance.
3. Counter strength, comeback systems and catch-up behavior are project policies, not universal moral rules.
4. Every tuning change records before/after policy revision, changed values and expected metric movement.
5. If a change alters another owner's contract, route the change there and rerun its acceptance tests.

## Acceptance

A reviewer can identify the balance objective, denominator, compared IDs, intentional tradeoffs, changed revision and evidence required to keep or revert the change. A different design philosophy can use the same contract without inheriting hidden genre assumptions.
