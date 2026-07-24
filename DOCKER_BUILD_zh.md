# Certimate Docker 构建指南

本文档说明如何在本项目（`aa24615/certimate`）中自行构建 Docker 镜像。本项目基于 [certimate-go/certimate](https://github.com/certimate-go/certimate) 二次开发，已保留**用户注册**等自定义功能。

---

## 前置要求

| 工具 | 版本建议 | 说明 |
|------|----------|------|
| Docker | 20.10+ | 支持多阶段构建 |
| Git | 任意较新版本 | 需拉取 submodule |
| Node.js | 24+（方式一时可选） | 仅在使用 `Dockerfile_gh` 时需要本机构建前端 |
| npm | 11.10+ | 与 `ui/package.json` 要求一致 |

---

## 1. 获取源码

本项目依赖 git submodule，**克隆后必须初始化子模块**，否则 Go 编译会失败。

```bash
# 方式一：克隆时递归拉取（推荐）
git clone --recurse-submodules https://github.com/aa24615/certimate.git
cd certimate

# 方式二：已克隆仓库，补拉子模块
git submodule update --init --recursive
```

---

## 2. 构建镜像

项目提供两种 Dockerfile，对应不同场景。

### 方式一：使用 `Dockerfile_gh`（推荐）

与官方 CI 流程一致：**先在宿主机构建前端**，再打包 Go 后端。构建速度更快，也更稳定。

```bash
# 1. 构建前端（需要 Node.js 24+、npm 11.10+）
cd ui
npm ci
npm run build
cd ..

# 2. 构建 Docker 镜像
docker build -f Dockerfile_gh -t certimate:local .
```

### 方式二：使用 `Dockerfile`（一键全量构建）

由 Docker 在容器内完成前端 + 后端编译，无需本机安装 Node.js，但耗时更长。

```bash
docker build -f Dockerfile -t certimate:local .
```

构建流程说明：

1. **阶段 1（webui-builder）**：使用 `node:24-alpine` 编译 `ui/`
2. **阶段 2（server-builder）**：使用 `golang:1.25-alpine` 编译 Go 二进制
3. **阶段 3（运行镜像）**：基于 `alpine:latest`，仅包含可执行文件

---

## 3. 运行容器

### 3.1 直接运行

```bash
docker run -d \
  --name certimate \
  --restart unless-stopped \
  -p 8090:8090 \
  -v /etc/localtime:/etc/localtime:ro \
  -v /etc/timezone:/etc/timezone:ro \
  -v $(pwd)/data:/app/pb_data \
  certimate:local
```

启动后访问：**http://127.0.0.1:8090**

### 3.2 使用 docker compose

项目已提供示例配置：

```bash
# 先将镜像 tag 为 compose 文件中引用的名称，或修改 compose 中的 image
docker tag certimate:local certimate/certimate:latest

cd docker
docker compose up -d
```

`docker/docker-compose.yml` 默认将数据目录挂载到 `./data`，端口映射为 `8090:8090`。

### 3.3 默认账号

首次启动后，可使用以下账号登录（登录后建议立即修改密码）：

| 字段 | 值 |
|------|-----|
| 账号 | `admin@certimate.fun` |
| 密码 | `1234567890` |

本 fork 额外支持在登录页点击「立即注册」创建新账号。

---

## 4. 多架构构建（可选）

如需同时构建 `amd64` / `arm64` 镜像（例如在 Apple Silicon 上构建并推送到 x86 服务器），可使用 `docker buildx`：

```bash
# 创建并使用 buildx 构建器
docker buildx create --name certimate-builder --use

# 先构建前端
cd ui && npm ci && npm run build && cd ..

# 多架构构建并推送（需替换为你的镜像仓库地址）
docker buildx build \
  -f Dockerfile_gh \
  --platform linux/amd64,linux/arm64 \
  -t your-registry/certimate:latest \
  --push \
  .
```

仅本地加载（不推送）时，将 `--push` 改为 `--load`，且一次只能指定单一平台，例如：

```bash
docker buildx build -f Dockerfile_gh --platform linux/amd64 -t certimate:local --load .
```

---

## 5. 常用参数说明

| 参数 | 默认值 | 说明 |
|------|--------|------|
| 监听地址 | `0.0.0.0:8090` | 容器内固定，通过 `-p 8090:8090` 映射到宿主机 |
| 数据目录 | `/app/pb_data` | 建议挂载到宿主机目录，避免容器删除后数据丢失 |
| 时区 | 宿主机时区 | 通过挂载 `/etc/localtime`、`/etc/timezone` 同步 |

如需自定义启动参数，可覆盖 `ENTRYPOINT`，例如：

```bash
docker run -d \
  --name certimate \
  -p 8090:8090 \
  -v $(pwd)/data:/app/pb_data \
  certimate:local \
  ./certimate serve --http 0.0.0.0:8090
```

---

## 6. 验证镜像

```bash
# 查看镜像
docker images certimate:local

# 查看容器日志
docker logs -f certimate

# 进入容器检查版本
docker exec certimate ./certimate version
```

---

## 7. 常见问题

### Q1：`replacement directory ... does not exist`

**原因**：未初始化 git submodule。

**解决**：

```bash
git submodule update --init --recursive
```

### Q2：`npm ci` 报 `EBADDEVENGINES`

**原因**：npm 版本低于 11.10.0。

**解决**：升级 Node.js / npm，或使用 nvm：

```bash
nvm install 24
nvm use 24
node -v   # 应 >= 24
npm -v    # 应 >= 11.10.0
```

### Q3：前端构建报 `ui/embed.go: pattern all:dist: no matching files found`

**原因**：Go 编译时找不到 `ui/dist`。

**解决**：先执行 `cd ui && npm ci && npm run build`。

### Q4：容器启动后无法访问页面

排查步骤：

1. 确认端口映射：`-p 8090:8090`
2. 查看日志：`docker logs certimate`
3. 确认防火墙/安全组已放行 8090 端口

### Q5：数据丢失

请确保已挂载数据卷：

```bash
-v /your/path/data:/app/pb_data
```

---

## 8. 文件说明

| 文件 | 用途 |
|------|------|
| `Dockerfile` | 多阶段全量构建（容器内编译 UI + Go） |
| `Dockerfile_gh` | CI 用精简构建（需预先存在 `ui/dist`） |
| `.dockerignore` | 排除 `.git`、`node_modules`、`pb_data` 等无关文件 |
| `docker/docker-compose.yml` | 本地/生产快速部署示例 |

---

## 9. 快速命令速查

```bash
# 完整流程（推荐）
git clone --recurse-submodules https://github.com/aa24615/certimate.git
cd certimate
cd ui && npm ci && npm run build && cd ..
docker build -f Dockerfile_gh -t certimate:local .
docker run -d --name certimate -p 8090:8090 -v $(pwd)/data:/app/pb_data certimate:local
```

构建完成后，打开 http://127.0.0.1:8090 即可使用。
