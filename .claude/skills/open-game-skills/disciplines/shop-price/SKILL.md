---
name: shop-price
description: Use when an in-game vendor, catalog, exchange, restock, discount, or purchase option needs explicit price identity, eligibility, wallet ownership, or comparison against world acquisition without altering gameplay clocks.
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

# Shop Price

This skill owns **vendor/catalog price presentation and eligibility for in-game purchases**. Wallet accounting belongs to `currency-dual`; real-money ownership/grants belong to `entitlement-grant`; randomized grant policy belongs to `loot-roll`/`pity-table`.

## Modes

| Mode | Vendor role |
|---|---|
| convenience | offers an alternate acquisition path |
| sink | intentionally removes an authored wallet resource |
| gacha-display | displays a randomized offer whose actual roll is owned elsewhere |
| none | no vendor pricing |

## Price contract

Each offer has a stable offer/item ID, price amount, wallet/currency ID, availability conditions, stock/restock policy, and optional validity/discount window. Localized labels and crossed-out prices are presentation; they do not replace the underlying price/version data.

The relation between shop acquisition cost and world/drop acquisition time is project balance. A vendor may be cheaper, more expensive, exclusive, convenience-oriented, progression-gated or purely cosmetic when intentionally authored.

A real-money price or entitlement does not directly modify `action-feel`, hitboxes or other gameplay timing. It hands verified grants to `entitlement-grant`/wallet owners.

## Acceptance

Test exact balance, insufficient balance, stock boundary, offer expiry/restock, duplicate purchase callback and price-version change. The charged wallet and granted result reconcile exactly once. Compare shop/world paths only using measured project data rather than a universal “shop must cost more time” rule.
