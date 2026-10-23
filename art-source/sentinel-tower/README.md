# 圣律守望防御塔运行资源

来自用户提供的「圣律守望_全身重甲精细版_完整资源包」。本目录将原 GLB 的模型、PBR 材质和节点动画转换为当前游戏使用的 Three.js 数据；没有执行资源包内的脚本或查看器。原始 LOD1 与 2048×2048 贴图保存在 `source/`，许可说明保留在 `source/LICENSE.txt`。

## 运行资产

| 文件 | 内容 |
|---|---|
| `sentinel-tower.json` | 两队共享的 indexed geometry、材质参数、层级、动画、两档 LOD |
| `sentinel-basecolor-1024.png` | sRGB 基础色 |
| `sentinel-normal-1024.png` | 线性切线空间法线，强度 0.35 |
| `sentinel-orm-1024.png` | 线性 ORM：R 环境遮蔽、G 粗糙度、B 金属度 |
| `runtime.js` | 接入当前游戏的独立运行扩展 |

纹理统一 `flipY=false`，AO 使用第二套 UV 属性（复制原 UV）。高档每塔 20,110 个三角面、42,399 个顶点；低档 8,895 个三角面、18,859 个顶点。原始 LOD1 为 42,776 面，LOD0 为 99,048 面。几何和贴图均跨同队/两队实例共享；三个 RGBA 纹理含 mipmap 的理论驻留量约为 16 MiB，不包含其他渲染资源。

高档没有为凑到整数面数而继续强制减面，低档同样保留了雕像剪影、炮管与台座的可见细节。转换器的误差数值属于 meshoptimizer 几何误差指标，不能视为画面像素误差。

## 节点与动画

坐标为 Y 向上、Z 向前，建议统一缩放 1.16。原始模型高度约 8.233，对应游戏高度约 9.55。

合并的静态模型在 Y=2.4631 的现有结构分界处分为 `Sanctum_Pedestal` 和 `Sanctum_Knight`。没有三角面跨越分界，也没有切开三角面。台座保持固定，`turretChildren` 指定可随目标转向的上部根节点。不要旋转整个模型来瞄准。

保留原始 Idle（4 秒）、Attack（约 0.8 秒）节点动画。轨道是绝对本地 TRS，不能在当前值上累计。Attack 结束时应恢复静止姿态。炮口为 `SOCKET_MUZZLE`，处于 `Weapon_Pivot` 下；其位置不等于模型中心。

材质 0 使用共享图集；材质 1 为队伍能量材质。`materials.teams.A` 和 `.E` 分别保存原蓝方、红方颜色。运行时每方各使用一套共享图集材质：蓝方通过高饱和红色掩码将披布及红色枪饰变为蓝色，保留明暗与其他材质；红方保留原色。两队共四个材质，仍只有三张共享纹理，没有复制模型或贴图。

## 重建与校验

在仓库根目录运行：

```powershell
npm.cmd install --prefix reports/sanctuary/sentinel-convert-deps --ignore-scripts --no-audit --no-fund meshoptimizer@1.1.1 sharp
node tools/convert-sentinel-tower.cjs
node tools/verify-sentinel-assets.cjs
```

转换器优先读取安全解压目录 `reports/sanctuary/tower-source-review/`；目录不存在时可直接使用本目录保留的 `source/` 重建。运行版不依赖 meshoptimizer 或 sharp。减面采用 [meshoptimizer](https://github.com/zeux/meshoptimizer) 的属性感知、有误差上限的简化。

转换保留法线、UV 和合法的源切线框架，并修复少量零切线/非正交切线；退化 UV 使用稳定的正交备用框架。每档移除 52 个原模型遗留的零面积台座三角面。`conversion-report.json` 记录分组面数、误差与修复数；`asset-validation.json` 检查索引、法线/切线、层级、台座分离、动画与贴图尺寸。

数值校验不等于美术验收。画面清晰度、瞄准动画、炮口与游戏弹道衔接及移动设备表现仍需以实际游戏预览验证。
