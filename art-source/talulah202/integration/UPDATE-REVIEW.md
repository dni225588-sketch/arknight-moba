# 单份审核目录增量更新

固定目标为 `D:/CodexBuild/ark-moba-review203-20261110`。`update-review.cjs` 不调用第二次 materialize，不新建完整游戏，也不改正式游戏或云端。当前18998服务在明确选择新版本前继续运行。

1. 主任务冻结新源构建并完成引用审计、原版画面与核心测试。为该收据生成新的小型 overlay，运行 `test-overlay.cjs`（含双核心、HTTP/SSE/观战、双向版本及1500ms预检延迟测试）。
2. 运行 `node art-source/talulah202/integration/update-review.cjs --overlay=<新冻结overlay>`。默认只读：检查现有唯一物化收据及全部受管理文件哈希、新overlay的文件证明与已通过测试，再列出变化文件、写入量、备份量和保留资产。未改的约0.52GB资产不复制。
3. 画面通过、主任务允许更新后，先只读查看18998的 `/api/lobby`：核对房间phase、玩家连接状态及全服stats（私有房间不在公开列表，但计入stats.rooms）。存在非测试用户对局或无法解释的私有房间时先报告主任务，保持服务。确认可更新后才停止本机18998审核服务。执行 `node art-source/talulah202/integration/update-review.cjs --overlay=<新冻结overlay> --execute`。有监听时脚本在暂存和修改前拒绝；暂存完成后还会再次确认端口关闭，避免新旧核心混读。
4. 仅变化文件写入小型事务目录 `integration/review-updates/<id>/incoming`；仅被覆盖文件与原receipt/marker进入backup。独立hash资产若已存在且内容相同直接复用。先提交资产与核心，后提交manifest/HTML；校验全部新manifest和 `inspectGame` 后，才更新唯一物化receipt及materialization marker。
5. 使用新进程以 `ARK_BIND_HOST=127.0.0.1` 启动18998，检查 `/api/status` 与 `/api/capabilities`，再运行 `test-review-ui.cjs`。刷新旧试玩页面；保留旧hash资产是为了回滚，不代表旧页面已升级。新core/config指纹会阻止新旧在线客户端混入。

提交中故障自动恢复旧顶层文件、receipt、marker和manifest。新建的hash资产可留在原目录但不再被旧manifest引用，不执行删除；若回滚也失败，锁和失败日志保留，服务必须保持停止。提交成功后需要主动回滚时，先停18998，再执行 `node art-source/talulah202/integration/update-review.cjs --rollback=<事务目录> --execute`。仅允许当前receipt仍等于该次更新提交的hash时回滚，避免覆盖后来的更新。

`test-update-review.cjs` 在小型独立fixture中用内存模块替换固定目标和端口，不为生产脚本提供目标覆盖开关。六项验证覆盖运行中拒绝、提交故障恢复、未改资产mtime不变、保留hash资产重新启用、嵌套事务回滚和精确旧receipt恢复。真实审核目录未被fixture修改。最终实际执行仍需重启健康与正常菜单UI验证。

本流程只维护本机审核预览，不生成zip/APK，不部署云端。

本轮R爆炸半径定向复核：继续严格保持44×48、7列／13槽、原单波60/90/120+25%AP；spec、生成配置和实际浏览器技能元数据均须明确impactRadius=2.05，可见文案显示“单颗爆炸半径2.05”。双核心验证新增半径命中边缘和权威rImpact事件携带目标、落点、半径；直接加载最终runtime内的FX工厂，同一快照仅消费一次、重复快照不重播，普通slot-2 hit不得自行再生成爆炸。仍保留22项整合与17项双向／高RTT检查，正常菜单入口只冒烟一次；不得为这一修改创建第二份全量游戏。
