---
name: throw-tech
description: Use when throws, command grabs, grab eligibility, throw breaks/techs, escape windows or throw-vs-armor/invulnerability interactions need a deterministic attempt/result contract.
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

# Throw tech

## Compatible modes

`break-window` | `command-grab` | `both`

## Throw contract

Each attempt receives a stable **throw attempt ID** and references its grab volume/range (`hitbox-hurtbox`), source/target, logical attempt window, **eligibility** rules, break/tech options if any, priority/trade policy, resulting states and resource/cooldown effects.

## Rules

1. Hit/grab geometry and candidate collection stay with `hitbox-hurtbox`; this skill decides throw-specific eligibility and resolve/escape rules.
2. Break/tech windows are project-authored logical intervals/actions. Command grabs may be untechable, state-guaranteed or otherwise specialised when explicitly published.
3. Armor/invulnerability interaction delegates to `hyper-armor`/defense eligibility contracts; no universal “throws always beat armor” rule is assumed.
4. Duplicate overlap/callbacks for one throw attempt resolve at most once according to stable attempt identity.
5. Whiff/miss behavior is project data; a guaranteed throw in a specifically eligible state is not inherently a bug.

## Accept

Test ineligible/eligible/breakable/unbreakable/boundary cases and repeated overlap. The throw attempt ID explains exactly one result and recovery state, independent of render overlap duration or container iteration order.
