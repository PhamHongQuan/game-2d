---
name: interact-prompt
description: Use when the HUD must present currently legal world interactions, semantic actions and current bindings without owning interaction truth, target priority, localization identity or gameplay execution.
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

# Interact prompt

Ask: `context-one | listed-verbs | no-prompt`.

## Ownership

The interaction/gameplay resolver supplies eligible actions, target IDs and authored priority. `input-design` supplies semantic action bindings. `game-localization` supplies stable string IDs/text. This skill only chooses and presents the authorized prompt set.

## Contract

For every prompt resolve:
- stable `target_id`
- stable semantic `action_id`
- source resolver revision
- current binding glyph/text
- stable localization string ID
- visibility/occlusion eligibility

Do not hardcode a universal interaction ordering. If multiple interactions are legal, use the project's authored priority/tie-break.

## Runtime rules

1. A stale, removed or occluded target invalidates its prompt before activation.
2. Prompt updates are idempotent by target/action/revision.
3. Focus/target churn uses project hysteresis or tie-break data; render frame order is not authority.
4. Changing language or physical binding updates presentation without changing `action_id`.
5. Executing an action belongs to the gameplay owner; showing a prompt never commits it.

## Acceptance

Before activation, the UI can identify the exact target/action/revision it is presenting. If the target disappears or a newer resolver revision wins, the stale prompt cannot fire, and remapping/localization changes never alter the underlying gameplay verb.
