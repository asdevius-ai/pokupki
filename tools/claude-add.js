// Sends items to the Кошик app on the phone through the private gist inbox.
//   node tools/claude-add.js "молоко 2л, хліб, яйця 10шт" [--list "Для дому"]
//   node tools/claude-add.js --show     # print what is in the inbox
//   node tools/claude-add.js --clear    # empty the inbox
// Gist id lives in tools/inbox.local.json (gitignored), requires `gh` with gist scope.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'inbox.local.json'), 'utf8'));
const GIST = cfg.gistId;
const FILE = 'inbox.json';
const KEEP_DAYS = 30;

function gh(args, input) {
  const r = spawnSync('gh', args, { input, encoding: 'utf8', maxBuffer: 1 << 24 });
  if (r.status !== 0) { console.error(r.stderr || r.stdout); process.exit(1); }
  return r.stdout;
}
function read() {
  const g = JSON.parse(gh(['api', `gists/${GIST}`]));
  try { return JSON.parse(g.files[FILE].content); } catch (e) { return { items: [] }; }
}
function write(data) {
  const body = JSON.stringify({ files: { [FILE]: { content: JSON.stringify(data, null, 1) } } });
  gh(['api', '-X', 'PATCH', `gists/${GIST}`, '--input', '-'], body);
}

const argv = process.argv.slice(2);
if (argv.includes('--show')) { console.log(JSON.stringify(read(), null, 2)); process.exit(0); }
if (argv.includes('--clear')) { write({ items: [] }); console.log('inbox cleared'); process.exit(0); }

let list = null;
const li = argv.indexOf('--list');
if (li >= 0) { list = argv[li + 1] || null; argv.splice(li, 2); }
const text = argv.join(' ').trim();
if (!text) { console.error('usage: node tools/claude-add.js "товар 1, товар 2" [--list "Назва списку"]'); process.exit(2); }

const data = read();
const now = Date.now();
data.items = (data.items || []).filter((e) => now - (e.t || 0) < KEEP_DAYS * 864e5);
const entry = { id: now.toString(36) + Math.random().toString(36).slice(2, 6), text, t: now };
if (list) entry.list = list;
data.items.push(entry);
write(data);
console.log(`sent: "${text}"${list ? ` -> ${list}` : ''} (${data.items.length} in inbox)`);
