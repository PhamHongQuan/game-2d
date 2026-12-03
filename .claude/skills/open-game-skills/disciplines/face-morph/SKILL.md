---
name: face-morph
description: Use when facial blendshape/morph, viseme, FACS-like, look/blink or stylized expression channels need a stable cross-asset schema, neutral baseline, ranges and LOD/fallback behavior without affecting gameplay collision.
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

# Face morph

Face morphing is **presentation**. Gameplay hurtboxes, targeting and character identity rules do not derive from transient expression weights.

## Compatible schemas

`facs-52` | `viseme-15` | `stylized-few`

These labels describe possible channel sets; the actual exported names and count are project/asset data.

## Morph schema

Publish stable channel IDs/names, **neutral** value/baseline, valid **range**, combination/clamp policy, source mapping (speech/expression/creator), missing-channel fallback and LOD policy.

Evaluation may run at render/audio/presentation rate or another declared face update rate. It must not be forced onto the gameplay logic tick merely to look deterministic. Logical dialogue/speech events can timestamp inputs while interpolation remains presentation-side.

## Rules

1. Stable semantic channel identity survives export/import/LOD even when a lower LOD omits channels.
2. Viseme/expression weights combine through a published clamp/normalization/additive policy rather than uncontrolled summation.
3. Missing channels degrade to neutral/fallback; they do not crash or remap silently to unrelated expressions.
4. Creator sliders (`avatar-create`) may map to persistent base-shape channels, while transient facial animation remains separately identifiable.
5. Expression weights cannot resize combat hurtboxes or sockets unless a separate gameplay/body contract explicitly owns such morphology.

## Accept

Round-trip neutral and representative extremes/combinations across supported assets/LODs, recording stable channel IDs, ranges and fallback. Expression playback may differ in presentation sampling but does not change gameplay collision/state.
