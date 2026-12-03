---
name: landing-lag
description: Use when airborne moves or traversal states need an explicit landing recovery, landing-cancel, or no-lag policy tied to the logical floor-contact event.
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

# Landing lag

Choose: `shared-lag` | `per-move-lag` | `cancel-on-land` | `none`.

Landing lag is authored recovery on the combat/action clock. The move/state data decides how much lag applies; do not assume an empty hop is always shorter, or a connected aerial always longer.

Floor contact comes from the collision/movement owner. On the published landing tick, resolve the air→land transition, any legal landing-cancel edge and recovery state in a deterministic order. Coyote time affects jump eligibility and does not erase landing recovery unless the project explicitly links those mechanics.

## Accept

Log the floor-contact tick, source airborne state, selected landing rule, first legal action tick and any cancel edge. Test whiff, hit, blocked aerial, empty jump, moving platform and same-tick contact/landing boundaries. Render FPS does not change the recovery count.
