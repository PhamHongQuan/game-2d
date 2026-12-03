---
name: fall-rules
description: Use when falling or entering a recovery region needs a project-defined cost function, stable fall event identity, surface/mount/water overrides and deterministic handoff to landing/recovery systems.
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

# Fall rules

Ask: `no-damage | meter-tax | lethal-drop`.

## Ownership

This skill resolves fall cost/recovery intent. `landing-lag` owns landing recovery timing; hazards or recovery volumes may provide a recovery source; water/mount/vehicle systems provide override state.

## Contract

Each fall resolution records:
- stable `fall_event_id`
- start/end height or project fall metric
- landing/recovery surface ID/type
- active override IDs
- selected cost rule/version
- authoritative result

Height thresholds, curves and whether a lethal boundary must be visually obvious are project/accessibility design choices, not universal constants.

Define override priority explicitly: for example water, glide, mount, scripted recovery, hazard or normal landing according to project data. The same fall event commits at most once.

## Runtime rules

1. Pause, streaming or replay cannot duplicate a committed fall result.
2. Teleports or scripted position changes are labeled and do not masquerade as a natural fall.
3. Long-fall recovery timing delegates to `landing-lag`; this skill does not invent a second recovery clock.
4. Cost changes across patches are versioned for replay/save evidence when relevant.

## Acceptance

Given one fall event, rule version and override state, resolution is deterministic and applied once. Evidence names the source metric, surface and override that produced the resulting cost or recovery, rather than relying on visible cliff art alone.
