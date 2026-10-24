# 锏（jian / char_4116_blkkgt）· 便携目录交接说明

> 此文件记录 186 版本的历史接入状态。193 已补齐 Q／E／R、天赋与战栗，修复原版特效并恢复可选；当前维护源位于 `art-source/jian193/`，统一使用 `tools/patch-release193.cjs`。以下旧命令和“未完成”记录不代表当前版本，请勿按旧步骤重装覆盖 193 运行时。

本目录是一个** Portable 源码基线**：`game/` 已包含锏的全部客户端接入与服务端技能逻辑，`node tools/start.cjs`（或 `npm start`）即可运行。
不含 EXE / APK —— 打包需要你们星期的舞台链（`Launcher.cs` + `final-ready` 证明 + freeze 校验 + 安卓工程）。

## 变更清单

| 文件 | 变更 |
|---|---|
| `game/lan-config.json` | 新增 `heroes.jian`（英雄数 30 → 31）。基础值：HP 1150 / hpPer 88 / AD 90 / adPer 4.2 / 护甲 32 / 魔抗 30 / 攻速 0.84 / 射程 8 / 蓝 360。 |
| `game/lan-core.cjs` | 末尾追加 `/* JIAN186_HERO */` 安装器（`installJian186`），实现 E「无声的嘲笑」。 |
| `game/assets/runtime-05-2229dc8afb0444fc2d29.js` | 客户端注入：`ASSETS_JIAN186`（config/avatar/portrait/portraitMeta/models/icons）+ `HEROES.jian` / `AVATARS.jian` 注册 + 内嵌 `CORE23` 的 E 逻辑。**旧 `runtime-05-1db04765de96bd4c0ded.js` 已删除**。 |
| `game/moba_single.html` | runtime 引用改指新哈希文件名。 |
| `game/assets-manifest.json` | 2997 条（原 2992 + 5 个新资产）。 |

新增资产（内容哈希命名）：

```
1ec9ae0fce39a338446520f889070bf6a65875c06d402f3bcf428b19939dd841.skel   145,418 B
6b188f772958d62f386c3a832d687c95ece7a5edc8623a0166e297ef77db76b4.atlas      4,926 B
7f93ef87bca2282882e04a9d2a56a2d744616f13662ee736f1f4acfe920f4f71.png      175,491 B  400² 图集
a382c3e20665df376ea043f831de58e9037569d12494e2a92c91b2ee762421ed.png       24,509 B  180² 头像
2a4a92a26ba142bc92b1356c87098cc06ec7f865ce0e94f009d7cd0f859a980c.png    1,144,175 B  立绘 E0
```

来源：本机客户端 `chararts/char_4116_blkkgt.ab`，用 `tools/ark_spine_export.py`（含方舟专用 LZ4 解码器）导出。

## 合入发布链的步骤

```powershell
# 1) 服务端：写入 heroes.jian + 把 E 模块内联进 lan-core.cjs（幂等，已有则替换块）
node tools/add-jian186.cjs

# 2) 客户端：注入注册表与 CORE23，自动按内容重命名 runtime 并同步 html/manifest
node tools/patch-jian186-client.cjs

# 3) 必要：修正 runtime 清单字节数（JS 字符串长度 ≠ UTF-8 字节数）
node tools/fix-runtime-bytes.cjs

# 4) 自检
node tools/check.cjs
```

从干净基线重新抽素材时才需要 `add-jian186-assets.cjs` / `add-jian186-portrait.cjs`（依赖 `.local/ark/` 下的导出物，未随本目录分发）。

## 验证证据

- `node tools/test-jian186.cjs` → **6/6 通过**：贴身 3 段伤害；12u 远距目标 0 命中且不回充；命中英雄回充；2.5s 施法间隔；战栗单次施法叠 3 层（0.45×3=1.35s）、过期重算；无技能等级/蓝不足/无目标全部拒绝。
- `node tools/check.cjs` → 3034 文件 / 2997 资源 / 439.2 MiB，通过。
- 无头客户端（Edge headless，`tools/smoke-jian186-card.cjs`）：**0 控制台报错**，锏以 `OP / 31 · 战士|刺客` 出现在选人列表。

## 两个已知未完成项

**① 卡面头像与场上 spine 尚未显示。**
方舟 atlas 首行是纹理页名 `char_4116_blkkgt.png`，而入库文件是哈希 `7f93ef87….png`。其它英雄的 atlas 在打包时**页名被一并改写**成哈希名。修法（二选一）：
- 改写 `.atlas` 首行页名为 `7f93ef87bca2282882e04a9d2a56a2d744616f13662ee736f1f4acfe920f4f71.png`；
- 或确认加载器按 `models[x].png` 字段取图（当前 `HEROES.jian.battleModel='battle'`、`ASSETS_JIAN186.heroes.jian.models.battle` 三件套已就位）。

**② E 的特效未接。**
`fx23` 只发事件 `{type:'skill',hero:'jian',slot:1,ox,oz,x,z}`；渲染层的按英雄分派表位于 runtime 前 ~29.4 MB，未定位。E 当前只有通用技能反馈，没有斩击轨迹/终点爆发。

## 设计口径（已与需求方对齐）

- 锁定 275 码（14.67 u），**突进距离封顶 150 码（8 u）**；只有目标在 8 u 内才触发终点斩，远距先手只吃路径斩。
- 初始 1 次充能，**命中敌方英雄回充 1 次**（上限 2）；2.5s 施法间隔；充能耗尽才进冷却。
- 斩击必定暴击（当前为直接结算暴击后伤害，未打 `critical1517` 事件标记）。
- 战栗只记录状态 `u.shiver186={until,stacks,src}`，**"无法普攻"的执行默认关闭**，等实测后开。
- 数值均为 186 草案，待实测平衡。
