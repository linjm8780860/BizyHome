# BizyHome 国际化开发迭代文档

**目标：** 为 BizyHome 接入稳定的中英文国际化能力，避免水合错误、首屏闪烁、白屏和缓存污染。

**推荐架构：** 使用 `next-intl`，并采用显式语言前缀路由。用户可访问的页面使用 `/zh/...` 和 `/en/...`，middleware 再根据 PC/WAP 设备类型内部 rewrite 到现有页面树。用户主动选择的语言用 `NEXT_LOCALE` cookie 记住。

**核心原则：** IP/地域判断只用于第一次默认语言。用户主动选择语言后，用户选择永远优先。

## 一、范围

### 本期包含

- 增加 `/zh` 和 `/en` 两套语言前缀路由。
- 保留现有 PC/WAP 设备判断和内部 rewrite 行为。
- 使用 `NEXT_LOCALE` 记住用户语言选择。
- 首次访问无语言前缀页面时，根据 ALB 透传的真实 IP 做国内/海外默认语言判断。
- 将当前语言同步给前端文案和后端 API `lang` header。
- 优先迁移公共框架：`home`、`header`、`sidebar`、`footer`、登录弹窗、常用 toast/error 文案。
- 支持后续按页面逐步迁移文案。

### 本期不包含

- 一次性完成全站所有页面和所有接口内容翻译。
- 按域名区分语言。
- 重构现有 PC/WAP 布局架构。
- 将 API routes 移到语言目录下。
- 首屏渲染期间用 `localStorage` 或 `navigator.language` 在客户端决定语言。

## 二、目标行为

### 首次访问

用户访问无语言前缀页面：

```txt
/home
/community/app
/
```

系统应重定向到标准语言路由：

```txt
/zh/home
/en/home
/zh/community/app
/en/community/app
```

语言判断优先级：

```txt
URL 语言前缀 > NEXT_LOCALE cookie > IP/地域 > Accept-Language > zh
```

默认映射建议：

```txt
CN -> zh
非 CN -> en
未知 -> zh
```

### 用户选择语言

用户切换语言时：

```txt
中文 -> 设置 NEXT_LOCALE=zh -> 跳转到 /zh/current-path
英文 -> 设置 NEXT_LOCALE=en -> 跳转到 /en/current-path
```

cookie 建议：

```txt
Path=/
Max-Age=31536000
SameSite=Lax
生产 HTTPS 下加 Secure
```

### PC/WAP 路由

地址栏保持标准语言路由：

```txt
/zh/home
/en/home
```

middleware 内部 rewrite：

```txt
/zh/home -> /zh/pc/home 或 /zh/wap/home
/en/home -> /en/pc/home 或 /en/wap/home
```

如果用户直接打开内部路由，应重定向回标准路由：

```txt
/zh/pc/home -> /zh/home
/en/wap/home -> /en/home
```

## 三、开发里程碑

## 里程碑 1：国际化基础设施

**目标：** 接入语言路由，并验证 `/zh/home` 和 `/en/home` 不出现水合错误。

### 任务

1. 安装 `next-intl`。

```bash
npm install next-intl
```

2. 新增国际化配置文件。

创建：

```txt
src/i18n/routing.ts
src/i18n/request.ts
src/i18n/navigation.ts
messages/zh.json
messages/en.json
```

初始语言：

```txt
zh
en
```

默认语言：

```txt
zh
```

3. 在 `next.config.ts` 组合 `next-intl/plugin`。

当前项目已经使用 `next-pwa` 包装配置，需要谨慎组合：

```ts
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');
export default withNextIntl(pwaConfig(nextConfig));
```

4. 将 UI 路由迁移到 `[locale]` 目录下。

目标结构：

```txt
src/app/[locale]/layout.tsx
src/app/[locale]/page.tsx
src/app/[locale]/pc/...
src/app/[locale]/wap/...
```

不要移动：

```txt
src/app/api/...
src/app/robots.ts
```

5. 改造语言布局。

`src/app/[locale]/layout.tsx` 需要：

- 校验 locale 是否合法。
- 调用 `setRequestLocale(locale)`。
- 在服务端加载 messages。
- 输出 `<html lang={locale}>`。
- 用 `NextIntlClientProvider` 包裹 children。
- 保留当前 root layout 里的初始化组件和 provider。

需要保留的现有逻辑：

```txt
TourProvider
ServiceWorkerRegister
AliyunCaptchaInit
NavigationCleanup
AliyunRumInit
PCToaster
BaiduAnalytics
auth_token -> apiClient.setApiKey(...)
```

6. 根路由保留最小跳转逻辑。

`/` 应由 middleware 或页面逻辑跳转到合适的语言路由。

### 完成标准

- `/zh/home` 可正常渲染。
- `/en/home` 可正常渲染。
- 中文页面输出 `<html lang="zh">`。
- 英文页面输出 `<html lang="en">`。
- 浏览器控制台没有 `Hydration failed`。
- `npm run build` 通过。

## 里程碑 2：middleware 与语言判断

**目标：** 将 `next-intl` 语言路由与 BizyHome 现有 middleware 逻辑合并。

### 涉及文件

修改：

```txt
src/middleware.ts
src/lib/routeMaps.ts
```

必要时新增：

```txt
src/i18n/locale-detection.ts
```

### middleware 执行顺序

建议顺序：

1. 排除 Next 内部资源和静态资源。
2. 处理 API proxy。
3. 处理 Comfy API proxy。
4. 处理维护模式。
5. 处理语言标准化和重定向。
6. 处理 PC/WAP 内部 rewrite。

### API 与 Comfy API

保留现有代理逻辑，但把写死的语言：

```txt
lang: zh
```

改为根据 locale 生成。

API 请求 locale 来源建议：

```txt
NEXT_LOCALE cookie > referer 中的 URL locale > Accept-Language > zh
```

### 地域判断

ALB 需要透传真实客户端 IP。应用内读取顺序：

```txt
x-forwarded-for 第一个 IP
x-real-ip
运行时可用的 request.ip
```

第一版可以先封装一个轻量 helper。不要直接把大型 GeoIP 数据库塞进 Edge middleware，如果 `geoip-lite` 带来运行时或包体问题，应改成 Node runtime route handler 或服务端 helper。

如果以后 ALB 前增加 CDN/ESA/WAF，并注入可信地域 header：

```txt
X-User-Country: CN
```

则优先使用该 header。

### 标准路由规则

无语言前缀页面重定向：

```txt
/home -> /zh/home 或 /en/home
/community/app -> /zh/community/app 或 /en/community/app
```

旧内部页面重定向：

```txt
/pc/home -> /zh/home
/wap/home -> /zh/home
/zh/pc/home -> /zh/home
/en/wap/home -> /en/home
```

标准语言路由内部 rewrite：

```txt
/zh/home -> /zh/pc/home 或 /zh/wap/home
/en/community/app -> /en/pc/community/app 或 /en/wap/community/app
```

### 完成标准

- 无语言前缀公开 URL 会重定向到带语言前缀的 URL。
- 直接访问 `/pc/...` 和 `/wap/...` 公开 URL 会回到标准语言 URL。
- PC/WAP 仍然根据 UA 渲染正确版本。
- PC-only 路由行为不变。
- 维护模式行为不变。
- API proxy 正常。
- Comfy API proxy 正常。

## 里程碑 3：公共 UI 翻译

**目标：** 先完成全局框架翻译，避免 shell 区域出现中英文混杂。

### 优先迁移组件

```txt
src/app/[locale]/pc/home/page.tsx
src/app/[locale]/wap/home/page.tsx
src/components/pc/models/homeHead.tsx
src/components/pc/models/Sidebar.tsx
src/components/pc/models/homeFoot.tsx
src/components/wap/homeHead.tsx
src/components/wap/homeFoot.tsx
src/components/pc/models/homeLogin/*
src/components/error/*
src/app/[locale]/not-found.tsx
```

### 规则

- Server Component 可以使用 `useTranslations`。
- Client Component 通过 `NextIntlClientProvider` 使用 `useTranslations`。
- 不要在 render 阶段读取 `localStorage`、`navigator.language` 或 `window` 来决定文案。
- 不要让 Client Component 为首屏文案异步加载字典。
- message key 要稳定，并按业务域分组。

推荐 namespace：

```txt
Common
Nav
Home
Auth
Errors
Community
User
Billing
Workbench
```

### 完成标准

- `/zh/home` 公共框架为中文。
- `/en/home` 公共框架为英文。
- PC 和 WAP header 或用户菜单中有语言切换入口。
- 切换语言后保留当前标准路径。
- 首屏没有明显语言闪烁。

## 里程碑 4：导航迁移

**目标：** 内部跳转时保持当前语言。

### 逐步替换

将：

```ts
import Link from 'next/link';
import { useRouter, usePathname, redirect } from 'next/navigation';
```

替换为：

```ts
import { Link, useRouter, usePathname, redirect } from '@/i18n/navigation';
```

### 高优先级文件

```txt
src/components/pc/models/homeHead.tsx
src/components/pc/models/Sidebar.tsx
src/components/wap/homeHead.tsx
src/app/[locale]/pc/home/*
src/app/[locale]/wap/home/*
src/app/[locale]/pc/community/*
src/app/[locale]/wap/community/*
```

### 路径匹配

当前白名单逻辑如果直接判断：

```txt
/community/app
/workbench
/user
```

国际化后需要先去掉 locale 再比较。PC layout 的 header/sidebar 显隐逻辑尤其需要注意。

### 完成标准

- 从 `/en/home` 点击内部链接后仍在 `/en/...`。
- 从 `/zh/home` 点击内部链接后仍在 `/zh/...`。
- Sidebar active 状态正确。
- Header/sidebar 显隐规则正确。
- 语言切换和普通跳转都能保留 query 参数。

## 里程碑 5：API 语言同步

**目标：** UI 语言和后端返回语言保持一致。

### 涉及文件

修改：

```txt
src/middleware.ts
src/lib/apiClient.ts
src/utils/clientFetch.ts
```

### 要求

- 移除写死的 `lang: 'zh'`。
- 增加统一的 locale 到 backend lang 映射。
- 浏览器端请求可通过 header 或 `NEXT_LOCALE` cookie 让 middleware 识别语言。
- 服务端 `apiClient` 不要用模块级可变 locale 状态，避免并发请求串语言。

### 风险说明

当前 `apiClient` 是模块级 singleton，并且已经保存 auth 信息。不要再加入模块级可变 locale，否则并发请求可能出现 A 用户中文、B 用户英文互相污染。locale 应按请求传入 header。

### 完成标准

- 英文 UI 请求后端时 `lang: en`。
- 中文 UI 请求后端时 `lang: zh`。
- 未登录白名单 API 正常。
- 登录态 API 正常解密和转发 token。
- 401 登录弹窗行为不变。

## 里程碑 6：业务页面逐步迁移

**目标：** 不阻塞基础国际化上线，按模块逐步迁移业务页面文案。

### 建议顺序

1. 社区列表和详情。
2. 用户中心。
3. 充值、订单、账单、发票。
4. 发布流程。
5. 创作详情和个人空间。
6. Model Zoo。
7. Workbench 和 Playground。

### 单页迁移检查项

- 静态 UI 文案移到 messages。
- toast 和 dialog 文案移到 messages。
- 表单校验文案移到 messages。
- 日期、数字、货币格式显式传 locale。
- 内部链接保留 locale。
- empty/loading/error 状态翻译完成。
- 如果后端内容支持本地化，确认 API 语言正确。

## 里程碑 7：缓存、PWA 与部署

**目标：** 避免生产环境语言缓存污染和白屏。

### 要求

- 不允许同一个 HTML URL 返回不同语言。
- `/zh/...` 和 `/en/...` 必须是不同缓存 key。
- 确认 ALB 透传 `X-Forwarded-For`。
- 如果未来接入 CDN/ESA/WAF，优先让上游传可信国家 header，例如 `X-User-Country`。
- 确认 service worker 不缓存旧的本地化 app shell HTML。
- 用干净浏览器和已有 service worker 的浏览器分别测试。

### 完成标准

- 生产环境可直接刷新 `/zh/home` 和 `/en/home`。
- 已安装过 PWA/service worker 的用户升级后不白屏。
- 两种语言的静态 chunk 都能正确加载。
- 上线前有明确回滚方案。

## 里程碑 8：多语言 SEO

**目标：** 避免搜索引擎把中英文页面误判为重复内容，同时保留已有详情页 sitemap。

### 要求

- `/zh/...` 和 `/en/...` 分别输出 self-canonical。
- 公开页面输出 `zh-CN`、`en` 和 `x-default` hreflang。
- 登录、用户中心、工作台、记录、搜索等私有或工具页面输出 `noindex`。
- `/robots.txt` 屏蔽无语言、`/zh`、`/en` 下的私有和内部路由。
- 保留已有静态 sitemap 分片中的模型和社区详情页。
- 新增 `/sitemap-localized.xml`，提交中英文公开基础页面。
- 根 `/sitemap.xml` 同时引用已有 sitemap 分片和 `/sitemap-localized.xml`。

### 完成标准

- `/zh/home` canonical 为 `https://bizyair.cn/zh/home`。
- `/en/home` canonical 为 `https://bizyair.cn/en/home`。
- 两个首页都输出互相指向的 hreflang。
- `/zh/user` 输出 `noindex, nofollow`。
- `/sitemap.xml` 和 `/sitemap-localized.xml` 可访问。

## 四、风险清单

| 风险                      | 影响              | 规避方式                                                                   |
| ------------------------- | ----------------- | -------------------------------------------------------------------------- |
| middleware rewrite 死循环 | 页面打不开        | 对 `/zh/pc/*`、`/en/wap/*`、`/pc/*`、`/wap/*` 加重定向测试。               |
| 导航丢失 locale           | 页面中英文混杂    | 内部导航逐步切到 `@/i18n/navigation`。                                     |
| 同 URL 返回多语言         | 缓存污染          | 一律重定向到 `/zh` 或 `/en`，不要在 `/home` 直接返回语言变体。             |
| 水合错误                  | 控制台报错或白屏  | 服务端确定 locale，通过 provider 传 messages，禁止客户端首屏临时判断语言。 |
| API 仍返回中文            | UI 和数据语言混杂 | 替换 middleware 和 API client 中写死的 `lang: zh`。                        |
| 模块级 locale 污染        | 并发请求语言串线  | 不把 locale 存在 singleton 可变状态中，按请求传递。                        |
| GeoIP 不准                | 首次默认语言错误  | IP 只决定默认值，用户选择通过 cookie 永久优先。                            |
| service worker 旧缓存     | 部署后白屏        | 验证 PWA 更新路径，不让同 URL 缓存不同语言 HTML。                          |

## 五、推荐上线节奏

### Release 1：基础设施 MVP

- `/zh` 和 `/en` 路由。
- middleware 语言重定向和 PC/WAP rewrite。
- `NEXT_LOCALE` 记忆用户选择。
- API `lang` header 映射。
- 首页、header、sidebar、footer、登录 shell。

### Release 2：社区与公开页面

- 社区列表和详情。
- 搜索。
- 公开创作详情。
- 404 和错误页。

### Release 3：登录后用户流程

- 用户中心。
- 充值、订单、账单。
- 发票。
- 发布流程。

### Release 4：重型工具页面

- Model Zoo。
- Workbench。
- Playground。
- Comfy UI 集成检查。
