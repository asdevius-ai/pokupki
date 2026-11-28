// Кошик connector: a tiny Cloudflare Worker that
//  1) exposes an MCP server (Streamable HTTP, stateless) so any Claude chat can add items,
//  2) serves an inbox the phone app polls, and stores a snapshot of the phone's lists.
// All routes live under a secret path segment: https://<worker>/<SECRET>/...
//   POST /<S>/mcp        MCP endpoint (add this URL in claude.ai → Settings → Connectors)
//   GET  /<S>/inbox      phone polls new commands
//   PUT  /<S>/snapshot   phone uploads its current lists
//   POST /<S>/add        {text, list?} — simple REST add (used by tools/claude-add.js)

const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const KEEP_MS = 30 * 864e5;
const MAX_ENTRIES = 300;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id',
};
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });

async function getJSON(env, key, fallback) {
  try { const v = await env.KV.get(key, 'json'); return v ?? fallback; } catch (e) { return fallback; }
}
async function pushEntry(env, entry) {
  const now = Date.now();
  const inbox = await getJSON(env, 'inbox', { items: [] });
  inbox.items = (inbox.items || []).filter((e) => now - e.t < KEEP_MS).slice(-(MAX_ENTRIES - 1));
  const e = { id: now.toString(36) + Math.random().toString(36).slice(2, 7), t: now, ...entry };
  inbox.items.push(e);
  await env.KV.put('inbox', JSON.stringify(inbox));
  return e;
}
const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/* ---------------- MCP ---------------- */
const TOOLS = [
  {
    name: 'add_to_shopping_list',
    title: 'Додати в Кошик',
    description:
      "«Кошик» (koshyk, \"cart/basket\") is the user's OWN shopping-list app on their iPhone. When the user says «кошик», «корзина», «в кошик», " +
      "«список покупок», «додай …», «купити …», «закинь …» they mean THIS app — call this tool directly. Do NOT open a browser, look for browser " +
      "tabs or an online store, and do NOT ask which cart or which app. " +
      "Use it whenever the user asks to add, buy, remember to buy, or put something in their shopping list / cart / basket — in any language " +
      "(e.g. «додай молоко», «тестую кошик, додай туди молоко», «треба купити хліб», «закинь в корзину яйця»). Pass all items in one call as a comma-separated string; each item may include quantity with unit and a price, " +
      "for example: «молоко 2л, яйця 10шт, хліб за 32грн, яблука 1,5кг». Convert spoken amounts to that form («два кіло яблук» → «яблука 2кг»). " +
      "Keep item names in the user's language. Items appear on the phone within about a minute.",
    inputSchema: {
      type: 'object',
      properties: {
        items: { type: 'string', description: 'Comma-separated items, e.g. "молоко 2л, хліб, яйця 10шт". Append "!" to an item to mark it urgent.' },
        list: { type: 'string', description: 'Optional name of the target list (e.g. "Продукти", "Для дому"). Omit to use the list currently open on the phone.' },
      },
      required: ['items'],
    },
    annotations: { title: 'Додати в список покупок', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: 'get_shopping_list',
    title: 'Показати список покупок',
    description:
      "Read the user's current shopping lists from their «Кошик» (cart/basket) app — «що в кошику?», «що треба купити?», «покажи список покупок». " +
      "Shows what still needs to be bought in each list, plus items recently added " +
      'that the phone has not synced yet. Use when the user asks what is on their list, what they need to buy, or before adding to avoid duplicates.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { title: 'Показати список покупок', readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'remove_from_shopping_list',
    title: 'Прибрати зі списку покупок',
    description:
      "Remove items from the user's «Кошик» shopping list (when the user says they no longer need something, e.g. «прибери молоко», «видали хліб зі списку»). " +
      'Comma-separated item names; matching is by name, case-insensitive.',
    inputSchema: {
      type: 'object',
      properties: {
        items: { type: 'string', description: 'Comma-separated item names to remove, e.g. "молоко, хліб".' },
        list: { type: 'string', description: 'Optional list name. Omit to remove from any list.' },
      },
      required: ['items'],
    },
    annotations: { title: 'Прибрати зі списку покупок', readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  },
];

async function callTool(name, args, env) {
  args = args || {};
  if (name === 'add_to_shopping_list') {
    const text = clean(args.items, 1000);
    if (!text) return { content: [{ type: 'text', text: 'No items given.' }], isError: true };
    const list = clean(args.list, 40) || undefined;
    await pushEntry(env, { type: 'add', text, list });
    return { content: [{ type: 'text', text: `Added to the shopping list${list ? ` «${list}»` : ''}: ${text}. It will appear in the user's Кошик app within about a minute.` }] };
  }
  if (name === 'remove_from_shopping_list') {
    const text = clean(args.items, 1000);
    if (!text) return { content: [{ type: 'text', text: 'No items given.' }], isError: true };
    const list = clean(args.list, 40) || undefined;
    await pushEntry(env, { type: 'remove', text, list });
    return { content: [{ type: 'text', text: `Removal requested${list ? ` from «${list}»` : ''}: ${text}. The app applies it on next sync (~1 minute).` }] };
  }
  if (name === 'get_shopping_list') {
    const snap = await getJSON(env, 'snapshot', null);
    const inbox = await getJSON(env, 'inbox', { items: [] });
    const since = snap ? snap.t : 0;
    const pending = (inbox.items || []).filter((e) => e.t > since);
    let out = '';
    if (snap && Array.isArray(snap.lists)) {
      const ago = Math.round((Date.now() - snap.t) / 60000);
      out += `Synced from the phone ${ago < 1 ? 'just now' : ago + ' min ago'}. Currency: ${snap.currency || '₴'}.\n`;
      for (const l of snap.lists) {
        out += `\n${l.emoji || ''} ${l.name}${l.current ? ' (open on phone)' : ''}: ${l.todo.length ? '' : 'nothing left to buy'}${l.done ? ` [${l.done} already in the cart]` : ''}\n`;
        for (const i of l.todo) out += `- ${i}\n`;
      }
    } else out += 'The phone has not synced its lists yet (open the Кошик app once with the connector enabled).\n';
    if (pending.length) {
      out += '\nNot yet synced to the phone:\n';
      for (const e of pending) out += `- ${e.type === 'remove' ? 'remove' : 'add'}: ${e.text}${e.list ? ` (list «${e.list}»)` : ''}\n`;
    }
    return { content: [{ type: 'text', text: out.trim() }] };
  }
  return null;
}

async function handleRpc(msg, env) {
  const { id, method, params } = msg || {};
  const isNotification = id === undefined || id === null;
  const reply = (result) => ({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
  if (!msg || msg.jsonrpc !== '2.0' || typeof method !== 'string') return fail(-32600, 'Invalid Request');
  if (isNotification) return null;
  switch (method) {
    case 'initialize': {
      const v = params && PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0];
      return reply({
        protocolVersion: v,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'koshyk', title: 'Кошик — список покупок', version: '1.0.0' },
        instructions:
          "Connector for the user's own «Кошик» shopping-list app. «Кошик» / «корзина» / «список покупок» in the user's messages always means this app, " +
          'never a browser tab or online store. When the user asks to add something to buy, call add_to_shopping_list right away ' +
          '(no need to ask for confirmation). Use get_shopping_list to see what is on the list.',
      });
      if (env.KV) {
        const ci = (params && params.clientInfo) || {};
        await env.KV.put('lastInit', JSON.stringify({ t: Date.now(), client: `${ci.name || '?'} ${ci.version || ''}`.trim(), v })).catch(() => {});
      }
    }
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS });
    case 'tools/call': {
      const r = await callTool(params && params.name, params && params.arguments, env);
      return r ? reply(r) : fail(-32602, 'Unknown tool: ' + (params && params.name));
    }
    case 'resources/list':
      return reply({ resources: [] });
    case 'prompts/list':
      return reply({ prompts: [] });
    default:
      return fail(-32601, 'Method not found: ' + method);
  }
}

async function mcp(req, env) {
  if (req.method === 'GET' || req.method === 'DELETE') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST', ...CORS } });
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: CORS });
  let body;
  try { body = await req.json(); } catch (e) { return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400); }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handleRpc(m, env)))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const r = await handleRpc(body, env);
  return r ? json(r) : new Response(null, { status: 202, headers: CORS });
}

/* ---------------- router ---------------- */
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const parts = new URL(req.url).pathname.split('/').filter(Boolean);
    if (!env.SECRET || parts[0] !== env.SECRET) return new Response('Not found', { status: 404 });
    const route = parts[1] || '';

    if (route === 'mcp') return mcp(req, env);

    if (route === 'inbox' && req.method === 'GET') return json(await getJSON(env, 'inbox', { items: [] }));

    if (route === 'snapshot' && req.method === 'PUT') {
      let snap;
      try { snap = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
      if (!snap || !Array.isArray(snap.lists)) return json({ error: 'bad snapshot' }, 400);
      snap.t = Date.now();
      const s = JSON.stringify(snap);
      if (s.length > 200000) return json({ error: 'too large' }, 413);
      await env.KV.put('snapshot', s);
      return json({ ok: true, t: snap.t });
    }

    if (route === 'add' && req.method === 'POST') {
      let b;
      try { b = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
      const text = clean(b.text, 1000);
      if (!text) return json({ error: 'empty' }, 400);
      const e = await pushEntry(env, { type: b.type === 'remove' ? 'remove' : 'add', text, list: clean(b.list, 40) || undefined });
      return json({ ok: true, entry: e });
    }

    if (route === '' && req.method === 'GET') return new Response('Кошик connector OK', { headers: { 'Content-Type': 'text/plain; charset=utf-8', ...CORS } });
    return new Response('Not found', { status: 404, headers: CORS });
  },
};
