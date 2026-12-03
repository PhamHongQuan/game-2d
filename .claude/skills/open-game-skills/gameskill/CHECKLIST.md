# open-game-skills: self-check / 自检清单

- [ ] 先读 CONTRACT.md，再交给 dispatcher 选技能，不要把 catalog.json 整个贴进提示 / Read CONTRACT.md once, let the dispatcher pick; never paste catalog.json into the prompt
- [ ] 每个阶段最多几条 discipline 加一个引擎适配器，项目里已定的引擎和架构不要改 / A few disciplines plus one engine adapter per phase; keep the project's engine and architecture
- [ ] skin-weights 要 lint、pose_trace 和 spine-skeletal 审核都过，再看渲染图 / For skin weights, lint, pose_trace and the spine-skeletal audit must pass before you judge the render
- [ ] 没跑过的引擎导入和试玩写 not-run，不要当成通过 / Engine import and playtests you did not run stay not-run, never pass
