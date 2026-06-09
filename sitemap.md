# 任务：为 Next.js 项目集成搜索引擎自动提交功能

## 项目信息

- 框架：Next.js (App Router 或 Pages Router，请根据我的项目实际情况适配)
- 网站：https://bizyair.cn
- 网站类型：有大量动态详情页（模型库、工作流、AI应用）

## 需要实现的功能

### 1. IndexNow 集成（给 Bing / Yandex）

- 自动生成 IndexNow API Key（16-32位随机字符串）
- 创建 `public/[key].txt` 文件（确保可通过 `https://bizyair.cn/[key].txt` 访问）
- 实现 `app/api/indexnow/route.ts` 或 `pages/api/indexnow.ts` 用于提交
- 在新增/更新数据时调用

### 2. 百度 API 集成

- 实现 `app/api/baidu/route.ts`
- 使用百度普通收录 API 提交 URL

### 3. 统一通知服务

- 创建 `lib/seo-notify.ts`，封装两个搜索引擎的提交逻辑
- 提供 `notifySearchEngines(urls: string | string[])` 函数

### 4. Sitemap 自动生成

- 创建 `app/sitemap.xml/route.ts`（App Router）或 `pages/sitemap.xml.ts`（Pages Router）
- 动态生成 sitemap.xml，包含所有模型、工作流、AI应用详情页
- 支持 sitemap 索引（超过 50000 条时自动分拆）

### 5. 业务集成点

- 在数据创建/更新的 API 路由中，调用 `notifySearchEngines` 通知搜索引擎
- 配置环境变量：`BAIDU_TOKEN`、`INDEXNOW_KEY`

## 代码规范

- 使用 TypeScript
- 敏感信息通过 `process.env` 读取
- 异步通知不阻塞主流程
- 添加必要的日志输出

## 执行要求

1. 先阅读我项目的 `package.json` 和目录结构，判断是 App Router 还是 Pages Router
2. 输出实现计划，确认后再写代码
3. 代码要可测试、可运行
