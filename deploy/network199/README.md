# network199 云端部署配置

本目录是 1.9.9 联机优化的部署配置，保留 deploy/cloud199/ 原版作为历史记录。默认最多 2 个房间、每房 1 个观战席；这是临时保护上限，不代表双满房或观战组合已经通过公网容量验收。调整前应重新进行同条件压力测试，并验证玩家体验。

server.env 是服务生效配置。新版 readiness.sh 从 /etc/ark-moba/server.env 读取房间和观战上限，再检查公网模式、实际限制和 10 秒观战延迟；不能继续使用旧版固定检查 4 房／4 观众的 readiness。不要重新使用旧版 deploy/cloud199 安装，否则其配置会覆盖新版 readiness 并将限制改回 4／4。

发布前须在隔离环境测试候选完整 game 目录、确认生产没有正在进行的房间，并校验候选 server/core/config、HTML、manifest、loader、runtime 及其内容哈希。不要用本目录替换原 game 或现有 release 目录。部署脚本会重启服务，内存中的房间和对局会结束。

该目录沿用 cloud199 事务式脚本。部署前核对 SHA256SUMS，再以独立的新版本号调用上传后的本目录 deploy.sh install GAME_DIR VERSION，不能使用旧目录的脚本。VERSION 需符合脚本规则且目标 release 不存在，例如 1.9.9-network2；具体版本号与实际候选对应。不得覆盖已有 release。

/opt/ark-moba/current 指向当前发行，/opt/ark-moba/previous 指向上个发行；/opt/ark-moba/deploy/deploy.sh rollback 在当前部署配置下切回 previous 并重启。回滚前确认无对局；回滚只切换游戏发行，不自动把 server.env 或 readiness 改回旧配置，因此仍须检查运行时限制与 readiness 是否一致。部署事务失败时脚本尝试恢复 current/previous 指针和自身管理配置；确认 readiness、服务状态与实际文件哈希，失败时检查事务备份。

禁止删除共享数据 /var/lib/ark-moba、历史发行或原始素材。不要将服务端源码、凭据或内部文件放入公开 web 路径。
