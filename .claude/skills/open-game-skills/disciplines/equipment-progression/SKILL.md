---
name: equipment-progression
description: Use when weapons, armor, tools, loadouts, upgrades, affixes, fusion, set effects, or replacement gear need a clear ownership and progression model without mixing incompatible item identities.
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

# Equipment Progression

This skill owns **equipment instance identity, slot compatibility and progression transforms**. `inventory-economy` owns storage, `crafting-loop` owns recipe transactions, and `durability-economy` owns wear.

## Modes

| Mode | Persistent identity | Progression |
|---|---|---|
| replace | instance is normally superseded by another | acquire another instance |
| tree | same instance | authored upgrade branch |
| affix | same base identity | add/reroll/masterwork attributes |
| fuse | output identity is authored from inputs | consume/combine instances |
| eternal | named/persistent identity | authored unlock/bond/cooldown progression |

A project may combine systems when identity and transition semantics are explicit. Do not declare a combination illegal merely because another genre usually avoids it.

## Stable item contract

Each equipable instance has a stable instance ID plus item definition ID, slot/type, progression mode/state and authored modifiers. Save/migration must not key an item by localized display name or transient list index.

Upgrade/fuse/reroll operations are transactions coordinated with `crafting-loop` and `inventory-economy`: inputs are validated, consumed once, output is created/updated once, and duplicate callbacks do not duplicate gear or lose materials.

Set bonuses, starter viability, tier pacing, slot caps and acquisition geography are project design choices. Publish them in data and validate them against the intended game instead of imposing universal tier or endgame laws.

## Acceptance

Replay acquire/equip/replace/upgrade/fuse/save/load paths including duplicate callbacks and a failed transaction. Stable item identities, consumed inputs and resulting slot state remain consistent. Test at least one project-specific progression edge case; rarity color or “bigger number” alone is not progression evidence.
