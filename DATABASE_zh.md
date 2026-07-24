# Certimate 数据库配置说明

本文档说明 Certimate 使用的数据库类型、是否支持 MySQL，以及如何正确配置与备份数据。

---

## 结论：不支持 MySQL

**Certimate 目前无法直接使用 MySQL（或 PostgreSQL、MariaDB 等外部数据库）。**

原因如下：

- Certimate 基于 [PocketBase](https://github.com/pocketbase/pocketbase) 构建
- PocketBase 内置使用 **SQLite（WAL 模式）** 作为嵌入式数据库
- 官方明确表示**没有计划支持** MySQL / PostgreSQL 等外部数据库
- 项目的 API 规则、实时订阅、迁移机制均与 SQLite 深度绑定

因此，以下配置方式**均无效**：

```bash
# ❌ 不支持
DATABASE_URL=mysql://user:pass@localhost:3306/certimate
DB_TYPE=mysql
```

如需关系型数据库的高可用、主从复制等能力，需要自行评估其他方案（见文末「替代方案」）。

---

## 实际使用的数据库：SQLite

Certimate 启动后，会在数据目录中自动创建 SQLite 数据库文件，无需单独安装或配置 MySQL。

### 数据目录结构

默认数据目录为 `pb_data`（与可执行文件同级），典型结构如下：

```
pb_data/
├── data.db              # 主数据库（SQLite）
├── data.db-shm          # SQLite WAL 共享内存文件（运行时生成）
├── data.db-wal          # SQLite WAL 日志文件（运行时生成）
├── storage/             # 上传文件、附件等
├── backups/             # 本地备份（如通过控制台创建）
└── ...
```

所有业务数据（工作流、证书、访问配置、用户账号、系统设置等）均存储在 `data.db` 中。

---

## 如何配置数据目录

通过 PocketBase 提供的 `--dir` 参数指定数据目录。

### 1. 二进制直接运行

```bash
# 使用默认目录（当前目录下的 pb_data）
./certimate serve --http 0.0.0.0:8090

# 指定自定义数据目录
./certimate serve --http 0.0.0.0:8090 --dir /data/certimate/pb_data
```

### 2. Docker 运行

容器内默认数据目录为 `/app/pb_data`，通过挂载卷持久化：

```bash
docker run -d \
  --name certimate \
  --restart unless-stopped \
  -p 8090:8090 \
  -v /your/host/data:/app/pb_data \
  certimate:local
```

如需修改容器内目录，可覆盖启动命令：

```bash
docker run -d \
  --name certimate \
  -p 8090:8090 \
  -v /your/host/data:/data/pb_data \
  certimate:local \
  ./certimate serve --http 0.0.0.0:8090 --dir /data/pb_data
```

### 3. docker compose

`docker/docker-compose.yml` 示例：

```yaml
version: "3.0"
services:
  certimate:
    image: certimate/certimate:latest
    container_name: certimate
    ports:
      - "8090:8090"
    volumes:
      - ./data:/app/pb_data    # 数据持久化
      - /etc/localtime:/etc/localtime:ro
      - /etc/timezone:/etc/timezone:ro
    restart: unless-stopped
```

### 4. systemd 服务

```ini
[Unit]
Description=Certimate
After=network.target

[Service]
Type=simple
User=certimate
Group=certimate
WorkingDirectory=/opt/certimate
ExecStart=/opt/certimate/certimate serve --http 0.0.0.0:8090 --dir /var/lib/certimate/pb_data
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

---

## 敏感配置加密（可选）

PocketBase 支持对 SMTP、S3 等敏感设置进行加密存储。

```bash
# 1. 设置 32 位随机密钥环境变量
export PB_ENCRYPTION_KEY="97xJLvCtYjFySH8Ea8wGMwMd7ks1kCku"

# 2. 启动时指定加密环境变量名
./certimate serve --http 0.0.0.0:8090 --dir /data/pb_data --encryptionEnv=PB_ENCRYPTION_KEY
```

> 注意：丢失 `PB_ENCRYPTION_KEY` 将导致已加密配置无法解密，请妥善保管。

---

## 备份与恢复

### 方式一：直接复制数据目录（推荐）

在**停止服务**后备份整个 `pb_data` 目录：

```bash
# 停止服务
systemctl stop certimate
# 或
docker stop certimate

# 备份
tar -czf certimate-backup-$(date +%Y%m%d).tar.gz /data/pb_data

# 恢复：停止服务后，用备份覆盖 pb_data 目录
tar -xzf certimate-backup-20260724.tar.gz -C /
```

### 方式二：SQLite 在线备份

服务运行中可使用 `sqlite3` 工具热备份：

```bash
sqlite3 /data/pb_data/data.db ".backup '/backup/data-$(date +%Y%m%d).db'"
```

### 方式三：控制台内置备份

登录 Certimate 管理后台，进入 **设置 → 备份**（基于 PocketBase 内置备份功能），可创建完整快照（ZIP 格式，包含 `pb_data` 内容）。

---

## 生产环境建议

虽然不支持 MySQL，但 SQLite 在 WAL 模式下足以满足大多数单实例部署场景。生产环境建议：

| 建议 | 说明 |
|------|------|
| 持久化存储 | 务必将 `pb_data` 挂载到独立磁盘/云盘，避免容器重建后数据丢失 |
| 定期备份 | 每日自动备份 `pb_data` 到异地存储（NAS、S3、对象存储等） |
| 权限控制 | `pb_data` 目录仅允许运行用户读写（建议 `chmod 700`） |
| 监控磁盘 | SQLite 数据库随证书、日志增长而增大，需关注磁盘空间 |
| 单实例部署 | PocketBase 不支持水平扩展，勿同时启动多个实例共享同一 `pb_data` |

---

## 替代方案（如需 MySQL 类能力）

若你因以下原因考虑 MySQL：

| 需求 | 推荐替代方案 |
|------|-------------|
| 数据持久化 | 挂载 `pb_data` 到可靠存储（云盘、NAS） |
| 定时备份 | cron + `tar` / `sqlite3 .backup` / 控制台备份 |
| 异地容灾 | [Litestream](https://litestream.io/) 实时复制 SQLite 到 S3/远程存储 |
| 多机高可用 | Certimate 当前架构不支持，需评估其他方案或接受单点部署 |
| 外部 BI 分析 | 定期导出 `data.db` 或使用 SQLite 客户端只读连接 |

---

## 常见问题

### Q1：能否把 SQLite 数据迁移到 MySQL？

**不能。** PocketBase 没有官方迁移工具，API 与存储层均不兼容 MySQL。如需迁移，只能自行开发数据导出/导入脚本，工作量较大且不受官方支持。

### Q2：多个 Certimate 实例能否共用一个 MySQL？

**不能。** 每个实例应使用独立的 `pb_data` 目录，且不应多个进程同时写入同一 SQLite 文件。

### Q3：数据存在哪里？如何查看？

```bash
# 查看数据库文件
ls -lh /data/pb_data/data.db

# 使用 sqlite3 只读查看（不要在服务运行时随意写入）
sqlite3 /data/pb_data/data.db ".tables"
```

### Q4：Docker 重启后数据丢失？

检查是否挂载了数据卷：

```bash
docker inspect certimate --format '{{json .Mounts}}'
```

确保存在类似 `"Destination": "/app/pb_data"` 的挂载。

### Q5：如何迁移到新服务器？

1. 停止旧实例
2. 打包 `pb_data` 目录
3. 在新服务器解压到目标路径
4. 使用相同 `--dir` 参数启动

---

## 相关命令速查

```bash
# 查看帮助（含 --dir 参数说明）
./certimate serve --help

# 指定数据目录启动
./certimate serve --http 0.0.0.0:8090 --dir /data/pb_data

# Docker 持久化运行
docker run -d --name certimate -p 8090:8090 \
  -v $(pwd)/data:/app/pb_data \
  certimate:local

# 备份数据目录
tar -czf pb_data-backup.tar.gz /data/pb_data
```

---

## 总结

| 项目 | 说明 |
|------|------|
| 支持 MySQL？ | ❌ 不支持 |
| 实际数据库 | SQLite（嵌入式，WAL 模式） |
| 配置方式 | `--dir` 指定数据目录 |
| Docker 默认路径 | `/app/pb_data` |
| 数据文件 | `pb_data/data.db` |
| 备份方式 | 复制 `pb_data` 目录 / sqlite3 备份 / 控制台备份 |

如有更高可用或分布式需求，建议关注 [certimate-go/certimate](https://github.com/certimate-go/certimate) 上游项目未来是否引入新的存储方案。
