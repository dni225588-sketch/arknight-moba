# 固定工作流程

本文件规定操作顺序；当前版本、任务和未完成项放在 [project-state.json](project-state.json)。展示细节只维护在 [operator-presentation.md](operator-presentation.md)，验收单元由 [acceptance-templates.json](acceptance-templates.json) 定义。不要在聊天、交接页或临时脚本中另立一份冲突规则。

## 开始、续接与交接

先在真实仓库运行：

```text
npm run workflow:resume
npm run workflow:check
```

这两项检查用于只读恢复与核对状态，不代表已完成画面验收。阅读仓库 `AGENTS.md`、上面的规则和状态中指向的来源／交付收据，确认工作目录及实际字节；不要直接从旧压缩包、临时副本或上次聊天记忆开始改动。

`baseline` 指向已交付版本及其来源、完整文件库存、交付记录和历史验收；`candidate` 仅记录正在制作的独立候选，没有候选时为 `null`。`task` 记录本次要求、受影响范围、授权、尚未完成项与下一步。稳定规则与经常变化的状态分开修改。

每条新要求有固定编号、明确对象和验收条件。用户更正应使用 `supersedes:[旧要求编号]` 明确替代关系，保留其余已接受要求；任务变化同时调整 affected 范围。`approvedRequirements` 只保存有依据的既有要求，不凭推测补批准记录。分派子任务时携带同一任务／需求编号、冻结基线和保留项，合入前统一核对。继承已给出的授权；需要审核时先把结果做成可检查的预览，再完成所需审核。

## 修改与候选验收

从维护源生成候选，保留现行正式版本；使用现有可逆补丁与来源校验，不整段覆盖旧 runtime。候选预览允许先运行，但必须标明“审核预览／未正式发布”，不能冒充新包或云端已更新。

按 task.affected 从模板展开路径、设备和主题；共享样式、资源注册或头像路由变更须覆盖每个实际消费者。新角色使用完整 `operator` 类别；头像使用 `avatar`，局部部署卡／BP 背景使用相应类别，均覆盖电脑、模拟手机和三种主题。其他布局改动使用 `ui-layout`。新增类别或合理例外要有明确理由和范围，不能为了放过未测路径而删单元。干员展示仍以展示约定为准。

- 逻辑检查必须针对实际候选服务端与嵌入内核；异常输入、控制、死亡、视野和收益依改动范围验证。
- 画面从正常菜单进入，核对实际资源、计算样式、比例和遮挡；解码成功、接口返回或点击成功本身不等于画面合格。
- 音效要有实际播放证据；截图不能证明有声音。
- 手机模拟和软件 WebGL 必须注明环境，不能宣称安卓真机兼容或硬件帧率。

证据绑定最终 runtime、完整指纹和文件哈希。每个通过单元至少有一份 JSON 报告，报告内部记录实际测试的 runtime 哈希；不能只在收据外层给旧报告贴新哈希。visual 单元还需要实际截图；visual／audio 单元记录实际审看人、方式和结论。运行脚本通过不能代替审看。无法完成的项目保留 `unverified`／`not_run`，失败保留 `failed`，并写出影响。

历史证据只有在证明“被验证组件与当前组件精确等价”时才可有限复用：记录旧运行文件与证据哈希、组件清单、双向剥离／重组或等价报告，以及最终 runtime 绑定。版本号相同、代码看似未改、报告中存在 `passed:true` 都不足以复用；没有改动的战斗证据也不能证明新头像路径。

复用的 `reuse` 记录 `scope`、`sourceReceipt:{path,sha256}`、`sourceInventory:{path,sha256}`、旧版八字段 `sourceFingerprint`、本次 `finalRuntimeSHA256`、`components:[{path,sourceSHA256,sha256}]` 和 `equivalence:{path,sha256}`。组件必须同时见于旧、新冻结库存或维护层清单，哈希完全相同；任意另写的本地文件不能作为旧组件。等价报告内部记录 `passed:true`、`sourceRuntimeSHA256`、`targetRuntimeSHA256` 和逐项 `components:[{path,sourceSHA256,targetSHA256}]`。这只能证明指定组件等价，覆盖范围仍须由负责人审查；未知依赖或流程改变应重新验收。

## 下一候选的记录约定

新任务填写状态中的 `candidate`，不要改写 baseline。候选字段沿用 `tools/workflow.cjs` 的合同：

| 字段 | 含义 |
| --- | --- |
| version / baseVersion / status | 新版本、所基于的正式版本；只有验收字节冻结后才填 `frozen` |
| game | 仓库内的隔离候选目录，如 `.local/<task>/game` |
| source / inventory / acceptance | 追踪的来源、完整文件库存和本次验收 JSON 相对路径 |
| sourceSHA256 / inventorySHA256 / fingerprint | 对应真实文件哈希；fingerprint 沿用 baseline 的八字段并填本次值，不复制旧值冒充 |
| targets | 本次实际授权的 `pc`、`android`、`cloud` 子集 |
| reviewRequired / userReviewed | 是否有用户审核要求，以及是否已完成该审核；不得代填确认 |
| artifacts | 构建后登记 platform、实际包 path／bytes／sha256，以及 proof.path／proof.sha256 |

本次验收收据至少包含 `schema:1`、唯一 id、version、status、fingerprint、scope、cases 与 limitations。scope 使用模板类别、targets 和本任务 requirement 编号；case id 按 `类别/目标/界面/设备/主题` 展开。每个 case 记录 status、environment 和 evidence；视觉／音频项还要有实际 review。证据示意为 `{path:"reports/<task>/report.json",sha256:"<实际哈希>",kind:"report",runtimeSHA256:"<实际运行文件哈希>"}`，示意占位符不能通过校验。

需求和模板单元默认在 `package` 前完成。必须在包生成后才能完成的安装包检查使用 `phase:"deliver"`，云端专用后续项使用 `phase:"deploy"`；不得把画面、规则或已能先验收的项目移到后续阶段绕过门禁。后续阶段会重新检查前面所有阶段。Android 真机单元使用 `android-physical`，GPU 性能单元使用 `pc-hardware`，两者必须明确 `renderer:"hardware"`；`mobile-simulated` 只能作为模拟设备。

新收据的 `rules` 必须记录当时的 `workflowSHA256`、`presentationSHA256`、`templatesSHA256`，以防规则改了而继续引用旧批准；按精确证据完成后才可将 status 置为 `approved`。原始证据缺失、必需单元未通过或规则哈希变化时保持 draft／未完成，先继续预览和修复。历史 `legacy-baseline` 不补这个批准字段。

## 冻结、打包、交付与部署

冻结候选后，不再改字节；任何修正都会产生新的来源指纹并使相关验收重新对齐。先通过候选验收，再依实际阶段运行：

```text
npm run workflow:release -- --phase=package
npm run workflow:release -- --phase=deliver
npm run workflow:release -- --phase=deploy
```

这些命令是阶段检查，不自行授权执行新的外部动作。任务必须记录 `authorized:true`；暂停、阻塞、未冻结及复用已发布版本号的候选不能正式发布。package 校验冻结来源和本次验收后才允许构建；deliver 还须核对真实 ZIP／APK、实际解包文件、签名与升级连续性；deploy 在已有部署授权内校验待上线字节、证据和回滚入口。不得跳过宿主或实际安装内容核对，不能把候选截图当作包内验证。

原生包的 `proof` 是实际构建／独立验证产生的 JSON，需带本次完整八字段 `fingerprint`（或 `workflowFingerprint`），以及与实际包相同的 SHA256、版本、解包验证或签名／升级结果。仅 runtime 相同而配置、库存或资源不同的旧包也必须拒绝。PC、Android 的正式构建入口在创建输出前检查 `package`；预览使用独立名称和 preview 标记。原生版本声明、输出命名与候选版本必须同步，不能验证新候选却产出旧版本标签。

固定版本的历史交付／云准备工具已绑定其版本与指纹；旧的一键复制发行、改写已发布来源或 `game/` 的包装入口停止执行。后续版本应维护通用构建及当版交付适配器，再通过对应门禁；不能解除旧版本保护来覆盖历史记录。未满足新门禁的历史基线不会因此变成可以重发的新候选。

部署沿用现有空房检查、独立版本目录、完整远端哈希、current／previous 事务切换与回滚流程。切换前观察到空房并不能保证随后无人加入；需要持续无中断保证时须另做停止接入／排空控制，并实际验证，不能直接宣称不中断对局。就绪探针只证明所测端点与静态字节，不等于满房广域网性能。

云准备在本地完整 `deploy` 门禁后导出独立证据胶囊：`npm run workflow:export-deploy -- --game=<冻结源码目录> --out=<不存在的新目录>`。将它与对应源码一起传输；两代安装器在预检和事务操作前运行胶囊内的独立 `deploy-check`，检查源码、规则及原始证据。缺胶囊即停止，不自动下载依赖或绕过检查。部署不接受按平台筛选，以免只验了 PC 就跳过同次 Android 目标。

正式包和线上验证独立记录实际环境与结果。完成后更新交付收据、当前状态及下一步；不要在未完成时提前改成“已发布／全部通过”。本次只是工作流建设，不触发重新打包、部署、清理或提交。

## 收据、CI 与历史边界

仓库追踪来源、完整文件库存、精简验收收据和证据哈希；大型 `reports/`、截图、包体仍按现有规则忽略，由本地归档或 CI artifact 保存。干净克隆应能核对状态与精简收据结构，不能依赖某台电脑的忽略文件才能恢复工作。

流程建设自身的收据使用 `kind:"workflow-only"`，不作为游戏版本批准。当前任务的 `validation:{path,sha256}` 指向这类精简收据；元数据检查只核对收据和受测工具哈希，不要求本机原始报告存在。原始报告的路径和哈希仍保留，支持后续核验实际执行范围。

历史 `tools/verify-release203.cjs` 依赖忽略的原始报告；这些报告不存在时不能把失败改成通过，也不能据此要求所有干净 CI 拥有本机证据。旧工具保留历史用途，新流程的元数据检查与正式阶段的本地完整证据检查分开。发布门禁需要实际证据时必须恢复并核验对应归档，不可仅相信收据中的状态。

[2.0.3 历史验收](acceptance/2.0.3.json) 的 `legacy-baseline` 表示对已有记录作有限整理，并非按新流程重新批准。它不包含新规则批准哈希，不解锁新候选的 package／deliver／deploy，也不把未测 BP 席位、小地图、真机或性能追认为通过。

遇到自动审批拒绝，停止同一动作并保留记录，不以换路径、命令或工具绕过；将拒绝原因和可继续的已授权工作写入交接。
