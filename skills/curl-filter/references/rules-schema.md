# curl-filter rules schema

The CLI and the web app share one rule model. Export format from the web app:

```json
{
  "version": "1.0.0",
  "rules": [
    {
      "name": "删除User-Agent",
      "action": "delete",
      "target": "headers",
      "matchMode": "exact",
      "matchValue": "user-agent",
      "priority": 70,
      "enabled": true,
      "description": "删除浏览器User-Agent"
    }
  ]
}
```

A bare array of rules is also accepted.

## Fields

| Field | Required | Values | Notes |
| --- | --- | --- | --- |
| `name` | yes | string, ≤50 chars recommended | Non-empty |
| `action` | yes | `delete` \| `delete_all` \| `keep` \| `keep_all` | See semantics below |
| `target` | yes | `headers` \| `query_params` \| `form_data` \| `json_body` | |
| `matchMode` | yes | `exact` \| `contains` \| `starts_with` \| `ends_with` \| `regex` | `exact` is case-sensitive; others are case-insensitive |
| `matchValue` | for `delete`/`keep` | string | Empty is an error for `delete`/`keep`; ignored for `*_all` |
| `priority` | yes | integer 0–100 | Higher runs first, compared only within the same target |
| `enabled` | no | boolean (default `true`) | Disabled rules never run |
| `description` | no | string, ≤200 chars recommended | Optional |

Storage-only fields added by the app (`id`, `createdAt`, `updatedAt`) are ignored by
the CLI; it fills them in itself.

## Action semantics

- **`delete`** — remove items whose key matches `matchValue`.
- **`delete_all`** — clear the whole target, ignoring `matchValue`.
- **`keep`** — write matching items back. On its own it changes nothing; it only
  restores items that a higher-priority `delete_all` cleared. That is why the
  "keep only a few headers" templates look like `delete_all` + several `keep`.
- **`keep_all`** — leave the whole target untouched.

Per target, only **one** `delete_all` / `keep_all` takes effect: the highest-priority
global rule wins and the rest are ignored. Specific `delete`/`keep` rules always run
after the global rule, and they operate on the *original* target, so a `keep` can
restore what `delete_all` removed.

## Parse-time normalization (important for `exact`)

- Header names are lowercased when the command is parsed. Write `exact`
  `matchValue` in lowercase (`content-type`, not `Content-Type`).
- Query-parameter and form keys keep their original case.
- JSON body filtering only touches **top-level** fields; nested objects are not traversed.

## Validating your rules

The web app shows errors and warnings before saving. Common ones:

- `delete`/`keep` with an empty `matchValue` → error.
- Invalid regex in `regex` mode → error.
- More than one `delete_all` (or `keep_all`) on the same target → only the highest
  priority applies.
- Both a `delete_all` and a `keep_all` on one target → whichever has the higher
  priority decides the target's fate.

## Capabilities and limits of the parser

Recognized: `-X`/`--request`, `-H`/`--header`, `-d`/`--data`/`--data-raw`, and a bare
URL. Not handled: `-b`, `-F`, `--compressed`, and other options — they are dropped when
the command is rebuilt. Filtering does not recurse into nested JSON.
