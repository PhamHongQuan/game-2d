---
name: wakeup-oki
description: Use when knockdown, wakeup timing, rise options, wakeup invulnerability, reversal eligibility or post-knockdown pressure need a named option/state contract.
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

# Wakeup oki

Knockdown/recovery timing starts from `hitstun-recover`; this skill owns the **wakeup option set and transition policy**.

## Compatible directions

`quick-rise` | `delayed-rise` | `both`

A project may publish other option sets instead of assuming stand/roll/attack.

## Option contract

Each wakeup **option ID** publishes availability conditions, input/action, start/commit/return states, displacement if any, **invulnerability** or armor/throw eligibility windows when applicable, resource cost and interruption/cancel policy.

## Rules

1. Knockdown end/actionable timing comes from `hitstun-recover`; this skill selects which wakeup transitions are legal around that boundary.
2. Invulnerability/eligibility is explicit per interaction class and logical interval; presentation pose does not grant it.
3. Pressure/meaty/reversal balance is project data. Do not require every meaty to lose to some wakeup option or every defender to have a reversal.
4. Repeated knockdown loops are evaluated against combo/escape/resource rules rather than declared invalid solely by repetition.
5. Training observability may draw wakeup states/windows through `training-mode`, but training does not author stronger options.

## Accept

Replay before/on/after actionable boundaries for every published option and relevant attack/grab class. Logs identify knockdown state, option ID, eligibility/invulnerability and resulting legal state deterministically.
