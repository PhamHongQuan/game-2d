---
name: group-tactics
description: Use when several enemies share one encounter and simultaneous attacks, flanks, holds, armor, or role changes create unfair overlap, idle crowds, or nondeterministic coordination.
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

# Group Tactics

This skill owns **encounter-level coordination and concurrency budget**. Individual move legality lives in `enemy-kit-balance`; individual brain states live in `enemy-ai`.

## Modes

| Mode | Coordination |
|---|---|
| swarm | lightweight local roles with authored concurrency cap |
| flank-hold | attackers/flankers/holders exchange engagement slots |
| role-pack | explicit role slots and reassignment rules |
| none | enemies act independently |

## Engagement budget

Publish the concurrency budget in project data. It may be one active attacker, several engagement tokens, weighted attack costs, per-role caps, spatial sectors, or another explicit scheme. **One attacker at a time is a valid configuration, not a universal law.**

Token/slot acquisition and release use stable actor IDs and logical events. Death, stun, distance, phase changes and interrupted windups must release or transfer budget according to the authored rule; do not leak a slot forever.

Armor, grabs, ranged pressure and crowd-control may carry different costs. Do not hardcode a fixed number of armored bodies as universally fair or unfair; validate the chosen overlap budget with encounter evidence.

## Acceptance

Run scenes at minimum/typical/maximum supported group sizes. Log role, token/slot ownership, request time and release reason. Reverse actor iteration and verify the same eligible actors win ties under the stable rule. Test an attacker dying or being interrupted while holding a slot. Measure overlapping unavoidable threat windows rather than judging fairness from animation count alone.
