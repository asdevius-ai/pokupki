# Кошик — notes for Claude

## "Додай X" — adding items to the user's phone
When the user asks to add something to their shopping list / cart ("додай молоко і хліб", "закинь в корзину ..."),
send it straight to the app on their iPhone:

```
node tools/claude-add.js "молоко 2л, хліб, яйця 10шт"
node tools/claude-add.js "пральний порошок" --list "Для дому"
```

- Items are comma-separated; the app's parser understands qty/units (`2л`, `10шт`, `1,5кг`), price (`за 45грн`) and `!` for urgent.
- Turn natural speech into that form (e.g. "два кіло яблук" -> `яблука 2кг`). Use `--list` only when the user names a list.
- The app polls the inbox every ~90 s while open and on every launch; items show up marked 🤖.
- `--show` prints the inbox, `--clear` empties it. The channel id is in `tools/inbox.local.json` (gitignored — never commit it).
- This is one-way: Claude cannot read what is already in the user's list.

## Releasing changes
Push to `main` (GitHub Pages). Bump `VERSION` in app.js and `CACHE` in sw.js so installed PWAs update.
