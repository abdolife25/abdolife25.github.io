/* Voyagelo audience tracking: every click, scroll depth, Radar use and a "real person" signal.
   Sends GA4 events through the site's Google tag (gtag). No personal data is collected. */
(function () {
  if (window.__vyTrack) return; window.__vyTrack = true;
  var dl = window.dataLayer = window.dataLayer || [];
  function gtag() { dl.push(arguments); }
  var clip = function (s, n) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, n || 80); };

  // Our own devices: visit any page with ?team=1 once (and ?team=0 to undo). Reports can then leave us out.
  var team = false;
  try {
    var q = new URLSearchParams(location.search).get('team');
    if (q === '1') localStorage.setItem('vy-team', '1'); else if (q === '0') localStorage.removeItem('vy-team');
    team = localStorage.getItem('vy-team') === '1';
  } catch (e) {}
  gtag('set', 'user_properties', { visitor_type: team ? 'team' : 'visitor' });
  function send(name, p) { p = p || {}; p.page_kind = kind(); gtag('event', name, p); }

  function kind() {
    var p = location.pathname;
    if (/-trip-cost\.html$/.test(p)) return 'trip-cost';
    if (/^\/things-to-do/.test(p)) return 'things-to-do';
    if (/^\/tools\//.test(p)) return 'tool';
    if (p === '/' || p === '/index.html') return 'home';
    if (/^\/\d{4}\//.test(p)) return 'old-guide';
    return 'page';
  }
  function area(el) {
    if (el.closest('[data-es]')) return 'signup';
    if (el.closest('[data-radar]')) return 'radar';
    if (el.closest('.mega-panel, .tools-panel')) return 'menu';
    if (el.closest('header, .site-head')) return 'header';
    if (el.closest('footer, .site-foot')) return 'footer';
    if (el.closest('.toc')) return 'contents';
    if (el.closest('.rail-book')) return 'sidebar-partner';
    if (el.closest('.book')) return 'booking-box';
    if (el.closest('.hotel-search')) return 'hotel-box';
    if (el.closest('.plan')) return 'calculator-box';
    if (el.closest('aside, .rail')) return 'sidebar';
    if (el.closest('article, .prose')) return 'article';
    if (el.closest('main')) return 'page';
    return 'other';
  }

  // 1. Every link and button click
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var dot = t.closest('.rd-dot, .rd-row');
    if (dot && dot.dataset.k) return send('radar_pick', { destination: dot.dataset.k, via: dot.classList.contains('rd-dot') ? 'radar-dot' : 'list' });
    var tab = t.closest('[data-tab]');
    if (tab && tab.closest('[data-radar]')) return send('radar_tab', { tab: tab.dataset.tab });
    var a = t.closest('a[href]');
    if (a) {
      var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return; }
      var k = /^mailto:/.test(a.href) ? 'email' : u.origin !== location.origin ? 'outbound' : /^\/go\//.test(u.pathname) ? 'affiliate' : /\.pdf$/i.test(u.pathname) ? 'download' : u.pathname === location.pathname && u.hash ? 'jump' : 'internal';
      var p = { link_kind: k, link_text: clip(a.textContent || a.getAttribute('aria-label'), 80), link_url: clip(u.origin === location.origin ? u.pathname + (k === 'affiliate' ? u.search : '') : u.host + u.pathname, 100), link_area: area(a) };
      var m = u.pathname.match(/^\/go\/([a-z]+)\.html/); if (m) p.partner = m[1]; else if (/^\/go\/t\//.test(u.pathname)) p.partner = 'tiqets'; else if (/^\/go\/k\//.test(u.pathname)) p.partner = 'klook'; else if (/^\/go\/h\//.test(u.pathname)) p.partner = 'booking'; else if (/^\/go\/b\//.test(u.pathname)) p.partner = 'bahia';
      return send('click_link', p);
    }
    var b = t.closest('button, [role="button"], summary');
    if (b && b.closest('.faq')) return; // counted as faq_open below
    if (b) send('click_button', { button_text: clip(b.textContent || b.getAttribute('aria-label'), 60), link_area: area(b) });
  }, true);

  // 1b. FAQ drop-downs: which question a visitor opens (each one once per page view)
  var faqSeen = {};
  document.addEventListener('toggle', function (e) {
    var d = e.target; if (!d || !d.open || !d.classList || !d.classList.contains('faq')) return;
    var q = clip(d.querySelector('summary').textContent, 90); if (faqSeen[q]) return; faqSeen[q] = 1;
    send('faq_open', { button_text: q, faq_position: Array.prototype.indexOf.call(document.querySelectorAll('.faq'), d) + 1 });
  }, true);

  // 2. Radar and calculator settings (once per setting per page)
  var setDone = {};
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || !el.closest || !el.closest('[data-radar], .calc')) return;
    var id = el.id || el.name || 'field'; if (setDone[id]) return; setDone[id] = 1;
    send('tool_setting', { setting: id, tool: el.closest('[data-radar]') ? 'radar' : 'calculator' });
  }, true);

  // 3. Scroll depth 25/50/75 (Google already sends 90)
  var marks = {};
  function onScroll() {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight; if (max < 200) return;
    var pct = (h.scrollTop || document.body.scrollTop) / max * 100;
    [25, 50, 75].forEach(function (s) { if (pct >= s && !marks[s]) { marks[s] = 1; send('scroll_depth', { percent: s }); } });
  }
  window.addEventListener('scroll', function () { clearTimeout(onScroll.t); onScroll.t = setTimeout(onScroll, 150); }, { passive: true });

  // 4. Real-person signal: the first mouse move, touch, wheel or key press, after the page has been open 1.5 s.
  // Most bots and crawlers never do any of these, so sessions with no human_signal are likely automated.
  var start = Date.now(), human = false;
  function feel(type) {
    if (human || Date.now() - start < 1500 || document.visibilityState !== 'visible') return;
    human = true; send('human_signal', { signal: type, seconds_to_signal: Math.round((Date.now() - start) / 1000) });
  }
  var moves = 0;
  document.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && ++moves > 3) feel('mouse'); }, { passive: true });
  document.addEventListener('touchstart', function () { feel('touch'); }, { passive: true });
  document.addEventListener('wheel', function () { feel('wheel'); }, { passive: true });
  document.addEventListener('keydown', function () { feel('key'); });

  // Page changes inside the site (view transitions) start a fresh page
  document.addEventListener('astro:page-load', function () { marks = {}; setDone = {}; faqSeen = {}; start = Date.now(); human = false; moves = 0; });
})();
