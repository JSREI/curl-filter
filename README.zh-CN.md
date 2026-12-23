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
- **引导式起步** —— 首次打开时主界面直接列出模板，点一下就能开始过滤
- **一眼看清结果** —— 摘要与可展开的逐项列表，明确列出哪些请求头、参数和请求体字段被删除
- **分享链接** —— 把命令和当前规则编码进 URL 的 `#` 片段（不会发往服务器），交给另一台设备或本地 Agent
- **Agent Skill + 命令行** —— `skills/curl-filter/` 附一个零依赖 Node 脚本，离线复用网页的解析与过滤引擎，Agent 无需浏览器即可得到一致结果
- **历史记录** —— 每次手动过滤都会保存，支持收藏、标签、搜索和统计
- **导出 / 导入** —— 以 JSON 在浏览器或机器之间搬运规则
- **规则编辑器与校验** —— 保存前给出错误和警告
- **中英双语界面** —— 首次访问跟随浏览器语言，页头可切换
- **浅色 / 深色 / 跟随系统** —— 默认跟随 `prefers-color-scheme`，首帧不闪白；页头一键切换，右键菜单可固定为浅色、深色或跟随系统
- **响应式布局** —— 桌面和手机都能用；窄屏下规则表格会换成卡片，不会挤成一字一行
- **数据全在本地** —— 没有后端、没有账号，不会把你的数据发到任何地方

## 使用方式

### 页面

站点是一个由 URL hash 驱动的小型多页应用，所以每个页面在静态托管上都能直链、刷新和分享，不需要服务端重写：

| 页面 | 地址 | 用途 |
|---|---|---|
| 首页 | `#/`（裸地址也是首页） | 讲清楚这是什么工具、解决什么问题，配一段前后对比演示和一键模板 |
| 过滤器 | `#/filter` | 干活的地方：粘贴、应用规则、查看差异、复制 |
| Agent 接入 | `#/agent` | Agent Skill、分享链接这条桥梁，以及什么数据留在这台设备上 |

分享链接（`#s=…`）总是落在过滤器页并在那里导入载荷；未知的 hash 回落到首页，而不是显示白屏。

### 快速开始

1. 打开[在线演示](https://jsrei.github.io/curl-filter/)，或本地运行——打开后落在**首页**，那里说明了工具用途并列出模板。
2. 在首页选一套起步模板（或点「现在清洗一条命令」直接进过滤器、暂不选模板）；无论哪种，规则都会在过滤器页加载前写好。
3. 把从 DevTools 复制的 cURL 命令粘进「粘贴 cURL」面板。
4. 需要时点「规则」（`Ctrl+M`）继续调整，结果会自动更新。
5. 复制干净命令，或用「复制分享链接」拿到一条包含命令与规则的链接。

至少启用一条规则之前，过滤按钮是禁用的。这是有意设计：没有规则就没有可过滤的东西。想先看看效果，可以点「使用示例」加载一条样例命令。

### 与 Agent 配合使用

站点是纯静态的——没有后端，规则在 IndexedDB——所以 Agent 没法直接调用网页。有两种可靠的桥梁：

- **分享链接（`#` 片段）**：网页的「复制分享链接」把命令和规则打包进 URL，本地 Agent 或另一台设备可以解开。片段不会发往服务器，但会留在浏览器历史里，并且随链接被粘贴到哪里就带到哪里——分享前先确认命令里有没有凭据。
- **Agent Skill + 命令行（`skills/curl-filter/`）**：一个自包含的 Claude Code Skill，内置网页引擎的快照，由零依赖 Node 脚本运行（Node 22.18+ 会剥离类型）。两边执行同一份代码，结果一致。在网页里把规则导出成 JSON，离线过滤，也能写回规则：

```bash
node skills/curl-filter/scripts/curl-filter.mjs --list-templates
node skills/curl-filter/scripts/curl-filter.mjs --rules ./rules.json --curl "$CMD"
node skills/curl-filter/scripts/curl-filter.mjs --rules ./rules.json --link          # 生成分享链接
node skills/curl-filter/scripts/curl-filter.mjs --from-link "$URL" --save-rules ./rules.json
```

把它复制到 `~/.claude/skills/` 或项目的 `.claude/skills/` 即可安装；首次使用需信任该文件夹。详见 [`skills/curl-filter/SKILL.md`](skills/curl-filter/SKILL.md)。

**还没做的部分：** WebMCP（让浏览器把页面内工具暴露给同源 Agent）仍在演进；本地回环桥接则要处理 CORS、私网访问授权和 DNS 重绑定。两者都按未来选项记录，暂不作为依赖。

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
| `npm run test:run` | Vitest，91 个单元测试，单次运行（CLI 用例需要 Node 22.18+，更低版本自动跳过） |
| `npm run test` | Vitest 监听模式 |
| `npm run test:coverage` | Vitest 带覆盖率 |
| `npm run skill:sync` | 从 `src/utils` 重新生成 Agent Skill 的引擎快照 |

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
│   ├── CurlFilter.tsx          # 主界面：状态、防抖、快捷键、输出重建、分享链接导入
│   ├── OnboardingPanel.tsx     # 首次打开时的模板选择
│   ├── ChangeSummaryPanel.tsx  # 可展开的逐项目标保留/删除列表
│   ├── ShareLinkDialog.tsx     # 生成 #s= 分享链接
│   ├── HomePage.tsx            # 首页：这是什么、前后对比、三步说明、模板
│   ├── AgentPage.tsx           # Agent 接入页（Skill + 分享链接）
│   ├── Footer.tsx              # 隐私说明与页面链接
│   ├── AppHeader.tsx           # 品牌 + 主导航（手机上收进汉堡菜单）
│   ├── ThemeToggle.tsx         # 浅色 / 深色 / 跟随系统切换
│   ├── HistoryManager/         # 历史列表、搜索、收藏、标签、统计
│   └── RuleManager/            # 规则 CRUD（表格 + 移动端卡片）、编辑器、模板、统计、效果预览
├── utils/
│   ├── curlParser.ts           # cURL 文本 → ParsedCurl
│   ├── filterEngine.ts         # 规则作用于 FilterContext → FilterResult
│   ├── curlBuilder.ts          # 过滤结果 → 带引号的 cURL 字符串
│   ├── changeSummary.ts        # 结果摘要的前后对比
│   ├── shareState.ts           # #s= 编解码（deflate + base64url），与命令行共用
│   ├── ruleValidation.ts       # 字段校验与时间戳
│   ├── ruleStorage.ts          # IndexedDB 存储门面
│   ├── ruleTemplates.ts        # 五个内置模板 + 实例化
│   ├── indexedDBStorage.ts     # CurlFilterDB：配置、规则、历史、备份
│   └── storageMigration.ts     # 旧版 localStorage → IndexedDB 迁移
├── router/                     # hash 路由（#/、#/filter、#/agent）与分享片段识别
├── theme/                      # 主题模式上下文、AntD 明暗算法、CSS 变量
├── hooks/                      # useHashRoute、useMediaQuery、useAppMessage（带主题上下文的 AntD message）
├── types/filterRules.ts        # 规则、上下文、结果、历史类型
├── i18n/                       # 中英文字案
└── test/setup.ts               # Vitest 初始化

skills/curl-filter/            # Agent Skill：SKILL.md、参考文档与命令行
└── scripts/curl-filter.mjs    # 直接 import src/utils 的 Node 命令行（同一套引擎）
```

一次过滤的数据流：

1. `parseCurl(text)` 产出结构化的 `ParsedCurl`（URL、方法、请求头、查询参数、表单数据、JSON 请求体）。
2. `FilterEngine.applyFilters(context)` 按目标分组、按优先级排序，应用启用的规则，返回带 `appliedRules` 和 `warnings` 的 `FilterResult`。
3. 主组件用过滤结果重建 cURL 字符串，展示 `changeSummary` 差异，并写入一条历史记录。

规则和历史都存在浏览器 IndexedDB（`CurlFilterDB`，四个 object store）里，不会发往任何服务器。
`shareState.ts` 刻意只用 Web 标准 API，以保证网页与命令行编码出的链接完全一致。

## 已知限制

- 解析器识别 `-X` / `--request`、`-H` / `--header`、`-d` / `--data` / `--data-raw` 以及裸 URL。`-b`、`-F`、`--compressed` 等其他参数不被处理，重建命令时会丢失。
- 过滤只作用于 JSON 请求体的顶层字段，不会递归遍历嵌套对象。
- 数据按浏览器隔离。清除站点数据会同时清掉规则和历史；换设备请用导出/导入。
- 分享链接只编码在 `#` 片段里，且是单向的：网页只导入，不会把状态写回 Agent。规则很多时链接会变长，也会留在浏览器历史里。
- Agent Skill 的命令行需要 Node 22.18+。它的 `scripts/engine/` 快照与 `src/utils` 逐字节一致（有单测守护）；改完引擎后跑一次 `node skills/curl-filter/scripts/sync-engine.mjs`。
- 生产包是约 1.3 MB 的单个 chunk（gzip 后约 416 kB），体积主要来自 Ant Design；暂未做代码分割（手动拆包会导致 React 初始化异常）。

## 贡献

欢迎提交 issue 和 pull request。开 PR 前请先跑 `npm run type-check`、`npm run lint`、`npm run test:run`；部署工作流跑的是同样三项检查。

## 许可证

Apache License 2.0，详见 [LICENSE](LICENSE)。

## 致谢

使用 React 19、TypeScript、Vite 和 Ant Design 构建，国际化使用 i18next，部署在 GitHub Pages。
