## 这个 skill 做什么

open-game-skills 是一个 MIT 许可的大技能包：一个入口 `SKILL.md`、一个 dispatcher、一份共享执行约定 `CONTRACT.md`，下面有约 190 个子技能（手感、镜头、移动、战斗、关卡、验证、2D/Spine 骨骼和蒙皮、素材包导入等），以及 Three.js、PixiJS、Phaser、Cocos、Godot、Unity、Unreal 和自定义引擎的适配器。你用一句话描述问题（比如“跳起来发飘”），dispatcher 只挑出这一阶段需要的几个技能和一个引擎适配器，不会把整个目录塞进上下文。少数技能自带 Python 脚本，例如 skin-weights（自动蒙皮权重、lint、姿态轨迹、渲染）和 asset-pack-intake（素材包静态校验和导入计划）。

## 什么时候用

- 手感、打击感、镜头、跳跃这类“玩起来不对”的问题，想按帧和验收条件来改
- 同一套设计规则要落到 Godot、Unity 或网页引擎上
- 2D 分层角色要做骨骼和蒙皮权重，或者要检查外部素材包能不能直接用

## 怎么装

用本页的命令把 ZIP 直接解压进 agent 的 skills 文件夹：Claude Code 用 `.claude/skills/`，Codex、Gemini CLI、OpenCode 用 `.agents/skills/`，Cursor 用 `.cursor/skills/`，Copilot 用 `.github/skills/`，Windsurf 用 `.windsurf/skills/`。解压后是一个 `open-game-skills/` 文件夹，入口 `SKILL.md` 在第一层，整个技能包都在它下面，请整体保留，不要拆开。要用 2D 和素材脚本，再执行 `python -m pip install numpy pillow`，然后重启 agent。也可以直接对 agent 说：Install the skill from https://gameskill.dev/skills/open-game-skills/install.md

## 最小示例

`gameskill/examples/tests/make_inputs.py` 生成我们自己的两份输入：一条三段骨骼的海带《Kelp Ribbon》，带 2 秒摆动动画；一个小平台跳跃素材包《Pond Hop》，里面有青蛙 Pip 的待机图集、4 格地块、一张 6×3 关卡和手感数据。`tests/run_tests.py` 用 skin-weights 给海带建网格、解权重、lint、生成姿态轨迹并交给 spine-skeletal 审核，再渲染成图；用 asset-pack-intake 校验素材包并生成 Godot 导入计划。

## 我们怎么测的

在没有引擎、没有 AI 模型的 Linux 上跑：入口和 193 个子技能的 YAML 头都严格解析、描述不超过 1024 字符，catalog.json 的路径都存在，所有相对链接都能打开；作者自带的 5 个脚本测试全部通过；海带的权重满足归一、lint 通过、审核通过，换成“最近骨骼”的刚性绑定会被审核拒绝，同样输入两次结果字节相同；素材包静态校验通过且引擎导入保持 not-run，改动一张 PNG 或把图集矩形移出图片都会失败。作者原文件没有改动。

## 搭配

手感细节可配合 game-feel，镜头配合 camera-systems，Godot 项目的自动测试配合 godot-gdscript-headless-testing。
