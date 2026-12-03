---
name: aim-assist
description: Use when raw look or aim input needs an explicit, bounded assist transform such as friction, rotation or magnetism with stable profile/target identity and evidence that does not alter hit geometry or damage truth.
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

# Aim assist

Ask: `off | friction | rotation | magnet`.

## Ownership

`aim-assist` transforms **aim intent**. Target eligibility/visibility comes from the project's targeting/perception owner; `projectile-hitscan` resolves the shot; hitboxes and damage stay with their owners. Assist never enlarges hit geometry or rewrites a resolved hit.

## Contract

Publish:
- stable `assist_profile_id` and revision
- input class/profile
- candidate/selected `target_id` when applicable
- raw aim vector/angle
- assisted aim vector/angle
- bounded strength/cone/friction parameters from project data
- acquire/retain/drop reason

Mouse, stick, gyro or accessibility profiles may use different authored values. ADS/hip values are project data, not universal relative speeds.

## Runtime rules

1. Candidate changes use deterministic project tie-break/hysteresis rather than render iteration order.
2. A stale or no-longer-eligible target is dropped before a new assist result is committed.
3. Accessibility variants may widen or strengthen assist only through an explicit profile; they still do not modify damage, collision or target health.
4. Presentation reticles may visualize the selected target but are not the source of target truth.
5. Replay evidence records profile revision, raw intent, assisted intent and selected target ID.

## Acceptance

Given the same raw aim, candidate set, target state and assist-profile revision, the same assisted intent is produced. Disabling assist changes only that transform; the same authoritative shot query still owns hit/no-hit resolution.
