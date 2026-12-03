---
name: moving-platform
description: Use when riders must stay stable on moving geometry, preserve or discard platform-relative velocity on departure, or handle lifts and crush contacts deterministically.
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

# Moving platform

Choose the carry/transfer policy:

| Column | Grounded carry | Departure transfer |
|---|---|---|
| stick-carry | full platform pose delta | published world/relative velocity rule |
| loose-carry | partial authored carry | published transfer factor |
| one-shot-lift | constrained rider policy | authored exit rule |
| crush-safe | any carry policy | explicit stop/yield/damage response |

## Reference frames and order

1. Sample platform previous/current logical transforms and derive platform point velocity/delta for the rider contact point.
2. Grounded rider movement is solved in a declared platform-relative or world-space convention exactly once. Do not both carry by transform delta and add the same platform velocity again.
3. On jump/detach, convert the rider's relative motion to world motion using the published transfer policy. Whether platform velocity is inherited fully, partially or not at all is data, not a universal exception for one lift type.
4. `jump-leniency` owns coyote after support is lost. `platform-jump` owns jump arc. `locomotion` owns rider movement integration.
5. Moving collision geometry, navigation/leashes and `camera-anti-clip` must observe a compatible platform pose for the same logical frame.
6. Crush behavior is explicit: stop/yield, authored damage/kill with telegraph, or another declared response. Silent interpenetration is invalid.

## Accept

Stand, walk, jump and re-land on platforms moving horizontally, vertically and with the supported rotation policy. Reverse update iteration and vary render rate; grounded relative offset and departure velocity remain consistent. Test support loss near coyote boundaries and a closing/crush case without double-applying platform velocity.
