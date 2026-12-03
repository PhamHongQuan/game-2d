---
name: pause-timescale
description: Use when pause, slow motion, UI freeze, cutscene hold or network-aware time control needs explicit clock ownership, arbitration and resume semantics separate from hitstop.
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

# Pause / timescale

Ask the mode: hard-pause, scaled-time, ui-freeze, network-aware, layered, or existing.

## Contract

Publish:
- stable `pause_policy_id` and revision
- stable `pause_request_id`
- requester/scope/priority and `arbitration` rules
- affected clock owner(s) and scale/stop behavior
- input/audio/presentation resume policy
- nesting/stacking semantics
- online/session authority requirements where applicable

## Ownership

This skill owns world/actor time-control policy and arbitration. Hitstop remains with combat timing, UI focus remains with UI skills, audio routing with audio skills, and network authority with netcode/session systems.

## Rules

1. A pause request never assumes a universal timescale implementation; engine adapters map the policy to project clocks.
2. Multiple requests resolve by explicit arbitration/stack policy and release only their own scope.
3. Resume consumes fresh semantic input edges where required so held actions do not fire unintentionally.
4. Slow-motion and accessibility variants publish which clocks scale and which remain real-time.
5. Networked pause behavior is project/session policy with explicit authority/consensus rules, not a universal allow/deny rule.

## Acceptance

Given the same policy revision and request set, the same effective clock states result. Duplicate acquire/release calls are idempotent, nested requests restore correctly, and resume does not silently add gameplay frames or replay stale input.
