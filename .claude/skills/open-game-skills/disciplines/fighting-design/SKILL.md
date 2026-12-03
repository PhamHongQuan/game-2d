---
name: fighting-design
description: Use when a versus or arena fighter needs explicit neutral, space, round/win, roster-resource and interaction grammar while timing, combos, hit resolution and netcode remain delegated to their specialist owners.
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

# Fighting design

This skill owns **match/interaction grammar**, not the low-level combat clock.

## Compatible columns

`grounded-footsies` | `air-dash` | `tag-assist` | `platform-fighter`

Use these as project directions, not franchise implementations.

## Contract

Publish the applicable arena/space model, movement/resource affordances, round/stock/KO/blast/win rules, guard/throw/projectile or other interaction classes, roster/team/tag rules, stage/hazard policy and comeback/resource constraints.

## Ownership

- `action-feel`: logical combat clock, hitstop/cancel processing and move commitment.
- `combo-design`: route graph.
- `hitbox-hurtbox`, `throw-tech`, `parry-guard`, etc.: contact/defense mechanics.
- `netcode-feel`: prediction/rollback/delay/correction. This skill does not prescribe a networking architecture.
- `super-meter` / other resource owners: resource transactions.

## Rules

1. “Neutral,” pressure, defense and comeback tools are described through observable project rules; no universal throw/projectile/block triangle is required.
2. Character identity is gameplay affordance/data selected by the project, not copied named-character movelists.
3. Stage collision/hazards follow their owners; platform/blast/health win models are column/project choices, not interchangeable hidden defaults.
4. Input parsing, hitstop and rollback policy are referenced, never duplicated here.

## Accept

A match-state trace explains legal neutral/engagement options, resources, round/stock progression and win outcome while the referenced specialist skills explain timing/contact/network details. Mirror or asymmetric matchups use the same published system rules.
