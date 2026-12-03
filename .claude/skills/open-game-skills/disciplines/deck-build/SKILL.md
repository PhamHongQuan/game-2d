---
name: deck-build
description: Use when cards or card-like actions move through a deck/hand/discard/exhaust system and the project needs stable card identity, zone transactions, draw/shuffle rules and replayable RNG ownership.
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

# Deck build

Ask the deck model: fixed, constructed, draft, run-builder, rotating-pool, hybrid, or existing.

## Contract

Publish:
- stable `deck_ruleset_id` and revision
- stable `card_id` plus card-definition revision
- legal deck constraints
- canonical zone IDs and move rules
- draw/shuffle/mulligan policy
- cost/resource owner references
- `rng-seed` stream reference for stochastic ordering
- persistence/reset behavior

## Ownership

This skill owns deck composition rules and card movement between canonical zones. Card effects route to their gameplay owners; resources route to their own meter/economy skill; RNG algorithm/state stays in `rng-seed`.

## Rules

1. Each zone transition has transaction/request identity so duplicate callbacks cannot draw, discard or exhaust the same card twice.
2. Shuffle/draw order is reproducible from declared stream state when determinism is required.
3. Starter viability, encounter order and required content are project policies, not deck-system invariants.
4. Card display order/animation is not canonical zone order unless explicitly authored.
5. Ruleset changes increment revision and define migration for persisted decks/runs.

## Acceptance

Given the same ruleset revision, canonical zones and RNG stream state, the same draw/shuffle/move results occur. A reviewer can distinguish deck ownership from card effects, resource costs and presentation.
