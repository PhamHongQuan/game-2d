---
name: studio-columns
description: Use when a game request names Nintendo, Capcom, Konami, Blizzard or an indie reference and the intended gameplay direction needs clarification.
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

# Studio-inspired column selection

This is the **single owner** of studio-inspired mode selection; `studio-column` is only a compatibility alias.

A studio name is a reference, not a game specification or a folder to invent. Inspect the requested genre and existing project before selecting a mode. These are proposed design directions, not claims about proprietary implementations.

| Cue | Candidate choices |
|---|---|
| Open-field exploration | [world-map](../world-map/SKILL.md): open-air; [camera-anti-clip](../camera-anti-clip/SKILL.md): orbit-third |
| Grounded versus fighter | [fighting-design](../fighting-design/SKILL.md): grounded-footsies; [action-feel](../action-feel/SKILL.md): short-special; [kb-mouse-map](../kb-mouse-map/SKILL.md): fighter-plane |
| Character action | [action-feel](../action-feel/SKILL.md): long-cancel; [combo-design](../combo-design/SKILL.md): action-string |
| Ability-gated rooms | [ability-gate](../ability-gate/SKILL.md): tool-gate; [world-map](../world-map/SKILL.md): metroidvania |
| Stealth | [stealth-info](../stealth-info/SKILL.md): cone-alert |
| Affix-based equipment | [equipment-progression](../equipment-progression/SKILL.md): C Affix; select difficulty separately |
| Indie or generic | No automatic preset. Preserve the project's choices and resolve the actual verb or symptom. |

## Handoff

Record selected skill names, their own column values, evidence and any unresolved choice. A studio name alone does not authorize changing the engine, clock, inputs, economy or assets. Ask at most one consequential question; do not make the user name files.

This picker occupies a specialized slot while loaded. Hand off its choices and unload it before a three-discipline implementation phase. The execution limit remains three specialized skills plus one necessary engine per phase; secondary work is deferred, not discarded.

## Accept

The selected paths exist inside the installed pack, every mode belongs to its selected skill, and no duplicate preset owner is loaded. The singular studio-column entry delegates here. Do not copy commercial maps, characters, prompts, assets or frame tables.
