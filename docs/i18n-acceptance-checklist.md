# BizyHome 国际化验收文档

**目的：** 验证国际化上线后，路由、语言选择、PC/WAP 渲染、API 语言转发、水合、PWA 缓存和生产部署都符合预期。

**本阶段支持语言：**

```txt
zh
en
```

**标准 URL 格式：**

```txt
/zh/...
/en/...
```

## 一、验收总原则

只有以下关键项全部通过，才允许发布：

- 直接刷新页面不白屏。
- 浏览器控制台没有 hydration mismatch。
- 用户选择语言后可以记住。
- PC/WAP 设备路由仍然正确。
- API 请求使用当前选择的语言。
- `/zh` 和 `/en` 是不同标准路由。
- 旧的无语言前缀 URL 能安全重定向。

## 二、验收环境

至少在以下环境测试：

```txt
本地 dev
本地 production build
阿里云 ALB 后的 UAT 环境
HTTPS 生产等价环境
```

最低命令：

```bash
npm run build
npm run dev
```

如需本地验证 production build：

```bash
npm run build
npm run start
```

## 三、浏览器矩阵

至少测试：

```txt
Chrome 桌面端
Safari 桌面端，如可用
Chrome 移动端模拟
iOS Safari 真机，如可用
Android Chrome 真机，如可用
```

同时覆盖：

```txt
干净浏览器 profile
已有 cookie 和 service worker 的浏览器 profile
```

## 四、路由验收

### 标准语言路由

| 场景                     | 预期                              |
| ------------------------ | --------------------------------- |
| 打开 `/zh/home`          | 中文页面正常渲染。                |
| 打开 `/en/home`          | 英文页面正常渲染。                |
| 刷新 `/zh/home`          | 仍停留在 `/zh/home`，不白屏。     |
| 刷新 `/en/home`          | 仍停留在 `/en/home`，不白屏。     |
| 打开 `/zh/community/app` | 中文路由渲染正确 PC 或 WAP 视图。 |
| 打开 `/en/community/app` | 英文路由渲染正确 PC 或 WAP 视图。 |

### 无语言前缀路由

| 场景                                  | 预期                  |
| ------------------------------------- | --------------------- |
| 无 cookie，CN 用户打开 `/home`        | 重定向到 `/zh/home`。 |
| 无 cookie，非 CN 用户打开 `/home`     | 重定向到 `/en/home`。 |
| `NEXT_LOCALE=zh`，打开 `/home`        | 重定向到 `/zh/home`。 |
| `NEXT_LOCALE=en`，打开 `/home`        | 重定向到 `/en/home`。 |
| 无法识别国家且无 cookie，打开 `/home` | 回退到 `/zh/home`。   |

### 内部路由标准化

| 场景                | 预期                                     |
| ------------------- | ---------------------------------------- |
| 打开 `/pc/home`     | 重定向到 `/zh/home` 或 cookie 指定语言。 |
| 打开 `/wap/home`    | 重定向到 `/zh/home` 或 cookie 指定语言。 |
| 打开 `/zh/pc/home`  | 重定向到 `/zh/home`。                    |
| 打开 `/en/pc/home`  | 重定向到 `/en/home`。                    |
| 打开 `/zh/wap/home` | 重定向到 `/zh/home`。                    |
| 打开 `/en/wap/home` | 重定向到 `/en/home`。                    |

### Query 参数保留

| 场景                                  | 预期                             |
| ------------------------------------- | -------------------------------- |
| 打开 `/home?openLogin=true`           | 重定向后保留 `?openLogin=true`。 |
| 打开 `/search?keyword=test`           | 重定向后保留 `?keyword=test`。   |
| 在 `/zh/search?keyword=test` 切换英文 | 落到 `/en/search?keyword=test`。 |

## 五、语言选择验收

### Cookie 记忆

| 步骤                         | 预期                                            |
| ---------------------------- | ----------------------------------------------- |
| 打开 `/zh/home`              | 在显式选择或访问策略下，`NEXT_LOCALE` 为 `zh`。 |
| 点击 English                 | 跳转到 `/en/home`，cookie 变为 `en`。           |
| 关闭浏览器后重新打开 `/home` | 自动重定向到 `/en/home`。                       |
| 点击中文                     | 跳转到 `/zh/home`，cookie 变为 `zh`。           |
| 再次打开 `/home`             | 自动重定向到 `/zh/home`。                       |

### 优先级

| 场景                              | 预期                                       |
| --------------------------------- | ------------------------------------------ |
| `NEXT_LOCALE=en`，打开 `/zh/home` | 显示中文，因为 URL 优先。                  |
| `NEXT_LOCALE=zh`，打开 `/en/home` | 显示英文，因为 URL 优先。                  |
| 无 URL locale，但有 cookie        | cookie 优先于 IP 国家。                    |
| 无 URL locale，也无 cookie        | IP 国家或 `Accept-Language` 决定默认语言。 |

## 六、PC/WAP 验收

### 桌面端

| 场景                                 | 预期                 |
| ------------------------------------ | -------------------- |
| 桌面 UA 打开 `/zh/home`              | 内部渲染 PC layout。 |
| 桌面 UA 打开 `/en/home`              | 内部渲染 PC layout。 |
| header 在原本该出现的页面出现        | 通过。               |
| sidebar 在原本该出现的页面出现       | 通过。               |
| `/zh/...` 下 sidebar active 状态正确 | 通过。               |
| `/en/...` 下 sidebar active 状态正确 | 通过。               |

### 移动端

| 场景                    | 预期                              |
| ----------------------- | --------------------------------- |
| 移动 UA 打开 `/zh/home` | 内部渲染 WAP layout。             |
| 移动 UA 打开 `/en/home` | 内部渲染 WAP layout。             |
| 移动端打开 PC-only 页面 | 保留现有 PC-only 移动端提示行为。 |
| WAP 登录流程            | 正常。                            |
| WAP 用户页跳转          | 正常。                            |

## 七、UI 翻译验收

### 公共 UI

| 区域             | 中文预期 | 英文预期 |
| ---------------- | -------- | -------- |
| 首页主标题和说明 | 中文     | 英文     |
| Header 导航      | 中文     | 英文     |
| Sidebar 菜单     | 中文     | 英文     |
| Footer           | 中文     | 英文     |
| 登录弹窗         | 中文     | 英文     |
| 常用按钮         | 中文     | 英文     |
| 空状态           | 中文     | 英文     |
| 错误页           | 中文     | 英文     |
| 404 页面         | 中文     | 英文     |

### 不允许出现的混合语言

以下情况视为不通过：

- `/en/home` 主体是英文，但 header/sidebar 仍是中文。
- `/zh/home` 主体是中文，但公共导航变成英文。
- 首屏先显示一种语言，hydration 后明显切成另一种语言。

## 八、API 语言验收

分别在 `/zh/home` 和 `/en/home` 下检查 Network 请求。

### API Proxy

| 场景                       | 预期                            |
| -------------------------- | ------------------------------- |
| `/zh/home` 调用 `/api/...` | 上游请求 header 中 `lang: zh`。 |
| `/en/home` 调用 `/api/...` | 上游请求 header 中 `lang: en`。 |
| `/zh/home` 发起登录态请求  | token 转发仍正常。              |
| `/en/home` 发起登录态请求  | token 转发仍正常。              |
| 未登录白名单 API           | 两种语言下都正常。              |
| 401 响应                   | 保留现有登录弹窗行为。          |

### Comfy API Proxy

| 场景                            | 预期                               |
| ------------------------------- | ---------------------------------- |
| `/zh/...` 调用 `/comfy-api/...` | 请求成功，语言 header 不破坏代理。 |
| `/en/...` 调用 `/comfy-api/...` | 请求成功，语言 header 不破坏代理。 |

## 九、水合与运行时验收

打开浏览器控制台，确认没有以下错误：

```txt
Hydration failed
Text content does not match server-rendered HTML
There was an error while hydrating
Cannot read properties of undefined
window is not defined
localStorage is not defined
```

直接刷新以下页面：

```txt
/zh/home
/en/home
/zh/community/app
/en/community/app
/zh/user
/en/user
/zh/search?keyword=test
/en/search?keyword=test
```

验收要求：

- 不白屏。
- 不出现无限重定向。
- 首屏后不会靠客户端再修正语言。
- hydration 期间布局不塌陷。

## 十、日期、数字和货币验收

对已经迁移的页面检查格式化输出：

| 场景                | 预期                                                                                   |
| ------------------- | -------------------------------------------------------------------------------------- |
| 中文页面日期格式    | 显式使用中文 locale/time zone。                                                        |
| 英文页面日期格式    | 显式使用英文 locale/time zone。                                                        |
| 相对时间            | 不产生 hydration mismatch。                                                            |
| 货币/金币/银币显示  | 单位不丢失，不中英混杂。                                                               |
| 倒计时等时间敏感 UI | 要么只在客户端 hydration 后显示，要么只对已知局部差异使用 `suppressHydrationWarning`。 |

## 十一、ALB 与 IP 判断验收

### ALB header

确认 ALB 透传真实客户端 IP：

```txt
X-Forwarded-For
```

如果未来引入可信上游国家 header，确认存在：

```txt
X-User-Country
```

### 国家默认语言

| 场景                              | 预期                  |
| --------------------------------- | --------------------- |
| CN IP、无 cookie，打开 `/home`    | 重定向到 `/zh/home`。 |
| 非 CN IP、无 cookie，打开 `/home` | 重定向到 `/en/home`。 |
| 国家查询失败                      | 回退到 `/zh/home`。   |
| 用户已有语言 cookie               | 忽略国家判断。        |

## 十二、PWA 与缓存验收

### 干净安装

| 场景                      | 预期                 |
| ------------------------- | -------------------- |
| 干净浏览器打开 `/zh/home` | 正常加载。           |
| 干净浏览器打开 `/en/home` | 正常加载。           |
| 如支持 PWA，安装后打开    | 能打开正确语言路由。 |

### 已有 service worker

| 场景                                        | 预期                      |
| ------------------------------------------- | ------------------------- |
| 有旧 service worker 的浏览器打开 `/zh/home` | 不白屏。                  |
| 有旧 service worker 的浏览器打开 `/en/home` | 不白屏。                  |
| 部署后强刷                                  | 当前版本 chunk 正常加载。 |
| 清理 service worker/cache 后重载            | 仍正常。                  |

### 缓存污染红线

以下情况视为不通过：

- `/home` 不重定向，而是有时直接返回中文 HTML，有时直接返回英文 HTML。
- `/zh/home` 从缓存拿到英文 shell。
- `/en/home` 从缓存拿到中文 shell。

## 十三、SEO 与 Metadata 验收

公开页面检查：

| 场景                            | 预期                                          |
| ------------------------------- | --------------------------------------------- |
| `/zh/home` title                | 中文 title。                                  |
| `/en/home` title                | 英文 title。                                  |
| `/zh/...` 的 `<html lang>`      | `zh`。                                        |
| `/en/...` 的 `<html lang>`      | `en`。                                        |
| `/zh/home` canonical            | 指向 `https://bizyair.cn/zh/home`。           |
| `/en/home` canonical            | 指向 `https://bizyair.cn/en/home`。           |
| 公开页 alternate hreflang       | 包含 `zh-CN`、`en` 和 `x-default`。           |
| 私有页，例如 `/zh/user`         | 输出 `noindex, nofollow`。                    |
| `/robots.txt`                   | 屏蔽无语言、`/zh`、`/en` 下的私有和内部路由。 |
| `/sitemap.xml`                  | 保留原有 sitemap 分片，并引用新增分片。       |
| `/sitemap-localized.xml`        | 提交公开基础页面的 `/zh` 和 `/en` URL。       |
| `/sitemap-localized.xml` 的 URL | 每组语言 URL 包含互相指向的 hreflang。        |

## 十四、回归验收

### 公开流程

两种语言都至少验证：

```txt
home
community app list
community model list
community workflow list
community MCP list
search
公开 creation detail，如适用
login dialog
auth success/failed pages
privacy policy
user agreement
```

### 登录后流程

如果本次发布范围包含，需验证：

```txt
user center
top-up
orders
bills
API key
instances
publish model/workflow/MCP
creation
workbench
playground
comfy-ui
invoice
```

## 十五、发布门禁

### 必须通过

- `npm run build`
- 已验收页面无 hydration error。
- 直接刷新语言页面不白屏。
- 语言切换可用且可记忆。
- PC/WAP rewrite 正常。
- API `lang` header 与 locale 一致。
- 现有登录流程正常。
- 现有 API proxy 正常。
- middleware 无无限重定向。

### 应该通过

- 主要公开页面已翻译。
- metadata 已翻译。
- 日期和数字格式已检查。
- service worker 更新路径已验证。

### MVP 允许的已知限制

以下内容可以作为已知限制发布，但必须写进 release notes：

- 部分深层登录后页面仍有中文文案。
- 部分后端返回内容暂未翻译。
- GeoIP 默认语言可能不准，但用户选择语言后会被 cookie 记住。

## 十六、验收签字模板

```txt
Release:
环境:
验收人:
日期:

构建:
[ ] npm run build 通过

路由:
[ ] /zh 路由通过
[ ] /en 路由通过
[ ] 无语言前缀重定向通过
[ ] PC/WAP rewrite 通过

语言:
[ ] 用户选择可记忆
[ ] URL locale 优先于 cookie
[ ] 公共框架无中英混杂

运行时:
[ ] 无 hydration error
[ ] 无白屏
[ ] 无无限重定向

API:
[ ] lang=zh 已验证
[ ] lang=en 已验证
[ ] 登录态仍正常

PWA/缓存:
[ ] 干净浏览器通过
[ ] 已有 service worker 浏览器通过

结论:
[ ] 通过
[ ] 阻塞

阻塞问题:
-
```
