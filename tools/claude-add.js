// Sends items to the Кошик app on the phone through the Cloudflare connector.
//   node tools/claude-add.js "молоко 2л, хліб, яйця 10шт" [--list "Для дому"]
//   node tools/claude-add.js --remove "молоко"         # remove items by name
//   node tools/claude-add.js --show                    # what the phone has + pending
// Connector URL (with its secret) lives in tools/inbox.local.json (gitignored).
const fs = require('fs');
const path = require('path');

const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'inbox.local.json'), 'utf8'));
const BASE = cfg.connector;
if (!BASE) { console.error('No "connector" in tools/inbox.local.json'); process.exit(1); }

async function rpcTool(name, args) {
  const res = await fetch(BASE + '/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  });
  const j = await res.json();
  if (j.error) throw new Error(j.error.message);
  return j.result.content.map((c) => c.text).join('\n');
}

(async () => {
  const argv = process.argv.slice(2);
  let list;
  const li = argv.indexOf('--list');
  if (li >= 0) { list = argv[li + 1]; argv.splice(li, 2); }
  if (argv[0] === '--show') return console.log(await rpcTool('get_shopping_list', {}));
  const remove = argv[0] === '--remove';
  if (remove) argv.shift();
  const items = argv.join(' ').trim();
  if (!items) { console.error('usage: node tools/claude-add.js "товар 1, товар 2" [--list "Назва"] | --remove "товар" | --show'); process.exit(2); }
  console.log(await rpcTool(remove ? 'remove_from_shopping_list' : 'add_to_shopping_list', list ? { items, list } : { items }));
})().catch((e) => { console.error(e.message); process.exit(1); });
