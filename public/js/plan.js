/* Customized trip plan: rewrites the plan page with the reader's own Radar settings.
   URL: /plans/<key>.html?n=8&t=2&s=tight&o=CAI&b=2000&m=7
   n nights (3-21), t travellers (1-8), s tight|mid, o home airport code, b group budget in USD, m travel month 1-12.
   With no settings the page stays the standard 6-night, per-person plan (that is what the fixed PDFs show).
   Costs follow the Radar exactly: each guide's 6-night figures scaled by nights, intercity travel counted once. */
(function () {
  var el = document.getElementById('pl-data'); if (!el) return;
  var P = JSON.parse(el.textContent);
  // Fit the A4 pages to small screens
  function fit() { var sh = document.querySelector('.sheet'); if (!sh) return; var w = 794 + 24, z = Math.min(1, window.innerWidth / w); sh.style.zoom = z < 1 ? z : ''; }
  window.addEventListener('resize', fit); fit();
  window.addEventListener('beforeprint', function () { var sh = document.querySelector('.sheet'); if (sh) sh.style.zoom = ''; });
  window.addEventListener('afterprint', fit);

  var q = new URLSearchParams(location.search);
  var keys = ['n', 't', 's', 'o', 'b', 'm'];
  if (!keys.some(function (k) { return q.has(k); })) return;

  var S = {
    n: Math.min(21, Math.max(3, +q.get('n') || 6)),
    t: Math.min(8, Math.max(1, +q.get('t') || 1)),
    s: q.get('s') === 'mid' ? 'mid' : 'tight',
    o: (q.get('o') || '').replace(/[^A-Z]/g, '').slice(0, 3),
    b: Math.max(0, +q.get('b') || 0),
    m: Math.min(12, Math.max(0, +q.get('m') || 0))
  };
  var name = '';
  // The reader's first name: from the welcome email link (#name=Sara) or from the sign-up in this browser
  try { var hm = location.hash.match(/(?:^#|&)name=([^&]+)/); if (hm) name = decodeURIComponent(hm[1]); } catch (e) {}
  if (!name) try { var v = JSON.parse(localStorage.getItem('vy-plan') || 'null'); if (v && v.key === P.key && v.name) name = String(v.name); } catch (e) {}
  name = name.replace(/[<>"&]/g, '').trim().slice(0, 30); name = name.charAt(0).toUpperCase() + name.slice(1);

  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var CATS = [['Beds', 'stay', '#10233f'], ['Food', 'food', '#0a6f6a'], ['Local transport', 'move', '#5ccdc0'], ['Trains or buses between cities', 'intercity', '#9db0bf'], ['Sights and tours', 'sights', '#ffc83d']].filter(function (c) { return P.cats[c[1]]; });
  var STYLE = { tight: 'tight budget', mid: 'mid-range' };
  var DESC = { tight: 'Hostel beds or budget rooms, local food, public transport and the main sights.', mid: 'Private rooms, some sit-down meals and a tour or two.' };
  var $ = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var r = function (x) { return Math.round(x[0]) === Math.round(x[1]) ? $(x[0]) : $(x[0]) + '–' + $(x[1]); };
  var set = function (id, txt) { var e = document.getElementById(id); if (e) e.textContent = txt; };
  var people = S.t + (S.t > 1 ? ' travellers' : ' traveller');
  var day = function (iso) { var d = new Date(iso + 'T12:00:00Z'); return isNaN(d) ? iso : d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };

  // Same maths as the Radar: scale by nights, count intercity once, keep the guide's rounding at 6 nights.
  function cost(style) {
    var f = S.n / 6, lo = 0, hi = 0, parts = {}, s6 = [0, 0];
    CATS.forEach(function (c) {
      var rr = P.cats[c[1]][style], k = c[1] === 'intercity' ? 1 : f;
      parts[c[1]] = [rr[0] * k, rr[1] * k]; lo += rr[0] * k; hi += rr[1] * k; s6[0] += rr[0]; s6[1] += rr[1];
    });
    lo += P.total[style][0] - s6[0]; hi += P.total[style][1] - s6[1];
    return { lo: lo, hi: hi, parts: parts };
  }
  var C = { tight: cost('tight'), mid: cost('mid') }, mine = C[S.s], other = S.s === 'tight' ? 'mid' : 'tight';

  function render(F) {
    var fare = F && S.o && F.fares[S.o] && F.fares[S.o][P.key] ? F.fares[S.o][P.key] : null;
    var city = fare && F.origins && F.origins[S.o] ? F.origins[S.o].split(',')[0] : '';
    var fp = fare ? fare.price : 0;
    var group = [mine.lo * S.t, mine.hi * S.t], all = [(mine.lo + fp) * S.t, (mine.hi + fp) * S.t];

    // Cover
    set('pl-title', name ? name + "'s Budget Trip Plan" : 'Your Budget Trip Plan');
    set('pl-fl', S.n + ' nights on the ground, ' + people + ', ' + STYLE[S.s]);
    set('pl-fv', r(group));
    set('pl-fp', (S.t > 1 ? r([mine.lo, mine.hi]) + ' per person. ' : '') + DESC[S.s]);
    if (fare) {
      set('pl-sl', 'With flights from ' + city);
      set('pl-sv', r(all));
      var dm = fare.depart ? MON[+fare.depart.slice(5, 7) - 1] : '';
      set('pl-sp', 'Cheapest round trip in our latest scan: ' + $(fp) + ' each' + (dm ? ' (' + dm + ' dates)' : '') + '. Other dates cost more or less. Scan for the full guide.');
    } else {
      set('pl-sl', 'Same trip, ' + STYLE[other]);
      set('pl-sv', r([C[other].lo * S.t, C[other].hi * S.t]));
      set('pl-sp', DESC[other] + ' Scan for the full guide.');
    }
    set('pl-fine', 'Prices in US dollars for ' + people + '. Ground costs from our ' + P.place + ' cost guide, checked ' + P.updated + '. ' +
      (fare ? 'Flight: cheapest fare in our scan of ' + day(F.updated) + '; fares change daily, so check before you book.' : 'Flights not included.'));
    var g1 = document.getElementById('pl-g1');
    if (g1) g1.innerHTML = '<small>Per day, per person, on average</small><b>' + r([mine.lo / S.n, mine.hi / S.n]) + '</b>';
    var g2 = document.getElementById('pl-g2');
    if (g2 && S.b) {
      var top = all[1], low = all[0], verdict;
      if (top <= S.b) verdict = 'Fits, about ' + $(S.b - top) + ' to spare';
      else if (low <= S.b) verdict = 'Fits at the low end only';
      else verdict = 'Over by about ' + $(low - S.b);
      g2.innerHTML = '<small>Your budget: ' + $(S.b) + (fare ? ' with flights' : '') + '</small><b>' + verdict + '</b>';
    }
    var M = P.months, kindOf = function (i) { return !M ? '' : M.best.indexOf(i) > -1 ? 'best' : M.cheap.indexOf(i) > -1 ? 'cheap' : M.peak.indexOf(i) > -1 ? 'peak' : ''; };
    var LABEL = { best: 'one of the best months', cheap: 'one of the cheapest months', peak: 'the most expensive time', '': 'not flagged in our guide' };
    var g3 = document.getElementById('pl-g3');
    if (g3 && S.m) g3.innerHTML = '<small>Your month: ' + MON[S.m - 1] + '</small><b>' + LABEL[kindOf(S.m)].replace(/^./, function (c) { return c.toUpperCase(); }) + '</b>';

    // Page 2
    set('pl-bp', S.n + ' nights for ' + people + ', ' + STYLE[S.s] + ', from our ' + P.place + ' cost guide.');
    set('pl-hh', 'Out of every $100 on your ' + STYLE[S.s]);
    var mid = function (x) { return (x[0] + x[1]) / 2; }, tm = CATS.reduce(function (a, c) { return a + mid(mine.parts[c[1]]); }, 0);
    var sh = CATS.map(function (c) { return { label: c[0], color: c[2], v: Math.round(mid(mine.parts[c[1]]) / tm * 100) }; });
    sh[0].v += 100 - sh.reduce(function (a, x) { return a + x.v; }, 0);
    document.getElementById('pl-stack').innerHTML = sh.map(function (x) { return '<span style="width:' + x.v + '%;background:' + x.color + '"></span>'; }).join('');
    document.getElementById('pl-keys').innerHTML = sh.map(function (x) { return '<span><i style="background:' + x.color + '"></i><b>$' + x.v + '</b> ' + x.label.toLowerCase() + '</span>'; }).join('');
    var mx = Math.max.apply(null, CATS.map(function (c) { return C.mid.parts[c[1]][1]; }));
    var pc = function (v) { return (v / mx * 100).toFixed(1); };
    var cell = function (cls, x) { return '<div class="' + cls + '"><div class="track"><span class="hi" style="width:' + pc(x[1]) + '%"></span><span class="lo" style="width:' + pc(x[0]) + '%"></span></div><span class="val"><span>min <b>' + $(x[0]) + '</b></span><span>max <b>' + $(x[1]) + '</b></span></span></div>'; };
    var axis = '<div class="axis"><span>$0</span><span>' + $(mx) + '</span></div>';
    document.getElementById('pl-costs').innerHTML =
      '<div class="h">Cost, per person</div><div class="h t' + (S.s === 'tight' ? ' pick' : '') + '">Tight budget' + (S.s === 'tight' ? '<em class="pk">your choice</em>' : '') + axis + '</div><div class="h m' + (S.s === 'mid' ? ' pick' : '') + '">Mid-range' + (S.s === 'mid' ? '<em class="pk">your choice</em>' : '') + axis + '</div>' +
      CATS.map(function (c) { return '<div>' + c[0] + '</div>' + cell('t', C.tight.parts[c[1]]) + cell('m', C.mid.parts[c[1]]); }).join('') +
      '<div class="tot">Total, per person</div><div class="tot"><span class="sum">' + r([C.tight.lo, C.tight.hi]) + '</span></div><div class="tot"><span class="sum">' + r([C.mid.lo, C.mid.hi]) + '</span></div>';
    var note = document.getElementById('pl-note');
    if (note) note.innerHTML = '<span class="groupsum">For ' + people + ', ' + STYLE[S.s] + ': <b>' + r(group) + '</b> on the ground' + (fare ? ', <b>' + r(all) + '</b> with flights from ' + city : '') + '.</span><br>' +
      'Each row is per person for ' + S.n + ' nights. Dark fill is the low estimate, light fill the high one, on the same $0 to ' + $(mx) + ' scale. Two people sharing a room often pay less per person for beds.';

    // Page 3
    if (S.m && M) {
      var k = kindOf(S.m), cal = document.querySelector('.cal [data-mon="' + S.m + '"]'); if (cal) cal.classList.add('mine');
      var near = function (list) { if (!list.length) return ''; var best = list.slice().sort(function (a, b) { var da = Math.min(Math.abs(a - S.m), 12 - Math.abs(a - S.m)), db = Math.min(Math.abs(b - S.m), 12 - Math.abs(b - S.m)); return da - db; }); return best.slice(0, 2).map(function (i) { return MON[i - 1]; }).join(' or '); };
      var txt = k === 'best' ? MON[S.m - 1] + ' is one of the best months for ' + P.place + ': good weather for the price. Book beds early, because others know it too.'
        : k === 'cheap' ? MON[S.m - 1] + ' is one of the cheapest months for ' + P.place + '. Check the notes below for weather and what may be closed.'
        : k === 'peak' ? MON[S.m - 1] + ' is the most expensive time for ' + P.place + '.' + (M.best.length || M.cheap.length ? ' If your dates can move,' + (M.best.length ? ' ' + near(M.best) + ' ' + (M.best.length > 1 ? 'are' : 'is') + ' the best balance of price and weather' : '') + (M.best.length && M.cheap.length ? ', and' : '') + (M.cheap.length ? ' ' + near(M.cheap) + (M.cheap.length > 1 ? ' are' : ' is') + ' cheapest' : '') + '.' : '')
        : MON[S.m - 1] + ' is not flagged as best or cheapest in our guide.' + (M.best.length ? ' The best balance is ' + near(M.best) + '.' : '');
      var a = document.getElementById('pl-advice'); a.textContent = txt; a.hidden = false;
    }
    set('pl-qb', r([mine.lo / S.n, mine.hi / S.n]));
    set('pl-qp', 'a day per person in ' + P.place + ' on your ' + STYLE[S.s] + ', flights excluded');

    // Page 4 and toolbar
    document.querySelectorAll('a[data-deal]').forEach(function (a) { a.href = a.href.replace('s=pdf-', 's=plan-'); });
    set('pl-ui-t', (name ? name + "'s " : 'Your ') + P.place + ' trip plan: ' + S.n + ' nights, ' + people);
    var back = document.getElementById('pl-ui-back');
    if (back) { var bq = new URLSearchParams({ d: P.key, n: S.n, t: S.t, s: S.s }); if (S.o) bq.set('o', S.o); if (S.b) bq.set('b', S.b); back.href = '/tools/trip-cost-radar.html?' + bq; }
    document.title = (name ? name + "'s " : 'Your ') + P.place + ' trip plan, Voyagelo';
  }

  render(null);
  if (S.o) fetch('/data/fares.json').then(function (x) { return x.ok ? x.json() : null; }).then(function (F) { if (F) render(F); }).catch(function () {});

})();
