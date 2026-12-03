---
name: patch-cadence
description: Use when client builds, content/config revisions, balance changes, staged rollouts, schema migrations, or rollback plans need an explicit compatibility and change-management contract.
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

# Patch cadence

Cadence is project policy, not a fixed statement about which content is allowed to change weekly or seasonally.

## Change record

For each release/config change publish:

```text
release/config revision
minimum client / supported client range
schema or data-version changes
behavior/content changes + owner
rollout policy / cohort if staged
rollback target + rollback trigger
save/economy compatibility notes
telemetry comparison window
```

## Rules

1. User-visible rule changes are attributable to a version/revision; do not silently mutate core behavior behind an old build label.
2. **Minimum client** and data/config **schema** compatibility are checked before activation.
3. A staged **rollout** has a stable cohort rule and an observed health gate; 100% is not assumed from one healthy sample.
4. A **rollback** names the last compatible revision and how newer persistent data is handled. Rollback must not corrupt saves or duplicate economy/entitlement transactions.
5. Persistent progression follows `save-integrity`; do not hardcode any particular numbered slot.
6. Live event activation stays in `live-ops`; this skill owns cross-version rollout/compatibility policy.

## Accept

Given any active client/build and config revision, a reviewer can determine compatibility, rollout state, data/schema expectations, rollback target, evidence window and unresolved migration risk.
