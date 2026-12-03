---
name: genre-route
description: Use when a request names a broad game genre or hybrid genre and needs a small starting set of disciplines before canonical dispatcher routing resolves the actual project modes.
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

# Genre route

This is a heuristic hint layer, not a second dispatcher and not a genre rulebook.

## Contract

Publish:
- the user's genre phrase(s)
- optional `genre_profile_id` / revision when the project maintains one
- candidate discipline hints with a short reason
- project facts that override the generic hint
- unresolved choices that must return to `dispatcher`

## Suggested starting hints

Examples are defaults, not requirements:

| Genre phrase | Candidate disciplines |
|---|---|
| 2D platform | `platform-jump`, `jump-leniency`, `level-teach` |
| fighter | `fighting-design`, `action-feel`, `input-design` |
| character action | `action-feel`, `lock-on-target`, `combo-design` |
| open world | `world-map`, `world-streaming`, `ability-gate` |
| FPS / shooter | `projectile-hitscan`, `aim-assist`, `fps-feel` |
| stealth | `enemy-perception`, `stealth-info`, optionally `tactics-stealth` |
| deck / card | `deck-build`, `rng-seed`, `ui-hud-focus` |
| 2D skeletal | `spine-skeletal` plus the chosen engine adapter |

Hybrid genres may combine or replace these hints. Existing project architecture, mechanics and explicit user choices outrank the table.

## Ownership

`genre-route` only proposes candidate disciplines. `dispatcher` owns the final bounded USE / ENGINE / ASK / DEFER decision and its active-skill budget. Studio-style presets remain with `studio-columns` / compatibility aliases.

## Acceptance

The same explicit project facts produce the same final dispatcher decision whether the user supplied a genre label or directly named the mechanics. Genre hints never overwrite an existing engine, mode or implemented system merely to match a stereotyped genre recipe.
