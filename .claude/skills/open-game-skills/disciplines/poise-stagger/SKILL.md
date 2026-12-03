---
name: poise-stagger
description: Use when a persistent poise/stagger meter must accumulate impact, refill or reset, and transition into a stagger reaction at a defined threshold.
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

# Poise stagger

This skill owns the **poise pool**. `hyper-armor` owns move-local reaction immunity; `hitstun-recover` owns the stagger action lock after the pool breaks.

Choose: `hidden-bar` | `visible-bar` | `none`.

Publish maximum poise, per-hit poise damage, modifiers, refill delay/rate or reset events, and the exact break threshold. Define whether attacks during hyper-armor still damage poise; do not derive that behavior implicitly from visuals.

When the pool crosses the break threshold, emit one stagger transition with a stable event identity. Additional same-tick contacts must not trigger duplicate stagger rewards/effects unless explicitly authored. Throws or special classes bypass/affect poise only when published.

## Accept

Log poise before/after each contact and the single break event. Test exact-threshold, overkill, multiple same-tick hits, refill boundary, reset and interaction with an armored move. Hidden versus visible presentation must not change the numeric result.
