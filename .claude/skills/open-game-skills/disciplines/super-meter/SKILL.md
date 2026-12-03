---
name: super-meter
description: Use when EX, super, burst, ultimate or similar combat resource gain/spend needs stable resource transactions, eligibility, rollback/interruption behavior and presentation without becoming a second combat clock.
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

# Super meter

## Compatible modes

`cancel-spend` | `invuln-reversal` | `cinematic-super`

These describe common use cases; meter may also be spent outside `combo-design` when the owning action/state explicitly allows it.

## Resource contract

Publish resource ID/cap, gain sources, spend costs, reserve/commit/refund boundary, eligibility, reset/carry rules and stable **transaction** IDs. Gain/spend are **resource** state changes; action timing remains with the action owner.

## Rules

1. `combo-design` may reference meter requirements/spends on graph edges, but it is not the only consumer or owner of meter state.
2. Reversal/invulnerability behavior belongs to the relevant defense/action contract and references meter cost; meter itself does not grant invulnerability.
3. Presentation/cinematic/camera/audio may consume a committed super event but do not alter meter or combat clocks.
4. Duplicate/resimulated callbacks apply one logical gain/spend once according to transaction identity and network/replay policy.
5. Empty/insufficient behavior and meter persistence between rounds/lives are explicit project rules.

## Accept

Ledger traces reconcile gains/spends across normal use, cancel before commit, duplicate callback, rollback/retry and insufficient resource. Action legality and defensive windows remain attributable to their true owners.
