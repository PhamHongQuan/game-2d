---
name: platform-jump
description: Use when a platformer's jump arc, rise/fall gravity, takeoff speed, air control, jump cut, or reachable-gap metrics need outcome-based tuning.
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

# Platform jump

This skill owns the **jump arc and reachability metrics**. `jump-leniency` owns coyote time, input buffering and corner forgiveness; `locomotion` owns movement integration and grounding.

Choose the movement/jump feel:

| Column | Ground feel | Air policy |
|---|---|---|
| snap-run | fast acceleration | authored air control |
| weight-run | longer accel/brake | authored air control |
| inertia-air | preserves more horizontal momentum | optional air verbs |
| gravity-flip | local up vector | same ownership rules in local frame |

Tune by outcomes such as body-height jump, time-to-apex and horizontal reach rather than copying raw constants from another game.

For a simple constant-gravity arc using positive magnitudes:

```text
gravity_up = 2 * height / apex_time^2
launch_speed = 2 * height / apex_time
```

A separate fall multiplier or curve may be authored. These equations are a starting model, not a requirement for every jump system.

## Rules

- Variable-height jump cut belongs to the arc policy; its input edge comes through `input-design`/movement state.
- Coyote/buffer configuration is referenced from `jump-leniency`, not duplicated here.
- Dash, wall-jump and double-jump are separate named verbs/capabilities; they do not silently rewrite the base arc.
- Critical level geometry should be validated against the intended no-forgiveness baseline unless the design explicitly requires a forgiveness mechanic as a taught capability.

## Accept

Measure height, apex time, horizontal reach and short-hop outcome from logical state. Verify representative gaps under the intended movement column, with forgiveness disabled and enabled separately. Changing render FPS does not change the arc; changing leniency does not secretly change gravity or takeoff speed.
