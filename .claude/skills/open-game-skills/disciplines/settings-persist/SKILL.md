---
name: settings-persist
description: Use when confirmed control, audio, language, camera, graphics, or accessibility preferences must survive restart, crash, browser termination, migration, or optional cloud copy.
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

# Settings persist

Settings are versioned preferences, not story progress.

## Modes

| Mode | Storage |
|---|---|
| local-only | device/browser local persistence |
| cloud-copy | local committed settings plus account-scoped cloud copy |
| none | session-only; persistence intentionally disabled |

## Contract

Persist a small `settings_schema_version` plus only confirmed values. Editing UI may keep a draft, but the durable record changes at the published apply/confirm boundary. Unknown keys are handled by an explicit forward-compatibility policy; renamed/removed fields migrate without resetting unrelated preferences.

Use an atomic write/replace mechanism appropriate to the platform. If persistence fails, keep the previous confirmed record and report/retry; never replace it with a partial draft.

Bindings (`input-design`, `kb-mouse-map`), locale (`game-localization`) and accessibility settings keep their domain owners. This skill owns persistence and migration only. Story difficulty/unlocks do not live here unless they are explicitly preferences rather than progression.

## Acceptance

Confirm settings, kill the process/tab during the next write, restart, migrate an older schema, and simulate a malformed settings file. The last confirmed valid values survive or a documented default/recovery path is used. A cancelled draft never becomes durable state.
