---
name: ship-checklist
description: Use when a candidate build needs a release-readiness decision that assembles QA, platform, lifecycle, save, localization, capture/store, migration, rollback, and known-risk evidence without copying private vendor checklists.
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

# Ship checklist

This skill is an evidence aggregator, not a second QA taxonomy or store API manual.

## Release manifest

A release candidate records:

```text
release/build ID + commit/version
target(s) and distribution channel/config
artifact identity
required game-qa evidence card references
platform-targets / cert-handoff evidence
save/migration/rollback status when applicable
localization/accessibility/store/capture evidence when applicable
open blocker list + explicitly accepted risks
untested remainder
release decision + approver/source
```

## Rules

1. `game-qa` owns QA passes; this checklist consumes their evidence rather than restating “tests passed.”
2. Required first-run experience is project-defined. Do not assume every game must finish one particular teach room.
3. `cert-handoff` owns lifecycle event behavior; current vendor/store requirements stay in authorized external sources and are referenced by version, not copied here.
4. Store/media assets use `game-localization` and `gameplay-capture` provenance for the exact build/language represented.
5. A blocker is closed by evidence tied to this build or is explicitly accepted/deferred; it does not disappear because another target passed.
6. Release/rollback compatibility follows `patch-cadence`, saves and entitlement migrations follow their domain owners.

## Accept

The **release manifest** lets an independent reviewer identify the exact build, every target, evidence used, remaining blockers/risks, untested areas and the basis for the release decision.
