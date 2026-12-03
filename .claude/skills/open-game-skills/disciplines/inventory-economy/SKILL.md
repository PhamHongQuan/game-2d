---
name: inventory-economy
description: Use when carried items, stacks, unique slots, weight, pages, hotbars, pickup overflow, or discard behavior creates lost items, duplicate ownership, unclear capacity, or unusable inventory pressure.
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

# Inventory Economy

This skill owns **inventory identity, capacity, stacking, containment, overflow and transfer rules**. `equipment-progression` owns item growth; `durability-economy` owns wear; `currency-dual` owns wallets.

## Modes

| Mode | Capacity model |
|---|---|
| stack-tabs | categories plus stack limits |
| unique-slots | one instance per occupied slot |
| weight | capacity derived from authored weight rules |
| page-grid | page/cell capacity and placement |

Capacity pressure is project data. A game may use meaningful scarcity, generous storage, auto-stash, unlimited quest inventory, or no discard at all. Do not force every full bag to become a dramatic choice.

## Identity and transactions

Every item instance or stack has a stable ID/type identity and explicit quantity. Pickup, split, merge, move, equip, drop, discard and stash are transactions: either the source/destination state commits consistently or the operation fails without duplicating/losing items.

Publish stack-key rules, capacity calculation, reserved/quest-item policy and transfer ownership. Repeated pickup callbacks use a stable pickup/transaction ID when duplication is possible.

Overflow behavior is explicit: reject, leave in world, partial pickup, overflow queue, mail/stash, replace prompt, or another project-defined policy. Never silently delete the excess.

Hotbar/quick access is an input/UI policy layered on inventory. Its size and device mapping come from `input-design` and UI constraints, not a universal finger-count formula.

## Acceptance

Test pickup at exact capacity, one-over capacity, stack merge/split, duplicate callback, move/equip interruption, save/reload and project-specific overflow. Item totals and stable identities remain explainable before and after every transaction. A full bag screenshot is not inventory evidence.
