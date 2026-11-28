# Кошик — notes for Claude

## "Додай X" — adding items to the user's phone
The user's shopping app is reachable through a Cloudflare Worker connector (`worker/`), also added to claude.ai as a custom MCP connector.
In this folder, send items with:

```
node tools/claude-add.js "молоко 2л, хліб, яйця 10шт"
node tools/claude-add.js "пральний порошок" --list "Для дому"
node tools/claude-add.js --remove "молоко"
node tools/claude-add.js --show          # current lists synced from the phone
```

- Comma-separated items; the app's parser understands qty/units (`2л`, `10шт`, `1,5кг`), price (`за 45грн`) and `!` for urgent.
- Turn natural speech into that form ("два кіло яблук" -> `яблука 2кг`). Use `--list` only when the user names a list.
- The phone polls every ~30 s while open and on launch; items show up marked 🤖.
- The connector URL contains a secret: it lives only in `tools/inbox.local.json` (gitignored) — never commit or print it publicly.

## Connector (worker/)
Cloudflare Worker + KV. Routes under `/<SECRET>/`: `mcp` (MCP Streamable HTTP), `inbox` (phone polls), `snapshot` (phone uploads lists), `add`.
Deploy: `cd worker && npx wrangler deploy`. Secret: `npx wrangler secret put SECRET`.

## Releasing the app
Push to `main` (GitHub Pages). Bump `VERSION` in app.js and `CACHE` in sw.js so installed PWAs update.
