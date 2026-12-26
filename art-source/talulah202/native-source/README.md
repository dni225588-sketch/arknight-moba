# 塔露拉干员原版特效数据

本目录从本机已安装客户端的 `battle/prefabs/effects/oxi.ab` 和它在当前资源索引中列出的依赖导出。角色为 `char_4247_oxi`，不读取黑蛇特效包。原始游戏文件保持只读；未改产品代码或发行资源。

另有下述独立允许来源的普通近战导出；不属于上句的干员包范围，也未读取被拒的 screen／projectile 黑蛇包。

## 可接入的数据

- `particles/runtime-data.json`：现有 NATIVE10 的 `effects / tex / meshes` 结构，4,210,191 字节，SHA-256 `65df2d6944edd9617f7e4b3e4aac7e0ae106086972025ff9ae5010c880dad3d1`。包含17个原始 prefab、191层粒子、97个纹理键、16个原始粒子 mesh。每层保留原变换链、延迟、发射、生命周期、噪声、拖尾、CustomData、材质、混合状态及 shader 源哈希。Renderer 的 `m_UseCustomVertexStreams` 已逐层显式读取并写入 `nativeCustomData194.useCustomVertexStreams`；不根据流列表猜测。
- `ordinary/runtime-data.json`：原生普通 MeshRenderer 场景结构，391,608字节，SHA-256 `2fcd36731c85530a8a33c4380d76acab7143e76bd5000f3e2efc9cfd0f845d44`。4个 prefab、25个 renderer，包含原顶点、UV0、COLOR、材质、驱动及来源证明。其 effect 键带 `talulah|` 前缀。
- `particles/native-data.json` 与 `ordinary/talulah-ordinary-source.json`：完整溯源数据。前者保留原粒子树及更多原版编辑器元数据，体积约11.66MB；不应直接内联进主 runtime。原始图像分别在其 `textures/` 子目录，以PNG内容哈希命名。

## 原版映射

| 用途 | 原 prefab | 粒子层数 | 独立 MeshRenderer |
|---|---|---:|---:|
| 普攻起手 | oxi_attack_start_01 | 8 | 0 |
| S1 强化斩击 | oxi_skill_01_start_01 | 14 | 0（含原mesh粒子） |
| S1 命中 | oxi_skill_01_hit_01 | 17 | 0 |
| S2 护盾 | oxi_skill_02_buff_01 | 3 | 4 |
| S2 护盾另一态 | oxi_skill_02_buff_02 | 4 | 6 |
| S3 起手 | oxi_skill_03_start_01 | 7 | 0 |
| S3 身体状态 | oxi_skill_03_buff_01 | 11 | 12 |
| S3 飞行物 | oxi_skill_03_trail_01 | 9 | 3 |
| S3 命中 | oxi_skill_03_hit_01 | 22 | 0 |

S3 飞行物的3个普通mesh分别为 `static_offset/fixed/tip/head`（材质 oxi_81）、`.../tip/core_01`（oxi_83）、`static_offset/fixed/trail/trail_02`（oxi_89）。只接入9层粒子会遗漏其主体和拖尾。

S1 原主弧由 `ab`、`ab02`、`ab03` 等 mesh 粒子构成，使用 `Torappu/Particles/Ram/Disturb(CustomData)`。保留 `materialNative194.shaderSource.rawObjectSHA256`，通过现有 custom-material 支持后再播放；不要用简化环形几何替代却宣称原版还原。

## 解码说明

`export_operator.py` 复用 Jian legacy_fx_export6 及后续原UV/COLOR/曲线修正；依赖从当前 `.idx` 精确解析，没有沿用已失效的匿名依赖。`compile_particles.py` 采用现有 compile_bound_source 的194模块结构。`export_ordinary.py` 和 `compile_ordinary.cjs` 复用已验证的原始 MeshRenderer 解码与场景编译。

S3 projectile没有 legacy Fx根标记，旧decoder因而只识别16根、留下9层未分组；本导出根据每个粒子的原始 Transform 祖先明确归入 `oxi_skill_03_trail_01`，不按名称相似猜测替代效果。原始值中 Infinity 等编辑器值用明确字符串保留，严格JSON可以读取；无发射支架不可被适配器变成假可见层。

两套输出的引用检查已通过：所有层的effect归属、mesh和纹理键可解析，普通renderer的mesh/material均存在。普通场景的4个prefab原本无Animator，所以编译为0条动画；UV驱动保留。

这只证明数据和来源完整，不证明浏览器已完整支持所有原shader或视觉已经还原。接入还需要核对材质支持、层级、脚底和手部锚点、原录屏时序、左右朝向、技能范围、资源预算与回收，并通过PC和手机实景审核。

## W 二段：独立允许的黑蛇普通近战来源

`pkgrps/btl_pfb_fx_enemy_1.ab` 与先前素材整理的记录一致，SHA-256 为 `79ddb3d8a12577856bf8646827037c23ba87537da118b4e12d7f04411165cd29`。本次仅重新导出三个明确允许的普通近战 prefab：`enemy_bsnake_attack_01_start_02`、`enemy_bsnake_attack_01_start_02_reborn` 和 `enemy_bsnake_attack_01_hit`。不展开历史62组，不打开 `screen_bsnake` 或 `projectile_enemy_bsnake` 包。

- `boss-particles/runtime-data.json`：19层粒子、10纹理、2粒子mesh，390,812字节，SHA-256 `1694c6536385f376a5540ea3bc2366d365ce2befcb7e5fb5e046ad0997478170`。19层全部保留显式源 `useCustomVertexStreams` 布尔值和原材质shader证明。
- `boss-ordinary/runtime-data.json`：192,388字节，SHA-256 `6d8cb5e31bd622c60cccaea98b19f58ba61d6b810552755f043ca6e5bc2db993`。start／reborn 各有4个独立 MeshRenderer（`yanse / andi / andi_02 / liang`），2个原mesh，15个关联材质、16个纹理；两套prefab复用原始1秒非循环clip，各40条原绑定，涵盖旋转、UV、Tint、溶解Amount及激活开关。仅播放粒子会遗漏主斩击弧面。`control/xuanzhuan` 的源动画还需同步到粒子祖先变换。
- `boss-shader-equivalence.json`：Dissolve AB／Add 与既有共享材质支持的程序逐条 DXBC 哈希、完整pass状态和Properties一致；两项 `compatible:true`。新源shader原始证明仍保留，不将其伪装成旧文件。原始form和汇编在 `boss-shaders/`。

来源与编译证明分别见 `boss-decoder-proof.json`、`boss-animation-decoder-proof.json`、`boss-ordinary-compile-proof.json`。当前这些仍为源数据交接，不代表已接入并通过画面验收。
