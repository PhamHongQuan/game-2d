---
name: ik-foot-locking
description: Use when rendered feet need contact locking or terrain adaptation after locomotion/animation, including varied skeleton joints, slopes, stairs and moving surfaces without making IK the gameplay movement owner.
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

# IK foot locking

IK is a **presentation pose correction** after the authoritative root/body movement and source animation pose.

## Contact schema

Select an available contact marker: toe when present/useful, otherwise a **foot/ankle** marker or project-defined sole/contact point. Do not require a toe joint on every rig.

Contact detection may combine relative velocity, height/distance, animation phase and ground probe with authored hysteresis/debounce. Thresholds and durations are project/scale data.

For a **moving** or rotating support, store the lock anchor in support-local or otherwise stable reference space and evaluate actor/contact motion **relative** to that surface so the foot follows it without world-space skating.

## Rules

1. `locomotion`/physics owns root movement; IK edits leg/foot pose and never fabricates grounding/gameplay collision.
2. Lock point/joint is chosen from the rig/contact schema, not universally toe-vs-heel.
3. Leg extension is clamped to an anatomical/rig range. Optional **pelvis** compensation may be used when authored, bounded and presentation-only; it is not universally forbidden or required.
4. Contact enter/exit hysteresis prevents noisy pops, but no universal 3–5 frame vote is imposed.
5. Ground/support data comes from explicit probes/contacts, never an assumed world Y=0.
6. Blend/inertialisation keeps lock transitions continuous and avoids averaging unrelated world-space targets.

## Accept

Test stationary and moving/rotating supports, slopes/stairs, missing-toe rigs, reach limits and unlock transitions. Record contact marker, support ID/reference, lock error and pelvis adjustment where used; acceptance tolerance is authored for rig scale rather than a universal 1 cm.
