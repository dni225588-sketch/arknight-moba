# 乌尔比安反馈修复

入口：`require('./ulpian-fx-patch.cjs').patchRuntime(source)`。独立标记块，支持 stripRuntime 精确回退和重复构建。应在原 194 素材/材质/普通模型以及正式 2.0.1 补丁之后、启动 ready 锚点之前运行。没有新增资源，copy-list 为空。

Q 原先水痕沿镜头右轴，飞锚沿世界施法方向；水痕还跟随角色移动。现保留原起手闪光，单独将原 range_01 的 XY 平面映射到地面 XZ，+X 对准真实 origin→point、冻结在施法原点，并按原几何 maxX=3.756 对齐飞锚落点。原材质、UV、Animator 和粒子数据未修改。

R 原先二段只重播起手且产生零长飞锚，只有命中单位时才有原 hit。现首次飞锚实际到点和二段权威落点均播放已有 ulpia_skill_03_hit_01；不制造伤害事件，不改游戏核心。R hit 使用现有前景画布避免角色层遮掉爆发，逐粒子释放，不增加贴图、实时光或粒子种类。既有原起手/命中/声音路径保留。

验证：`node art-source/feedback201/test-ulpian-fx.cjs`；浏览器测试 `node art-source/feedback201/test-ulpian-fx-browser.cjs --patch [--mobile]`。实际训练核心产生技能，测试仅暂停已生成效果的自动时钟以抓取短暂原生帧，未注入伪造技能事件。浏览器使用只读请求拦截合成候选，正式目录未改；软件 WebGL 不代表硬件帧率。
