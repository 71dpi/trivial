(function () {
  'use strict';

  var DATA = window.TRIVIA || {};
  var stage = document.getElementById('stage');
  var root = document.documentElement;
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  /* ---------- config ---------- */
  var HOME_BG = '#1c1a2b';
  var DIFFS = {
    adult: { label: 'Adult', sub: 'Grown-up trivia', bg: '#1b2646', cats: ['geography', 'entertainment', 'history', 'art-literature', 'science-nature', 'sports-leisure'] },
    kid:   { label: 'Kid',   sub: 'Ages 10 and up',  bg: '#0d4350', cats: ['geography', 'entertainment', 'history', 'art-literature', 'science-nature', 'sports-leisure', 'christmas'] },
    nancy: { label: 'Nancy', sub: 'Music & pop culture deep cuts', bg: '#3b1a52', cats: ['music-pop'] }
  };
  // Trivial Pursuit style wedge colors
  var CATS = {
    'geography':      { label: 'Geography',          color: '#2f80d9', ink: '#ffffff' },
    'entertainment':  { label: 'Entertainment',      color: '#e8559a', ink: '#ffffff' },
    'history':        { label: 'History',            color: '#f4c430', ink: '#2a2208' },
    'art-literature': { label: 'Art & Literature',   color: '#8d5b3a', ink: '#ffffff' },
    'science-nature': { label: 'Science & Nature',   color: '#2f9e50', ink: '#ffffff' },
    'sports-leisure': { label: 'Sports & Leisure',   color: '#f28c28', ink: '#2a1503' },
    'christmas':      { label: 'Christmas Bonus',    color: '#c1272d', ink: '#ffffff', bonus: true },
    'music-pop':      { label: 'Music & Pop Culture', color: '#8e5bd6', ink: '#ffffff' }
  };
  var WEDGES = ['geography', 'entertainment', 'history', 'art-literature', 'science-nature', 'sports-leisure'];

  /* ---------- tiny helpers ---------- */
  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function svg(html, cls) {
    var d = document.createElement('div');
    d.innerHTML = html;
    var s = d.firstChild;
    if (cls) s.setAttribute('class', cls);
    return s;
  }
  var CHEVRON_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var CHEVRON_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  /* ---------- no-repeat question picker (per device) ---------- */
  var mem = {};
  function load(k) {
    try { var v = window.localStorage.getItem(k); return v ? JSON.parse(v) : (mem[k] || null); } catch (e) { return mem[k] || null; }
  }
  function save(k, v) {
    mem[k] = v;
    try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode etc. */ }
  }
  function hash(s) {
    var x = 5381;
    for (var i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0;
    return (x >>> 0).toString(36);
  }
  function pickQuestion(diff, cat) {
    var list = (DATA[diff] && DATA[diff][cat]) || [];
    if (!list.length) return null;
    var key = 'trivia.v1.seen.' + diff + '.' + cat;
    var lastKey = 'trivia.v1.last.' + diff + '.' + cat;
    var ids = list.map(function (qa) { return hash(qa[0]); });
    var valid = {};
    ids.forEach(function (id) { valid[id] = 1; });
    var seen = (load(key) || []).filter(function (id) { return valid[id]; });
    var seenSet = {};
    seen.forEach(function (id) { seenSet[id] = 1; });

    var pool = [];
    ids.forEach(function (id, i) { if (!seenSet[id]) pool.push(i); });
    if (!pool.length) {            // every question seen: start a new round
      seen = []; seenSet = {};
      var last = load(lastKey);
      ids.forEach(function (id, i) { if (id !== last) pool.push(i); });
      if (!pool.length) pool = ids.map(function (_, i) { return i; });
    }
    var idx = pool[Math.floor(Math.random() * pool.length)];
    seen.push(ids[idx]);
    save(key, seen);
    save(lastKey, ids[idx]);
    var it = list[idx];
    var qa = { q: it[0], a: it[1], opts: null, letter: '' };
    if (it[2] && it[2].length) {          // multiple choice: shuffle once per showing
      var o = it[2].slice();
      for (var i = o.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = o[i]; o[i] = o[j]; o[j] = t;
      }
      qa.opts = o;
      qa.letter = 'ABCD'.charAt(o.indexOf(it[1]));
    }
    return qa;
  }

  /* ---------- logo ---------- */
  function pieSvg() {
    var cx = 50, cy = 50, r = 47, paths = '';
    for (var i = 0; i < 6; i++) {
      var a1 = (-90 + i * 60) * Math.PI / 180, a2 = (-90 + (i + 1) * 60) * Math.PI / 180;
      var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      var x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
      paths += '<path d="M50 50 L' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A' + r + ' ' + r + ' 0 0 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2) + ' Z" fill="' + CATS[WEDGES[i]].color + '" stroke="#1c1a2b" stroke-width="2.5" stroke-linejoin="round"/>';
    }
    paths += '<circle cx="50" cy="50" r="13" fill="#fffdf7" stroke="#1c1a2b" stroke-width="2.5"/>';
    paths += '<text x="50" y="56" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="18" fill="#1c1a2b">?</text>';
    return svg('<svg viewBox="0 0 100 100" aria-hidden="true">' + paths + '</svg>');
  }

  /* ---------- routes / screens ---------- */
  var stack = [{ kind: 'home' }];
  var cur = 0;
  var pendingDir = null;
  var lastTap = 0;

  function stagger(s) {
    var n = s.querySelectorAll('.sw');
    for (var i = 0; i < n.length; i++) n[i].style.setProperty('--i', i);
  }

  function newScreen(cls) {
    var s = h('div', 'screen ' + cls);
    s.tabIndex = -1;
    var col = h('div', 'col');
    s.appendChild(col);
    return { s: s, col: col };
  }

  function backButton() {
    var b = h('button', 'navback sw');
    b.type = 'button';
    b.setAttribute('aria-label', 'Back');
    b.appendChild(svg(CHEVRON_L));
    b.addEventListener('click', goBack);
    return b;
  }

  function buildHome() {
    var o = newScreen('home');
    o.col.classList.add('center');
    var logo = h('div', 'logo sw');
    logo.appendChild(pieSvg());
    o.col.appendChild(logo);
    o.col.appendChild(h('h1', 'title sw', 'Trivia Night'));
    o.col.appendChild(h('p', 'lede sw', 'Pick your level'));
    var list = h('div', 'level-list');
    Object.keys(DIFFS).forEach(function (k) {
      var d = DIFFS[k];
      var b = h('button', 'level sw');
      b.type = 'button';
      var t = h('div');
      t.appendChild(h('b', null, d.label));
      t.appendChild(h('small', null, d.sub));
      b.appendChild(t);
      b.appendChild(svg(CHEVRON_R));
      b.addEventListener('click', function () { forward({ kind: 'category', diff: k }); });
      list.appendChild(b);
    });
    o.col.appendChild(list);
    return o.s;
  }

  function buildCategory(r) {
    var d = DIFFS[r.diff];
    var o = newScreen('category');
    var top = h('div', 'topbar');
    top.appendChild(backButton());
    top.appendChild(h('div', 'crumb sw', d.label));
    o.col.appendChild(top);
    o.col.appendChild(h('h1', 'pick-title sw', 'Pick a category'));
    var grid = h('div', 'cat-grid' + (d.cats.length === 1 ? ' solo' : ''));
    d.cats.forEach(function (ck) {
      var c = CATS[ck];
      var b = h('button', 'cat sw');
      b.type = 'button';
      b.style.setProperty('--c', c.color);
      b.style.setProperty('--ci', c.ink);
      if (c.bonus) { b.classList.add('bonus'); b.appendChild(h('i', 'flake', '\u2744')); } else b.appendChild(h('i'));
      b.appendChild(h('span', null, c.label));
      b.addEventListener('click', function () {
        var qa = pickQuestion(r.diff, ck);
        if (!qa) { return; }
        forward({ kind: 'question', diff: r.diff, cat: ck, qa: qa });
      });
      grid.appendChild(b);
    });
    o.col.appendChild(grid);
    return o.s;
  }

  function buildPlay(r) {
    var c = CATS[r.cat];
    var o = newScreen('play');
    var top = h('div', 'topbar');
    top.appendChild(backButton());
    top.appendChild(h('div', 'pill sw', DIFFS[r.diff].label));
    o.col.appendChild(top);

    var wrap = h('div', 'card-wrap sw');
    var card = h('div', 'card');
    card.style.setProperty('--c', c.color);
    card.style.setProperty('--ci', c.ink);

    var front = h('div', 'face front');
    front.appendChild(h('div', 'tag', c.label));
    var fb = h('div', 'fitbox');
    fb.appendChild(h('p', 'qtext', r.qa.q));
    front.appendChild(fb);
    if (r.qa.opts) {
      front.classList.add('has-opts');
      var ol = h('div', 'opts');
      r.qa.opts.forEach(function (o, i) {
        var row = h('div', 'opt');
        row.appendChild(h('b', null, 'ABCD'.charAt(i)));
        row.appendChild(h('span', null, o));
        ol.appendChild(row);
      });
      front.appendChild(ol);
    }
    front.appendChild(h('div', 'hint', 'Tap to reveal the answer'));
    front.addEventListener('click', reveal);

    var back = h('div', 'face back');
    back.appendChild(h('div', 'tag', 'Answer'));
    back.appendChild(h('p', 'qsmall', r.qa.q));
    var bb = h('div', 'fitbox');
    if (r.qa.letter) {
      var ans = h('div', 'ans-row');
      ans.appendChild(h('b', 'ans-letter', r.qa.letter));
      ans.appendChild(h('p', 'atext', r.qa.a));
      bb.appendChild(ans);
    } else {
      bb.appendChild(h('p', 'atext', r.qa.a));
    }
    back.appendChild(bb);

    card.appendChild(front);
    card.appendChild(back);
    wrap.appendChild(card);
    o.col.appendChild(wrap);

    var actions = h('div', 'actions sw');
    var show = h('button', 'show', 'Show answer');
    show.type = 'button';
    show.addEventListener('click', reveal);
    var ok = h('button', 'ok', 'OK');
    ok.type = 'button';
    ok.addEventListener('click', done);
    actions.appendChild(show);
    actions.appendChild(ok);
    o.col.appendChild(actions);

    if (r.kind === 'answer') o.s.classList.add('flipped');
    return o.s;
  }

  function build(r) {
    var s = r.kind === 'home' ? buildHome() : r.kind === 'category' ? buildCategory(r) : buildPlay(r);
    stagger(s);
    return s;
  }

  /* ---------- fit text to its box ---------- */
  function fit(s) {
    var items = s.querySelectorAll('.qtext, .atext');
    for (var i = 0; i < items.length; i++) {
      var t = items[i], box = t.closest('.fitbox');
      var isA = t.classList.contains('atext');
      var size = Math.min(isA ? 78 : 58, Math.max(30, window.innerWidth * (isA ? 0.11 : 0.085)));
      var min = isA ? 24 : 20;
      t.style.fontSize = size + 'px';
      while (size > min && (t.scrollHeight > box.clientHeight + 1 || t.scrollWidth > box.clientWidth + 1)) {
        size -= 2;
        t.style.fontSize = size + 'px';
      }
    }
  }
  function fitCurrent() {
    var s = stage.querySelector('.screen.current');
    if (s) fit(s);
  }
  window.addEventListener('resize', fitCurrent);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitCurrent);

  /* ---------- theme (background + ink fade) ---------- */
  function applyTheme(r) {
    var bg, ink = '#ffffff';
    if (r.kind === 'home') bg = HOME_BG;
    else if (r.kind === 'category') bg = DIFFS[r.diff].bg;
    else { bg = CATS[r.cat].color; ink = CATS[r.cat].ink; }
    root.style.setProperty('--bg', bg);
    root.style.setProperty('--ink', ink);
    if (themeMeta) themeMeta.setAttribute('content', bg);
  }

  /* ---------- transitions ---------- */
  function isPlay(r) { return r.kind === 'question' || r.kind === 'answer'; }

  function transition(from, to, dir) {
    var a = stack[from], b = stack[to];
    applyTheme(b);

    var leftovers = stage.querySelectorAll('.screen.out-fwd, .screen.out-back');
    for (var i = 0; i < leftovers.length; i++) leftovers[i].remove();

    var old = stage.querySelector('.screen.current');

    // question <-> answer is a card flip on the same screen
    if (old && a && isPlay(a) && isPlay(b) && a.qa === b.qa) {
      old.classList.toggle('flipped', b.kind === 'answer');
      return;
    }

    var s = build(b);
    s.classList.add('current', dir === 'fwd' ? 'in-fwd' : 'in-back');
    stage.appendChild(s);
    fit(s);
    if (old) {
      old.classList.remove('current', 'in-fwd', 'in-back');
      old.classList.add(dir === 'fwd' ? 'out-fwd' : 'out-back');
      old.setAttribute('aria-hidden', 'true');
      old.inert = true;
      setTimeout(function () { old.remove(); }, 1000);
    }
    setTimeout(function () { s.classList.remove('in-fwd', 'in-back'); }, 1100);
    try { s.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }

  /* ---------- navigation (kept in sync with browser history) ---------- */
  function guard() {
    var now = Date.now();
    if (now - lastTap < 420) return false;
    lastTap = now;
    return true;
  }

  function forward(route) {
    if (!guard()) return;
    stack.length = cur + 1;
    stack.push(route);
    history.pushState({ i: cur + 1 }, '');
    var from = cur;
    cur = cur + 1;
    transition(from, cur, 'fwd');
  }

  function goTo(i, dir) {
    if (i === cur || !stack[i]) return;
    pendingDir = dir;
    history.go(i - cur);
    setTimeout(function () {          // fallback if history navigation is blocked
      if (pendingDir && cur !== i) {
        pendingDir = null;
        var from = cur;
        cur = i;
        transition(from, cur, dir);
      }
    }, 350);
  }

  function goBack() {
    if (cur === 0 || !guard()) return;
    goTo(cur - 1, 'back');
  }

  function reveal() {
    var r = stack[cur];
    if (!r || r.kind !== 'question') return;
    forward({ kind: 'answer', diff: r.diff, cat: r.cat, qa: r.qa });
  }

  function done() {
    // OK: back to the category list, with the same forward swipe
    var r = stack[cur];
    if (!r || r.kind !== 'answer' || !guard()) return;
    var target = cur - 1;
    while (target > 0 && stack[target].kind !== 'category') target--;
    goTo(target, 'fwd');
  }

  window.addEventListener('popstate', function (e) {
    var i = e.state && typeof e.state.i === 'number' ? e.state.i : 0;
    if (i === cur) { pendingDir = null; return; }
    if (!stack[i]) { history.replaceState({ i: cur }, ''); return; }
    var dir = pendingDir || (i > cur ? 'fwd' : 'back');
    pendingDir = null;
    var from = cur;
    cur = i;
    transition(from, cur, dir);
  });

  /* ---------- swipe right to go back ---------- */
  var tx = 0, ty = 0, tt = 0, tracking = false;
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { tracking = false; return; }
    tracking = true;
    tx = e.touches[0].clientX; ty = e.touches[0].clientY; tt = Date.now();
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - tx, dy = t.clientY - ty;
    if (dx > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - tt < 800) goBack();
  }, { passive: true });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'Escape' || e.key === 'Backspace') {
      e.preventDefault(); goBack(); return;
    }
    var onButton = e.target && e.target.tagName === 'BUTTON';
    if (onButton) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
      var r = stack[cur];
      if (r.kind === 'question') { e.preventDefault(); reveal(); }
      else if (r.kind === 'answer') { e.preventDefault(); done(); }
    }
  });

  /* ---------- start ---------- */
  history.replaceState({ i: 0 }, '');
  if (!Object.keys(DATA).length) {
    var msg = h('div', 'screen current');
    msg.appendChild(h('p', null, 'No questions found. Run: node build/build-questions.mjs'));
    stage.appendChild(msg);
    return;
  }
  applyTheme(stack[0]);
  var first = build(stack[0]);
  first.classList.add('current');
  stage.appendChild(first);
  fit(first);
})();
