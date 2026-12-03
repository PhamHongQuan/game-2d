---
name: unreal
description: Use when an existing Unreal Engine project needs skill contracts mapped onto its actual Actor tick groups, physics/substep policy, animation, collision, input, and camera architecture.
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

# Unreal adapter

Inspect the Unreal Engine version, project tick configuration, physics settings and existing gameplay framework before choosing an update owner.

## Timing

`AActor::Tick` / Actor Tick is called per frame when enabled; it is not inherently a fixed simulation step. Tick groups order frame work. Physics may use substepping or async/fixed-step settings configured by the project, and a frame can involve multiple physics substeps/callbacks.

Do not call ordinary Actor Tick “the fixed tick.” If deterministic gameplay needs a fixed logical clock, bind to the project's existing fixed simulation/substep mechanism or add an explicit accumulator with a published rate and ownership boundary.

Per-actor hitstop uses actor/action/animation-local state (for example montage play-rate or authored clock). Global slomo/time dilation is not a substitute for per-actor hitstop, though a separate global-pause design may intentionally use global time controls.

## Bindings

- input: Enhanced Input or project input layer into semantic actions;
- pose: montage/animation state controlled by actor-local logical state;
- hits: authored collision/query volumes with stable logical IDs;
- knockback: CharacterMovement/physics/custom movement according to project ownership;
- camera: SpringArm/sweep or project camera implementing `camera-anti-clip`.

## Lifecycle and resources

The engine-neutral rules live in `audio-feel`, `juice-vfx`, `asset-runtime`, `performance-budget` and `soak-stability`; this section only maps them onto Unreal.

- audio output: Sound Concurrency settings cap retriggered voices and choose the steal rule.
- background: `FCoreDelegates` application deactivate/reactivate and enter-background delegates are the lifecycle points for loops, timers and catch-up.
- release: spawn frequent Niagara systems with a pooling method instead of creating one per hit. Clear `FTimerManager` timers and unbind delegates on teardown. UObjects are garbage-collected once unreferenced, so clear strong references held by caches.
- overlays: the `AddToViewport` ZOrder of UMG widgets orders flashes and overlays against the HUD.

## Accept

Record engine version, enabled Tick groups, physics/substep settings and the callback/mechanism that owns gameplay logic. Test low/high render rates and substepping cases; duplicate physics callbacks must not duplicate gameplay contacts or presentation events.

Record the lifecycle hooks and resource release points used. A burst, teardown and background/resume cycle returns live effect, voice, timer and handle counts to the warm-up baseline; untested platforms remain `not-run`.
