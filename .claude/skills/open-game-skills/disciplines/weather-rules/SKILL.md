---
name: weather-rules
description: Use when weather changes world state or gameplay-relevant conditions and the project needs stable weather identity, transition rules and delegated effects separate from visual particles.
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

# Weather rules

Ask the mode: cosmetic, authored-state, stochastic-state, region-driven, hybrid, or existing.

## Contract

Publish:
- stable `weather_state_id` and `weather_revision`
- source/transition policy and duration semantics
- affected regions or scope
- canonical properties exposed to consumers
- effect owner for each gameplay consequence
- persistence/replay behavior and RNG stream when stochastic

## Ownership

This skill owns canonical weather state and transitions. Traction, stealth, chemistry, navigation, audio and VFX consume weather properties through their own systems. Presentation is not the rule oracle.

## Rules

1. Visual density/quality may scale independently without changing canonical weather state.
2. A weather transition has stable identity and cannot apply the same gameplay consequence twice after resume/replay.
3. Stochastic selection uses `rng-seed`; renderer order or particle count never chooses gameplay state.
4. Cross-system effects are explicit mappings to an effect owner, not ad-hoc mutations from the weather renderer.

## Acceptance

Given the same weather revision, state source and deterministic inputs, consumers receive the same canonical properties and transition identity even when particles, lighting quality or camera presentation differ.
