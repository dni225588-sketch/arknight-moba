# 塔露拉 W 二段音效候选

`w-audio.cjs` 是隔离测试中的事件路由器，尚未注册进正式游戏。按照用户最新更正，黑蛇攻击素材仅在 W 二段权威 `wSlash` 时请求挥击音，在同一服务端时间、已确认且可见的 W 命中位置请求命中音。Q 强化攻击和 W 首段护盾不使用黑蛇挥击。无命中时不播命中音；多目标命中最多播三次，避免叠音。宿主必须提供按观战者过滤的快照和音效音量，离开对局或切换观察身份时停止声音并调用 `reset()`。

候选是现有 `e_atk_bsnake_n.wav` 和 `e_imp_bsnake_n.wav`，来源与哈希见 `D:/CodexArchive/Codex/塔露拉_JT8-3_BOSS_素材整理/音效/音效清单.json`。它们是原版黑蛇攻击／命中录音，但尚未与最新录屏逐帧、逐音核对。W 的命中事件与 `wSlash` 先后出现在同一个服务端 tick；此路由器通过相同来源、slot 与时间匹配，若事件被网络分包或丢弃，将宁可漏播命中声而不猜位置。

`operator-native/manifest.json` 记录本机原版干员音频信号表的 10 段原始素材、触发事件及哈希：普通普攻、原版一技能（对应改编版 Q）、二技能启动（对应改编版 W 首段）、三技能启动及簇火发射与命中。隔离 runtime-preview 已接线，`qStart` 不再播放黑蛇声。E 的起手暂借原版一技能挥击声，敌方被首次施加灼烧时在可见目标坐标播放一次该技能的命中声；后续持续伤害不重复播放。这属于改编用途，友方／敌方目标效果与声音仍需结合最新玩法复验。原版声音虽然与原始信号表对应，但还需根据录屏核对音画节奏并进行主观试听。

现有通用音频引擎注册会抑制该英雄旧音效，故完整技能路由、音量设置与真实网络体验未验证前不要正式注册。现有游戏音乐设置不能视作独立音效音量；`volume()` 是待接的音效音量接口。

运行 `node art-source/talulah202/audio/w-audio.test.cjs` 检查 Q 和护盾不误播、W 二段和命中、重复事件、视野、静音与音量、退出回收；`node art-source/talulah202/audio/w-audio-authority.test.cjs` 使用隔离双引擎验证实际事件。`test-runtime.cjs` 是独立本机浏览器对局音频测试（需隔离服务 18992），运行前必须以当前源码重建隔离预览；静音浏览器验证调度不代表主观试听、最终品质或正式实装。

按键检查：`node art-source/talulah202/audio/test-key-routing.cjs`；事件路由检查：`node art-source/talulah202/audio/test-client-router.cjs`。

Q 音效按真实 `attackLaunched188` 携带的攻击 ID 与 `qHit.attack188Id` 匹配：起手在权威发射时播放，命中在 qHit 播放；取消前摇不播。W 同一服务端 tick 内优先排程挥击，命中声延后 45 ms。`node art-source/talulah202/audio/qw-audio-authority.test.cjs` 运行 server 与 embedded 两种真实核心事件链；`node art-source/talulah202/audio/test-audio-scheduling.cjs` 检查实际播放器排程和退出取消。45 ms 仍须人工试听。
