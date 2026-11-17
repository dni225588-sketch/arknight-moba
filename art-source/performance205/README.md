# performance205 持续帧性能候选

本轮从完整冻结的 performance204 B6 续接，正式版本仍为2.0.3。B6来源、库存与运行文件哈希固定在 spec.json；构建前调用原204核验入口，检查全部父候选文件和原维护输入。不得修改204维护源、收据、B6目录或正式 game/。

当前新层依次为 foreground.cjs、replay.cjs 与 separation.cjs，具体采用范围以 spec.json.layers 为准。每层必须可逆、幂等；逆序剥离所有205层须逐字节还原完整B6，再按相同顺序重组。继承B6的首次特效准备、输入修复、GPU纹理所有权与清理，以及全部原版/补充素材与展示规则。

使用固定Node22运行 tools/build-performance205.cjs。默认生成 .local/performance205/game，目标必须不存在；后续候选使用 --target=.local/performance205/game-<标识>，不能覆盖旧候选。未变素材只建立只读硬链接，新根文件、运行文件及加载器独立写入，禁止就地修改共享素材。构建仅更新2.0.5-preview-source/files收据和reports/performance205/build.json，不生成安装包、不部署、推送或清理。

预览身份仍为内部2.0.3，页面只替换B6原有预览标签，不重复叠加。performance205是任务标识，不能当成已发布2.0.5。正式发布仍须新版本身份、实际宿主/安装内容验证及对应门禁。

构建后用固定Node22运行 tools/start-performance205.cjs --port 19008，地址为 http://127.0.0.1:19008/ 。只监听loopback，不自动打开浏览器；设置/日志/录像写入 .local/performance205/state。入口会重新核验候选全库存、维护输入以及冻结B6来源。

只读检查为 tools/build-performance205.cjs --verify。构建合同测试 tools/test-performance205-build.cjs --guards-only 仅建立保留的极小守卫夹具，不构建或启动游戏；默认额外验证真实B6剥离/重组，构建后可加 --game=<候选> 做完整库存检查。使用 --out=reports/perf003/<新的报告名>.json 保留既有证据。

性能、画面与清理结果由根代理从正常入口实际复测后登记，构建成功不是性能改善验收。硬件浏览器、手机模拟、安卓真机及原生安装包边界仍按固定工作流记录。本轮 tools/test-performance205-browser.cjs 继承204冻结探针并增加当前观测，构建输入同时绑定205测试器与原204测试器哈希。测试显式指定 --game/--source；只读探针名称可沿用旧版，不改变产品代码。

回放层只替换客户端嵌入的 ReplayCodec165.diff：相同JSON标量采用快速判断，数组、对象、toJSON及异常类型继续走原序列化比较。回放数据格式、帧时序、索引、服务端根lan-core.cjs与战斗规则均不修改；构建器只调用patchRuntime，不调用实验用patchCore。已用相同实际捕获载荷核对两codec输出与读取结果，局部编码耗时下降不能直接当作帧率改善。父B6客户端嵌入核心与服务端原本已有attackDuration153的0.72/0.9差异，本层不修改，也不把相同载荷的codec等价误称为两端战斗逻辑所有字节等价；该差异留待独立问题处理。

separation层仅在客户端嵌入身体分离循环增加等价的AABB不相交早退；保持原碰撞圆判定、遍历次序、迭代次数、推开方向与规则，服务端根文件不改。实际120秒/2400步的所有位置、队伍快照与25段录像精确相等，边界情况另有验证；局部每步净耗时收益不能单独当作最终GPU帧率提升，仍由联合候选正常入口复测决定。
