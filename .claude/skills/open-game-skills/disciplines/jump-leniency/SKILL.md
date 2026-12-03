---
name: jump-leniency
description: Use when jumps feel unfair around ledge departure, early button presses, variable-height release, or small corner contacts and the project needs explicit forgiveness windows.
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

# Jump leniency

This skill **owns** jump forgiveness windows. `locomotion` supplies ground-transition events; `platform-jump` supplies the physical jump arc.

Choose:

| Column | Forgiveness |
|---|---|
| none | no coyote or pre-landing buffer |
| generous-platform | coyote + buffer + optional variable height/corner nudge |
| strict-arcade | authored short buffer and optional/zero coyote |

## Rules

1. Coyote and buffer are durations on the same logical clock as movement. Store durations in project data (ticks or seconds converted once to ticks). Example starting values may be tested, but there is no universal frame count or millisecond cap.
2. Coyote starts from the declared `left_ground` transition. Buffered jump records an input edge and expires deterministically; landing may consume it once according to the published phase order.
3. Variable jump height modifies upward motion through an authored cut/release rule. Holding jump does not create extra jumps unless another mechanic owns them.
4. Corner nudge/correction may resolve a small geometric near-miss but may not cross blockers, lethal boundaries or ability gates.
5. Hitstop/cancel windows are not extended by jump forgiveness. Automation may use separate allowances; do not inflate player windows to make a bot pass.

## Accept

Test immediately before/at/after coyote expiry and buffer expiry at at least two render rates. Verify one buffered press is consumed once, no stale press survives focus loss/reset, and corner correction never crosses a published blocker. Record the logical event/tick sequence rather than judging from animation alone.
