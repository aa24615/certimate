# Certimate UI v2 使用指南

`ui2` 是基于 **Ant Design of React** 重构的全新前端界面，放置于 `ui2/` 目录。后端 API 与 `ui/` 完全兼容，无需任何接口改动。

## 特性

- 全新蓝色主题设计，区别于原版橙色风格
- 顶部导航栏 + 侧边菜单的现代化布局
- 分屏式登录页面
- 复用原有 `repository/`、`api/` 数据层，接口零改动
- 通过 Go build tag `ui2` 切换嵌入

## 开发

```bash
# 安装依赖
cd ui2 && npm ci

# 开发模式（代理到后端 8090）
npm run dev

# 生产构建
npm run build
```

## 启动带 UI2 的后端

```bash
# 方式一：Makefile
make local.run.ui2

# 方式二：手动
cd ui2 && npm ci && npm run build && cd ..
go build -tags ui2 -o certimate .
./certimate serve --http 0.0.0.0:8090
```

## Docker 构建 UI2

```bash
cd ui2 && npm ci && npm run build && cd ..
docker build -f Dockerfile_gh --build-arg GO_TAGS=ui2 -t certimate:ui2 .
```

## 目录结构

```
ui2/
├── src/
│   ├── pages/          # 全新布局的页面组件
│   ├── repository/     # 与 ui 相同的数据访问层（接口不变）
│   ├── api/            # 与 ui 相同的 REST API 封装
│   ├── components/     # 业务组件（工作流设计器等）
│   └── App.tsx         # 全新主题配置
├── embed.go            # Go 嵌入 dist
└── package.json
```

## 与 ui 的区别

| 项目 | ui (原版) | ui2 (新版) |
|------|-----------|------------|
| 主色调 | 橙色 #ea580c | 蓝色 #1677ff |
| 布局 | 纯侧边栏 | 顶栏 + 侧边栏 |
| 登录页 | 居中卡片 | 左右分屏 |
| 主题标识 | - | UI v2 徽章 |
| 后端接口 | 不变 | 不变 |
