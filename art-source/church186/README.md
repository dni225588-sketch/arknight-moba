# 原版教堂野区墙体

来源为本机《明日方舟》HE-1／空想花庭场景及其 `map_church` 依赖。`native/provenance.json` 记录源包、原纹理和导出物的 SHA-256；原文件保留在 `native/`，不覆盖旧版地图资源。

`walls.js` 将原版墙板和扶壁拼装在扩展地图既有碰撞岛内。原模型的 UV、顶点顺序、三角形索引和法线均保留；只应用实例的平移、旋转与比例变换。渲染适配在 `resources.js`，包含原版 BC5 RG 法线还原，以及金属度 R／光滑度 A 通道转换。

`tools/prepare-church186.cjs` 仅选取实装模型，减少下载和 JSON 解析体积，不改原始网格。`tools/apply-sanctuary.cjs` 合成运行时代码、写入内容哈希资源，并同步 HTML 和清单。新增网格由现有 `arkOwned` 清理机制管理，三张共享纹理及共享材质不随地图重载销毁。

调试地址参数：`church186=all` 全图、`church186=sample` 035／036 样段、`church186=off` 使用原有 185 美术。旧地图 `summoners-rift-14-1` 独立保留；教堂资源不在旧地图中加载。新版几何仍由 `sanctuary-forest-185` 的原始导航数据负责。

验证包括原模型数值和 UV 一致性、顶点不越碰撞区域、原建筑底座避让、实际 WebGL 渲染及多次地图重载的资源释放。`tools/verify-church186-scope.cjs` 以本轮开始时的本地快照为基准，避免旧 Git 基线覆盖其他协作者的干员和 HUD 修改。截图与浏览器报告在忽略目录 `reports/sanctuary/`。无头软件渲染结果只用于画面和资源检查，不代表真机帧率。
