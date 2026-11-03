# 原生发行源码

1.9.9 的完整维护源码位于 [pc/](pc/README.md) 和 [android/](android/README.md)，直接使用仓库 `game/`，不依赖作者电脑上的旧构建目录。PC 默认构建到 `dist/pc`，Android 默认生成无签名产物到 `dist/android`；正式签名仅从仓库外显式提供。

最新平台工具分别验证资源清单、源路径、全新输出和内容身份，拒绝覆盖源目录或旧构建。PC 源码测试可验证 C# 编译、主题与缓存；Android 的 Java／JS 桥接测试无需签名密钥。详见各自 README。已交付安装包哈希和 Android 尚未真机验证等边界记录在 [1.9.9 说明](../docs/releases/1.9.9.md)。

## 保留的 1.9.7 历史模板

`release197/` 保存本次 PC 启动器、Android Java、页面壳、资源、原生测试和打包脚本。游戏与资源统一取仓库 `game/`；此处不再复制一份大型素材。签名私钥、SDK、Node 可执行文件、Radmin 安装器和 APK/EXE 均不进入 Git。

游戏内容与已验收的 1.9.7 逐文件绑定在 `game-snapshot197.json`。`source-provenance197.json` 记录原发行源码及移植模板的 SHA-256。Java、Android 壳与图标保持原字节；原生脚本的机器路径改为模板变量，PC 的诊断输出目录保护随构建目录变化。`release197/` 是模板，**不要直接执行其中的打包脚本**。

## 准备独立目录

先在仓库根目录运行源码检查及回归，再执行：

```powershell
node native/prepare197.cjs --verify-only
node native/prepare197.cjs --out=D:/Build/ark197 --pc-runtime-root=D:/Build/pc-runtime
```

`--out` 必须尚不存在；工具不删除或覆盖已有目录。省略时使用仓库 `build/native197`。准备时对全部 3,461 个游戏文件核验尺寸与 SHA-256，再复制源码并生成构建冻结记录。若修改了游戏或原生模板，需重新审查并更新相应快照，不能绕过校验。冻结只证明代码身份，不代替回归或设备测试。

`--pc-runtime-root`（默认 `.local/pc-runtime`）需由维护者准备以下外部依赖：

- `运行环境/node.exe`：本次发行使用 Node v24.18.0 Windows x64；开发与验证工具需 Node 22 或更高。
- `启动局域网.cmd`：本地服务启动辅助脚本。
- `RadminVPN/Radmin_VPN_2.1.4951.1.exe`：使用可信来源的对应安装器。

## PC

使用 **Windows PowerShell 5.1**（不是 PowerShell 7），系统需 .NET Framework 4.x 的 C# 编译器：

```powershell
powershell.exe -NoProfile -File D:/Build/ark197/package197.ps1
node D:/Build/ark197/verification/smoke-pc197.cjs
powershell.exe -NoProfile -File D:/Build/ark197/release-zip197.ps1
```

产物包含新构建的 EXE；脚本校验嵌入资源、实际解包文件和全部游戏资源。服务烟测使用 18787–18796 端口，遇到占用会停止检查，不会结束他人的服务。新版默认在独立游戏浏览器配置中禁用整页前进后退缓存，不修改用户普通浏览器设置。

## Android

准备 JDK 17、Android SDK platform/build-tools 35.0.0、Python 3.9+。设置 `JAVA_HOME`、`ANDROID_SDK_ROOT`；Python 未在 PATH 时设置 `ARK_PYTHON`。原发行身份应放在仓库外的 `%USERPROFILE%/.android/ark-moba-signing`（可由 `ARK_SIGNING_DIR` 指定），包含原 `release.jks` 和 `signing.json`。签名配置字段为 `alias`、`password`，不得提交配置或把密码放入命令行。不要生成新钥匙覆盖原发行身份；校验器固定检查原证书 SHA-256。

```powershell
node D:/Build/ark197/android/tests/audio-lifecycle197.cjs
powershell.exe -NoProfile -File D:/Build/ark197/android/test-address195.ps1
powershell.exe -NoProfile -File D:/Build/ark197/android/test-renderer195.ps1
powershell.exe -NoProfile -File D:/Build/ark197/android/test-replay195.ps1
powershell.exe -NoProfile -File D:/Build/ark197/android/build.ps1
python D:/Build/ark197/android/verify-apk197.py
powershell.exe -NoProfile -File D:/Build/ark197/android/test-local-assets195.ps1
```

APK 为 `1.9.7` / versionCode `1970100`。构建过程保留 UTF-8 BOM、使用 PowerShell 5.1/.NET Framework 的 ZIP 实现，规范化路径与资源表后再对齐签名。失败后保留诊断，重新准备另一新目录，不在原目录反复打包。

桌面真实 WebAudio 测试可运行 `node D:/Build/ark197/android/tests/audio-browser197.cjs`，需要仓库现有浏览器依赖和 Edge。测试中的旧音频实现已保存为小型回归夹具，不再依赖开发者电脑上的旧版本目录。

## 验证范围

本次同步核验了与发行版相同的游戏、Java、页面壳和资源，并检查移植模板的语法及源码测试。移植仅让构建脚本离开原机器目录；此轮不重新发布安装包，也不声称新构建二进制逐字节相同。安卓真机长时间对局、热量和厂商 WebView 稳定性仍需设备验证。
