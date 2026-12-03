---
name: telemetry-events
description: Use when product, gameplay, QA, economy, or reliability questions require measurable events with stable schemas, denominators, sampling, privacy boundaries, and explicit evidence limits.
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

# Telemetry events

Choose the minimum collection scope that answers the named question.

| Mode | Scope |
|---|---|
| off | no product telemetry |
| funnel-only | session and named funnel milestones |
| domain-events | explicitly approved gameplay/economy/reliability events |

## Event schema

Each event type has a stable name plus `schema_version`. Define field names/types, timestamp/clock semantics, session/account/device identifiers at the minimum necessary granularity, environment/build version, and provenance such as QA/capture status when relevant. Schema changes are versioned or backwards-compatible; dashboards do not silently reinterpret old rows.

Every reported rate publishes numerator, denominator, eligibility population and time window. Trial start is not paid conversion; an impression is not revenue; a missing event is not automatically a user action.

## Sampling and quality

Publish sampling policy and weight sampled rows correctly. Record dropped/buffered event counts where transport can fail. Validate duplicate/retry handling, client-clock anomalies and schema rejection. Small or biased samples are labeled accordingly.

## Privacy

Apply the project's consent, privacy, retention and deletion requirements before collection. Do not place secrets, auth tokens, message bodies or unnecessary personal data in event payloads. Identifier strategy must be documented rather than improvised per event.

## Acceptance

Given a metric, another reviewer can derive the same numerator, denominator, window and eligible population from the versioned schema. Test duplicate events, offline buffering, schema migration, sampling, consent-disabled mode and clock anomalies. State what the telemetry can support and what it cannot prove.
