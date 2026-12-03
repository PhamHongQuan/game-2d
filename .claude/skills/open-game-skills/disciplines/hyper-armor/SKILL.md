---
name: hyper-armor
description: Use when specific move windows should ignore or alter selected hit reactions without owning a persistent poise meter or globally pausing combat.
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

# Hyper armor

Persistent poise belongs to `poise-stagger`. This skill owns move-local armor.

| Column | Reaction rule |
|---|---|
| none | no armor override |
| armor-frames | published logical interval ignores selected reactions |
| super-armor-once | one eligible contact consumes the armor |
| armor-count | authored number of eligible contacts before armor ends |

## Rules

1. Publish which reaction classes armor suppresses and which still apply: damage, hitstop, knockback, status, grabs/throws and guard effects are independent decisions.
2. Grab/throw interaction is data, not a universal “throws always beat armor” rule.
3. Armor interval/count is tied to the logical move state, not animation playback time.
4. Consuming armor has a stable hit/contact identity so one overlap cannot consume multiple charges accidentally.
5. Visual tells communicate armor but do not create immunity.

## Accept

Test one tick before/inside/after armor, every relevant attack class, multi-hit overlap and same-tick contacts. Confirm the published damage/hitstop/reaction split and armor-count consumption. A visually armored pose outside the logical interval receives normal reaction.
