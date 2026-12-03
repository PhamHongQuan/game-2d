---
name: model-pipeline
description: Use when 3D assets need consistent source units, origins, collision proxies, transforms, sockets, export rules, or engine-ready validation.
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

# Model pipeline

1. Publish the source/interchange unit and axis convention. For glTF, author physical scale in meters; an engine adapter may convert once at import. Do not repair scale continuously in the game loop.
2. Characters use a documented ground/contact origin; props use a documented pivot appropriate to placement. Do not assume every runtime uses the same up axis or engine unit.
3. Apply/freeze authoring transforms before export when the format/workflow requires it, while preserving skin and animation transforms.
4. Render mesh ≠ collision mesh. Collision uses explicit hulls, capsules or simplified meshes appropriate to the target physics system.
5. Deforming meshes keep topology needed for the required poses; AI-generated meshes are cleaned/retopologized when deformation, UV, shading or performance evidence requires it.
6. Export only metadata/extras that a consumer actually reads. Name required sockets/attachment points in the asset contract rather than tribal knowledge.
7. Shared layout measurements drive both render and collision. Do not author two mismatched floors or two incompatible scales.
8. Optimization must preserve skinned nodes, sockets, morphs and required animation data. Do not merge/batch nodes whose runtime identity is required.
9. After texture/mesh compression or LOD processing, re-check silhouette, pose, socket positions, bounds and collision.

## Accept

Import the asset into the selected adapter with exactly one documented unit/axis conversion. The character or prop lands at the intended physical scale and contact plane, required sockets still resolve, animation/morph data survives, and collision overlays the render body within the project tolerance. Re-export/reimport must not accumulate rotation or scale corrections.

## Asset fit and perceptual LOD

Use [quality and LOD](reference/quality-lod.md) when models are individually valid but physically incompatible, reductions lose identity, or distance thresholds flicker. Deliver a measured fit record and tier recipe with silhouette/deformation/socket guardrails; triangle counts alone are not acceptance. [Scene assembly](../../disciplines/scene-assembly/SKILL.md) owns placement into a level, not this exporter.
