---
name: season-track
description: Use when a timed or versioned reward track has free/paid lanes, tiers, XP/progress, catch-up, season rollover, claim state, or entitlement access that must survive retries and version changes.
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

# Season Track

This skill owns **season/track identity, tier progression and claim state**. Purchase ownership belongs to `entitlement-grant`; offer copy/pricing belongs to `game-monetization`/`iap-offers`; durable settings/save isolation belongs to their respective owners.

## Modes

| Mode | Lanes |
|---|---|
| free | no paid lane entitlement required |
| paid | track access requires an authored entitlement |
| both | shared progression with separate free/paid reward eligibility |

Reward type is project policy; do not assume cosmetics are always the default or that gameplay-affecting rewards are automatically valid/invalid here.

## Season contract

Each season/track has stable `season_id`, version, start/end policy, tier definitions and progression metric. Each reward claim has stable tier/reward identity and a claim transaction ID so retries cannot grant twice.

Paid-lane eligibility reads `entitlement-grant`; it does not create a second receipt flag. Season rollover explicitly defines carry/reset of track XP, unclaimed rewards and entitlement relationship. It must not silently reset unrelated `settings-persist`, story save or cloud data.

Catch-up/skips, premium rewards and free availability are monetization/design policy authored in `game-monetization`; this skill only implements the selected track state consistently.

## Acceptance

Test claim/retry, exact tier boundary, free-vs-paid eligibility, purchase arriving after progress, season end/rollover, save/load and duplicate callback. Stable season/reward IDs prevent duplicate or missing grants across version changes.
