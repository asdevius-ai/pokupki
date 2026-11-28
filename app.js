'use strict';
(() => {
  const VERSION = '1.2.0';
  const KEY = 'koshyk.v1';

  /* ================= helpers ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().replace(/[’ʼ`]/g, "'").replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  const num = (s) => { const n = parseFloat(String(s).replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const round = (n) => Math.round(n * 1000) / 1000;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const vibrate = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const plural = (n, f) => {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return f[2];
    if (b > 1 && b < 5) return f[1];
    if (b === 1) return f[0];
    return f[2];
  };
  const P_ITEMS = ['позиція', 'позиції', 'позицій'];
  const MONTHS = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
  const MONTHS_FULL = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
  const MONTHS_GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = () => window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  /* ================= categories ================= */
  const CATS = [
    { id: 'veg', name: 'Овочі та фрукти', e: '🥦', kw: 'овоч фрукт картоп картош цибул лук морк буряк свекл капуст помідор помидор томат черрі огір огур перец перець часник чеснок зелен кріп укроп петруш салат шпинат кабач баклаж гарбуз тыкв редис яблук яблок банан апельс мандар лимон лайм груш виноград ківі киви полуниц клубни малин чорниц черник вишн черешн слив персик абрикос авокадо ананас манго грейпфр гриб печериц шампін шампин ягод кавун арбуз диня дыня імбир имбир кукурудз броколі брокол цвітн селер сельдер рукол редьк гранат хурм нектарин щавел' },
    { id: 'dairy', name: 'Молочне та яйця', e: '🥛', kw: 'молок кефір кефир ряжанк йогурт сир сыр творог сметан вершк сливк масло моцарел бринз пармез фета маргарин айран сирок сырок яйц яєц яйк рікот рикот маскарпоне|кисломолочн|вершкове масло' },
    { id: 'meat', name: "М'ясо та риба", e: '🥩', kw: "м'яс мяс курк куриц курят філе филе фарш свинин яловичин говядин телятин індич индей качк утк ковбас колбас сосис сардельк шинк бекон сало риб рыб лосос семг сьомг форел оселед селедк скумбр тунец тунц креветк кальмар мідії мидии печінк крил стегн гомілк балик ребр шашлик стейк хек минтай мінтай карась короп ікр икр паштет" },
    { id: 'bread', name: 'Хліб і випічка', e: '🍞', kw: 'хліб хлеб батон багет булк булоч лаваш тост круасан круассан пиріж пирож бублик сухар пита лепеш хлібц хлебц' },
    { id: 'grocery', name: 'Бакалія', e: '🍝', kw: 'круп гречк рис вівсян овсян пшон булгур кускус кіноа макарон спагет вермішел вермишел борошн мук цукор сахар сіль соль олі оцет уксус спеці приправ кетчуп майонез гірчиц горчиц соус консерв горошок квасол фасол сочевиц нут горох мед джем варення варенье пластівц хлопь мюсл гранол дріжджі дрожж розпушувач сода ваніл крохмал оливк маслин локшин лапш мівін мивин горіх орех насіння семечк сухофрук родзинк изюм курага чорнослив лавров|томатна паста|соняшникова|оливкова' },
    { id: 'sweets', name: 'Солодощі та снеки', e: '🍫', kw: 'шоколад цукерк конфет печив торт тістеч пирожн вафл чипс сухарик снек батончик мармелад зефір зефир халв пряник попкорн жуйк жвачк пастил драже нутелл кекс донат пончик рогалик' },
    { id: 'drinks', name: 'Напої', e: '🧃', kw: 'вод мінерал минерал сік сок нектар компот лимонад кола пепсі пепси спрайт фанта пиво вино шампан горілк водк коньяк віскі виски ром джин квас енергетик энергетик кава кофе чай какао узвар морс тонік тоник сидр' },
    { id: 'frozen', name: 'Заморожене', e: '🧊', kw: 'заморож морож морозив пельмен вареник лід лед піц пицц нагетс наггетс' },
    { id: 'house', name: 'Побутова хімія', e: '🧽', kw: 'порош пральн мийн засіб средство губк ганчір тряпк серветк салфет туалетн папір бумаг паперов пакет фольг плівк пленк смітт мусор відбілюв хлорк доместос фейрі свічк батарейк лампоч сірник спичк освіжувач освежит капсул вугілл|для посуд|для прання|для білизни|для скла|для підлоги' },
    { id: 'hygiene', name: 'Гігієна та краса', e: '🧴', kw: 'шампун мило мыло зубн дезодор крем бальзам прокладк тампон бритв станок ватн вата косметик помад туш лак маск скраб лосьйон лосьон ополіскувач ополаскиват щітк щетк|гель для душу|піна для гоління|вологі серветки|зубна паста' },
    { id: 'pharmacy', name: 'Аптека', e: '💊', kw: 'ліки лекар таблет вітамін витамин пластир пластыр бинт йод зеленк парацетам ібупроф ибупро нурофен аспірин аспирин сироп краплі капли термометр мазь мазі цитрамон анальгін анальгин презерв перекис но-шп|активоване вугілля|спрей для носа' },
    { id: 'kids', name: 'Дітям', e: '🧸', kw: 'підгузк подгузн памперс дитяч детск соск пляшечк іграшк игрушк' },
    { id: 'pets', name: 'Тваринам', e: '🐾', kw: 'корм наповнювач наполнит котяч кошач собач вискас педігрі лоток' },
    { id: 'other', name: 'Інше', e: '📦', kw: '' },
  ];
  const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
  CATS.forEach((c) => {
    const parts = c.kw.split('|');
    c.stems = parts[0].split(' ').filter(Boolean);
    c.phrases = parts.slice(1);
  });
  function guessCat(name) {
    const n = norm(name);
    for (const c of CATS) if (c.phrases.some((p) => n.includes(p))) return c.id;
    const words = n.split(/[\s\-–,.]+/).filter(Boolean);
    for (const w of words) for (const c of CATS) if (c.stems.some((s) => w.startsWith(s))) return c.id;
    return 'other';
  }

  const POPULAR = ['Молоко', 'Хліб', 'Яйця', 'Масло вершкове', 'Сир твердий', 'Кефір', 'Сметана', 'Йогурт', 'Кисломолочний сир', 'Банани', 'Яблука', 'Помідори', 'Огірки', 'Картопля', 'Цибуля', 'Морква', 'Часник', 'Зелень', 'Лимон', 'Капуста', 'Буряк', 'Апельсини', 'Курка', 'Куряче філе', 'Фарш', 'Ковбаса', 'Сосиски', 'Риба', 'Гречка', 'Рис', 'Макарони', 'Борошно', 'Цукор', 'Сіль', 'Олія', 'Кава', 'Чай', 'Вода', 'Сік', 'Печиво', 'Шоколад', 'Кетчуп', 'Майонез', 'Туалетний папір', 'Засіб для посуду', 'Пральний порошок', 'Шампунь', 'Зубна паста', 'Мило', 'Сміттєві пакети', 'Серветки', 'Батон', 'Вівсяні пластівці', 'Мед', 'Пельмені', 'Морозиво', 'Корм для кота'];

  const TEMPLATES = [
    { id: 't-breakfast', name: 'Сніданки на тиждень', emoji: '🍳', items: [['Яйця', 10, 'шт'], ['Молоко', 1, 'л'], ['Хліб'], ['Масло вершкове'], ['Сир твердий'], ['Помідори', 0.5, 'кг'], ['Вівсяні пластівці'], ['Кава'], ['Банани', 1, 'кг']] },
    { id: 't-bbq', name: 'Шашлики', emoji: '🍢', items: [['Свинина', 2, 'кг'], ['Цибуля', 1, 'кг'], ['Лаваш', 3, 'шт'], ['Помідори', 1, 'кг'], ['Огірки', 1, 'кг'], ['Кетчуп'], ['Зелень'], ['Вугілля'], ['Вода', 6, 'л'], ['Серветки']] },
    { id: 't-borsch', name: 'Борщ', emoji: '🥣', items: [['Яловичина на кістці', 1, 'кг'], ['Буряк', 2, 'шт'], ['Капуста', 0.5, 'кг'], ['Картопля', 1, 'кг'], ['Морква', 2, 'шт'], ['Цибуля', 2, 'шт'], ['Томатна паста'], ['Часник'], ['Сметана'], ['Зелень']] },
    { id: 't-clean', name: 'Прибирання', emoji: '🧽', items: [['Засіб для посуду'], ['Пральний порошок'], ['Губки'], ['Сміттєві пакети'], ['Туалетний папір'], ['Засіб для скла'], ['Паперові рушники']] },
    { id: 't-aid', name: 'Аптечка', emoji: '💊', items: [['Пластир'], ['Бинт'], ['Перекис водню'], ['Парацетамол'], ['Ібупрофен'], ['Активоване вугілля'], ['Термометр']] },
    { id: 't-party', name: 'Свято', emoji: '🎉', items: [['Торт'], ['Шампанське', 2, 'шт'], ['Сік', 2, 'л'], ['Виноград', 1, 'кг'], ['Сир твердий'], ['Ковбаса'], ['Свічки для торта'], ['Серветки']] },
  ];

  const LIST_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#eab308', '#06b6d4', '#ef4444', '#64748b'];
  const LIST_EMOJI = ['🛒', '🥦', '🏠', '🍳', '🎉', '💊', '🐾', '🧸', '🎁', '🍷', '🧽', '🏕️', '🎂', '🍕', '👕', '🔧', '📚', '🌱', '☕', '🍰', '🐟', '🥩', '🧴', '⭐'];
  const UNITS = ['шт', 'кг', 'г', 'л', 'мл', 'уп'];
  const UNIT_MAP = [
    [/^(кг|kg|кіло)$/i, 'кг'], [/^(г|гр|g)$/i, 'г'], [/^(л|l)$/i, 'л'], [/^(мл|ml)$/i, 'мл'],
    [/^(шт|штук[аи]?|pcs)$/i, 'шт'], [/^(уп|упак|упаковк[аи])$/i, 'уп'], [/^(пач|пачк[аи]|пачок)$/i, 'пач'],
    [/^(пляш|пляшк[аи]|пляшок)$/i, 'пляш'], [/^(бан|банк[аи]|банок)$/i, 'бан'], [/^(пуч|пучок|пучки|пучків)$/i, 'пучок'], [/^(рул|рулон|рулони|рулонів)$/i, 'рул'],
  ];
  const UNIT_RE_SRC = 'кг|kg|кіло|гр|г|g|мл|ml|л|l|штук[аи]?|шт|pcs|упаковк[аи]|упак|уп|пачок|пачк[аи]|пач|пляшок|пляшк[аи]|пляш|банок|банк[аи]|бан|пучків|пучок|пучки|пуч|рулонів|рулони|рулон|рул';
  const normUnit = (u) => { for (const [re, v] of UNIT_MAP) if (re.test(u)) return v; return u; };

  /* ================= state ================= */
  function newList(name, emoji, color) {
    return { id: uid(), name, emoji, color, budget: null, items: [], t: Date.now() };
  }
  function defaultState() {
    const a = newList('Продукти', '🛒', '#10b981');
    const b = newList('Для дому', '🏠', '#3b82f6');
    return {
      v: 1, lists: [a, b], cur: a.id, history: [], stats: {}, templates: [],
      catOrder: CATS.map((c) => c.id), filter: 'all', installHint: false,
      inbox: { id: null, url: null, seen: [], checked: null, err: null },
      settings: { theme: 'auto', group: true, doneBottom: true, alpha: false, estimate: true, wake: true, currency: '₴' },
    };
  }
  function migrate(s) {
    const d = defaultState();
    s.settings = Object.assign(d.settings, s.settings || {});
    s.history = s.history || []; s.stats = s.stats || {}; s.templates = s.templates || [];
    s.catOrder = (s.catOrder || []).filter((c) => CAT[c]);
    CATS.forEach((c) => { if (!s.catOrder.includes(c.id)) s.catOrder.push(c.id); });
    if (!s.lists || !s.lists.length) { s.lists = d.lists; s.cur = d.cur; }
    if (!s.lists.find((l) => l.id === s.cur)) s.cur = s.lists[0].id;
    s.filter = s.filter || 'all';
    s.inbox = Object.assign({ id: null, url: null, seen: [], checked: null, err: null }, s.inbox || {});
    return s;
  }
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.lists) return migrate(s); } catch (e) {}
    return defaultState();
  }
  let S = load();
  let saveFailed = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; }
    catch (e) { if (!saveFailed) toast('Не вдалося зберегти дані'); saveFailed = true; }
    updateBadge();
    if (typeof syncSnapshot === 'function') syncSnapshot();
  }
  const L = () => S.lists.find((l) => l.id === S.cur) || S.lists[0];
  const money = (n, approx) => (n == null ? '' : (approx ? '≈ ' : '') + Number(n).toLocaleString('uk-UA', { maximumFractionDigits: 2 }) + ' ' + S.settings.currency);
  const fmtQty = (i) => {
    if (!i.qty && !i.unit) return '';
    const q = i.qty ? String(i.qty).replace('.', ',') : '';
    return (q + (i.unit ? (q ? ' ' : '') + i.unit : '')).trim();
  };
  const listTotals = (l) => {
    let total = 0, done = 0, hasPrice = false, hasEst = false, bought = 0;
    l.items.forEach((i) => {
      if (i.price != null) { hasPrice = true; total += i.price; if (i.est) hasEst = true; if (i.done) bought += i.price; }
      if (i.done) done++;
    });
    return { n: l.items.length, done, left: l.items.length - done, total, bought, hasPrice, hasEst };
  };

  /* ================= parser ================= */
  function parseEntry(text) {
    let s = ' ' + text.trim().replace(/\s+/g, ' ') + ' ';
    let qty = null, unit = null, price = null, prio = false;
    if (/!/.test(s)) { prio = true; s = s.replace(/!+/g, ' '); }
    s = s.replace(/\s(?:за\s*)?(\d+(?:[.,]\d+)?)\s*(?:₴|грн\.?|uah|гривень|гривні|гривня)(?=\s)/i, (m, n) => { price = num(n); return ' '; });
    if (price == null) s = s.replace(/\sза\s+(\d+(?:[.,]\d+)?)(?=\s)/i, (m, n) => { price = num(n); return ' '; });
    s = s.replace(new RegExp('\\s(\\d+(?:[.,]\\d+)?)\\s*(' + UNIT_RE_SRC + ')\\.?(?=\\s)', 'i'), (m, n, u) => { qty = num(n); unit = normUnit(u); return ' '; });
    if (qty == null) s = s.replace(/\s[x×х*]\s?(\d+(?:[.,]\d+)?)(?=\s)/i, (m, n) => { qty = num(n); return ' '; });
    if (qty == null) s = s.replace(/\s(\d+(?:[.,]\d+)?)\s?[x×х](?=\s)/i, (m, n) => { qty = num(n); return ' '; });
    if (qty == null) s = s.replace(/^\s(\d+(?:[.,]\d+)?)\s/, (m, n) => { qty = num(n); return ' '; });
    if (qty == null) s = s.replace(/\s(\d+(?:[.,]\d+)?)\s$/, (m, n) => { qty = num(n); return ' '; });
    const name = s.replace(/\s+/g, ' ').replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, '').trim();
    if (!name) return null;
    return { name: cap(name), qty, unit, price, prio };
  }

  /* ================= item ops ================= */
  function bumpStats(item, opts = {}) {
    const k = norm(item.name);
    const st = S.stats[k] || { name: item.name, n: 0 };
    if (opts.count !== false) st.n = (st.n || 0) + 1;
    st.name = item.name; st.cat = item.cat; st.t = Date.now();
    if (item.unit) st.unit = item.unit;
    if (item.price != null && !item.est) st.price = item.price;
    S.stats[k] = st;
  }
  function addItem(r, list = L()) {
    const key = norm(r.name);
    const st = S.stats[key];
    const ex = list.items.find((i) => norm(i.name) === key);
    if (ex) {
      if (ex.done) {
        ex.done = false; ex.doneAt = null;
        if (r.qty) { ex.qty = r.qty; ex.unit = r.unit || ex.unit; }
      } else if (r.qty && (r.unit || '') === (ex.unit || '')) {
        ex.qty = round((ex.qty || 1) + r.qty);
      } else if (!r.qty && !ex.unit) {
        ex.qty = (ex.qty || 1) + 1;
      } else if (r.qty) { ex.qty = r.qty; ex.unit = r.unit; }
      if (r.price != null) { ex.price = r.price; ex.est = false; }
      if (r.prio) ex.prio = true;
      if (r.note) ex.note = r.note;
      bumpStats(ex);
      return { item: ex, merged: true };
    }
    const estPrice = S.settings.estimate && st && st.price != null && r.price == null;
    const item = {
      id: uid(), name: r.name, qty: r.qty || null, unit: r.unit || null,
      price: r.price != null ? r.price : (estPrice ? st.price : null), est: !!estPrice,
      cat: r.cat || (st && st.cat) || guessCat(r.name), note: r.note || '', prio: !!r.prio,
      done: false, doneAt: null, t: Date.now(), by: r.by || null,
    };
    list.items.push(item);
    bumpStats(item);
    return { item, merged: false };
  }
  function addParts(text, voice, list = L(), extra = {}) {
    const splitter = voice ? /,|;|\n|\s+(?:і|та|и|ще|а також)\s+/i : /,(?!\d)|;|\n/;
    const parts = text.split(splitter).map((s) => s.trim()).filter(Boolean);
    let lastId = null, merged = 0, added = 0;
    const names = [];
    for (const p of parts) {
      const r = parseEntry(p);
      if (!r) continue;
      const res = addItem(Object.assign(r, extra), list);
      lastId = res.item.id;
      names.push(res.item.name);
      res.merged ? merged++ : added++;
    }
    return { lastId, merged, added, names };
  }
  function addText(text, voice) {
    const { lastId, merged, added } = addParts(text, voice);
    if (!lastId) return false;
    if (S.filter === 'done') S.filter = 'all';
    save(); renderList(lastId); renderSuggest();
    vibrate();
    if (merged && !added) toast(merged === 1 ? 'Вже є у списку — оновлено кількість' : `Оновлено ${merged} ${plural(merged, P_ITEMS)}`);
    else if (added > 1) toast(`Додано ${added} ${plural(added, P_ITEMS)}`);
    return true;
  }
  function findItem(id) {
    for (const l of S.lists) { const i = l.items.find((x) => x.id === id); if (i) return { list: l, item: i }; }
    return {};
  }
  function toggleItem(id) {
    const { list, item } = findItem(id);
    if (!item) return;
    item.done = !item.done;
    item.doneAt = item.done ? Date.now() : null;
    save(); vibrate(item.done ? 12 : 6);
    renderList();
    const t = listTotals(list);
    if (item.done && t.left === 0 && t.n > 0) {
      confetti(60);
      toast('Все куплено! 🎉', 'Завершити', openFinish);
    }
  }
  let undoData = null;
  function deleteItem(id, silent) {
    const { list, item } = findItem(id);
    if (!item) return;
    const idx = list.items.indexOf(item);
    list.items.splice(idx, 1);
    save(); renderList(); renderSuggest();
    if (!silent) {
      undoData = { listId: list.id, items: [[item, idx]] };
      toast(`«${item.name}» видалено`, 'Скасувати', undo);
    }
  }
  function undo() {
    if (!undoData) return;
    if (undoData.list) {
      S.lists.splice(Math.min(undoData.index, S.lists.length), 0, undoData.list);
      S.cur = undoData.list.id;
    } else {
      const list = S.lists.find((l) => l.id === undoData.listId);
      if (list) undoData.items.slice().sort((a, b) => a[1] - b[1]).forEach(([it, i]) => list.items.splice(Math.min(i, list.items.length), 0, it));
    }
    undoData = null;
    save(); renderAll();
  }

  /* ================= theme & accent ================= */
  function applyTheme() {
    const root = document.documentElement;
    if (S.settings.theme === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', S.settings.theme);
    const c = L().color || '#10b981';
    root.style.setProperty('--accent', c);
    const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    root.style.setProperty('--accent-ink', lum > 0.68 ? '#111418' : '#ffffff');
    const bg = getComputedStyle(document.body).backgroundColor;
    $$('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg));
  }

  /* ================= list view ================= */
  const itemsEl = $('#items');
  let search = '';
  let shopping = false;
  let showDone = true;

  function renderHeader() {
    const l = L(), t = listTotals(l);
    $('#curEmoji').textContent = l.emoji;
    $('#curEmoji').style.background = l.color + '22';
    $('#curName').textContent = l.name;
    $('#curSub').textContent = t.n ? `${t.n} ${plural(t.n, P_ITEMS)}${S.lists.length > 1 ? ' · ' + S.lists.length + ' списки' : ''}` : 'Список порожній';
    const pct = t.n ? t.done / t.n : 0;
    $('#ringFg').style.strokeDashoffset = String(113.1 * (1 - pct));
    $('#ringTxt').textContent = Math.round(pct * 100) + '%';
    $('#sumLeft').textContent = t.left;
    $('#sumDone').textContent = t.done;
    $('#sumMoney').innerHTML = t.hasPrice
      ? `Разом <b>${money(t.total, t.hasEst)}</b>${t.bought ? ` · у кошику <b>${money(t.bought)}</b>` : ''}`
      : '<span style="color:var(--ink-3)">Додайте ціни — порахуємо суму</span>';
    const bb = $('#budgetBox');
    if (l.budget) {
      bb.hidden = false;
      const over = t.total > l.budget;
      bb.classList.toggle('over', over);
      $('#budgetFill').style.width = Math.min(100, (t.total / l.budget) * 100) + '%';
      $('#budgetTxt').textContent = over
        ? `Перевищено бюджет на ${money(t.total - l.budget)}`
        : `Бюджет ${money(l.budget)} · залишок ${money(l.budget - t.total)}`;
    } else bb.hidden = true;
    $$('.seg button', $('#filters')).forEach((b) => b.classList.toggle('on', b.dataset.filter === S.filter));
    $('#btnShopMode').classList.toggle('on', shopping);
  }

  function itemHTML(i, showCat) {
    const q = fmtQty(i);
    const meta = [];
    if (q) meta.push(`<span class="qty">${esc(q)}</span>`);
    if (showCat) meta.push(`<span>${CAT[i.cat] ? CAT[i.cat].e : ''}</span>`);
    if (i.by === 'claude' && !i.done) meta.push('<span title="Додав Claude">🤖 Claude</span>');
    if (i.note) meta.push(`<span>${esc(i.note)}</span>`);
    return `<div class="item${i.done ? ' done' : ''}" data-id="${i.id}">
      <div class="item-bg"></div>
      <div class="item-row">
        <button class="check" data-act="toggle" aria-label="${i.done ? 'Зняти позначку' : 'Позначити купленим'}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
        <div class="item-main" data-act="edit">
          <div class="item-name">${i.prio && !i.done ? '<span class="prio">🔥</span> ' : ''}${esc(i.name)}</div>
          ${meta.length ? `<div class="item-meta">${meta.join('')}</div>` : ''}
        </div>
        ${i.price != null ? `<div class="item-price">${money(i.price, i.est)}</div>` : ''}
      </div>
    </div>`;
  }

  function renderList(highlightId) {
    renderHeader();
    const l = L();
    const set = S.settings;
    if (!l.items.length) {
      const sugg = topSuggestions(12);
      itemsEl.innerHTML = `<div class="empty">
        <div class="big">${l.emoji}</div>
        <h3>Список порожній</h3>
        <p>Напишіть унизу, що треба купити.<br>Можна кілька через кому: <i>молоко 2л, хліб, яйця 10шт</i></p>
        <div class="chips">${sugg.map((n) => `<button class="chip" data-add="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>
        <p style="margin-top:22px">або почніть із шаблону</p>
        <div class="chips">${allTemplates().map((t) => `<button class="chip" data-tpl="${t.id}">${t.emoji} ${esc(t.name)}</button>`).join('')}</div>
      </div>`;
      return;
    }
    const q = norm(search);
    let items = l.items.filter((i) => S.filter === 'all' || (S.filter === 'todo' ? !i.done : i.done));
    if (q) items = items.filter((i) => norm(i.name).includes(q) || norm(i.note).includes(q));
    if (!items.length) {
      itemsEl.innerHTML = q
        ? `<div class="empty"><div class="big">🔍</div><h3>Нічого не знайдено</h3><p>Спробуйте інший запит</p></div>`
        : S.filter === 'todo'
          ? `<div class="empty"><div class="big">🎉</div><h3>Усе куплено!</h3><p>Завершіть покупки, щоб зберегти чек в історію.</p><button class="btn primary" data-act="finish">Завершити покупки</button></div>`
          : `<div class="empty"><div class="big">🧺</div><h3>Ще нічого не куплено</h3><p>Свайп праворуч або тап по колу — позначити куплене.</p></div>`;
      return;
    }
    const byOrder = (a, b) => (b.prio && !b.done) - (a.prio && !a.done) || (set.alpha ? a.name.localeCompare(b.name, 'uk') : a.t - b.t);
    const doneBottom = set.doneBottom || shopping;
    const group = set.group || shopping;
    let todo = doneBottom ? items.filter((i) => !i.done) : items.slice();
    const done = doneBottom ? items.filter((i) => i.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)) : [];
    let html = '';
    if (group) {
      const by = {};
      todo.forEach((i) => { (by[i.cat] = by[i.cat] || []).push(i); });
      S.catOrder.forEach((cid) => {
        const g = by[cid];
        if (!g) return;
        g.sort(byOrder);
        html += `<div class="group"><div class="group-h"><span>${CAT[cid].e}</span><span>${CAT[cid].name}</span><span class="gcount">${g.length}</span></div><div class="group-card">${g.map((i) => itemHTML(i)).join('')}</div></div>`;
      });
    } else if (todo.length) {
      todo.sort(byOrder);
      html += `<div class="group"><div class="group-card">${todo.map((i) => itemHTML(i, true)).join('')}</div></div>`;
    }
    if (done.length) {
      html += `<div class="group"><button class="done-toggle" data-act="toggle-done">✅ У кошику · ${done.length} <svg viewBox="0 0 24 24" style="width:16px;height:16px;transform:rotate(${showDone ? 180 : 0}deg)"><path d="M6 9l6 6 6-6"/></svg></button>${showDone ? `<div class="group-card">${done.map((i) => itemHTML(i, !group)).join('')}</div>` : ''}</div>`;
    }
    itemsEl.innerHTML = html;
    if (highlightId) {
      const el = itemsEl.querySelector(`[data-id="${highlightId}"]`);
      if (el) { el.classList.add('just-added'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    }
  }

  /* ---- swipe & taps on items ---- */
  let sw = null, suppressClick = false;
  itemsEl.addEventListener('pointerdown', (e) => {
    const it = e.target.closest('.item');
    if (!it || e.button > 0) return;
    sw = { it, row: it.querySelector('.item-row'), bg: it.querySelector('.item-bg'), x0: e.clientX, y0: e.clientY, dx: 0, dir: null };
  });
  itemsEl.addEventListener('pointermove', (e) => {
    if (!sw) return;
    const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
    if (!sw.dir) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        sw.dir = 'h'; sw.it.classList.add('dragging');
        try { sw.it.setPointerCapture(e.pointerId); } catch (er) {}
      } else if (Math.abs(dy) > 10) { sw = null; return; }
      else return;
    }
    sw.dx = dx;
    const done = sw.it.classList.contains('done');
    sw.row.style.transform = `translateX(${dx}px)`;
    if (dx > 0) { sw.bg.className = 'item-bg right'; sw.bg.innerHTML = `<span>${done ? '↩︎ Повернути' : '✓ Куплено'}</span>`; }
    else { sw.bg.className = 'item-bg left'; sw.bg.innerHTML = '<span>Видалити 🗑</span>'; }
    if (!sw.passed && Math.abs(dx) > 90) { sw.passed = true; vibrate(10); }
    if (Math.abs(dx) < 90) sw.passed = false;
  });
  const endSwipe = (cancel) => {
    if (!sw) return;
    const { it, row, dx, dir } = sw;
    sw = null;
    if (dir !== 'h') return;
    suppressClick = true; setTimeout(() => (suppressClick = false), 50);
    it.classList.remove('dragging');
    const id = it.dataset.id;
    if (!cancel && dx > 90) {
      row.style.transform = 'translateX(0)';
      setTimeout(() => toggleItem(id), 120);
    } else if (!cancel && dx < -90) {
      row.style.transform = 'translateX(-110%)';
      it.style.height = it.offsetHeight + 'px';
      setTimeout(() => { it.classList.add('removing'); }, 150);
      setTimeout(() => deleteItem(id), 380);
    } else row.style.transform = '';
  };
  itemsEl.addEventListener('pointerup', () => endSwipe(false));
  itemsEl.addEventListener('pointercancel', () => endSwipe(true));
  itemsEl.addEventListener('click', (e) => {
    if (suppressClick) return;
    const a = e.target.closest('[data-act],[data-add],[data-tpl]');
    if (!a) return;
    if (a.dataset.add) { addText(a.dataset.add); return; }
    if (a.dataset.tpl) { applyTemplate(a.dataset.tpl, L()); return; }
    const it = a.closest('.item');
    const act = a.dataset.act;
    if (act === 'toggle' || (shopping && act === 'edit')) toggleItem(it.dataset.id);
    else if (act === 'edit') openEdit(it.dataset.id);
    else if (act === 'toggle-done') { showDone = !showDone; renderList(); }
    else if (act === 'finish') openFinish();
  });

  /* ---- filters/search ---- */
  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (b) { S.filter = b.dataset.filter; save(); renderList(); }
  });
  $('#btnSearch').addEventListener('click', () => {
    const bar = $('#searchBar');
    bar.hidden = !bar.hidden;
    $('#btnSearch').classList.toggle('on', !bar.hidden);
    if (!bar.hidden) $('#searchInput').focus(); else { search = ''; $('#searchInput').value = ''; renderList(); }
  });
  $('#searchInput').addEventListener('input', (e) => { search = e.target.value; renderList(); });

  /* ================= add bar & suggestions ================= */
  const addInput = $('#addInput');
  function topSuggestions(n) {
    const inList = new Set(L().items.filter((i) => !i.done).map((i) => norm(i.name)));
    const fromStats = Object.values(S.stats)
      .filter((s) => !inList.has(norm(s.name)))
      .sort((a, b) => (b.n || 0) - (a.n || 0) || (b.t || 0) - (a.t || 0))
      .map((s) => s.name);
    const out = [];
    const seen = new Set();
    for (const nm of [...fromStats, ...POPULAR]) {
      const k = norm(nm);
      if (seen.has(k) || inList.has(k)) continue;
      seen.add(k); out.push(nm);
      if (out.length >= n) break;
    }
    return out;
  }
  function renderSuggest() {
    const box = $('#suggest');
    const raw = addInput.value;
    const lastPart = raw.split(/,(?!\d)|;/).pop().trim();
    const q = norm(lastPart);
    let list;
    if (!q) {
      list = document.activeElement === addInput ? topSuggestions(14) : [];
      box.innerHTML = list.map((n) => `<button type="button" class="sg" data-sg="${esc(n)}">+ ${esc(n)}</button>`).join('');
      return;
    }
    const pool = [...Object.values(S.stats).sort((a, b) => (b.n || 0) - (a.n || 0)).map((s) => s.name), ...POPULAR];
    const seen = new Set();
    list = [];
    const starts = [], contains = [];
    for (const nm of pool) {
      const k = norm(nm);
      if (seen.has(k) || k === q) continue;
      seen.add(k);
      if (k.startsWith(q)) starts.push(nm); else if (k.includes(q)) contains.push(nm);
    }
    list = [...starts, ...contains].slice(0, 10);
    box.innerHTML = list.map((n) => {
      const i = norm(n).indexOf(q);
      return `<button type="button" class="sg" data-sg="${esc(n)}">${esc(n.slice(0, i))}<b>${esc(n.slice(i, i + q.length))}</b>${esc(n.slice(i + q.length))}</button>`;
    }).join('');
  }
  addInput.addEventListener('input', renderSuggest);
  addInput.addEventListener('focus', renderSuggest);
  addInput.addEventListener('blur', () => setTimeout(renderSuggest, 150));
  $('#suggest').addEventListener('pointerdown', (e) => { if (e.target.closest('.sg')) e.preventDefault(); });
  $('#suggest').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sg]');
    if (!b) return;
    const raw = addInput.value;
    const parts = raw.split(/(,(?!\d)|;)/);
    const last = parts.pop() || '';
    const r = parseEntry(last) || {};
    const extra = [r.qty ? String(r.qty) + (r.unit || '') : '', r.price != null ? r.price + '₴' : ''].filter(Boolean).join(' ');
    const prefix = parts.join('');
    addText(prefix + (prefix ? ',' : '') + b.dataset.sg + (extra ? ' ' + extra : ''));
    addInput.value = '';
    renderSuggest();
  });
  $('#addForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (addText(addInput.value)) { addInput.value = ''; renderSuggest(); }
  });

  /* ---- voice ---- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    const mic = $('#btnMic');
    mic.hidden = false;
    let rec = null;
    mic.addEventListener('click', () => {
      if (rec) { rec.stop(); return; }
      try {
        rec = new SR();
        rec.lang = 'uk-UA'; rec.interimResults = true; rec.continuous = false;
        let finalText = '';
        rec.onresult = (ev) => {
          let interim = '';
          for (let k = ev.resultIndex; k < ev.results.length; k++) {
            if (ev.results[k].isFinal) finalText += ev.results[k][0].transcript; else interim += ev.results[k][0].transcript;
          }
          addInput.value = finalText + interim;
        };
        rec.onerror = (ev) => { if (ev.error !== 'aborted' && ev.error !== 'no-speech') toast('Голосове введення недоступне'); };
        rec.onend = () => {
          mic.classList.remove('rec'); rec = null;
          if (finalText.trim() && addText(finalText, true)) addInput.value = '';
        };
        rec.start(); mic.classList.add('rec'); vibrate(10);
        toast('Говоріть: «молоко, хліб і два кілограми яблук»');
      } catch (er) { rec = null; toast('Голосове введення недоступне'); }
    });
  }

  /* ================= sheets ================= */
  const sheet = $('#sheet'), backdrop = $('#backdrop'), sheetBody = $('#sheetBody');
  let sheetClose = null;
  function openSheet(html, onClose) {
    sheetBody.innerHTML = html;
    sheetBody.scrollTop = 0;
    sheet.style.transform = '';
    sheet.classList.add('show'); backdrop.classList.add('show');
    sheetClose = onClose || null;
    return sheetBody;
  }
  function closeSheet() {
    sheet.classList.remove('show'); backdrop.classList.remove('show');
    sheet.style.transform = '';
    if (document.activeElement && sheet.contains(document.activeElement)) document.activeElement.blur();
    const cb = sheetClose; sheetClose = null;
    if (cb) cb();
  }
  backdrop.addEventListener('click', closeSheet);
  // drag-down to close
  (() => {
    let y0 = null, dy = 0, drag = false;
    sheet.addEventListener('touchstart', (e) => {
      if (e.target.closest('input,textarea,select')) { y0 = null; return; }
      if (sheetBody.scrollTop > 0 && !e.target.closest('.grabber')) { y0 = null; return; }
      y0 = e.touches[0].clientY; dy = 0; drag = false;
    }, { passive: true });
    sheet.addEventListener('touchmove', (e) => {
      if (y0 == null) return;
      dy = e.touches[0].clientY - y0;
      if (!drag && dy > 10) { drag = true; sheet.style.transition = 'none'; }
      if (drag) { e.preventDefault(); sheet.style.transform = `translateY(${Math.max(0, dy)}px)`; }
    }, { passive: false });
    sheet.addEventListener('touchend', () => {
      if (y0 == null) return;
      sheet.style.transition = '';
      if (drag && dy > 110) closeSheet(); else sheet.style.transform = '';
      y0 = null; drag = false;
    });
  })();
  function confirmSheet({ title, text, ok = 'Так', danger = false }) {
    return new Promise((resolve) => {
      let done = false;
      openSheet(`<h2>${esc(title)}</h2>${text ? `<p class="sub" style="margin-top:-6px">${esc(text)}</p>` : ''}
        <div class="row-btns"><button class="btn" data-c="0">Скасувати</button><button class="btn ${danger ? 'danger' : 'primary'}" data-c="1">${esc(ok)}</button></div>`, () => { if (!done) resolve(false); });
      sheetBody.onclick = (e) => {
        const b = e.target.closest('[data-c]');
        if (!b) return;
        done = true; sheetBody.onclick = null; closeSheet(); resolve(b.dataset.c === '1');
      };
    });
  }

  /* ---- edit item ---- */
  function openEdit(id) {
    const { list, item } = findItem(id);
    if (!item) return;
    let unit = item.unit || '', cat = item.cat;
    const others = S.lists.filter((l) => l.id !== list.id);
    openSheet(`
      <h2>Редагувати</h2>
      <div class="field"><label>Назва</label><input id="eName" value="${esc(item.name)}" maxlength="80"></div>
      <div class="field-row">
        <div class="field"><label>Кількість</label><div class="stepper"><button type="button" data-step="-1">−</button><input id="eQty" inputmode="decimal" value="${item.qty != null ? String(item.qty).replace('.', ',') : ''}" placeholder="—"><button type="button" data-step="1">+</button></div></div>
        <div class="field"><label>Ціна за все, ${esc(S.settings.currency)}</label><input id="ePrice" inputmode="decimal" value="${item.price != null ? String(item.price).replace('.', ',') : ''}" placeholder="—"></div>
      </div>
      ${item.est ? '<p class="muted" style="margin:-4px 2px 12px">≈ ціна підставлена з минулої покупки</p>' : ''}
      <div class="field"><label>Одиниця</label><div class="unit-row" id="eUnits">${['', ...UNITS].map((u) => `<button type="button" data-u="${u}" class="${u === unit ? 'on' : ''}">${u || '—'}</button>`).join('')}</div></div>
      <div class="field"><label>Категорія</label><div class="cat-grid" id="eCats">${S.catOrder.map((c) => `<button type="button" class="cat-opt ${c === cat ? 'on' : ''}" data-cat="${c}"><span>${CAT[c].e}</span><span>${CAT[c].name}</span></button>`).join('')}</div></div>
      <div class="field"><label>Нотатка</label><input id="eNote" value="${esc(item.note)}" placeholder="Марка, жирність, «без лактози»…" maxlength="120"></div>
      <div class="menu">
        <label class="mi"><span class="mi-ico">🔥</span><span class="mi-text">Терміново<span class="mi-sub">Показувати першим у категорії</span></span><span class="switch"><input type="checkbox" id="ePrio" ${item.prio ? 'checked' : ''}><i></i></span></label>
        ${others.length ? `<div class="mi"><span class="mi-ico">↪︎</span><span class="mi-text">Перемістити до</span><select id="eMove" style="border:0;background:transparent;font-size:15px;max-width:50%;text-align:right"><option value="">${esc(list.name)}</option>${others.map((l) => `<option value="${l.id}">${l.emoji} ${esc(l.name)}</option>`).join('')}</select></div>` : ''}
      </div>
      <div class="row-btns"><button class="btn danger" data-act="del">Видалити</button><button class="btn primary" data-act="save">Зберегти</button></div>
    `);
    const qtyEl = $('#eQty', sheetBody);
    sheetBody.onclick = (e) => {
      const st = e.target.closest('[data-step]');
      if (st) {
        const stepMap = { кг: 0.5, г: 100, мл: 100, л: 0.5 };
        const step = stepMap[unit] || 1;
        const v = num(qtyEl.value) || 0;
        const nv = Math.max(0, round(v + step * Number(st.dataset.step)));
        qtyEl.value = nv ? String(nv).replace('.', ',') : '';
        vibrate(5); return;
      }
      const u = e.target.closest('[data-u]');
      if (u) { unit = u.dataset.u; $$('[data-u]', sheetBody).forEach((b) => b.classList.toggle('on', b === u)); return; }
      const c = e.target.closest('[data-cat]');
      if (c) { cat = c.dataset.cat; $$('[data-cat]', sheetBody).forEach((b) => b.classList.toggle('on', b === c)); return; }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'del') { sheetBody.onclick = null; closeSheet(); deleteItem(id); return; }
      if (a.dataset.act === 'save') {
        const name = $('#eName', sheetBody).value.trim();
        if (!name) { $('#eName', sheetBody).focus(); return; }
        const priceStr = $('#ePrice', sheetBody).value.trim();
        const newPrice = priceStr ? num(priceStr) : null;
        if (newPrice !== item.price) item.est = false;
        item.price = newPrice;
        if (item.price == null) item.est = false;
        item.name = cap(name);
        item.qty = num(qtyEl.value) || null;
        item.unit = unit || null;
        const catChanged = cat !== item.cat;
        item.cat = cat;
        item.note = $('#eNote', sheetBody).value.trim();
        item.prio = $('#ePrio', sheetBody).checked;
        bumpStats(item, { count: false });
        const mv = $('#eMove', sheetBody);
        if (mv && mv.value) {
          const to = S.lists.find((l) => l.id === mv.value);
          list.items.splice(list.items.indexOf(item), 1);
          to.items.push(item);
          toast(`Переміщено до «${to.name}»`);
        } else if (catChanged) toast(`Запам'ятаю: «${item.name}» → ${CAT[cat].name}`);
        save(); sheetBody.onclick = null; closeSheet(); renderList();
      }
    };
  }

  /* ---- lists ---- */
  function openLists() {
    const html = `<h2>Мої списки</h2>
      <div class="menu">${S.lists.map((l) => {
        const t = listTotals(l);
        return `<button class="list-row ${l.id === S.cur ? 'cur' : ''}" data-list="${l.id}">
          <span class="ls-emoji" style="background:${l.color}26">${l.emoji}</span>
          <span class="mi-text"><b>${esc(l.name)}</b>
            <span class="mi-sub">${t.n ? `${t.left} з ${t.n} залишилось` : 'порожній'}${t.hasPrice ? ' · ' + money(t.total, t.hasEst) : ''}</span>
            ${t.n ? `<span class="mini-bar"><i style="width:${(t.done / t.n) * 100}%;background:${l.color}"></i></span>` : ''}
          </span>
          ${l.id === S.cur ? '<span class="mi-end" style="color:' + l.color + '">●</span>' : ''}
        </button>`;
      }).join('')}</div>
      <button class="btn primary block" data-act="new">+ Новий список</button>
      <div class="menu-title">Новий список із шаблону</div>
      <div class="menu">${allTemplates().map((t) => `<button data-newtpl="${t.id}"><span class="mi-ico">${t.emoji}</span><span class="mi-text">${esc(t.name)}<span class="mi-sub">${t.items.length} ${plural(t.items.length, P_ITEMS)}</span></span><span class="mi-end">›</span></button>`).join('')}</div>`;
    openSheet(html);
    sheetBody.onclick = (e) => {
      const b = e.target.closest('[data-list],[data-act],[data-newtpl]');
      if (!b) return;
      sheetBody.onclick = null;
      if (b.dataset.list) { S.cur = b.dataset.list; S.filter = 'all'; save(); closeSheet(); renderAll(); }
      else if (b.dataset.act === 'new') openListEdit(null);
      else if (b.dataset.newtpl) {
        const t = allTemplates().find((x) => x.id === b.dataset.newtpl);
        const l = newList(t.name, t.emoji, LIST_COLORS[S.lists.length % LIST_COLORS.length]);
        S.lists.push(l); S.cur = l.id;
        applyTemplate(t.id, l, true);
        closeSheet(); renderAll();
      }
    };
  }
  function openListEdit(listId) {
    const l = listId ? S.lists.find((x) => x.id === listId) : null;
    let emoji = l ? l.emoji : '🛒', color = l ? l.color : LIST_COLORS[S.lists.length % LIST_COLORS.length];
    openSheet(`<h2>${l ? 'Редагувати список' : 'Новий список'}</h2>
      <div class="field"><label>Назва</label><input id="lName" value="${l ? esc(l.name) : ''}" placeholder="Напр. Продукти на вихідні" maxlength="40"></div>
      <div class="field"><label>Іконка</label><div class="emoji-pick">${LIST_EMOJI.map((e) => `<button type="button" data-e="${e}" class="${e === emoji ? 'on' : ''}">${e}</button>`).join('')}</div></div>
      <div class="field"><label>Колір</label><div class="swatches">${LIST_COLORS.map((c) => `<button type="button" data-col="${c}" style="background:${c}" class="${c === color ? 'on' : ''}" aria-label="Колір ${c}"></button>`).join('')}</div></div>
      <div class="field"><label>Бюджет, ${esc(S.settings.currency)} (необовʼязково)</label><input id="lBudget" inputmode="decimal" value="${l && l.budget ? l.budget : ''}" placeholder="Напр. 1500"></div>
      <div class="row-btns"><button class="btn" data-act="cancel">Скасувати</button><button class="btn primary" data-act="save">${l ? 'Зберегти' : 'Створити'}</button></div>`);
    if (!l) setTimeout(() => $('#lName', sheetBody)?.focus(), 350);
    sheetBody.onclick = (e) => {
      const em = e.target.closest('[data-e]');
      if (em) { emoji = em.dataset.e; $$('[data-e]', sheetBody).forEach((b) => b.classList.toggle('on', b === em)); return; }
      const co = e.target.closest('[data-col]');
      if (co) { color = co.dataset.col; $$('[data-col]', sheetBody).forEach((b) => b.classList.toggle('on', b === co)); return; }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'cancel') { sheetBody.onclick = null; closeSheet(); return; }
      const name = $('#lName', sheetBody).value.trim() || 'Новий список';
      const budget = num($('#lBudget', sheetBody).value) || null;
      if (l) Object.assign(l, { name, emoji, color, budget });
      else { const nl = newList(name, emoji, color); nl.budget = budget; S.lists.push(nl); S.cur = nl.id; S.filter = 'all'; }
      save(); sheetBody.onclick = null; closeSheet(); renderAll();
    };
  }
  function openListMenu() {
    const l = L(), t = listTotals(l);
    const item = (act, ico, text, sub, cls = '') => `<button data-act="${act}" class="${cls}"><span class="mi-ico">${ico}</span><span class="mi-text">${text}${sub ? `<span class="mi-sub">${sub}</span>` : ''}</span></button>`;
    openSheet(`<h2>${l.emoji} ${esc(l.name)}</h2>
      <div class="menu">
        ${item('share', '📤', 'Поділитися списком', 'Посилання відкриє список у «Кошику»')}
        ${item('copy', '📋', 'Скопіювати як текст', 'Для месенджера або нотаток')}
      </div>
      <div class="menu">
        ${item('edit', '✏️', 'Назва, іконка, колір, бюджет')}
        ${item('tpl-add', '🧩', 'Додати з шаблону')}
        ${item('tpl-save', '💾', 'Зберегти як шаблон', 'Щоб швидко повторювати такий список')}
        ${item('dup', '📑', 'Дублювати список')}
      </div>
      <div class="menu">
        ${t.left ? item('all-done', '✅', 'Позначити все купленим') : ''}
        ${t.done ? item('all-undone', '↩️', 'Зняти всі позначки') : ''}
        ${t.done ? item('clear-done', '🧹', `Прибрати куплене (${t.done})`) : ''}
        ${t.n ? item('clear', '🗑', 'Очистити список', '', 'danger') : ''}
        ${S.lists.length > 1 ? item('delete', '❌', 'Видалити список', '', 'danger') : ''}
      </div>`);
    sheetBody.onclick = async (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      sheetBody.onclick = null;
      if (act === 'share') { closeSheet(); shareList(l); }
      else if (act === 'copy') { closeSheet(); copyText(listText(l)).then((ok) => toast(ok ? 'Скопійовано' : 'Не вдалося скопіювати')); }
      else if (act === 'edit') openListEdit(l.id);
      else if (act === 'tpl-add') openTemplatePicker();
      else if (act === 'tpl-save') {
        if (!l.items.length) { closeSheet(); toast('Список порожній'); return; }
        S.templates.unshift({ id: 'u' + uid(), name: l.name, emoji: l.emoji, items: l.items.map((i) => [i.name, i.qty, i.unit, i.cat]) });
        save(); closeSheet(); toast(`Шаблон «${l.name}» збережено`);
      } else if (act === 'dup') {
        const nl = clone(l); nl.id = uid(); nl.name = l.name + ' (копія)'; nl.t = Date.now();
        nl.items.forEach((i) => { i.id = uid(); i.done = false; i.doneAt = null; });
        S.lists.push(nl); S.cur = nl.id; save(); closeSheet(); renderAll(); toast('Список продубльовано');
      } else if (act === 'all-done') { l.items.forEach((i) => { if (!i.done) { i.done = true; i.doneAt = Date.now(); } }); save(); closeSheet(); renderList(); }
      else if (act === 'all-undone') { l.items.forEach((i) => { i.done = false; i.doneAt = null; }); save(); closeSheet(); renderList(); }
      else if (act === 'clear-done') {
        undoData = { listId: l.id, items: l.items.map((i, k) => [i, k]).filter(([i]) => i.done) };
        l.items = l.items.filter((i) => !i.done); save(); closeSheet(); renderList();
        toast('Куплене прибрано', 'Скасувати', undo);
      } else if (act === 'clear') {
        undoData = { listId: l.id, items: l.items.map((i, k) => [i, k]) };
        l.items = []; save(); closeSheet(); renderList(); renderSuggest();
        toast('Список очищено', 'Скасувати', undo);
      } else if (act === 'delete') {
        const ok = await confirmSheet({ title: `Видалити «${l.name}»?`, text: `${t.n} ${plural(t.n, P_ITEMS)} буде видалено.`, ok: 'Видалити', danger: true });
        if (!ok) return;
        const index = S.lists.indexOf(l);
        S.lists.splice(index, 1); S.cur = S.lists[0].id;
        undoData = { list: l, index };
        save(); renderAll(); toast('Список видалено', 'Скасувати', undo);
      }
    };
  }

  /* ---- templates ---- */
  const allTemplates = () => [...S.templates, ...TEMPLATES];
  function applyTemplate(tid, list, quiet) {
    const t = allTemplates().find((x) => x.id === tid);
    if (!t) return;
    let n = 0;
    t.items.forEach(([name, qty, unit, cat]) => { addItem({ name, qty: qty || null, unit: unit || null, price: null, cat: cat || null }, list); n++; });
    save(); renderAll();
    if (!quiet) toast(`Додано ${n} ${plural(n, P_ITEMS)} з «${t.name}»`);
    else toast(`Створено список «${t.name}»`);
  }
  function openTemplatePicker() {
    openSheet(`<h2>Додати з шаблону</h2><p class="sub">Позиції додадуться в «${esc(L().name)}»</p>
      <div class="menu">${allTemplates().map((t) => `<button data-tpl="${t.id}"><span class="mi-ico">${t.emoji}</span><span class="mi-text">${esc(t.name)}<span class="mi-sub">${esc(t.items.slice(0, 4).map((x) => x[0]).join(', '))}${t.items.length > 4 ? '…' : ''}</span></span><span class="mi-end">+${t.items.length}</span></button>`).join('')}</div>`);
    sheetBody.onclick = (e) => {
      const b = e.target.closest('[data-tpl]');
      if (!b) return;
      sheetBody.onclick = null; closeSheet(); applyTemplate(b.dataset.tpl, L());
    };
  }

  /* ---- share ---- */
  function listText(l) {
    const todo = l.items.filter((i) => !i.done);
    const src = todo.length ? todo : l.items;
    const lines = [`${l.emoji} ${l.name}`];
    S.catOrder.forEach((c) => {
      src.filter((i) => i.cat === c).forEach((i) => {
        const q = fmtQty(i);
        lines.push(`▫️ ${i.name}${q ? ' — ' + q : ''}${i.note ? ' (' + i.note + ')' : ''}`);
      });
    });
    return lines.join('\n');
  }
  const b64u = (bytes) => { let s = ''; bytes.forEach((b) => (s += String.fromCharCode(b))); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (str) => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
  async function encodeList(l) {
    const todo = l.items.filter((i) => !i.done);
    const src = todo.length ? todo : l.items;
    const data = { n: l.name, e: l.emoji, c: l.color, i: src.map((i) => [i.name, i.qty || 0, i.unit || '', i.est ? 0 : i.price || 0, i.cat, i.note || '', i.prio ? 1 : 0]) };
    let bytes = new TextEncoder().encode(JSON.stringify(data));
    let p = 'j';
    if (window.CompressionStream) {
      try {
        const st = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
        bytes = new Uint8Array(await new Response(st).arrayBuffer()); p = 'z';
      } catch (e) {}
    }
    return p + b64u(bytes);
  }
  async function decodeList(code) {
    let bytes = unb64u(code.slice(1));
    if (code[0] === 'z') {
      const st = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      bytes = new Uint8Array(await new Response(st).arrayBuffer());
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (er) {}
      ta.remove(); return ok;
    }
  }
  async function shareList(l) {
    if (!l.items.length) { toast('Список порожній'); return; }
    const code = await encodeList(l);
    const url = location.origin + location.pathname + '#import=' + code;
    const text = listText(l);
    if (navigator.share) {
      try { await navigator.share({ title: l.name, text: text + '\n\nВідкрити в «Кошику» 👇', url }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    const ok = await copyText(text + '\n\n' + url);
    toast(ok ? 'Посилання скопійовано' : 'Не вдалося поділитися');
  }
  async function checkImport() {
    const m = location.hash.match(/^#import=(.+)$/);
    if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    let d;
    try { d = await decodeList(decodeURIComponent(m[1])); } catch (e) { toast('Не вдалося відкрити посилання'); return; }
    if (!d || !Array.isArray(d.i)) return;
    openSheet(`<h2>${esc(d.e || '🛒')} ${esc(d.n || 'Список')}</h2><p class="sub">Вам надіслали список · ${d.i.length} ${plural(d.i.length, P_ITEMS)}</p>
      <div class="card" style="max-height:38vh;overflow:auto">${d.i.map((x) => `<div class="top-row"><span>${CAT[x[4]] ? CAT[x[4]].e : '📦'}</span><span class="nm">${esc(x[0])}</span><span class="c">${esc(fmtQty({ qty: x[1], unit: x[2] }))}</span></div>`).join('')}</div>
      <div class="menu"><button data-imp="new"><span class="mi-ico">➕</span><span class="mi-text">Створити новий список</span></button><button data-imp="cur"><span class="mi-ico">${L().emoji}</span><span class="mi-text">Додати в «${esc(L().name)}»</span></button></div>`);
    sheetBody.onclick = (e) => {
      const b = e.target.closest('[data-imp]');
      if (!b) return;
      sheetBody.onclick = null;
      let target = L();
      if (b.dataset.imp === 'new') {
        target = newList(String(d.n || 'Список').slice(0, 40), d.e || '🛒', LIST_COLORS.includes(d.c) ? d.c : LIST_COLORS[0]);
        S.lists.push(target); S.cur = target.id;
      }
      d.i.forEach((x) => addItem({ name: String(x[0]).slice(0, 80), qty: num(x[1]) || null, unit: x[2] || null, price: num(x[3]) || null, cat: CAT[x[4]] ? x[4] : null, note: String(x[5] || '').slice(0, 120), prio: !!x[6] }, target));
      save(); closeSheet(); renderAll(); toast('Список імпортовано');
    };
  }

  /* ================= shopping mode & finish ================= */
  let wakeLock = null;
  async function setWake(on) {
    try {
      if (on && S.settings.wake && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
      else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && shopping) setWake(true); });
  function setShopping(on) {
    shopping = on;
    document.body.classList.toggle('shopping', on);
    setWake(on);
    if (on) { S.filter = 'all'; search = ''; $('#searchBar').hidden = true; $('#btnSearch').classList.remove('on'); toast('Режим покупок: тап — куплено. Екран не згасне'); }
    renderList();
  }
  $('#btnShopMode').addEventListener('click', () => setShopping(!shopping));
  $('#btnExitShop').addEventListener('click', () => setShopping(false));
  $('#btnFinishShop').addEventListener('click', openFinish);

  function openFinish() {
    const l = L();
    const done = l.items.filter((i) => i.done);
    if (!done.length) { toast('Спочатку позначте куплене'); return; }
    const sum = done.reduce((s, i) => s + (i.price || 0), 0);
    const stores = [...new Set(S.history.map((h) => h.store).filter(Boolean))].slice(0, 20);
    openSheet(`<div class="celebrate"><div class="big">🧾</div><h2 style="margin:4px 0">Завершити покупки</h2><p class="sub" style="margin:0 0 14px">${done.length} ${plural(done.length, P_ITEMS)} у кошику</p></div>
      <div class="field"><label>Сума чека, ${esc(S.settings.currency)}</label><input id="fSum" inputmode="decimal" value="${sum ? String(Math.round(sum * 100) / 100).replace('.', ',') : ''}" placeholder="Скільки заплатили?" style="font-size:22px;font-weight:700"></div>
      <div class="field"><label>Магазин (необовʼязково)</label><input id="fStore" list="storeList" placeholder="АТБ, Сільпо, ринок…" maxlength="40"><datalist id="storeList">${stores.map((s) => `<option value="${esc(s)}">`).join('')}</datalist></div>
      <p class="muted">Куплені позиції збережуться в історію і зникнуть зі списку. Некуплені залишаться.</p>
      <div class="row-btns"><button class="btn" data-act="cancel">Скасувати</button><button class="btn primary" data-act="ok">Зберегти чек</button></div>`);
    sheetBody.onclick = (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      sheetBody.onclick = null;
      if (b.dataset.act === 'cancel') { closeSheet(); return; }
      const total = num($('#fSum', sheetBody).value) || sum || 0;
      const store = $('#fStore', sheetBody).value.trim();
      S.history.unshift({
        id: uid(), t: Date.now(), list: l.name, emoji: l.emoji, store, total,
        items: done.map((i) => ({ name: i.name, qty: i.qty, unit: i.unit, price: i.est ? null : i.price, cat: i.cat })),
      });
      done.forEach((i) => bumpStats(i, { count: false }));
      l.items = l.items.filter((i) => !i.done);
      save(); closeSheet();
      if (shopping) setShopping(false);
      renderAll();
      confetti(160);
      toast(`Чек на ${money(total)} збережено 🎉`);
    };
  }

  /* ================= history ================= */
  function renderHistory() {
    const body = $('#historyBody');
    if (!S.history.length) {
      body.innerHTML = `<div class="empty"><div class="big">🧾</div><h3>Історія порожня</h3><p>Позначте куплене і натисніть «Завершити покупки» — чек збережеться тут.</p></div>`;
      return;
    }
    let html = '', curKey = '';
    const monthSums = {};
    S.history.forEach((h) => { const d = new Date(h.t); const k = d.getFullYear() + '-' + d.getMonth(); monthSums[k] = (monthSums[k] || 0) + (h.total || 0); });
    S.history.forEach((h) => {
      const d = new Date(h.t);
      const k = d.getFullYear() + '-' + d.getMonth();
      if (k !== curKey) {
        curKey = k;
        html += `<div class="month-h"><span>${MONTHS_FULL[d.getMonth()]} ${d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() : ''}</span><span>${money(monthSums[k])}</span></div>`;
      }
      html += `<div class="card"><button class="trip" data-trip="${h.id}"><span class="trip-ico">${h.emoji || '🛒'}</span><span class="trip-main"><div class="trip-title">${esc(h.store || h.list)}</div><div class="trip-sub">${d.getDate()} ${MONTHS_GEN[d.getMonth()]}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} · ${h.items.length} ${plural(h.items.length, P_ITEMS)}</div></span><span class="trip-sum">${money(h.total)}</span></button></div>`;
    });
    body.innerHTML = html;
  }
  $('#historyBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-trip]');
    if (b) openTrip(b.dataset.trip);
  });
  function openTrip(id) {
    const h = S.history.find((x) => x.id === id);
    if (!h) return;
    const d = new Date(h.t);
    openSheet(`<h2>${h.emoji || '🛒'} ${esc(h.store || h.list)}</h2><p class="sub">${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()} · список «${esc(h.list)}»</p>
      <div class="card">${h.items.map((i) => `<div class="top-row"><span>${CAT[i.cat] ? CAT[i.cat].e : '📦'}</span><span class="nm">${esc(i.name)}</span><span class="c">${esc(fmtQty(i))}</span>${i.price != null ? `<span class="c">${money(i.price)}</span>` : ''}</div>`).join('')}
      <div class="top-row" style="font-weight:700"><span class="nm">Разом</span><span>${money(h.total)}</span></div></div>
      <button class="btn primary block" data-act="repeat">🔁 Купити знову — додати в «${esc(L().name)}»</button>
      <div class="row-btns"><button class="btn danger" data-act="del">Видалити запис</button></div>`);
    sheetBody.onclick = async (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      sheetBody.onclick = null;
      if (b.dataset.act === 'repeat') {
        h.items.forEach((i) => addItem({ name: i.name, qty: i.qty, unit: i.unit, price: null, cat: i.cat }));
        save(); closeSheet(); switchView('list'); renderAll(); toast(`Додано ${h.items.length} ${plural(h.items.length, P_ITEMS)}`);
      } else if (b.dataset.act === 'del') {
        const ok = await confirmSheet({ title: 'Видалити запис?', text: 'Він зникне з історії та статистики.', ok: 'Видалити', danger: true });
        if (!ok) return;
        S.history = S.history.filter((x) => x.id !== id); save(); renderHistory(); toast('Запис видалено');
      }
    };
  }

  /* ================= stats ================= */
  let selBar = null;
  function renderStats() {
    const body = $('#statsBody');
    const H = S.history;
    if (!H.length) {
      body.innerHTML = `<div class="empty"><div class="big">📊</div><h3>Ще немає даних</h3><p>Статистика зʼявиться після першого завершеного походу в магазин.</p></div>`;
      return;
    }
    const now = new Date();
    const mk = (d) => d.getFullYear() * 12 + d.getMonth();
    const cur = mk(now);
    const byMonth = {};
    H.forEach((h) => { const k = mk(new Date(h.t)); byMonth[k] = (byMonth[k] || 0) + (h.total || 0); });
    const thisM = byMonth[cur] || 0, prevM = byMonth[cur - 1] || 0;
    const tripsM = H.filter((h) => mk(new Date(h.t)) === cur).length;
    const avg = H.reduce((s, h) => s + (h.total || 0), 0) / H.length;
    const itemsTotal = H.reduce((s, h) => s + h.items.length, 0);
    const delta = prevM ? Math.round(((thisM - prevM) / prevM) * 100) : null;

    const months = [];
    for (let k = cur - 5; k <= cur; k++) months.push({ k, v: byMonth[k] || 0, label: MONTHS[((k % 12) + 12) % 12] });
    const max = Math.max(...months.map((m) => m.v), 1);
    if (selBar == null) selBar = cur;

    const catCount = {};
    const itemCount = {};
    H.forEach((h) => h.items.forEach((i) => {
      catCount[i.cat] = (catCount[i.cat] || 0) + 1;
      const k = norm(i.name);
      const e = itemCount[k] || (itemCount[k] = { name: i.name, n: 0, price: null });
      e.n++; if (i.price != null) e.price = i.price;
    }));
    const cats = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
    const catMax = cats.length ? cats[0][1] : 1;
    const top = Object.values(itemCount).sort((a, b) => b.n - a.n).slice(0, 8);
    const storeSum = {};
    H.forEach((h) => { if (h.store) storeSum[h.store] = (storeSum[h.store] || 0) + (h.total || 0); });
    const stores = Object.entries(storeSum).sort((a, b) => b[1] - a[1]).slice(0, 5);

    body.innerHTML = `
      <div class="tiles">
        <div class="tile"><div class="t-label">Цього місяця</div><div class="t-val">${money(thisM)}</div><div class="t-delta">${delta == null ? 'перший місяць' : (delta > 0 ? '▲ ' : delta < 0 ? '▼ ' : '') + Math.abs(delta) + '% до минулого'}</div></div>
        <div class="tile"><div class="t-label">Середній чек</div><div class="t-val">${money(Math.round(avg))}</div><div class="t-delta">за ${H.length} ${plural(H.length, ['похід', 'походи', 'походів'])}</div></div>
        <div class="tile"><div class="t-label">Походів за місяць</div><div class="t-val">${tripsM}</div><div class="t-delta">${tripsM ? 'у середньому ' + money(Math.round(thisM / tripsM)) : '—'}</div></div>
        <div class="tile"><div class="t-label">Куплено позицій</div><div class="t-val">${itemsTotal}</div><div class="t-delta">за весь час</div></div>
      </div>
      <div class="card"><h3>Витрати за місяцями</h3>
        <div class="bars" id="bars">${months.map((m) => `<button class="bar ${m.k === cur ? 'cur' : ''} ${m.k === selBar ? 'sel' : ''}" data-bar="${m.k}" aria-label="${m.label}: ${money(m.v)}"><span class="bv">${money(m.v)}</span><span class="b" style="height:${(m.v / max) * 100}%"></span></button>`).join('')}</div>
        <div class="bars-base"></div>
        <div class="bars" style="height:auto;padding:6px 0 0">${months.map((m) => `<div class="bar" style="height:auto"><span class="bl">${m.label}</span></div>`).join('')}</div>
      </div>
      <div class="card"><h3>Категорії <span class="muted" style="font-weight:500">· кількість покупок</span></h3>
        ${cats.slice(0, 8).map(([c, n]) => `<div class="hbar"><div class="hbar-top"><span>${CAT[c] ? CAT[c].e + ' ' + CAT[c].name : c}</span><span>${n}</span></div><div class="hbar-track"><i style="width:${(n / catMax) * 100}%"></i></div></div>`).join('')}
      </div>
      <div class="card"><h3>Найчастіше купуєте</h3>
        ${top.map((t, k) => `<div class="top-row"><span class="n">${k + 1}</span><span class="nm">${esc(t.name)}</span><span class="c">×${t.n}</span>${t.price != null ? `<span class="c">${money(t.price)}</span>` : ''}</div>`).join('')}
      </div>
      ${stores.length ? `<div class="card"><h3>Магазини</h3>${stores.map(([s, v]) => `<div class="top-row"><span class="nm">${esc(s)}</span><span class="c">${money(v)}</span></div>`).join('')}</div>` : ''}
    `;
  }
  $('#statsBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bar]');
    if (!b) return;
    selBar = Number(b.dataset.bar);
    $$('[data-bar]', $('#statsBody')).forEach((x) => x.classList.toggle('sel', x === b));
  });

  /* ================= settings ================= */
  function renderSettings() {
    const s = S.settings;
    const sw = (key, title, sub) => `<label class="mi"><span class="mi-text">${title}${sub ? `<span class="mi-sub">${sub}</span>` : ''}</span><span class="switch"><input type="checkbox" data-set="${key}" ${s[key] ? 'checked' : ''}><i></i></span></label>`;
    $('#settingsBody').innerHTML = `
      ${!isStandalone() ? `<div class="card install-card"><img src="icons/icon-180.png" alt=""><div><b>Встановіть «Кошик» на iPhone</b><p>У Safari натисніть <svg class="kbd-share" viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg> «Поділитися» → «На початковий екран». Працює офлайн, як звичайний застосунок.</p></div></div>` : ''}
      <div class="menu-title">Вигляд</div>
      <div class="menu"><div class="mi"><span class="mi-text">Тема</span>
        <div class="seg" style="flex:0 0 210px" id="themeSeg">${[['auto', 'Авто'], ['light', 'Світла'], ['dark', 'Темна']].map(([v, t]) => `<button data-theme-v="${v}" class="${s.theme === v ? 'on' : ''}">${t}</button>`).join('')}</div></div></div>
      <div class="menu-title">Список</div>
      <div class="menu">
        ${sw('group', 'Групувати за категоріями', 'Як відділи в магазині')}
        ${sw('doneBottom', 'Куплене — вниз', 'Окремий блок «У кошику»')}
        ${sw('alpha', 'Сортувати за алфавітом', 'Інакше — за порядком додавання')}
        ${sw('estimate', 'Підставляти минулі ціни', 'Прогноз суми ще до магазину')}
        ${sw('wake', 'Не гасити екран', 'У режимі покупок')}
        <button data-act="cat-order"><span class="mi-text">Порядок категорій<span class="mi-sub">Під маршрут вашого магазину</span></span><span class="mi-end">›</span></button>
        <div class="mi"><span class="mi-text">Валюта</span><select data-set-sel="currency" style="border:0;background:transparent;font-size:16px">${['₴', '$', '€', 'zł', '£'].map((c) => `<option ${c === s.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      </div>
      <div class="menu-title">🤖 Claude-асистент</div>
      ${inboxOn() ? `<div class="menu">
        <div class="mi"><span class="mi-ico">🤖</span><span class="mi-text">${S.inbox.url ? 'Конектор підключено' : 'Канал підключено'}<span class="mi-sub">${S.inbox.err ? esc(S.inbox.err) : S.inbox.checked ? 'Перевірено о ' + new Date(S.inbox.checked).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }) : 'Ще не перевірялось'}</span></span></div>
        <button data-act="inbox-check"><span class="mi-ico">🔄</span><span class="mi-text">Перевірити зараз</span></button>
        <button data-act="inbox-off" class="danger"><span class="mi-ico">⛔</span><span class="mi-text">Відключити</span></button>
      </div>
      <p class="muted" style="margin:-6px 4px 0">Напишіть Claude в будь-якому чаті: «додай молоко і хліб» — товари зʼявляться тут за хвилину (позначені 🤖).${S.inbox.url ? ' Claude також бачить, що у вас у списках.' : ''}</p>`
      : `<div class="card"><p class="muted" style="margin:0 0 10px">Вставте посилання конектора, яке дав вам Claude. Після цього можна писати Claude «додай молоко, хліб» — і товари самі зʼявляться у списку.</p>
        <div class="field" style="margin-bottom:10px"><input id="inboxCode" placeholder="https://…workers.dev/…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
        <button class="btn primary block" data-act="inbox-on">Підключити</button></div>`}
      ${S.templates.length ? `<div class="menu-title">Мої шаблони</div><div class="menu">${S.templates.map((t) => `<div class="mi"><span class="mi-ico">${t.emoji}</span><span class="mi-text">${esc(t.name)}<span class="mi-sub">${t.items.length} ${plural(t.items.length, P_ITEMS)}</span></span><button class="btn danger" style="padding:7px 12px;font-size:14px" data-deltpl="${t.id}">Видалити</button></div>`).join('')}</div>` : ''}
      <div class="menu-title">Дані</div>
      <div class="menu">
        <button data-act="export"><span class="mi-ico">⬇️</span><span class="mi-text">Резервна копія<span class="mi-sub">Зберегти всі списки й історію у файл</span></span></button>
        <button data-act="import"><span class="mi-ico">⬆️</span><span class="mi-text">Відновити з файлу</span></button>
        <button data-act="forget"><span class="mi-ico">🧠</span><span class="mi-text">Забути підказки<span class="mi-sub">${Object.keys(S.stats).length} запамʼятованих товарів</span></span></button>
        <button data-act="reset" class="danger"><span class="mi-ico">⚠️</span><span class="mi-text">Скинути все</span></button>
      </div>
      <div class="menu-title">Підказки</div>
      <div class="card muted" style="line-height:1.55">
        <b style="color:var(--ink)">Швидке додавання.</b> Пишіть кілька товарів через кому: <i>молоко 2л, яйця 10шт, хліб за 32грн</i>. Знак <b>!</b> позначає терміново.<br>
        <b style="color:var(--ink)">Свайпи.</b> Праворуч — куплено, ліворуч — видалити. Тап по назві — редагувати.<br>
        <b style="color:var(--ink)">Режим покупок 🛒</b> — великі кнопки, екран не гасне, в кінці — збереження чека.<br>
        <b style="color:var(--ink)">Спільні списки.</b> «⋯ → Поділитися» створює посилання, яке відкриє список у «Кошику» на іншому телефоні.
      </div>
      <p class="muted" style="text-align:center;margin:20px 0 8px">Кошик v${VERSION} · дані зберігаються лише на цьому пристрої</p>
      <input type="file" id="importFile" accept="application/json,.json" hidden>
    `;
  }
  $('#settingsBody').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.set) { S.settings[t.dataset.set] = t.checked; save(); renderList(); }
    if (t.dataset.setSel) { S.settings[t.dataset.setSel] = t.value; save(); renderAll(); }
    if (t.id === 'importFile' && t.files[0]) importBackup(t.files[0]);
  });
  $('#settingsBody').addEventListener('click', async (e) => {
    const th = e.target.closest('[data-theme-v]');
    if (th) { S.settings.theme = th.dataset.themeV; save(); applyTheme(); renderSettings(); return; }
    const dt = e.target.closest('[data-deltpl]');
    if (dt) { S.templates = S.templates.filter((t) => t.id !== dt.dataset.deltpl); save(); renderSettings(); toast('Шаблон видалено'); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'inbox-on') {
      const code = parseInboxCode($('#inboxCode').value);
      if (!code) { toast('Це не схоже на посилання конектора'); return; }
      S.inbox = Object.assign({ id: null, url: null, seen: [], checked: null, err: null }, code); save();
      const ok = await pollInbox(true);
      if (ok && !S.inbox.err) { toast('🤖 Підключено! Пишіть Claude «додай …»'); syncSnapshot(true); }
      renderSettings();
    } else if (act === 'inbox-check') { pollInbox(true); syncSnapshot(true); }
    else if (act === 'inbox-off') { S.inbox = { id: null, url: null, seen: [], checked: null, err: null }; save(); renderSettings(); toast('Відключено'); }
    else if (act === 'cat-order') openCatOrder();
    else if (act === 'export') exportBackup();
    else if (act === 'import') $('#importFile').click();
    else if (act === 'forget') {
      if (await confirmSheet({ title: 'Забути підказки?', text: 'Автодоповнення, вивчені категорії й ціни буде скинуто. Списки та історія залишаться.', ok: 'Забути', danger: true })) {
        S.stats = {}; save(); renderSettings(); renderSuggest(); toast('Підказки очищено');
      }
    } else if (act === 'reset') {
      if (await confirmSheet({ title: 'Скинути все?', text: 'Усі списки, історія й налаштування будуть видалені безповоротно. Радимо спершу зробити резервну копію.', ok: 'Скинути', danger: true })) {
        S = defaultState(); S.installHint = true; save(); renderAll(); switchView('list'); toast('Дані скинуто');
      }
    }
  });
  function openCatOrder() {
    const draw = () => {
      sheetBody.innerHTML = `<h2>Порядок категорій</h2><p class="sub">Розставте, як ідете магазином — список групуватиметься в цьому порядку.</p>
        <div class="menu">${S.catOrder.map((c, k) => `<div class="cat-order-row"><span class="e">${CAT[c].e}</span><span class="t">${CAT[c].name}</span>
          <button data-mv="${k}" data-d="-1" ${k === 0 ? 'disabled' : ''} aria-label="Вище"><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button>
          <button data-mv="${k}" data-d="1" ${k === S.catOrder.length - 1 ? 'disabled' : ''} aria-label="Нижче"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></div>`).join('')}</div>
        <div class="row-btns"><button class="btn" data-act="reset">Типовий порядок</button><button class="btn primary" data-act="done">Готово</button></div>`;
    };
    openSheet('');
    draw();
    sheetBody.onclick = (e) => {
      const m = e.target.closest('[data-mv]');
      if (m) {
        const k = Number(m.dataset.mv), d = Number(m.dataset.d);
        const arr = S.catOrder;
        [arr[k], arr[k + d]] = [arr[k + d], arr[k]];
        save(); const st = sheetBody.scrollTop; draw(); sheetBody.scrollTop = st; vibrate(5); return;
      }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'reset') { S.catOrder = CATS.map((c) => c.id); save(); draw(); return; }
      sheetBody.onclick = null; closeSheet(); renderList();
    };
  }
  async function exportBackup() {
    const data = JSON.stringify({ app: 'koshyk', version: VERSION, exported: new Date().toISOString(), state: S }, null, 1);
    const name = `koshyk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([data], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Кошик — резервна копія' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Файл збережено');
  }
  function importBackup(file) {
    const fr = new FileReader();
    fr.onload = async () => {
      try {
        const d = JSON.parse(fr.result);
        const st = d.state || d;
        if (!st.lists) throw new Error('bad');
        const ok = await confirmSheet({ title: 'Відновити дані?', text: `Знайдено ${st.lists.length} списків і ${(st.history || []).length} чеків. Поточні дані буде замінено.`, ok: 'Відновити' });
        if (!ok) return;
        S = migrate(st); save(); renderAll(); toast('Дані відновлено');
      } catch (e) { toast('Це не схоже на резервну копію Кошика'); }
      $('#importFile').value = '';
    };
    fr.readAsText(file);
  }

  /* ================= Claude inbox (items sent from chat) ================= */
  // Two kinds of channel: a connector URL (Cloudflare Worker, used by any Claude chat) or a legacy gist id.
  function parseInboxCode(s) {
    s = String(s || '').trim();
    const u = s.match(/https?:\/\/[^\s]+/i);
    if (u && !/gist\.github/i.test(u[0])) {
      const base = u[0].replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/\/(mcp|inbox)$/i, '');
      return { url: base };
    }
    const m = s.match(/[0-9a-f]{20,40}/i);
    return m ? { id: m[0].toLowerCase() } : null;
  }
  const inboxOn = () => !!(S.inbox && (S.inbox.url || S.inbox.id));
  let inboxBusy = false;
  async function fetchInbox(ib) {
    if (ib.url) {
      const res = await fetch(`${ib.url}/inbox?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(res.status === 404 ? 'Конектор не знайдено — перевірте посилання' : 'Помилка ' + res.status);
      return res.json();
    }
    const res = await fetch(`https://api.github.com/gists/${ib.id}?t=${Date.now()}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(res.status === 404 ? 'Канал не знайдено — перевірте код' : res.status === 403 ? 'GitHub тимчасово обмежив запити' : 'Помилка ' + res.status);
    const g = await res.json();
    const file = g.files && (g.files['inbox.json'] || Object.values(g.files)[0]);
    return JSON.parse((file && file.content) || '{"items":[]}');
  }
  function removeByText(text, listName) {
    const lists = listName ? S.lists.filter((l) => norm(l.name) === norm(listName)) : S.lists;
    const removed = [];
    text.split(/,(?!\d)|;|\n/).map((s) => parseEntry(s)).filter(Boolean).forEach((r) => {
      const k = norm(r.name);
      lists.forEach((l) => {
        const before = l.items.length;
        l.items = l.items.filter((i) => norm(i.name) !== k);
        if (l.items.length < before) removed.push(r.name);
      });
    });
    return removed;
  }
  async function pollInbox(manual) {
    const ib = S.inbox;
    if (!inboxOn() || inboxBusy) return false;
    if (!navigator.onLine) { if (manual) toast('Немає інтернету'); return false; }
    inboxBusy = true;
    try {
      let data;
      try { data = await fetchInbox(ib); }
      catch (er) { ib.err = er.message || 'Немає звʼязку'; save(); if (manual) toast(ib.err); return false; }
      ib.checked = Date.now(); ib.err = null;
      const seen = new Set(ib.seen);
      const fresh = (data.items || []).filter((e) => e && e.id && e.text && !seen.has(e.id));
      const names = [], gone = [];
      let lastId = null;
      fresh.forEach((e) => {
        seen.add(e.id);
        if (e.type === 'remove') { gone.push(...removeByText(String(e.text).slice(0, 500), e.list)); return; }
        const target = (e.list && S.lists.find((l) => norm(l.name) === norm(e.list))) || L();
        const r = addParts(String(e.text).slice(0, 500), false, target, { by: 'claude' });
        names.push(...r.names);
        if (target === L() && r.lastId) lastId = r.lastId;
      });
      ib.seen = [...seen].slice(-500);
      save();
      if (names.length || gone.length) {
        if (S.filter === 'done') S.filter = 'all';
        renderList(lastId); renderSuggest();
        vibrate(15);
        const fmt = (a) => a.slice(0, 4).join(', ') + (a.length > 4 ? ` і ще ${a.length - 4}` : '');
        toast(names.length ? `🤖 Claude додав: ${fmt(names)}${gone.length ? ` · прибрав: ${fmt(gone)}` : ''}` : `🤖 Claude прибрав: ${fmt(gone)}`);
      } else if (manual) toast('Нових товарів від Claude немає');
      if (view === 'settings') renderSettings();
      return true;
    } catch (e) {
      if (manual) toast('Не вдалося перевірити канал');
      return false;
    } finally { inboxBusy = false; }
  }
  setInterval(() => { if (document.visibilityState === 'visible' && S.inbox.url) pollInbox(); }, 30000);
  setInterval(() => { if (document.visibilityState === 'visible' && S.inbox.id && !S.inbox.url) pollInbox(); }, 90000);

  // Upload a compact snapshot of the lists so Claude can read them (connector only).
  var snapTimer = null, lastSnap = ''; // var: save() may run before this line
  function buildSnapshot() {
    return {
      currency: S.settings.currency,
      lists: S.lists.map((l) => ({
        name: l.name, emoji: l.emoji, current: l.id === S.cur,
        done: l.items.filter((i) => i.done).length,
        todo: l.items.filter((i) => !i.done).map((i) => {
          const q = fmtQty(i);
          return `${i.name}${q ? ' — ' + q : ''}${i.note ? ' (' + i.note + ')' : ''}${i.prio ? ' [терміново]' : ''}`;
        }),
      })),
    };
  }
  function syncSnapshot(now) {
    if (!S.inbox || !S.inbox.url) return;
    clearTimeout(snapTimer);
    snapTimer = setTimeout(async () => {
      const body = JSON.stringify(buildSnapshot());
      if (body === lastSnap || !navigator.onLine) return;
      try {
        const res = await fetch(`${S.inbox.url}/snapshot`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body });
        if (res.ok) lastSnap = body;
      } catch (e) {}
    }, now ? 0 : 4000);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pollInbox(); });
  window.addEventListener('online', () => pollInbox());

  /* ================= navigation ================= */
  let view = 'list';
  function switchView(v) {
    view = v;
    $$('.view').forEach((el) => el.classList.toggle('active', el.id === 'view-' + v));
    $$('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    document.body.classList.toggle('on-list', v === 'list');
    if (v === 'history') renderHistory();
    if (v === 'stats') { selBar = null; renderStats(); }
    if (v === 'settings') renderSettings();
    window.scrollTo(0, 0);
  }
  $('#tabbar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]');
    if (b) { vibrate(4); switchView(b.dataset.view); }
  });
  $('#btnLists').addEventListener('click', openLists);
  $('#btnListMenu').addEventListener('click', openListMenu);

  function renderAll() {
    applyTheme(); renderList(); renderSuggest();
    if (view === 'history') renderHistory();
    if (view === 'stats') renderStats();
    if (view === 'settings') renderSettings();
  }

  /* ================= toast ================= */
  let toastTimer = null, toastCb = null;
  function toast(text, action, cb) {
    $('#toastText').textContent = text;
    $('#toastAction').textContent = action || '';
    toastCb = cb || null;
    const el = $('#toast');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), action ? 4500 : 2400);
  }
  $('#toastAction').addEventListener('click', () => {
    $('#toast').classList.remove('show');
    const cb = toastCb; toastCb = null;
    if (cb) cb();
  });

  /* ================= confetti ================= */
  function confetti(n = 120) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('#confetti'), ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    const colors = [L().color, '#f59e0b', '#ec4899', '#3b82f6', '#10b981', '#8b5cf6'];
    const ps = Array.from({ length: n }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 80, y: innerHeight * 0.55,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 16 - 6,
      r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, c: colors[(Math.random() * colors.length) | 0],
    }));
    const t0 = performance.now();
    const step = (t) => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      const life = (t - t0) / 2600;
      ps.forEach((p) => {
        p.vy += 0.42; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - life); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (life < 1) requestAnimationFrame(step); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    };
    requestAnimationFrame(step);
  }

  /* ================= keyboard (iOS) ================= */
  if (window.visualViewport) {
    const vv = window.visualViewport;
    const onVV = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      const open = kb > 80;
      document.body.classList.toggle('kb', open);
      $('#addBar').style.bottom = open ? kb + 'px' : '';
      sheet.style.bottom = open && innerWidth < 700 ? kb + 'px' : '';
      sheet.style.maxHeight = open ? vv.height - 16 + 'px' : '';
    };
    vv.addEventListener('resize', onVV);
    vv.addEventListener('scroll', onVV);
  }

  /* ================= badge ================= */
  function updateBadge() {
    try {
      const n = L().items.filter((i) => !i.done).length;
      if ('setAppBadge' in navigator) { n ? navigator.setAppBadge(n).catch(() => {}) : navigator.clearAppBadge().catch(() => {}); }
    } catch (e) {}
  }

  /* ================= install hint ================= */
  function maybeInstallHint() {
    if (S.installHint || isStandalone() || !isIOS) return;
    S.installHint = true; save();
    setTimeout(() => {
      if (sheet.classList.contains('show')) return;
      openSheet(`<div class="celebrate"><img src="icons/icon-180.png" alt="" style="width:76px;height:76px;border-radius:18px;box-shadow:var(--shadow)"><h2 style="margin:12px 0 6px">Встановіть «Кошик»</h2>
        <p class="muted" style="margin:0 0 16px">Він відкриватиметься з початкового екрана на весь екран і працюватиме без інтернету.</p></div>
        <div class="menu">
          <div class="mi"><span class="mi-ico">1</span><span class="mi-text">Натисніть <svg class="kbd-share" viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg> «Поділитися» внизу Safari</span></div>
          <div class="mi"><span class="mi-ico">2</span><span class="mi-text">Оберіть «На початковий екран»</span></div>
          <div class="mi"><span class="mi-ico">3</span><span class="mi-text">Натисніть «Додати» — готово!</span></div>
        </div>
        <button class="btn primary block" data-act="ok">Зрозуміло</button>`);
      sheetBody.onclick = (e) => { if (e.target.closest('[data-act]')) { sheetBody.onclick = null; closeSheet(); } };
    }, 1500);
  }

  /* ================= boot ================= */
  document.body.classList.add('on-list');
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
  renderAll();
  updateBadge();
  checkImport().then(maybeInstallHint);
  pollInbox(); syncSnapshot(true);
  window.addEventListener('hashchange', checkImport);
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadCtrl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadCtrl) toast('Доступна нова версія', 'Оновити', () => location.reload());
    });
  }
})();
