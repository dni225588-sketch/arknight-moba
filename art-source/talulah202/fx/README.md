# 塔露拉原生特效适配与审核

当前原生适配用于隔离可玩审核预览，尚不是正式发布包或用户美术验收结论。历史 fixed-review / visibility-review 图片来自旧几何对照，不能作为当前证据。普攻/Q/W/E 原生截图与验证位于 reports/talulah202/native-full-runtime{,-mobile}/；最新 R 大面积簇火证据在 reports/talulah202/r-half-river-runtime/。

| 行为 | 原生来源 | 当前适配 |
| --- | --- | --- |
| 普攻 | oxi_attack_start_01 / hit_01 | 7/15个启用粒子层，真实出手及命中事件。 |
| Q | oxi_skill_01_start_01 / hit_01 | 13/16层，真实网格、UV、颜色、材质证明与发射模块。 |
| W/E盾 | oxi_skill_02_buff_01 | 2粒子层及4个原MeshRenderer，加淡橙球壳；本游戏无原技能五层状态，不切换buff02。 |
| W二段 | enemy_bsnake_attack_01_start_02 / hit | 原4个主弧网格、40条动画绑定、3个距离发射器及9层命中，按100°/半径9裁剪。 |
| R | oxi_skill_03_start_01 / trail_01 / hit_01 | 起手6层，原trail/head/core三个网格共享实例批次；命中PC21层/手机14层。 |
| E位移、灼烧 | 本MOBA新增机制 | 已观察位移及可见灼烧快照驱动的补充表现，不声称原作存在同名效果。 |

## 来源与生成

native-source/particles、ordinary保存干员导出；boss-particles、boss-ordinary保存许可来源的黑蛇普通近战导出。黑蛇只使用已核实的pkgrps/btl_pfb_fx_enemy_1.ab及通用依赖，不读取被拒的screen/projectile包。完整原始诊断、shader与来源证明留在source，不内联runtime。

执行node art-source/talulah202/native-source/compile-runtime.cjs生成两个按需JSON、runtime-copy-list.json及塔露拉局部工厂。发行资产为两个JSON和69张唯一贴图，JSON约1.17MB、243KB。新shader proof别名须有DXBC逐程序、Pass、状态、属性等价证明；VertexDisturb为独立源程序移植，不伪称旧Ram shader。GLSL顶点LOD0采样兼容100/300。明确应用源Cull，避免普通Mesh默认FrontSide令R背面全被剔除。

历史通用nPlay10会把cast裁至18层。本桥使用已保留的原始native入口，仍经过当前nNewSystem10、可见所有者、全局池和本桥预算，原子接入完整预制体；不改其他干员或全局上限。

## 发射、世界空间与预算

selected-emitter-audit.json核对92层。非零距离发射仅W三层，世界空间共5层。时间曲线/burst偏移由native194处理。W按原clip空间轨迹以不大于.025秒步长积分，排除展示缩放及相机运动，无假burst；大于.25秒跳时不补发teleport粒子。高精度源参考累计smoke11、星点35、火焰23，单层容量36；distance-reference.json保存依据。5个world层在出生时冻结世界矩阵，防止跟随后续发射器旋转。

R 每波 13 列原生簇火覆盖 44×48 定向区域，约为实测河道面积的一半。最多 10 个活动波、130 个飞行实例共用 3 个原网格批次，不为每枚复制整套9层trail粒子。全部飞行与余焰像素依宽44、长48及地图X/Z边界裁剪；贴边斜向施放保留仍在地图内的侧翼，不按中心线触边提前截短整片。视觉列数不参与伤害计算。

低透明区域轮廓按同一裁角多边形绘制，每个独立施法区域一个绘制；不用不透明整片填充。余焰取原 S3 命中的 circle_ground/fire_01 两个原生层，以交错稀疏落点提示经过的区域。每个所有者最多 PC26/手机13 个落点、两个系统，最多两个所有者；世界池根变换为 identity，不重复应用施术者缩放/朝向。原圆章节点本身没有 90° 平铺旋转，适配额外将其 XY 锥形基面铺到地面；保留其原始约 -0.044 局部 Z 偏移。

手机两条.6/.5粒子detail仍为来源元数据，不猜测未确认的方法；预算按未缩减粒子计算。

本桥系统上限PC96/手机48、容量PC768/手机384，超预算原子拒绝瞬时预制体，不静默只播部分层。控制器优先逐出过期/短暂命中，保留飞行波。纹理按URL去重，共享缓存不误dispose；私有纹理真正退出时释放，暂时隐藏不重复上传。出生/tick监听器均随bridge解除。

Spine角色使用独立canvas，源ZTestOff效果须经现有前景canvas合成；renderOrder不能跨canvas。绘制统计分别记录主与前景renderer。

## 验证与限制

- test-native-materials.cjs：92粒子、11普通网格材质的proof、Cull与注册释放。
- test-native-distance-reference.cjs：1400分段原clip距离参考。
- test-native-full-runtime.cjs [--mobile]：历史 29d 候选的真实普攻/Q/W/E 与旧 R 验证；其中旧 R 五列几何不代表本轮设计，不直接用其旧端口/几何验收新 R。
- test-r-half-river-runtime.cjs [--mobile]：e27 候选实际 R 引导/13列大场常规镜头、非零原点余焰位置、130实例及退出回收。
- test-r-half-river-budget.cjs [--mobile]：全新匹配中的双所有者 1/4/10 波、两次原生命中、地面池限额、16个地图角落斜向裁剪及退出回收。
- test-wave-budget.cjs：两个所有者五波在40次命中下不被挤掉。

Edge无头软件渲染截图用于画面核对，绘制/资源计数用于预算与回收；FPS不能证明PC硬件或真机性能。原生噪声场仍有明确记录的近似。源FxDelay .30/.35是原动画起点字段，不能在已过前摇的接触事件后再无校准叠加延迟。用户视觉审核、真实设备长局测试仍需覆盖最终候选。
