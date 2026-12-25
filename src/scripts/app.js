// All site interactions. Runs again after every page change (astro:page-load).
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const keepState = (url) => { try { history.replaceState(history.state, '', url); } catch {} };

/* theme */
function applyTheme() {
  const t = store.get('theme');
  if (t) document.documentElement.dataset.theme = t;
}
document.addEventListener('astro:after-swap', applyTheme);
function initTheme() {
  const b = $('[data-theme-toggle]');
  if (!b) return;
  b.addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    store.set('theme', next);
  });
}

/* header: mobile menu, dropdowns, hide on scroll down (phones) */
function initHeader() {
  const head = $('[data-head]'), btn = $('[data-menu]'), megas = $$('[data-mega]');
  if (!head) return;
  btn?.addEventListener('click', () => {
    const open = head.classList.toggle('open');
    head.classList.remove('hide');
    btn.setAttribute('aria-expanded', String(open));
  });
  megas.forEach((m) => m.addEventListener('toggle', () => { if (m.open) megas.forEach((o) => { if (o !== m) o.open = false; }); }));
  document.addEventListener('click', (e) => { megas.forEach((m) => { if (m.open && !m.contains(e.target)) m.open = false; }); }, { signal: pageSignal() });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') megas.forEach((m) => { if (m.open) { m.open = false; $('summary', m)?.focus(); } }); }, { signal: pageSignal() });
  const phone = matchMedia('(max-width:1100px)');
  let last = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (phone.matches && !head.classList.contains('open')) {
      if (y > last + 6 && y > 140) head.classList.add('hide');
      else if (y < last - 6 || y < 80) head.classList.remove('hide');
    }
    last = y;
  }, { passive: true, signal: pageSignal() });
  head.addEventListener('focusin', () => head.classList.remove('hide'));
}

/* search dialog */
let searchIndex = null;
async function loadIndex() {
  if (!searchIndex) {
    try { searchIndex = await (await fetch('/search.json')).json(); } catch { searchIndex = []; }
  }
  return searchIndex;
}
function findGuides(items, q) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return items.map((it) => {
    const title = it.t.toLowerCase(), all = `${it.t} ${it.p} ${it.r} ${it.k} ${it.d}`.toLowerCase();
    if (!terms.every((x) => all.includes(x))) return null;
    let s = 0;
    terms.forEach((x) => { if (title.includes(x)) s += 2; if (it.p.toLowerCase() === x) s += 3; });
    return { it, s };
  }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 8).map((x) => x.it);
}
function openSearch() {
  const d = $('[data-search]');
  if (!d || d.open) return;
  d.showModal();
  $('[data-search-input]', d)?.focus();
  loadIndex();
}
function initSearch() {
  const d = $('[data-search]');
  if (!d) return;
  const input = $('[data-search-input]', d), list = $('[data-search-results]', d);
  $$('[data-open-search]').forEach((b) => b.addEventListener('click', openSearch));
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  const TOOLS = JSON.parse(d.dataset.tools || '[]'), PRICES = JSON.parse(d.dataset.prices || '{}');
  const initial = list.innerHTML;
  const slug = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const add = (label) => { const li = document.createElement('li'); li.className = 'grp'; li.textContent = label; list.append(li); };
  const item = (href, title, sub) => {
    const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('small');
    a.href = href; if (/trip-cost-radar/.test(href)) a.dataset.astroReload = ''; a.textContent = title; s.textContent = sub; a.append(s); li.append(a); list.append(li);
  };
  const render = async () => {
    const q = input.value.trim();
    if (!q) { list.innerHTML = initial; return; }
    const idx = await loadIndex(), terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const tools = TOOLS.filter((t) => terms.every((x) => `${t.t} ${t.k}`.toLowerCase().includes(x)));
    const places = [...new Set(idx.map((i) => i.p).filter(Boolean))].filter((p) => terms.every((x) => p.toLowerCase().includes(x)));
    const hits = findGuides(idx, q);
    list.textContent = '';
    if (!tools.length && !places.length && !hits.length) {
      const li = document.createElement('li'); li.className = 'none'; li.textContent = `No match for "${q}". Try a country name.`; list.append(li); return;
    }
    if (places.length) { add('Destinations'); places.slice(0, 4).forEach((p) => item(`/tags/${slug(p)}.html`, p, PRICES[p] ? `All ${p} guides · from $${PRICES[p]}/day` : `All ${p} guides`)); }
    if (tools.length) { add('Trip tools'); tools.forEach((t) => item(t.u, t.t, t.d)); }
    if (hits.length) { add('Guides'); hits.forEach((h) => item(h.u, h.t, [h.p || 'Worldwide', h.k].join(', '))); }
  };
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const first = $('a', list); if (first) first.click(); }
  });
}
document.addEventListener('keydown', (e) => {
  const el = document.activeElement;
  const typing = el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openSearch(); }
});

/* homepage trip finder */
function initFinder() {
  const root = $('[data-finder]');
  if (!root) return;
  const cards = $$('[data-card]', root), q = $('[data-q]', root), count = $('[data-count]', root);
  const empty = $('[data-empty]', root), more = $('[data-more]', root), moreRow = $('[data-more-row]', root);
  const LIMIT = Number(root.dataset.limit || 9);
  const p = new URLSearchParams(location.search);
  const state = { q: p.get('q') || '', region: p.get('region') || '', type: (p.get('type') || '').replace('Budget picks', 'On a budget'), all: false };
  const cheap = $('[data-cheapest]', root);
  q.value = state.q;
  const apply = () => {
    const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    const filtering = !!(terms.length || state.region || state.type);
    let n = 0;
    cards.forEach((c) => {
      const ok = (!state.region || c.dataset.region === state.region) && (!state.type || c.dataset.type === state.type) && terms.every((t) => c.dataset.text.includes(t));
      if (ok) n++;
      c.hidden = !ok || (!filtering && !state.all && Number(c.dataset.i) >= LIMIT);
    });
    if (cheap) cheap.hidden = filtering; // a search shows its results right under the search box
    count.textContent = filtering ? `${n} of ${cards.length} guides match` : `${cards.length} guides`;
    empty.hidden = n > 0;
    moreRow.hidden = filtering || state.all || cards.length <= LIMIT;
    $$('[data-filter]', root).forEach((b) => b.setAttribute('aria-pressed', String(state[b.dataset.filter] === b.dataset.value)));
    $$('[data-reset]', root).forEach((b) => { b.hidden = !filtering; });
    const u = new URLSearchParams();
    if (state.q) u.set('q', state.q);
    if (state.region) u.set('region', state.region);
    if (state.type) u.set('type', state.type);
    keepState(location.pathname + (u.toString() ? '?' + u : ''));
  };
  q.addEventListener('input', () => { state.q = q.value.trim(); apply(); });
  $$('[data-filter]', root).forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.filter;
    state[k] = state[k] === b.dataset.value ? '' : b.dataset.value;
    apply();
  }));
  $$('[data-reset]', root).forEach((b) => b.addEventListener('click', () => {
    state.q = state.region = state.type = ''; q.value = ''; apply(); q.focus();
  }));
  more?.addEventListener('click', () => { state.all = true; apply(); });
  apply();
}

/* post: reading progress, table of contents, copy link */
function initPost() {
  const bar = $('[data-progress]'), prose = $('[data-prose]');
  if (bar && prose) {
    let ticking = false;
    const update = () => {
      const r = prose.getBoundingClientRect();
      const done = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      bar.style.transform = `scaleX(${done})`;
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true, signal: pageSignal() });
    update();
  }
  const links = $$('[data-toc] a');
  if (links.length && 'IntersectionObserver' in window) {
    const byId = new Map();
    links.forEach((a) => { const id = decodeURIComponent(a.hash.slice(1)); if (!byId.has(id)) byId.set(id, []); byId.get(id).push(a); });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.classList.remove('on'));
        (byId.get(en.target.id) || []).forEach((a) => a.classList.add('on'));
      });
    }, { rootMargin: '-84px 0px -70% 0px' });
    byId.forEach((_, id) => { const h = document.getElementById(id); if (h) io.observe(h); });
    pageSignal().addEventListener('abort', () => io.disconnect());
  }
  $$('[data-share]').forEach((b) => {
    if (!navigator.share) return;
    b.hidden = false;
    b.addEventListener('click', () => { navigator.share({ title: b.dataset.title, url: location.href }).catch(() => {}); });
  });
  $$('[data-copy-link]').forEach((b) => b.addEventListener('click', async () => {
    const label = b.textContent;
    try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; }
    catch { b.textContent = 'Copy failed, use the address bar'; }
    setTimeout(() => { b.textContent = label; }, 2000);
  }));
}

/* trip budget calculator */
function initCalc() {
  const root = $('[data-calc]'), src = document.getElementById('calc-data');
  if (!root || !src) return;
  const D = JSON.parse(src.textContent), el = (i) => root.querySelector('#' + i);
  // line id -> guide category; a line uses our price until the reader types one
  const LINES = { flight: null, stay: 'stay', food: 'food', move: 'move', inter: 'intercity', fun: 'sights' };
  const LABEL = { flight: 'Flights', stay: 'Beds', food: 'Food', move: 'Getting around', inter: 'Trains between cities', fun: 'Sights and tours' };
  const COLOR = { flight: '#5ccdc0', stay: '#ffc83d', food: '#ff8a6a', move: '#9fb4ff', inter: '#c7a6ff', fun: '#7fd08a', extra: '#b9c4cc', buf: '#7f8d99' };
  const EXTRA = ['insurance', 'esim', 'other1'], sig = { signal: pageSignal() };
  const S = { style: 'tight', mine: new Set(), fares: null };
  const has = (i) => el(i).value.trim() !== '';
  const num = (i) => { const v = parseFloat(el(i).value); return isFinite(v) && v >= 0 ? v : 0; };
  const int = (i, lo, hi, d) => { const v = Math.round(parseFloat(el(i).value)); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const rng = (r) => Math.round(r[0]) === Math.round(r[1]) ? usd(r[0]) : `${usd(r[0])}–${Math.round(r[1]).toLocaleString('en-US')}`;
  const day = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const dest = () => D.find((d) => d.key === el('dest').value);
  const fare = (d) => {
    const fr = d && S.fares?.fares?.[el('from').value]?.[d.key];
    if (!fr?.depart) return null;
    const t = Date.parse(fr.depart + 'T00:00:00Z') - Date.now();
    return t > -864e5 && t <= 90 * 864e5 ? fr : null; // same 90-day rule as the Radar
  };
  const calc = () => {
    const d = dest(), n = int('days', 1, 60, 6), p = int('ppl', 1, 20, 2), fr = fare(d), from = el('from');
    const own = { flight: () => num('flight') * p, stay: () => num('stay') * n, food: () => num('food') * p * (n + 1), move: () => num('move') * p * (n + 1), inter: () => num('inter') * p, fun: () => num('fun') * p * (n + 1) };
    const parts = []; let noFlight = false;
    for (const [id, cat] of Object.entries(LINES)) {
      const box = root.querySelector(`[data-line="${id}"]`), btn = $('[data-ours]', box), c = cat && d?.cats[cat];
      const ours = id === 'flight' ? (fr ? [fr.price * p, fr.price * p] : null) : c ? c[S.style].map((v) => v * p * (cat === 'intercity' ? 1 : n / 6)) : null;
      box.hidden = id === 'inter' && !c && !(S.mine.has(id) && !d);
      const mine = S.mine.has(id) && has(id), use = mine ? 'mine' : ours ? 'ours' : '';
      btn.hidden = !d; btn.disabled = !ours; btn.setAttribute('aria-pressed', use === 'ours');
      box.classList.toggle('is-mine', use === 'mine');
      $('[data-our-val]', btn).textContent = ours ? rng(ours) : from.value ? 'No fare yet' : 'Choose your city';
      $('[data-our-note]', btn).textContent = !ours ? (from.value ? 'Type what you find' : 'under “Flying from”')
        : id === 'flight' ? `${usd(fr.price)} each, ${day(fr.depart)}${fr.back ? ' to ' + day(fr.back) : ''}` : `${p} traveler${p > 1 ? 's' : ''}, ${n} night${n > 1 ? 's' : ''}`;
      const v = use === 'mine' ? [own[id](), own[id]()] : ours || [0, 0];
      if (id === 'flight' && !use) noFlight = true;
      if (!box.hidden) parts.push([id, LABEL[id], v]);
    }
    const ex = num('insurance') * p + num('esim') + num('other1');
    if (ex) parts.push(['extra', 'Extras', [ex, ex]]);
    const sub = [0, 1].map((i) => parts.reduce((a, x) => a + x[2][i], 0)), b = Math.min(100, num('buf')) / 100;
    if (b) parts.push(['buf', `${Math.round(b * 100)}% safety buffer`, sub.map((v) => v * b)]);
    const tot = sub.map((v) => v * (1 + b)), mid = (r) => (r[0] + r[1]) / 2;
    const name = d ? d.name : el('place').value.trim() || 'Your trip';
    $('[data-other]', root).hidden = !!d; $('[data-style-row]', root).hidden = !d;
    $('[data-help]', root).textContent = d ? `Our price is selected on each line, in USD for your whole group. Type your own to replace it.` : 'Type your own prices in USD. We have no checked prices for this place yet.';
    $('[data-title]', root).textContent = `${name}: ${n} night${n > 1 ? 's' : ''}, ${p} traveler${p > 1 ? 's' : ''}`;
    $('[data-total]', root).textContent = $('[data-bar-total]', root).textContent = rng(tot);
    $('[data-persub]', root).textContent = `${rng(tot.map((v) => v / p))} per person`;
    $('[data-warn]', root).textContent = !tot[1] ? 'Type your prices to see a total.' : noFlight ? 'Flights are not in this total yet.' : '';
    const bar = $('[data-bar]', root), tbl = $('[data-table]', root); bar.textContent = ''; tbl.textContent = '';
    parts.forEach(([id, l, v]) => {
      if (!v[1] && id !== 'flight') return;
      const s = document.createElement('span'); s.style.width = (tot[1] ? mid(v) / mid(tot) * 100 : 0) + '%'; s.style.background = COLOR[id]; s.title = l; bar.append(s);
      const tr = tbl.insertRow(), a = tr.insertCell(), c = tr.insertCell(), dot = document.createElement('span');
      dot.className = 'dot'; dot.style.background = COLOR[id]; a.append(dot, l + (S.mine.has(id) && has(id) ? ' (yours)' : '')); c.textContent = id === 'flight' && noFlight ? 'not added' : rng(v);
    });
    // dorms on a tight budget, hotels and private rooms at mid-range
    const bl = $('[data-link="stay"]', root), hotel = d?.hotel && S.style === 'mid';
    bl.href = hotel ? `/go/h/${d.key}.html?s=calculator` : '/go/hostelworld.html?s=calculator'; bl.textContent = hotel ? 'Compare hotels' : 'Compare hostels';
    const g = $('[data-guide]', root); g.textContent = '';
    if (d) { const a = document.createElement('a'); a.href = d.guide; a.textContent = `See how we priced ${d.name}`; g.append(a); }
    const q = new URLSearchParams({ d: d ? d.key : 'other', days: n, ppl: p, s: S.style });
    if (!d && el('place').value) q.set('dest', el('place').value.trim());
    if (from.value) q.set('from', from.value);
    Object.keys(LINES).forEach((i) => { if (S.mine.has(i) && has(i)) q.set(i, el(i).value); });
    EXTRA.forEach((i) => { if (num(i)) q.set(i, el(i).value); });
    if (el('buf').value !== '10') q.set('buf', el('buf').value);
    keepState(location.pathname + '?' + q);
  };
  // links: ?d=<key> from this page and the guides; ?dest=<name> from older links, which also carry typed prices
  const q = new URLSearchParams(location.search), low = (x) => (x || '').trim().toLowerCase(), want = low(q.get('dest'));
  const hit = D.find((d) => d.key === q.get('d')) || (want && !q.has('d') && (D.find((d) => low(d.place) === want || low(d.name) === want) || D.find((d) => low(d.label) === want)));
  const cheapest = [...D].sort((a, b) => a.total.tight[0] + a.total.tight[1] - b.total.tight[0] - b.total.tight[1])[0];
  el('dest').value = hit ? hit.key : want || q.get('d') === 'other' ? 'other' : cheapest.key;
  if (!hit && want) el('place').value = q.get('dest');
  ['days', 'ppl', 'from', 'buf', ...EXTRA].forEach((i) => { if (q.has(i)) el(i).value = q.get(i); });
  if (el('from').selectedIndex < 0) el('from').value = '';
  Object.keys(LINES).forEach((i) => { if (parseFloat(q.get(i)) > 0 || (q.has('d') && q.has(i))) { el(i).value = q.get(i); S.mine.add(i); } });
  const setStyle = (s) => { S.style = s; $$('[data-style]', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.style === s)); };
  setStyle(q.get('s') === 'mid' ? 'mid' : 'tight');
  root.addEventListener('input', (e) => { if (e.target.id in LINES) S.mine[has(e.target.id) ? 'add' : 'delete'](e.target.id); calc(); }, sig);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.style) { setStyle(b.dataset.style); calc(); }
    else if ('ours' in b.dataset) { const i = b.closest('[data-line]').dataset.line; S.mine.delete(i); el(i).value = ''; calc(); }
    else if ('calcReset' in b.dataset) { Object.keys(LINES).forEach((i) => { el(i).value = ''; }); S.mine.clear(); calc(); }
    else if ('copy' in b.dataset) {
      navigator.clipboard.writeText(location.href).then(() => { b.textContent = 'Link copied'; }, () => { b.textContent = 'Copy the address bar link'; });
      setTimeout(() => { b.textContent = 'Copy share link'; }, 2000);
    }
  }, sig);
  fetch('/data/fares.json').then((r) => (r.ok ? r.json() : null)).then((j) => { S.fares = j; if (root.isConnected) calc(); }).catch(() => {});
  calc();
}

/* packing checklist */
function initPack() {
  const root = $('[data-pack]');
  if (!root) return;
  const KEY = 'vg-pack', CUSTOM = 'vg-pack-custom';
  const read = (k) => { try { return JSON.parse(store.get(k) || '[]'); } catch { return []; } };
  let checked = new Set(read(KEY)), custom = read(CUSTOM);
  const customList = $('[data-custom-list]', root), prog = $('progress', root), label = $('[data-pack-count]', root);
  const update = () => {
    const boxes = $$('input[type=checkbox]', root);
    const done = boxes.filter((b) => b.checked).length;
    prog.max = boxes.length || 1; prog.value = done;
    label.textContent = `${done} of ${boxes.length} packed`;
    store.set(KEY, JSON.stringify(boxes.filter((b) => b.checked).map((b) => b.value)));
  };
  const addCustom = (text) => {
    const li = document.createElement('li'), l = document.createElement('label'), c = document.createElement('input'), s = document.createElement('span');
    c.type = 'checkbox'; c.value = 'c:' + text; c.checked = checked.has(c.value); s.textContent = text;
    l.append(c, s); li.append(l); customList.append(li);
  };
  $$('input[type=checkbox]', root).forEach((b) => { b.checked = checked.has(b.value); });
  custom.forEach(addCustom);
  root.addEventListener('change', (e) => { if (e.target.type === 'checkbox') update(); });
  $('[data-add]', root).addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('input', e.currentTarget), text = input.value.trim().slice(0, 60);
    if (!text || custom.includes(text)) return;
    custom.push(text); store.set(CUSTOM, JSON.stringify(custom)); addCustom(text); input.value = ''; update();
  });
  $('[data-pack-reset]', root).addEventListener('click', () => {
    checked = new Set(); custom = []; store.set(CUSTOM, '[]');
    customList.textContent = '';
    $$('input[type=checkbox]', root).forEach((b) => { b.checked = false; });
    update();
  });
  $('[data-print]', root).addEventListener('click', () => print());
  update();
}

/* one abort signal per page view, so listeners from the previous page are removed */
let ac = null;
function pageSignal() { if (!ac) ac = new AbortController(); return ac.signal; }
document.addEventListener('astro:before-swap', () => { ac?.abort(); ac = null; });
document.addEventListener('astro:page-load', () => {
  applyTheme(); initTheme(); initHeader(); initSearch(); initFinder(); initPost(); initCalc(); initPack();
});
