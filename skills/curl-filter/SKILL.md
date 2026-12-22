---
name: curl-filter
description: Clean up cURL commands copied from browser DevTools by applying the same configurable header/param/body-field filter rules the curl-filter web app uses, entirely offline with Node. Use when a user pastes a noisy "Copy as cURL" command and wants browser noise (user-agent, sec-*, cache headers, tracking params) stripped before importing it into Postman, Apifox, Insomnia, a Coze plugin, an API doc, or a shell script. Also use when the user wants their cuRL-filter rules exported, a shareable link that carries rules, or the rules from such a link turned back into a JSON file.
allowed-tools: Bash(node:*)
---

# curl-filter

Offline cleaner for cURL commands, sharing the exact parser and filter engine from the
curl-filter web app (https://jsrei.github.io/curl-filter/). No network, no browser
required, and results are identical to the page because it runs the page's own source.

## When to use

- A user pastes a DevTools **"Copy as cURL"** command full of `user-agent`, `sec-ch-*`,
  `sec-fetch-*`, `accept-language`, cache headers, `referer`, tracking query params.
- They want the clean command for Postman / Apifox / Insomnia / a Coze plugin / docs.
- They want to reuse their saved rules outside the browser, or move rules between
  the browser and the CLI via a share link.

Do **not** use it to *send* requests — it only rewrites the command text. Never execute
the filtered cURL.

## Quick start

Prefer an explicit rules file. If the user has none, a built-in template is fine:

```bash
# See the templates
node $CLAUDE_SKILL_DIR/scripts/curl-filter.mjs --list-templates

# Filter with a built-in template (writes the clean command to stdout)
node $CLAUDE_SKILL_DIR/scripts/curl-filter.mjs \
  --template development \
  --curl "curl 'https://api.example.com/x?utm_source=web' -H 'user-agent: Mozilla/5.0'"

# Filter with rules exported from the web app
node $CLAUDE_SKILL_DIR/scripts/curl-filter.mjs --rules ./my-rules.json --curl "$CMD"

# Long command on stdin (preferred over huge argv)
node $CLAUDE_SKILL_DIR/scripts/curl-filter.mjs --rules ./my-rules.json < request.txt

# Machine-readable result
node $CLAUDE_SKILL_DIR/scripts/curl-filter.mjs --rules ./my-rules.json --curl "$CMD" --json
```

Template ids: `auth-only`, `debug-cleanup`, `api-test`, `minimal`, `keep-all`.

## Moving rules between the browser and the CLI

The web app stores rules in IndexedDB, which the CLI cannot read. Two bridges:

1. **Export/import JSON (best for a saved rule set).** In the web app, open **Rules →**
   the download icon to export. Pass the file to `--rules`. `--save-rules` writes a
   file the web app can import back.
2. **Share link (best for one-off hand-off).** The app's **Copy share link** button
   encodes the command and rules into the URL `#` fragment. Decode it, or produce one:

```bash
# Decode a link into rules (and the command if it carries one)
node $CLAUDE_SKILL_DIR/scripts/curl-filter.mjs --from-link "$URL" --save-rules ./rules.json

# Produce a link from local rules (+ optional command)
node $CLAUDE_SKILL_DIR/scripts/curl-filter.mjs --rules ./rules.json --link
```

The `#` fragment is never sent to a server, but it is visible in the user's browser
history and travels wherever the link is pasted. Before echoing a link that contains
`authorization` / `cookie` headers, warn the user that the credentials ride along.

## Rule model (for writing rules by hand)

A rule is `{ name, action, target, matchMode, matchValue, priority, enabled }`:

- `target` — `headers`, `query_params`, `form_data`, `json_body`
- `action` — `delete`, `delete_all`, `keep`, `keep_all`
- `matchMode` — `exact` (case-sensitive), `contains`, `starts_with`, `ends_with`, `regex` (case-insensitive)
- `priority` — 0–100, higher runs first, only within the same target

Key behavior: header names are lowercased at parse time, so `exact` needs lowercase.
A lone `keep` deletes nothing — to keep only a few headers, pair a `delete_all` with
`keep` rules (that is how all built-in templates are built). See
`references/rules-schema.md` for the full field list and validation rules, and
`references/examples.md` for ready-to-use rule sets.

## Reporting results

Default output is only the clean command on stdout; a human-readable summary goes to
stderr, so the command can be piped. When reporting back to the user, give the clean
command and mention how many headers/params were removed and which ones. If a rule
removed nothing, say so instead of implying the command changed.

## Requirements

- Node 22.18+ (uses native TypeScript type stripping). If the script reports an
  unsupported file extension, the Node version is too old — ask the user to upgrade
  rather than rewriting the engine.
- The skill is self-contained: `scripts/engine/` holds a snapshot of the app's parser
  and filter engine, so it works from `~/.claude/skills/` without the repo. If the user
  is working inside the curl-filter repo and changed the engine, run
  `node skills/curl-filter/scripts/sync-engine.mjs` to refresh the snapshot (the repo's
  tests fail if the snapshot drifts from `src/utils`).
