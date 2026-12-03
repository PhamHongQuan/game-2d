---
name: open-game-skills
description: Use when a game task should be routed through this pack's engine-neutral disciplines, shared execution contract and engine adapters without loading the whole catalog.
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

# open-game-skills

This is the pack entry point, not a second dispatcher.

## Flow

1. Read [the shared contract](CONTRACT.md) once for the current task/session.
2. Delegate routing to [dispatcher](dispatcher/SKILL.md). Preserve explicit project engine, modes and existing architectural choices unless the user asks to change them.
3. Load only the selected skill bodies for the current phase; keep deferred work named rather than silently expanding scope.
4. Execute the work, run the relevant deterministic/static checks, and distinguish real runtime/model/human evidence from checks that were not run.
5. Continue deferred phases only when they become active.

The [catalog](catalog.json) is discovery data. Do not dump it into every prompt or treat catalog order as priority. Keep the complete pack together when installed so bundled references remain resolvable.

## Ownership

- `open-game-skills` owns pack entry/discovery only.
- `dispatcher` owns routing policy.
- discipline skills own domain contracts.
- engine adapters own engine-specific mapping.
- `gameplay-validation` / `game-qa` own what runtime evidence may prove.

## Acceptance

A request entering through this file resolves through the same dispatcher decision as a direct dispatcher request, does not overwrite explicit project choices, loads only the bounded skill set needed for the active phase, and reports unrun behavior as unrun rather than inferring success from pack CI.
