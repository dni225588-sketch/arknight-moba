# 1.9.9 云端部署与回滚

适用 Debian 12、IP `152.175.241.151`。本目录配置已用于实际1.9.9部署，启动、服务重启及公网检查已通过。Node 以专用 `ark-moba` 用户运行；nginx 提供公网 HTTP，后端只监听 `127.0.0.1:8787`。本次不假定域名，不购买域名，不配置证书。

## 执行前

1. 先把完成检查的 `game` 全目录与本部署目录上传到服务器暂存目录，例如 `/root/ark-moba-upload/game` 与 `/root/ark-moba-upload/cloud-deploy199`。不要上传密码、Git凭据或本机调试日志。
2. 游戏 `lan-server.cjs` 必须包含 root 提供的 `ARK_BIND_HOST` 监听补丁，默认局域网仍为 `0.0.0.0`。脚本缺少此补丁会直接停止；不会以暴露 8787 作为降级方案。
3. 以 root 执行只读预检查，确认 80、443、8787。已有其他业务占用时脚本停止，不杀进程、不覆盖站点、不清空防火墙规则。首次部署还检查未启动的 nginx 现有站点，避免误启其他业务。唯一可自动移开的对象是经 Debian 包MD5验证未修改的 nginx 默认欢迎站点 symlink；原 symlink 保存在 `/etc/nginx/sites-available/default.ark-moba-before`。

```bash
cd /root/ark-moba-upload/cloud-deploy199
bash deploy.sh preflight
```

已安装 Node 必须是 22.x，且服务可从系统路径读取。Debian 12 默认 Node 18 不满足本发行版本要求。安装缺少的系统组件、选择官方 Node 22 的命令分别执行，不下载第三方脚本后直接运行：

```bash
bash deploy.sh install-deps
bash deploy.sh install-node22
bash deploy.sh install /root/ark-moba-upload/game 1.9.9
```

Node 安装从 `nodejs.org/dist/latest-v22.x` 获取该分支当时发布的二进制及 SHA-256 清单，验证后保存到 `/opt/ark-moba/runtime/`。安装结果会打印精确版本；归档与清单通过 HTTPS 获取。若已存在经检查的系统 Node 22，可省略 `install-node22`。

只读 `preflight` 不要求 nginx、Node 或 curl 已安装。极简 Debian 若缺少 `ss`，先运行 `install-deps`；它会先安装仅用于检查的 `iproute2`，检查端口后才安装 nginx，并在安装默认欢迎站点后再检查一次。修改过的默认站点即使未启动也会使部署停止。

## 路径与运行约束

| 内容 | 位置 / 行为 |
| --- | --- |
| 只读发行 | `/opt/ark-moba/releases/1.9.9`，root 拥有；附 `RELEASE_SHA256SUMS` |
| 当前版本 | `/opt/ark-moba/current` 原子切换 symlink |
| 上个正常版本 | `/opt/ark-moba/previous`，供回滚使用 |
| Node | `/opt/ark-moba/runtime-current/bin/node` |
| 服务配置 | `/etc/ark-moba/server.env`，root:ark-moba，0640 |
| 共享游戏数据 | `/var/lib/ark-moba/{replays,balance,ui,maps}`，ark-moba，0700 |
| 日志 | `/var/log/ark-moba`；独立 journal namespace `ark-moba` |
| 公网入口 | `http://152.175.241.151/`，nginx 80 |
| 就绪接口 | `/healthz`，实际代理后端 `/api/lobby`，不是静态“成功”页 |

服务启用 `ARK_PUBLIC_MODE=1`、最多4个房间、每房4个独立观战席、固定约10秒观战延迟；玩家与观战token互不通用。公开接口禁止本地编辑、数值修改、训练和沙盒写入。nginx 仅信任自己覆盖后的 `X-Real-IP`，后端仅信任 loopback 代理。

systemd 提供失败自动恢复、文件系统只读、独立可写数据目录、无额外 capabilities、4G内存硬上限和45秒优雅退出。`--managed-host` 未开启，空闲服务器不会自动退出。房间与对局运行态仍在内存中：**发布或回滚时重启会结束当前对局**，应在无人游戏时执行；回放文件保留。这不是无中断发布或4房同时满载的性能保证。

2026-11-02 首次真实 Debian 12 部署已通过 nginx 配置检查与 systemd unit 检查，并启动官方 Node v22.23.4；随后应用在 `os.networkInterfaces()` 处因 `uv_interface_addresses` errno 97 退出，readiness未通过，事务已回滚。原始journal确认 Linux 网卡枚举需要 `AF_NETLINK`。本包只在 `RestrictAddressFamilies` 中补充该地址族，保留其余沙盒与127.0.0.1绑定限制；修订后的应用启动仍须重试确认，不能视为已上线。失败发行应在确认无current引用、无进程后，先核对发行校验和再改名保留，重新执行安装流程。

HTML 使用 `no-cache`，资源清单/API使用 `no-store`；内容哈希资产使用一年 `immutable`，未哈希资产使用 `no-cache`。nginx 只公开游戏HTML、清单和assets，不直接发布服务端代码、`lan-config.json`、编辑器或数据。请求体上限64KiB，游戏大多数JSON操作仍沿用后端更严格的8KiB限制。

SSE明确关闭缓冲、缓存与gzip。访问日志只记录 `$uri`，不记录查询参数、Authorization、请求体或Referer；SSE路由的nginx错误日志关闭，避免上游错误把token URL写入日志。应用日志和nginx日志每日轮换、保留14份；专用journal总量128M、最长14天。

## 发布后验收

```bash
systemctl status ark-moba --no-pager
ss -ltnp '( sport = :80 or sport = :443 or sport = :8787 )'
curl --fail http://127.0.0.1:8787/api/lobby
curl --fail http://127.0.0.1/healthz
curl --head http://127.0.0.1/assets-manifest.json
journalctl --namespace=ark-moba -u ark-moba --since '-10 min' --no-pager
nginx -t
logrotate --debug /etc/logrotate.d/ark-moba
```

8787必须只显示 `127.0.0.1:8787`；不得出现 `0.0.0.0:8787`、`[::]:8787` 或公网地址。健康JSON必须包含 `publicMode:true`、房间上限4、观战上限4、延迟10。还应从服务器外检查 8787不可连接、80可用，使用两个真实玩家和一个观战席完成创建、加入、BP、开局、观战延迟、退出与重连。浏览器验证与本地HTTP测试已经完成，公网连通和真实多设备负载仍需部署后验证。

安全审查要点：`/api/status` 也由公共模块提前接管并只返回公开房间；正常玩家SSE按阵营裁切，未改成全图；只有独立spectator频道发送至少10秒前的全图快照。观战token调用玩家频道或任何写入操作被拒绝，退房清理token/stream，慢连接和空房有界回收。

## 更新、回滚与已有业务

新发行使用新版本目录，不能覆盖已存在发行。已有完整目录可用 `switch` 重试服务切换。读取错误、启动失败或就绪不通过会恢复旧 `current` 并尝试重新启动旧服务：

```bash
/opt/ark-moba/deploy/deploy.sh switch 1.9.9
/opt/ark-moba/deploy/deploy.sh rollback
```

不要删除 `/var/lib/ark-moba`，不要手动把该目录软链到web root。回滚不删除历史发行或数据。脚本只维护本服务的unit、站点和日志配置；如果80/443已有业务，应先由负责人确定共存方式，不能直接停掉原服务。首次安装nginx校验不通过时不会重载现有nginx。

本次安装使用配置事务：修改前，把受限清单中的本应用unit/env/nginx配置与current/previous指针原样保存到 root-only 的 `/var/lib/ark-moba-deploy/transaction.*`。进程以非零状态退出时，自动恢复旧文件、原默认站点symlink和服务启用状态；只有本次实际重启过的游戏进程才会被恢复，未切换过的既有进程不受打断。原先运行的nginx只恢复并重载旧配置，不会被停止。首次新服务启动失败会移除本次新增的配置；共享数据、历史发行和与本应用无关的文件不会删除。备份保留以便人工核对，回滚命令失败时会打印其位置。

本地验证记录：`deploy-path-tests.sh` 在工作区用隔离文件树和模拟的服务/端口命令验证首次部署失败、更新失败、退出trap、已有站点拦截等关键分支；`deploy-static-tests.cjs` 读取实际nginx路由规则并执行readiness内嵌JS。它们不等于在Debian运行过nginx或systemd。远端正式操作前仍须运行脚本内的 `nginx -t`、`systemd-analyze verify`、`logrotate --debug` 并核对真实监听。

当前使用用户指定IP的HTTP，尚未提供HTTPS；公网传输不是加密连接。后续如有可用域名，应单独配置该域名和HTTPS，再更新客户端云地址；本脚本不会把没有域名的HTTP服务描述为已启用TLS。


## 最终实际验收

1.9.9已部署到本文件所列公网IP，systemd启动及重启通过，8787仅loopback。AF_NETLINK修复已在真实Debian生效；根页面依赖的59B /editor-map.js已增加精确只读静态路由并返回JavaScript。公网PC/触控大厅、玩家SSE、十秒延迟观战与退出清理均经过实际浏览器检查，完整5V5十名单位快照亦已验证。初次冷加载较慢，具体秒数见本次交付final-ready199.json；未以配置上限代替满载性能测试。
