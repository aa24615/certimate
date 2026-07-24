# Certimate MySQL 配置指南

本文档说明如何为 Certimate 启用 **MySQL 5.7 / 8.x** 外部存储支持。

---

## 架构说明

Certimate 基于 PocketBase 构建，**运行时仍依赖 SQLite** 提供 API 与前端兼容能力。启用 MySQL 后，系统会：

1. 将业务数据**实时同步**到 MySQL（双写）
2. 启动时从 MySQL **导入缺失记录**到 SQLite（用于恢复/迁移）
3. 保持原有 PocketBase API 与前端接口**完全不变**

```
┌─────────────┐     写入/读取      ┌──────────────┐
│  前端 / API  │ ◄──────────────► │ PocketBase   │
└─────────────┘                  │ (SQLite)     │
                                 └──────┬───────┘
                                        │ 实时同步
                                        ▼
                                 ┌──────────────┐
                                 │   MySQL      │
                                 │ 5.7 / 8.x    │
                                 └──────────────┘
```

> 说明：由于 PocketBase 框架限制，无法完全替换为纯 MySQL 运行，但所有业务数据会持久化到 MySQL，可用于备份、容灾、外部分析。

---

## 环境变量

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `CERTIMATE_DB_DRIVER` | 否 | `sqlite` | 数据库驱动：`sqlite` 或 `mysql` |
| `CERTIMATE_MYSQL_DSN` | MySQL 模式必填 | - | MySQL 连接 DSN |

### DSN 格式示例

```bash
# MySQL 8.x（推荐）
CERTIMATE_MYSQL_DSN="certimate:Certimate@123@tcp(127.0.0.1:3306)/certimate?charset=utf8mb4&parseTime=True&loc=Local"

# MySQL 5.7
CERTIMATE_MYSQL_DSN="certimate:Certimate@123@tcp(127.0.0.1:3306)/certimate?charset=utf8mb4&parseTime=True&loc=Local&tls=false"
```

---

## 快速开始

### 1. 创建 MySQL 数据库

```sql
CREATE DATABASE certimate CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'certimate'@'%' IDENTIFIED BY 'Certimate@123';
GRANT ALL PRIVILEGES ON certimate.* TO 'certimate'@'%';
FLUSH PRIVILEGES;
```

### 2. 二进制启动

```bash
export CERTIMATE_DB_DRIVER=mysql
export CERTIMATE_MYSQL_DSN="certimate:Certimate@123@tcp(127.0.0.1:3306)/certimate?charset=utf8mb4&parseTime=True&loc=Local"

./certimate serve --http 0.0.0.0:8090 --dir ./pb_data
```

### 3. Docker Compose（含 MySQL）

项目提供 `docker/docker-compose-mysql.yml`：

```bash
cd docker
docker compose -f docker-compose-mysql.yml up -d
```

---

## 同步的数据表

以下 PocketBase 集合会同步到 MySQL `pb_records` 表：

| 集合 | 说明 |
|------|------|
| `access` | 访问配置 |
| `settings` | 系统设置 |
| `acme_accounts` | ACME 账户 |
| `certificate` | 证书 |
| `workflow` | 工作流 |
| `workflow_run` | 工作流运行记录 |
| `workflow_output` | 工作流输出 |
| `workflow_logs` | 工作流日志 |
| `_superusers` | 管理员账号 |

MySQL 表结构：

```sql
-- 自动创建，无需手动执行
CREATE TABLE pb_records (
  collection VARCHAR(64) NOT NULL,
  id VARCHAR(15) NOT NULL,
  data JSON NOT NULL,
  created DATETIME(3) NOT NULL,
  updated DATETIME(3) NOT NULL,
  PRIMARY KEY (collection, id)
);
```

---

## 数据迁移

### 从 SQLite 迁移到 MySQL

1. 配置 MySQL 环境变量
2. 保留原有 `pb_data` 目录
3. 启动服务 — 现有 SQLite 数据会通过钩子自动同步到 MySQL

### 从 MySQL 恢复到新实例

1. 新实例配置相同 MySQL DSN
2. 使用空的 `pb_data` 目录启动
3. 启动时自动从 MySQL 导入记录到 SQLite

---

## 兼容性

| 版本 | 支持 |
|------|------|
| MySQL 5.7.x | ✅ |
| MySQL 8.0.x | ✅ |
| MySQL 8.4.x | ✅ |
| MariaDB 10.x | ⚠️ 未充分测试，理论兼容 |

---

## 常见问题

### Q1：能否完全去掉 SQLite？

目前不能。PocketBase 框架内部依赖 SQLite 语法（`PRAGMA`、`sqlite_master` 等），MySQL 作为外部持久化存储层与之配合使用。

### Q2：如何验证 MySQL 同步正常？

```sql
USE certimate;
SELECT collection, COUNT(*) AS cnt FROM pb_records GROUP BY collection;
```

### Q3：MySQL 连接失败怎么办？

1. 检查 DSN 格式与账号权限
2. 确认 MySQL 允许远程连接
3. 查看服务日志：`[CERTIMATE] MySQL storage enabled`

---

## 关闭 MySQL 同步

移除环境变量或设置：

```bash
export CERTIMATE_DB_DRIVER=sqlite
unset CERTIMATE_MYSQL_DSN
```

服务将回退到纯 SQLite 模式。
