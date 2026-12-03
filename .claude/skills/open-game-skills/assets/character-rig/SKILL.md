---
name: character-rig
description: Use when character skeletons, rest poses, axes, sockets, or IK contact points must be standardized across assets or engine adapters.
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

# Character rig

Publish a canonical **asset-space** skeleton contract; engine adapters own any runtime conversion.

Minimum humanoid chain: pelvis, spine, neck/head, clavicle, upperArm, lowerArm, hand, thigh, shin, foot. Extra spine joints, twist bones and toe/ball joints are capabilities, not universal requirements. A foot-lock implementation may target a toe/ball joint when present, otherwise a published foot/ankle contact marker. Do not silently invent a missing joint in runtime code.

Bind in a documented rest pose with a documented forward/up convention. Keep left/right naming deterministic. Sockets such as `weapon_r`, `weapon_l`, `bow`, `camera_pivot` and `hit_flash` are optional published attachments; consumers must declare which are required.

The exported rig records scale/unit metadata and facing. Importers may convert once at the adapter boundary; do not hide repeated 90°/180° or scale corrections in gameplay code.

## Accept

Retarget a neutral locomotion clip and verify left/right limbs, root height and facing. Attach every required socket and confirm it survives export/import. Test a rig both with and without toe joints when foot locking is supported; missing optional joints must degrade through the declared fallback rather than disabling the whole character.

## Reusable clip compatibility

Use the [retarget protocol](reference/retarget-protocol.md) for cross-rig motion libraries: semantic mapping, rest-pose correction, explicit root-displacement ownership and support-relative contact probes. Publish compatibility per clip/rig/version; missing required chains block only the affected pair. Neither matching bone names nor a neutral screenshot proves animated compatibility.
