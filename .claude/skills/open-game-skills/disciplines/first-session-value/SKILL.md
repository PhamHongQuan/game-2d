---
name: first-session-value
description: Use when the first playable session must demonstrate real product value before or around an offer, signup or wall, while keeping onboarding evidence distinct from monetization policy.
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

# First session value

This skill decides when the player experiences the promised value. `game-monetization` owns offer/paywall design.

## Contract

Publish:
- stable `session_variant_id` and revision
- audience/cohort and entry source
- promised core challenge or decision
- minimum playable/demo outcome
- optional question/setup steps and why each changes the experience
- handoff point to `game-monetization` or another product flow
- evidence and untested remainder

## Rules

1. Promise only capabilities available in the tested build or label preview/mock content explicitly.
2. The first value beat may be combat, puzzle, creation, simulation, narrative, rhythm, racing or another project loop; do not force a fight or reward.
3. Questions belong before the value beat only when their answers materially alter the experience, content or offer.
4. An offer, signup or wall is separate policy. Its presence does not prove or invalidate the gameplay slice by itself.
5. Returning/new-player state uses stable identity and must not depend on a debug slot or mutable display text.

## Acceptance

A reviewer can identify the `session_variant_id`, what value was promised, the core challenge or decision actually experienced, which setup steps mattered, where monetization/product flow begins, and what evidence supports the first-session claim.
