# Ready-to-use rule sets

Copy one into `rules.json` and pass it with `--rules`. `version` is optional for the CLI.

## Strip browser noise, keep auth and content headers

```json
{
  "version": "1.0.0",
  "rules": [
    { "name": "删除所有请求头", "action": "delete_all", "target": "headers", "matchMode": "exact", "matchValue": "", "priority": 10, "enabled": true },
    { "name": "保留Authorization", "action": "keep", "target": "headers", "matchMode": "exact", "matchValue": "authorization", "priority": 90, "enabled": true },
    { "name": "保留Cookie", "action": "keep", "target": "headers", "matchMode": "exact", "matchValue": "cookie", "priority": 90, "enabled": true },
    { "name": "保留Content-Type", "action": "keep", "target": "headers", "matchMode": "exact", "matchValue": "content-type", "priority": 80, "enabled": true },
    { "name": "保留X-API-Key", "action": "keep", "target": "headers", "matchMode": "exact", "matchValue": "x-api-key", "priority": 80, "enabled": true },
    { "name": "删除跟踪参数", "action": "delete_all", "target": "query_params", "matchMode": "exact", "matchValue": "", "priority": 10, "enabled": true },
    { "name": "保留page", "action": "keep", "target": "query_params", "matchMode": "exact", "matchValue": "page", "priority": 90, "enabled": true },
    { "name": "保留limit", "action": "keep", "target": "query_params", "matchMode": "exact", "matchValue": "limit", "priority": 90, "enabled": true }
  ]
}
```

## Minimal request: only Content-Type survives

```json
{
  "version": "1.0.0",
  "rules": [
    { "name": "删除所有请求头", "action": "delete_all", "target": "headers", "matchMode": "exact", "matchValue": "", "priority": 10, "enabled": true },
    { "name": "保留Content-Type", "action": "keep", "target": "headers", "matchMode": "exact", "matchValue": "content-type", "priority": 90, "enabled": true }
  ]
}
```

`delete_all` on query params goes through templates; to add it here, append:
`{ "name": "删除所有查询参数", "action": "delete_all", "target": "query_params", "matchMode": "exact", "matchValue": "", "priority": 50, "enabled": true }`

## Drop the handful of noisiest browser headers

```json
{
  "version": "1.0.0",
  "rules": [
    { "name": "删除User-Agent", "action": "delete", "target": "headers", "matchMode": "exact", "matchValue": "user-agent", "priority": 70, "enabled": true },
    { "name": "删除Referer", "action": "delete", "target": "headers", "matchMode": "exact", "matchValue": "referer", "priority": 70, "enabled": true },
    { "name": "删除Origin", "action": "delete", "target": "headers", "matchMode": "exact", "matchValue": "origin", "priority": 70, "enabled": true },
    { "name": "删除sec-*系列", "action": "delete", "target": "headers", "matchMode": "regex", "matchValue": "^sec-", "priority": 60, "enabled": true },
    { "name": "删除缓存标记", "action": "delete", "target": "headers", "matchMode": "regex", "matchValue": "(cache-control|if-none-match|if-modified-since|pragma)", "priority": 60, "enabled": true },
    { "name": "删除跟踪参数", "action": "delete", "target": "query_params", "matchMode": "regex", "matchValue": "^(utm_|_ga|_gl|fbclid|gclid)", "priority": 50, "enabled": true }
  ]
}
```

These mirror the app's built-in `debug-cleanup` template but use `regex` for the
`sec-*` family so new browser identity headers are caught too.
