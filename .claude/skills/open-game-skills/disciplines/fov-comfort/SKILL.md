---
name: fov-comfort
description: Use when camera field of view, zoom, shake, motion amplification, or comfort settings need boundaries that preserve gameplay meaning across user preferences.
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

# FOV comfort

Choose: `fixed | player-fov | comfort-pack`.

## Contract

Publish:
- stable `comfort_profile_id` and profile revision
- adapter `projection convention` (vertical, horizontal or derived)
- supported min/default/max or authored camera-state bounds
- baseline-plus-temporary-effect composition policy
- persistence owner (`settings-persist`)
- supported aspect/device matrix and evidence

This skill owns comfort-facing camera settings and their interaction with authored camera effects. It does not own hitboxes, lock-on range, projectile spread or other gameplay geometry.

## Rules

1. Aspect-ratio conversion must not silently change the intended framing policy.
2. A player FOV setting persists through `settings-persist`. Temporary sprint/aim/impact FOV effects are authored deltas or camera states layered on the user's baseline unless the project explicitly defines another composition rule.
3. Reduced/off camera shake is an accessibility/comfort option. Disabling shake must not remove logical tells, damage, lock state or timing.
4. If a wider/narrower FOV exposes camera collision defects, route them to `camera-anti-clip`; document platform bounds rather than using them to conceal unrelated defects.
5. FOV-dependent UI/reticle projection is recomputed from the active camera projection rather than assuming the default profile.
6. Intrusive close-ups of private body zones are `camera-modesty`, not a comfort FOV bound.

## Acceptance

At supported profile bounds and aspect ratios, replay the same `gameplay trace`. Hit results, lock eligibility and movement state remain unchanged while framing/projection updates correctly. Record profile/revision, projection convention and the camera/device combinations actually tested.
