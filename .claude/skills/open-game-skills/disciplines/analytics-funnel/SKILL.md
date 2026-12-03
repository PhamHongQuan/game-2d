---
name: analytics-funnel
description: Use when product or gameplay telemetry must be grouped into a versioned funnel with explicit steps, cohort, denominator and observation window so drop-off claims are auditable rather than inferred from screenshots or raw event counts.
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

# Analytics funnel

Ask the analysis intent: first-session, progression, encounter, commerce, retention, or existing.

## Contract

Publish:
- stable `funnel_id` and revision
- ordered step IDs and the `telemetry-events` schema/version each step consumes
- cohort / eligibility predicate
- denominator definition
- observation window and timezone/session boundary policy
- deduplication / late-event policy
- segment dimensions allowed for comparison
- excluded or unknown population

## Ownership

`analytics-funnel` owns funnel definition and aggregation semantics. `telemetry-events` owns event schema/emission, gameplay systems own state truth, and `gameplay-validation` owns qualitative/playability claims. Funnel correlation is not causal proof.

## Rules

1. Do not require events to occur on one universal logic tick; consume the authoritative event timestamp/session identity defined by `telemetry-events`.
2. Event names, step order and denominator are versioned. A schema or eligibility change starts a new comparable revision or is explicitly migrated.
3. Duplicate/retried events are deduplicated by stable event/session identity according to policy.
4. A drop-off rate always names numerator, denominator, cohort, build/ruleset and time window.
5. Privacy/data-minimization rules are project/platform constraints; do not add person-identifying inputs merely to make a funnel easier to join.
6. Heat maps and funnels suggest where to investigate; they do not prove why a player failed, quit or converted.

## Acceptance

Given the same event set, funnel revision, cohort and window, aggregation produces the same step counts and denominator independent of ingestion order. A reviewer can reproduce the reported drop-off and identify excluded/late/duplicate events without treating the result as causal gameplay proof.
