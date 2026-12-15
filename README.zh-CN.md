# cURL 过滤器

简体中文 | [English](README.md)

一个在浏览器里运行的 cURL 命令清洗工具。把从浏览器开发者工具复制出来的命令粘进去，按可配置的规则删掉浏览器噪音，再复制出一条干净的命令，直接粘进 Postman、Apifox、Insomnia 或 Coze 插件配置。

**在线演示：** [https://jsrei.github.io/curl-filter/](https://jsrei.github.io/curl-filter/)

## 为什么需要它

Chrome 的「Copy as cURL」带出来的东西远不止这次请求本身：

- 浏览器身份头：`User-Agent`、`Accept-Language`、`sec-ch-ua`、`sec-fetch-*`
- 出了浏览器就无意义的缓存头：`If-None-Match`、`If-Modified-Since`、`Cache-Control`
- 不该粘进共享工具的 Cookie 和令牌
- 跟踪或防缓存留下的查询参数

手工删得慢，还容易删错——最常见的失误是把 `Authorization` 一起删掉。这个工具把「留哪些」变成一组可编辑的规则：粘贴、过滤、复制。

## 使用场景

- **接口测试** —— 导入 Postman、Apifox、Insomnia 前先清理
- **Coze 插件开发** —— 为插件配置准备干净的请求
- **文档编写** —— 为 API 文档生成可读的 cURL 示例
- **分享** —— 粘到聊天或 issue 之前去掉 Cookie 和令牌
- **脚本与 CI** —— 让团队里的 cURL 命令保持一致

## 功能

- **可配置规则** —— 每条规则由目标、动作、匹配方式、优先级组成
- **四类目标** —— 请求头、URL 查询参数、表单数据、JSON 请求体字段
- **五种匹配方式** —— 精确、包含、前缀、后缀、正则
- **实时预览** —— 并排对比原始与过滤后的请求头、参数、请求体
- **自动过滤** —— 停止输入 800 毫秒后自动执行
- **规则模板** —— 内置五个模板：仅保留认证信息、清理调试信息、API 测试、最小化请求、完整保留
- **历史记录** —— 每次手动过滤都会保存，支持收藏、标签、搜索和统计
- **导出 / 导入** —— 以 JSON 在浏览器或机器之间搬运规则
- **规则编辑器与校验** —— 保存前给出错误和警告
- **中英双语界面** —— 页头可切换
- **响应式布局** —— 桌面和手机都能用
- **数据全在本地** —— 没有后端、没有账号，不会把你的数据发到任何地方

## 使用方式

### 快速开始

1. 打开[在线演示](https://jsrei.github.io/curl-filter/)，或本地运行。
2. 点「规则管理」（`Ctrl+M`），再点「应用模板」，选一个模板。
3. 把从 DevTools 复制的 cURL 命令粘进输入框。
4. 按 `Ctrl+Enter`，或点「应用过滤规则」。
5. 复制结果。

至少启用一条规则之前，过滤按钮是禁用的。这是有意设计：没有规则就没有可过滤的东西。想先看看效果，可以点「使用示例」加载一条样例命令。

### 键盘快捷键

| 快捷键 | 动作 |
| --- | --- |
| `Ctrl+Enter` | 应用过滤规则 |
| `Ctrl+K` | 清空输入和输出 |
| `Ctrl+M` | 打开规则管理 |

### 规则模型

一条规则是一个四元组：

| 字段 | 取值 | 含义 |
| --- | --- | --- |
| `target` | `headers`、`query_params`、`form_data`、`json_body` | 规则作用于请求的哪一部分 |
| `action` | `delete` | 删掉匹配的项 |
| | `delete_all` | 清空整个目标，忽略匹配值 |
| | `keep` | 保留匹配的项（见下方说明） |
| | `keep_all` | 整个目标原样不动 |
| `matchMode` | `exact`、`contains`、`starts_with`、`ends_with`、`regex` | 匹配值与字段名的比较方式 |
| `priority` | 0–100 | 数字越大越先执行，只在同一目标内比较 |

写规则前值得知道的三点：

- **请求头名在解析时已转成小写**，所以 `exact` 规则要写小写（`content-type`，不是 `Content-Type`）。
- **`exact` 区分大小写**，其余匹配方式不区分。
- **单独的 `keep` 不删除任何东西**，它只是把匹配项写回结果。想「只留几个头」，必须先用 `delete_all` 清空该目标，再用若干条 `keep` 把要保留的加回来。五个内置模板都是这个搭法。

每个目标只有一条 `delete_all` / `keep_all` 会生效：引擎先执行该目标下优先级最高的那条全局规则，其余全局规则被忽略，然后才运行 `delete` / `keep` 规则。

### 示例

从 DevTools 复制出来：

```bash
curl 'https://api.example.com/users?page=1' \
  -H 'accept: application/json' \
  -H 'accept-language: en-US,en;q=0.9' \
  -H 'cache-control: no-cache' \
  -H 'sec-ch-ua: "Chrome";v="120"' \
  -H 'sec-fetch-dest: empty' \
  -H 'user-agent: Mozilla/5.0 ...'
```

应用「清理调试信息」模板后：

```bash
curl 'https://api.example.com/users?page=1' \
  -H 'accept: application/json' \
  -H 'cache-control: no-cache'
```

## 本地开发

前置要求：Node.js 18 或更高（推荐 20），以及 npm。

```bash
git clone https://github.com/JSREI/curl-filter.git
cd curl-filter

# 用 --ignore-scripts：prepare 钩子会跑 type-check、lint 和测试，
# 跳过它，安装就只是安装依赖
npm install --ignore-scripts

npm run dev
```

访问 **http://localhost:25521/curl-filter/**。两部分都不能省：

- `package.json` 里传了 `--port 25521`，会覆盖 `vite.config.ts` 里的 `25519`。
- `vite.config.ts` 设了 `base: '/curl-filter/'`，以便在 GitHub Pages 的子路径下工作。本地访问同样需要这个前缀。

`./start.sh` 是 `npm run dev` 的包装脚本，会释放端口并把日志写到 `server.log`。

### 脚本

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | Vite 开发服务器，热更新，端口 25521 |
| `npm run build` | 类型检查后构建到 `dist/` |
| `npm run preview` | 本地预览生产构建 |
| `npm run type-check` | 按项目引用执行 `tsc -b` |
| `npm run lint` | 对源码和测试执行 ESLint |
| `npm run test:run` | Vitest 单次运行，52 个单元测试 |
| `npm run test` | Vitest 监听模式 |
| `npm run test:coverage` | Vitest 带覆盖率 |

Playwright 端到端测试在 `tests/e2e` 下，通过 `tests/playwright.config.ts` 运行；它们已排除在 Vitest 之外，Vitest 只收集 `src/**/*.test.{ts,tsx}`。

### 部署

GitHub Pages，每次推送到 `main` 由 `.github/workflows/deploy.yml` 自动部署：

1. `npm ci --ignore-scripts`
2. `npm run type-check`
3. `npm run lint`
4. `npm run test:run`
5. `npm run build`
6. 上传 `dist/` 并部署

由于 `base` 是 `/curl-filter/`，构建产物只在形如该路径的位置正确。若你 fork 到别的仓库名，记得改 `vite.config.ts` 里的 `base`。

## 架构

```
src/
├── components/
│   ├── CurlFilter.tsx          # 主界面：状态、防抖、快捷键、输出重建
│   ├── HistoryManager/         # 历史列表、搜索、收藏、标签、统计
│   └── RuleManager/            # 规则 CRUD、编辑器、列表、模板、效果预览
├── utils/
│   ├── curlParser.ts           # cURL 文本 → ParsedCurl
│   ├── filterEngine.ts         # 规则作用于 FilterContext → FilterResult
│   ├── ruleValidation.ts       # 字段校验与时间戳
│   ├── ruleStorage.ts          # IndexedDB 存储门面
│   ├── ruleTemplates.ts        # 五个内置模板
│   ├── indexedDBStorage.ts     # CurlFilterDB：配置、规则、历史、备份
│   └── storageMigration.ts     # 旧版 localStorage → IndexedDB 迁移
├── types/filterRules.ts        # 规则、上下文、结果、历史类型
├── i18n/                       # 中英文字案
└── test/setup.ts               # Vitest 初始化
```

一次过滤的数据流：

1. `parseCurl(text)` 产出结构化的 `ParsedCurl`（URL、方法、请求头、查询参数、表单数据、JSON 请求体）。
2. `FilterEngine.applyFilters(context)` 按目标分组、按优先级排序，应用启用的规则，返回带 `appliedRules` 和 `warnings` 的 `FilterResult`。
3. 主组件用过滤结果重建 cURL 字符串，并写入一条历史记录。

规则和历史都存在浏览器 IndexedDB（`CurlFilterDB`，四个 object store）里，不会发往任何服务器。

## 已知限制

- 解析器识别 `-X` / `--request`、`-H` / `--header`、`-d` / `--data` / `--data-raw` 以及裸 URL。`-b`、`-F`、`--compressed` 等其他参数不被处理，重建命令时会丢失。
- 过滤只作用于 JSON 请求体的顶层字段，不会递归遍历嵌套对象。
- 数据按浏览器隔离。清除站点数据会同时清掉规则和历史；换设备请用导出/导入。
- 生产包是约 666 kB 的单个 chunk，暂未做代码分割。

## 贡献

欢迎提交 issue 和 pull request。开 PR 前请先跑 `npm run type-check`、`npm run lint`、`npm run test:run`；部署工作流跑的是同样三项检查。

## 许可证

Apache License 2.0，详见 [LICENSE](LICENSE)。

## 致谢

使用 React 19、TypeScript、Vite 和 Material UI 构建，国际化使用 i18next，部署在 GitHub Pages。
