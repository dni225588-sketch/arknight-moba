# 凯尔希与传统 Mon3tr 原版表现

本目录仅供独立 2.0.1 候选构建。`integration.cjs.patchRuntime(source,{assets,spec})` 在 startup try 内、`window.__EXPANSION.ready=true;scoreInit();` 前注入，必须在 client-patch 之后调用。正式 `game/` 和已发 2.0.0 均不由本目录修改。

先执行 models/export.py、models/inspect.cjs、models/meta.cjs；随后 audio/export.py、native-source/export.py operator/pet、compile_particles.py、export_ordinary.py、compile_ordinary.cjs、export_shaders.py、compare-shaders.cjs，最后执行 fx/compile-runtime.cjs。Python 使用项目既有的 Python 3.12 与 UnityPy/lz4ak 读取器。输出仅保留所需原始角色、默认皮肤、贴图、UV、原几何及控制曲线；运行时只接 runtime-copy-list.json 所列增量。

模型是 `char_003_kalts` 及 `token_10002_kalts_mon3tr`。后者是黑色兽形召唤物，不是独立干员 `char_4179_monstr`。原骨架、动画和原图标均保留；分离 alpha 使用原材质绑定 `_AlphaTex` R 通道。M3 原版没有 Move，移动使用自身 Idle，保留独立实例。

| 权威动作 | 原表现 |
| --- | --- |
| healHit | 医生治疗枪起手和命中；`p_atk_healpistol_n` |
| petHit 普攻 | 兽形爪击及命中；`p_aoe_Mon3tr_n`、`p_imp_prick_n` |
| qRemaining | 医生原 S1 粒子护持、M3 原 S1 粒子与原平面罩 |
| eCast / petHit slot1 | M3 原 S2 扇击三网格、原命中及攻击增幅音效 |
| rRemaining / R petHit | M3 原 S3 五网格状态、交替三网格爪击、原命中、真实熔毁声音 |
| petSpawn / petDeath | 原出生与死亡特效、原出生吼声、死亡吼声与爆炸声音 |

粒子用 NATIVE10/194 管线，原普通网格使用既有 ordinary scene 与控制曲线。shader 新旧程序仅在逐个 DXBC、pass/属性一致时设置局部别名。VertexColor Major Add 与 AB 的程序相同、混合状态不同，因此只复用译好的程序族，并始终使用实际 Add 状态，不伪造 AB 来源。

手机最多 48 系统、480 粒子配额，PC 最多 80 系统、768 配额，声音沿用全局 8 voice 池。死亡优先收掉同一个已死亡宠物的旧罩/R/爪击尾层，不扩大资源池。39 个 world-space 层在出生时冻结变换；无距离发射层。普通移动、切换、pagehide 清理私有组、材质、贴图别名和回调，公共纹理缓存由原拥有者管理。

可见 M3 即使医生不可见，仍按其自身公开的 qRemaining/rRemaining 显示状态并播放声音。不会推断隐藏医生身份或位置。已经同帧移除的可见宠物死亡优先依据权威快照的 `visiblePetDeath201:true`，并校验新鲜时间、实际宠物 ID、life/generation 和有限坐标；不会依赖音频重置时可能清空的旧缓存。只使用宠物 ID 与公开事件位置。

当前明确限制：医生原 S1 的 20 个 SkinnedMeshRenderer 主罩、治疗弹原 TrailRenderer 尚未移植；源记录保留，不能称完全还原。医生先用原粒子护持，宠物原罩正常呈现。未接入的原 S3 附属相位保留在 native-source，未擅自同时堆播。

验证：`node fx/test-source.cjs`；统一候选由根构建后运行 `node fx/test-runtime.cjs [--mobile]` 和 `node fx/test-fog-runtime.cjs [--mobile]`。截图与报告在 reports/kaltsit201/fx、fx-fog。软件浏览器仅用于画面、源资源、声音路径、draw call、释放检查，不据其 FPS 宣称实机性能。
