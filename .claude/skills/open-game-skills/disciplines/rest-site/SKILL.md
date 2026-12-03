---
name: rest-site
description: Use when a rest, bench, camp or checkpoint interaction may heal, save, repopulate or restore state and needs an atomic rest transaction, stable site identity and project-defined repopulation policy.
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

# Rest site

Ask: `heal-only | heal-and-save | heal-save-repop | off`.

## Ownership

`rest-site` owns the rest interaction transaction. Save persistence delegates to `save-checkpoint` / `save-systems`; encounter/world owners define what may repopulate; difficulty/debug state remains with its owner.

## Contract

Publish:
- stable `site_id`
- `rest_txn_id`
- ordered effects such as heal/resource restore/checkpoint/repopulate
- commit boundary
- interruption policy
- project-defined repopulation set/rules

Do not assume ordinary enemies always return or bosses always stay dead. Repopulation is explicit data keyed by stable encounter/entity IDs.

A repeated callback for one committed `rest_txn_id` is idempotent. If an interaction is interrupted before commit, no partial save/repopulate side effects remain; after commit, retry reconstructs the same result.

## Acceptance

Rest, quit and reload preserves the committed checkpoint and unlock state. Repeating the same transaction cannot heal, grant, save or repopulate twice, and the evidence can state exactly which site/revision/entity set changed.
