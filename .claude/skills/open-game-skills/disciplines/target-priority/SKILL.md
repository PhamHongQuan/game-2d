---
name: target-priority
description: Use when lock-on, aim assist, targeting UI, or attack selection has several valid bodies and the chosen mark flips, disagrees across systems, or changes without a clear rule.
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

# Target Priority

This skill owns the **eligible target set, scoring/pick rule, and switch policy** for player-facing or ability targeting. `lock-on-target` owns camera/facing behavior after a mark is chosen. AI threat selection belongs to `aggro-table`.

## Modes

| Mode | Pick policy |
|---|---|
| nearest-in-cone | score by authored distance/angle inside eligible cone |
| stick-until-dead | retain current mark while its authored validity rule holds |
| threat-first | prefer candidates currently presenting authored threat |
| manual-cycle | player cycles a stable ordered set |

## Deterministic pick

Filter eligibility first using faction/team rules, alive/targetable state and any required occlusion policy. Every candidate has a stable ID. When scores tie, use an authored stable tie-breaker rather than container order.

Publish switch hysteresis or grace where appropriate: score margin, input request, occlusion grace, timeout, target invalidation, or mode-specific rule. Hard/soft lock are presentation/control policies, not reasons to force one universal retention mode.

If camera mark, aim mark and damage target are intentionally different, name that contract explicitly. Accidental disagreement is a bug; intentional separation must be inspectable.

## Acceptance

Replay a multi-target scene with candidate iteration reversed and tiny score changes. The chosen target and switch reason must be stable. Test target death, temporary occlusion, ally filtering and manual cycle order. Debug output names eligible candidates, scores, current mark and switch reason; the highlighted sprite alone is not evidence.
