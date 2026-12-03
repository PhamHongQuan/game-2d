---
name: materials
description: Use when game materials need a shared PBR or stylized contract, texture-channel policy, compression budget, or runtime hit-flash behavior.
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

# Materials

Albedo/base color holds authored color, not baked scene lighting. Roughness, metalness and AO remain separate logical channels even when packed for a target runtime. Normal maps use one declared tangent/object-space convention; do not combine incompatible spaces.

Stylized ramps are valid when the renderer supports them. Runtime hit flash is presentation owned by the juice hook and must not replace logical damage/hit state. Prefer a parameter/multiply or documented shader path over duplicating a material per hit when that avoids needless state changes.

Compression and container format are target capabilities, not universal rules. KTX2/Basis is a strong web option when the selected renderer/loader supports the chosen transcode path; other engines may use different native formats. Publish source resolution, shipped resolution, color space, alpha convention and channel packing.

## Accept

Inspect the same asset under neutral light and verify base color contains no baked directional shadow. Decode every packed channel and compare it with the source intent. Trigger hit flash repeatedly without changing gameplay state or leaking material instances. Load the shipped texture format in the actual target adapter; unsupported compression is blocked or falls back explicitly, never assumed.
