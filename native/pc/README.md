# PC 原生客户端源码

本目录维护 2.0.3 内置云联机客户端的 Windows 启动器，程序文件版本为 **2.0.3.0**，游戏协议为 `ark-moba-release-203`。源码沿用此前客户端的资源校验、独立缓存、专属 Edge 配置、主题衔接和同版本旧服务隔离逻辑。

本轮修复特雷西斯与凯尔希的编成头像，并将塔露拉、凯尔希、薇薇安娜与锏的部署卡改用精二立绘。头像、部署立绘、BP背景和局内小人分别核对，不以一处截图代替其他界面验收。具体内容以本次游戏源与回归收据为准。

`Launcher.cs` 是完整维护源文件，不需要旧版 EXE、作者的桌面目录或历史补丁工程。`host.cmd` 使用自身目录启动服务；封面和说明随源码保存。测试入口只允许向系统临时目录下的 `Arknight-MOBA-native-tests` 创建全新输出，并拒绝已有目标和重定向目录；正常启动行为不受影响。

## 环境

- Windows，Windows PowerShell 5.1（`powershell.exe`）。
- Windows 版 Node.js **22.x**。构建默认从 PATH 读取 `node.exe`，也可以显式指定 `-NodeExe`。此文件会嵌入 EXE；脚本不下载运行环境。
- 系统 .NET Framework C# 编译器。脚本从 `%SystemRoot%\Microsoft.NET\Framework64` 或 `Framework` 查找。
- 选择已冻结并验证的 2.0.3 游戏目录，资源清单和内容哈希文件名须一致。2.0.0、2.0.1、2.0.2 及其他旧身份会被拒绝，避免混合版本打包。

构建前在仓库根目录完成 `npm run check` 和 `npm run test:regression`。本目录的原生检查属于 Windows 专项，不要求 Linux CI 启动原生程序。

## 轻量源码检查

从仓库根目录运行：

```powershell
node native/pc/test-source.cjs
```

这会编译完整启动器并使用小型资源占位，验证实际源码中的 14 个主题函数案例、缓存选择、临时输出约束及资源清单拒绝规则。它不生成完整安装包，不启动对局服务，不打开浏览器，也不连接云端。占位编译通过只证明源码接线和语法；不能代替完整包的资源及联机验收。

可只验证当前游戏与 Node 工具链，规划的输出目录必须尚不存在。`-ValidateOnly` 只读检查，不创建该目录，也不调用编译器：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File native/pc/build.ps1 -ValidateOnly -OutputRoot dist/pc-preflight
```

## 构建

默认正式构建先执行 `tools/workflow.cjs gate --phase=package --platform=pc`。新候选、当前规则、验收证据及授权未通过时，在任何输出目录或编译前停止；已发布历史版本不能作为新发布授权。正式构建不允许 `-SkipExtractionCheck`。

仅需本地审核预览时显式传 `-Preview`，输出使用 `ARK moba-preview.exe`、`PC_preview.zip`、`build-proof-preview.json`，回执标记 `mode=preview`，不能作为正式交付凭据。只有此模式可选择跳过真实解包检查。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File native/pc/build.ps1
```

默认读取仓库 `game/`，生成到 `dist/pc/`。也可显式指定位置：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File native/pc/build.ps1 -GameRoot .\game -OutputRoot .\dist\pc-203 -NodeExe 'C:\Tools\node22\node.exe'
```

输出目录必须是全新目录，并且不能位于游戏或启动器源码内。脚本不会删除或覆盖旧构建，失败的输出保留供检查；重试时另选目录。不要在其他进程仍写入 `game/` 时构建。

脚本检查清单与磁盘上的资源集合完全一致、UTF-8 字节数、入口脚本内容哈希及语法；然后嵌入清单中的全部资源、Node 和启动器资料。编译后逐项验证嵌入哈希，默认进行真实 EXE 解包并逐文件对照，最后再检查源文件没有变化并校验 ZIP 内容。

主要结果：

- `dist/pc/release/ARK moba.exe`
- `dist/pc/灰烬交汇_v2.0.3_PC.zip`，包含 EXE 和使用说明。
- `dist/pc/build-proof.json`、`game-inventory.json`，记录本次资源与程序哈希。

完整构建需要为中间 ZIP、EXE 和校验解包预留数 GB 空间。解包校验保留在系统临时目录下，路径写入 `build-proof.json`。`-SkipExtractionCheck` 仅与 `-Preview` 一起用于本地快速编译，输出名称与收据明确标为预览；正式包必须完成解包检查。

正式分支在创建输出前，将门禁版本与本版启动器的程序集、文件版本及输出名称核对；新候选升版时须同步维护原生版本声明。门禁允许 2.0.4，不能授权仍声明 2.0.3 的启动器产出旧标签。构建前后重新核对冻结来源，正式 `build-proof.json` 同时保存 `workflowFingerprint`／`fingerprint` 八字段，并将嵌入的 core、配置、清单哈希绑定到它；预览不携带正式批准指纹。

构建脚本不启动服务，因此也不验证真实建房、断线重连、观战或空闲自动退出。发布前另做实际原生启动、PC/手机联网以及进程回收验收。重新编译的 PE 时间戳或工具链可能使 EXE 整体哈希不同，应核对本次证明及嵌入内容，不能沿用历史安装包收据。

EXE、ZIP、Node 安装文件、临时提取目录、个人浏览器资料和验证报告不提交 Git。安装包通过 Releases 分发；签名材料由维护者单独保管。
