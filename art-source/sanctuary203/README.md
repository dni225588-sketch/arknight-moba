# 圣城 203 统一地图审核候选

`index.cjs` 是可复用构建入口，只依赖同目录的 `map-edits.json` 与 `runtime-edits.json`，没有游戏绝对路径、环境开关或测试脚本依赖。可在塔露拉战斗补丁之后调用，已通过组合语法检查。

```js
const architecture = require('./art-source/sanctuary203/index.cjs');
const def = config.maps17['sanctuary-forest-185'];
const map = architecture.createMap(def.map);
def.map = map;
def.solids = map.solids23;
// 当前配置若直接选用此地图，config.map/config.solids 也必须同步。
runtime = architecture.patchRuntime(runtime);
```

生成器严格要求源地图 JSON SHA-256 为 `466942af404d07d886cab3b855f4d45b54cdf3896c5d88cefca75c16f61f12d4`，结果为 `e8711b1eb54c34f932edc5b61b859e4a5651ff4cd367953e4c2672654a0e55dd`。运行时补丁以 16 个唯一上下文验证每次替换，重复或过期输入会失败，避免静默混用地图。客户端和服务端需在同一整局使用同一地图与 solids。

该候选合并先前野区修整、18 处高地台基和两处龙坑修整，共 66 面墙的点列变化；地图尺寸、塔与泉水等设施数据、三路数据和四处高地封口对象未变。高地阻挡面积合计减少约 313.3 平方世界单位，局部最大回退约 1.15 单位；这不是零碰撞变化。源数据及采样报告保留在 `reports/sanctuary/`。

视觉采用原有 12 单位车道解析带生成连续原版地砖，派生平滑高地铺装轮廓，并移除被其替代的旧网格地板层。原生地砖缝底由 .029 抬至 .037，使其高于现有 .033 土壤覆盖层，顶面 .060；不增加地面阻挡。柱栏台基上缘、底缘和实际碰撞同源。龙坑包括已审计的原版墙板补缝及局部贴合，不增加实时光源或粒子。

**旧地图通过独立的原版游戏目录及入口保留。** 本模块没有实现游戏内安全切换旧碰撞。新碰撞对局中仅切换旧美术会导致错位，不能将这种切换宣称为旧地图模式。

`node art-source/sanctuary203/test.cjs` 检验生成结果逐字一致、过期/重复拒绝、可解析性及与塔露拉内核补丁组合。`freeze.cjs` / `freeze-plan.py` 是维护者从已审核实验冻结本模块的工具，严格固定开关和输入哈希；接入项目或发行制品不需要运行它们。最终 PC/手机样张、同哈希路网、位移、兵线和完整部署验收应以最终整合产物继续验证，不能用本模块单元检查替代。
