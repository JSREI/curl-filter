# cURL Filter

[简体中文](README.zh-CN.md) | English

A browser-based tool that cleans up cURL commands copied from browser developer tools. Paste the command, run it through configurable rules that strip browser noise, and copy a minimal command you can drop straight into Postman, Apifox, Insomnia, or a Coze plugin configuration.

**Live demo:** [https://jsrei.github.io/curl-filter/](https://jsrei.github.io/curl-filter/)

## Why it exists

Chrome's "Copy as cURL" includes far more than the request itself:

- Browser identity headers: `User-Agent`, `Accept-Language`, `sec-ch-ua`, `sec-fetch-*`
- Cache hints that mean nothing outside the browser: `If-None-Match`, `If-Modified-Since`, `Cache-Control`
- Cookies and tokens that should not be pasted into a shared tool
- Query parameters left over from tracking or cache busting

Deleting them by hand is slow and easy to get wrong (removing `Authorization` by accident is the common failure). This tool turns "which do I keep" into an editable rule set: paste, filter, copy.

## Use cases

- **API testing** — clean the request before importing into Postman, Apifox, or Insomnia
- **Coze plugin development** — prepare a clean request for plugin configuration
- **Documentation** — generate a readable cURL example for API docs
- **Sharing** — strip cookies and tokens before pasting a command into a chat or issue
- **Scripts and CI** — keep cURL commands consistent across a team

## Features

- **Configurable rules** — each rule picks a target, an action, a match mode, and a priority
- **Four targets** — request headers, URL query parameters, form data, JSON body fields
- **Five match modes** — exact, contains, starts_with, ends_with, regex
- **Live preview** — toggle rules and compare the original and filtered result side by side
- **Auto-filter** — input is filtered automatically 800 ms after you stop typing
- **Rule templates** — five built-in templates: auth only, debug cleanup, API testing, minimal, keep all
- **Guided start** — a first visit offers the templates right on the main screen, so filtering is one click away
- **At-a-glance result** — a summary and an expandable item-by-item list show exactly which headers, params and body fields were removed
- **Share links** — encode a command and the current rules into the URL `#` fragment (never sent to a server) to hand state to another device or a local agent
- **Agent Skill + CLI** — `skills/curl-filter/` bundles a zero-dependency Node script that runs the page's own parser and filter engine offline, so agents get identical results without a browser
- **History** — every manual filter is stored with favorites, tags, search, and statistics
- **Export / import** — move rules between browsers or machines as JSON
- **Rule editor and validation** — inline errors and warnings before a rule can be saved
- **Chinese and English UI** — the first visit follows the browser language; switch from the header
- **Light / dark / system theme** — follows `prefers-color-scheme` by default, no flash on first paint; the header toggle switches instantly and a right-click menu pins light, dark or system
- **Responsive layout** — works on desktop and mobile; the rules table turns into cards on narrow screens instead of squeezing into one-letter columns
- **Everything stays local** — no server, no account, no network calls with your data

## Usage

### Pages

The site is a small multi-page app driven by the URL hash, so every page can be linked, refreshed and shared on static hosting without a server rewrite:

| Page | URL | What it is for |
|---|---|---|
| Home | `#/` (also the bare URL) | Explains what the tool is and the problem it solves, with a before/after demo and one-click templates |
| Filter | `#/filter` | The working screen: paste, apply rules, inspect the diff, copy |
| Agent integration | `#/agent` | The Agent Skill, the share-link bridge, and what stays on your machine |

A share link (`#s=…`) always lands on the Filter page and imports its payload there. An unknown hash falls back to Home rather than showing a blank page.

### Quick start

1. Open the [live demo](https://jsrei.github.io/curl-filter/) or run it locally — you land on **Home**, which explains the tool and offers the templates.
2. Pick a starter template from that page (or click **Clean a command now** to go straight to the filter with nothing preselected); either way the rules are saved before the Filter page loads.
3. Paste a cURL command from DevTools into the **Paste cURL** panel.
4. Refine rules from the **Rules** button (`Ctrl+M`) if you like; the result updates automatically.
5. Copy the clean command, or grab a **share link** that carries the command and rules.

The filter button stays disabled until at least one rule is enabled. That is intentional: without rules there is nothing to filter. The **Use example** button loads a sample command if you just want to see it work.

### Using it with an agent

The site is static — no backend, rules in IndexedDB — so an agent can't call it directly. Two bridges carry state across:

- **Share link** (`#` fragment): the app's **Copy share link** button packs the command and rules into the URL. A local agent or another device can decode it. The fragment never reaches a server, but it stays in browser history and travels wherever the link is pasted — check for credentials first.
- **Agent Skill + CLI** (`skills/curl-filter/`): a self-contained Claude Code skill bundling a snapshot of the page's parser and filter engine, run by a zero-dependency Node script (Node 22.18+ strips the types). Both sides execute identical code, so results match. Export rules to JSON in the app, filter offline, and write rules back:

```bash
node skills/curl-filter/scripts/curl-filter.mjs --list-templates
node skills/curl-filter/scripts/curl-filter.mjs --rules ./rules.json --curl "$CMD"
node skills/curl-filter/scripts/curl-filter.mjs --rules ./rules.json --link          # produce a share link
node skills/curl-filter/scripts/curl-filter.mjs --from-link "$URL" --save-rules ./rules.json
```

Install it by copying `skills/curl-filter/` into `~/.claude/skills/` or a project's `.claude/skills/`; the folder must be trusted on first use. See [`skills/curl-filter/SKILL.md`](skills/curl-filter/SKILL.md).

**Not yet a dependency:** WebMCP (exposing in-page tools to a same-origin agent) is still evolving, and a localhost bridge would need CORS, local-network permission and DNS-rebinding defenses. Both are documented as future options rather than shipped.

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+Enter` | Apply filter rules |
| `Ctrl+K` | Clear input and output |
| `Ctrl+M` | Open rule management |

### Rule model

A rule is a four-tuple:

| Field | Values | Meaning |
| --- | --- | --- |
| `target` | `headers`, `query_params`, `form_data`, `json_body` | Which part of the request the rule touches |
| `action` | `delete` | Remove matching items |
| | `delete_all` | Clear the whole target, ignoring the match value |
| | `keep` | Keep matching items (see note below) |
| | `keep_all` | Leave the whole target untouched |
| `matchMode` | `exact`, `contains`, `starts_with`, `ends_with`, `regex` | How the match value is compared |
| `priority` | 0–100 | Higher runs first within the same target |

Three behaviors worth knowing before writing rules:

- **Header names are lowercased during parsing**, so an `exact` rule must use lowercase (`content-type`, not `Content-Type`).
- **`exact` is case-sensitive**; the other match modes are case-insensitive.
- **`keep` alone does not remove anything.** It only writes matching items back. To "keep only a few headers", add a `delete_all` rule for that target first, then `keep` rules for the ones you want. All five built-in templates follow this pattern.

Only one `delete_all` / `keep_all` rule takes effect per target: the engine runs the highest-priority global rule for that target and ignores the rest, before the `delete` / `keep` rules run.

### Example

Input copied from DevTools:

```bash
curl 'https://api.example.com/users?page=1' \
  -H 'accept: application/json' \
  -H 'accept-language: en-US,en;q=0.9' \
  -H 'cache-control: no-cache' \
  -H 'sec-ch-ua: "Chrome";v="120"' \
  -H 'sec-fetch-dest: empty' \
  -H 'user-agent: Mozilla/5.0 ...'
```

After applying the **Debug Cleanup** template:

```bash
curl 'https://api.example.com/users?page=1' \
  -H 'accept: application/json' \
  -H 'cache-control: no-cache'
```

## Local development

Requirements: Node.js 18 or newer (20 recommended) and npm.

```bash
git clone https://github.com/JSREI/curl-filter.git
cd curl-filter

# Use --ignore-scripts: the `prepare` script runs type-check, lint, and tests,
# which keeps `npm install` from being a plain dependency install.
npm install --ignore-scripts

npm run dev
```

Open **http://localhost:25521/curl-filter/**. Both parts matter:

- `package.json` passes `--port 25521`, which overrides the `25519` in `vite.config.ts`.
- `vite.config.ts` sets `base: '/curl-filter/'` so the site works under the GitHub Pages subpath. The trailing prefix is required locally too.

`./start.sh` is a convenience wrapper around `npm run dev` that frees the port and writes `server.log`.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload, port 25521 |
| `npm run build` | Type-check the project and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run type-check` | `tsc -b` across the project references |
| `npm run lint` | ESLint over source and tests |
| `npm run test:run` | Vitest, 91 unit tests, single run (the CLI suite needs Node 22.18+ and is skipped below that) |
| `npm run test` | Vitest in watch mode |
| `npm run test:coverage` | Vitest with coverage |
| `npm run skill:sync` | Regenerate the Agent Skill's engine snapshot from `src/utils` |

Playwright end-to-end tests live in `tests/e2e` and run through `tests/playwright.config.ts`. They are excluded from Vitest, which only collects `src/**/*.test.{ts,tsx}`.

### Deployment

GitHub Pages, deployed on every push to `main` by `.github/workflows/deploy.yml`:

1. `npm ci --ignore-scripts`
2. `npm run type-check`
3. `npm run lint`
4. `npm run test:run`
5. `npm run build`
6. Upload `dist/` and deploy

Because `base` is `/curl-filter/`, the build is only correct at a path of that shape. If you fork under a different repository name, change `base` in `vite.config.ts` to match.

## Architecture

```
src/
├── components/
│   ├── CurlFilter.tsx          # Main screen: state, debounce, shortcuts, output rebuild, share-link import
│   ├── OnboardingPanel.tsx     # First-run template picker on the main screen
│   ├── ChangeSummaryPanel.tsx  # Expandable per-target list of kept / removed items
│   ├── ShareLinkDialog.tsx     # Builds the #s= share link
│   ├── HomePage.tsx            # Home: what it is, before/after demo, step-by-step, templates
│   ├── AgentPage.tsx           # Agent integration page (skill + share link)
│   ├── Footer.tsx              # Privacy note and page links
│   ├── AppHeader.tsx           # Brand plus the main nav (hamburger menu on phones)
│   ├── ThemeToggle.tsx         # Light / dark / system switch
│   ├── HistoryManager/         # History list, search, favorites, tags, statistics
│   └── RuleManager/            # Rule CRUD (table + mobile cards), editor, templates, stats, effect preview
├── utils/
│   ├── curlParser.ts           # cURL text → ParsedCurl
│   ├── filterEngine.ts         # Rules applied to a FilterContext → FilterResult
│   ├── curlBuilder.ts          # Filtered result → quoted cURL string
│   ├── changeSummary.ts        # Before/after diff for the result summary
│   ├── shareState.ts           # #s= encode/decode (deflate + base64url); shared with the CLI
│   ├── ruleValidation.ts       # Field validation and timestamps
│   ├── ruleStorage.ts          # Facade over IndexedDB storage
│   ├── ruleTemplates.ts        # Five built-in templates + instantiation
│   ├── indexedDBStorage.ts     # CurlFilterDB: config, rules, history, backups
│   └── storageMigration.ts     # Legacy localStorage → IndexedDB migration
├── router/                     # Hash routes (#/, #/filter, #/agent) and share-hash detection
├── theme/                      # Theme mode context, AntD dark/light algorithms, CSS tokens
├── hooks/                      # useHashRoute, useMediaQuery, useAppMessage (contextual AntD message)
├── types/filterRules.ts        # All rule, context, result, and history types
├── i18n/                       # English and Chinese strings
└── test/setup.ts               # Vitest setup

skills/curl-filter/            # Agent Skill: SKILL.md, references, and a CLI
└── scripts/curl-filter.mjs    # Node CLI that imports src/utils directly (same engine)
```

Data flow for one filter:

1. `parseCurl(text)` produces a structured `ParsedCurl` (URL, method, headers, query params, form data, JSON body).
2. `FilterEngine.applyFilters(context)` applies enabled rules, grouped by target and sorted by priority, and returns a `FilterResult` with `appliedRules` and `warnings`.
3. The main component rebuilds a cURL string from the filtered result, shows a `changeSummary` diff, and adds a history entry.

Rules and history live in browser IndexedDB (`CurlFilterDB`, four object stores). Nothing is sent to a server.
`shareState.ts` is deliberately Web-Standard-only so the browser and the CLI encode identical links.

## Known limitations

- The parser recognizes `-X` / `--request`, `-H` / `--header`, `-d` / `--data` / `--data-raw`, and a plain URL. Other flags such as `-b`, `-F`, and `--compressed` are not handled and are dropped when the command is rebuilt.
- Filtering works on the top level of a JSON body. Nested objects are not traversed by rules.
- Data is per browser. Clearing site data removes rules and history; use export/import to move them.
- Share links encode strictly in the `#` fragment and are one-way: the page imports them, it never writes state back to an agent. A link with many rules can grow long, and it stays in browser history.
- The Agent Skill's CLI needs Node 22.18+. Its `scripts/engine/` snapshot is byte-identical to `src/utils` (a unit test enforces this); after changing the engine, run `node skills/curl-filter/scripts/sync-engine.mjs`.
- The production bundle is one chunk of about 1.3 MB (416 kB gzipped), mostly Ant Design; no code splitting yet (manual chunk splits broke React initialization).

## Contributing

Issues and pull requests are welcome. Run `npm run type-check`, `npm run lint`, and `npm run test:run` before opening a PR; the deploy workflow runs the same three checks.

## License

Apache License 2.0. See [LICENSE](LICENSE).

## Acknowledgments

Built with React 19, TypeScript, Vite, and Ant Design. Internationalization by i18next. Deployed on GitHub Pages.
