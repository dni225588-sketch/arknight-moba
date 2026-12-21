# PC-226 · 2.1.0 PC 启动器 R1

游戏继续使用已核验的 REL-225 正式资源、存档位置和联机协议。Windows 产品修订号为 2.1.0+pc.1，文件版本仍为 2.1.0.0。原始双端发行收据位于 docs/releases/2.1.0.json。PC 修订单独使用 docs/releases/PC-226-source.json、docs/acceptance/PC-226.json 和 docs/releases/PC-226.json。

## 修改

- adapt.cjs 校验并转换 2.1.0 原生来源。去掉海报及其打包项，在正式构建时嵌入由冻结库存计算的资源摘要表。
- Terminal.cs 实现 528 × 178 的适配窗口。校验阶段显示真实文件数与百分比，连接及打开游戏使用独立状态文本。失败时展开可复制的错误详情，保留退出与重试。
- Start.cs 对照嵌入的 SHA-256 逐一检查本地文件。只解压需要修复的内容，临时文件通过校验后移入最终位置。首次解包、已有缓存、同长度损坏的测试全部使用专用临时目录。启动器进程互斥只持续到打开游戏。
- 首次 UI 验证使用已适配源码的原生窗口测试。打包后用实际 EXE 在 100%、150% 和 200% 比例下逐一核对渲染字节。进度画面示例数值来自渲染测试，真实进度由解包回调产生。

## 流程

从已准备好的 .local/rel225/native-pc、.local/rel225/game 和原始交付收据生成 .local/pc226/native-pc。构建与交付目录不可覆盖，新的修订另用独立编号。以下记录本次顺序，非重复发布命令。

1. `node tools/build-pc226.cjs --prepare`，在登记 PC 专用候选前核对实际原生源码及受控窗口测试，保存证据。
2. `npm run workflow:release -- --phase=package --platform=pc` 和 `node tools/build-pc226.cjs --build`。Windows PowerShell 5.1、.NET Framework 编译器、Node.js 22.14.0。
3. `node tools/test-pc226-shell.cjs` 及 `node tools/verify-pc226.cjs`。检查 ZIP 解压出的 EXE、内嵌资源、缓存修复、本地服务及游戏入口。实际浏览器为 Edge 软件渲染，不用于判断帧率。
4. 审看报告后执行 `node tools/deliver-pc226.cjs --register`、`npm run workflow:release -- --phase=deliver --platform=pc`、`node tools/deliver-pc226.cjs --deliver`。本轮独立交付到原 PC 项目父目录，不更新安卓、云端或已发布包。

