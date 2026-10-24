# CITY187 原版素材

模型和纹理来自本机《明日方舟》原始场景资源。限定白名单、来源包及 SHA-256 见 `provenance.json`。`city-candidates.json` 保留原始模型 UV、选中子网格、法线及可追溯的静态批处理转换。

## 结构石材取样

`CITY187.material('stone')` 用于新建的封闭边界承托体、墙芯、压顶和端部。该结构材质与原版雕饰模型的 `church` / `unreal` 材质分开合批，不把完整图集当作重复石材。

- 原图：`TX_Unrealshapes_D.png`，2048 × 2048，原图 SHA-256 `c813e0c4d32f8849dc097fc2d2dd21b9083161d4ab42215f305374ec5b1052d5`。
- 来源：众生行记 MT-10，`MT_Unrealshapes`；取样区域是已目视检查的普通浅石面，避开雕花、蓝色窗格、外轮廓和阴影线脚。
- 原图像素框：左上角 `(1424, 384)`，宽高 `(160, 160)`。手机原图 LOD 为 1024 时，取样坐标按 0.5 缩放。
- 在内存 Canvas 中一次生成；保留原图文件、原模型与原 UV。PC 输出 512²，手机输出 256²。
- 只作固定中性校正：按 `L = 0.2126R + 0.7152G + 0.0722B`，每通道混合 `原通道 × 0.35 + L × 0.65`，保留像素亮度，不额外提亮。
- 2 × 2 镜像拼接让相对边界连续，使用 RepeatWrapping 接受结构几何的连续世界 UV；不使用图集 UV 的 mod 截断。
- 普通哑光材质，粗糙度 0.94、金属度 0，无额外法线、发光、灯光或逐帧更新。
- 纹理缓存键为 `CITY187.textures.get('structuralStone')`，材质缓存键为 `CITY187.material('stone')`；两者均沿用 heroShared179 / artShared180 / cityShared187 共享生命周期。

`node art-source/city187/native/verify_resources.cjs` 检查来源哈希、模型与材质接口、一次性生成、手机取样比例、亮度保持、缓存和关闭状态。实际视觉与 GPU 资源释放由浏览器实景验收覆盖。
