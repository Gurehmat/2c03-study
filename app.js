// UI layer: routing, quizzes, steppers and all visualizers.
{
  const A = window.Algos;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('2c03:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('2c03:' + k, JSON.stringify(v)); } catch (e) {} },
  };

  // ---------------- routing ----------------
  const views = $$('main > section[id]');
  const show = () => {
    const id = (location.hash || '#home').slice(1);
    const v = views.find((s) => s.id === id) || views[0];
    views.forEach((s) => (s.hidden = s !== v));
    $$('nav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + v.id));
    document.body.classList.remove('menu');
    window.scrollTo(0, 0);
    renderMath(v);
    v.querySelectorAll('[data-viz]').forEach(initViz);
  };
  addEventListener('hashchange', show);
  $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('menu'));
  // ---------------- light / dark toggle ----------------
  const tb = $('#themeBtn');
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const paintTheme = () => { tb.textContent = isDark() ? 'Light mode' : 'Dark mode'; };
  tb.addEventListener('click', () => { const t = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('2c03:theme', t); } catch (e) {} paintTheme(); });
  paintTheme();

  // ---------------- math ----------------
  const done = new WeakSet();
  function renderMath(el) {
    if (!window.renderMathInElement || done.has(el)) return;
    renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false });
    done.add(el);
  }
  const tex = (s) => (window.katex ? katex.renderToString(s, { throwOnError: false }) : esc(s));

  // ---------------- progress ticks ----------------
  const prog = store.get('done', {});
  $$('[data-done]').forEach((b) => {
    const k = b.dataset.done;
    const upd = () => { b.textContent = prog[k] ? '✓ Marked as understood' : 'Mark this lesson as understood'; b.classList.toggle('on', !!prog[k]); paintNav(); };
    b.addEventListener('click', () => { prog[k] = !prog[k]; store.set('done', prog); upd(); });
    upd();
  });
  function paintNav() {
    $$('nav a').forEach((a) => a.classList.toggle('ok', !!prog[a.getAttribute('href').slice(1)]));
    const n = Object.values(prog).filter(Boolean).length, t = $$('[data-done]').length;
    const bar = $('#progbar'); if (bar) { bar.style.width = (100 * n) / t + '%'; $('#progtxt').textContent = `${n} of ${t} lessons marked understood`; }
  }

  // ---------------- quizzes ----------------
  $$('.q').forEach((q) => {
    const opts = $$('button', q);
    // shuffle once
    const box = document.createElement('div'); box.className = 'opts';
    opts.sort(() => Math.random() - 0.5).forEach((b) => box.appendChild(b));
    q.insertBefore(box, $('.ex', q));
    opts.forEach((b) => b.addEventListener('click', () => {
      if (q.classList.contains('answered')) return;
      q.classList.add('answered');
      opts.forEach((o) => o.classList.add(o.hasAttribute('data-c') ? 'right' : o === b ? 'wrong' : 'dim'));
      q.classList.add(b.hasAttribute('data-c') ? 'got' : 'miss');
    }));
    const r = document.createElement('a'); r.href = '#'; r.className = 'retry'; r.textContent = 'Reset';
    r.addEventListener('click', (e) => { e.preventDefault(); q.className = 'q'; opts.forEach((o) => (o.className = '')); });
    $('.ex', q).appendChild(r);
  });

  // ---------------- guided walkthroughs ----------------
  $$('.walk').forEach((w) => {
    const st = $$('.st', w);
    st.forEach((s, i) => {
      s.querySelector('p').dataset.n = i + 1;
      if (i) s.hidden = true;
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'I have my answer: show it';
      const nx = document.createElement('button'); nx.type = 'button'; nx.textContent = i < st.length - 1 ? 'Next question' : 'Finish'; nx.hidden = true;
      b.addEventListener('click', () => { s.classList.add('shown'); b.hidden = true; nx.hidden = false; });
      nx.addEventListener('click', () => { nx.hidden = true; if (st[i + 1]) { st[i + 1].hidden = false; st[i + 1].scrollIntoView({ block: 'nearest' }); } else w.classList.add('complete'); });
      const an = $('.an', s); s.insertBefore(b, an.nextSibling); s.appendChild(nx);
    });
    const f = document.createElement('p'); f.className = 'fin'; f.textContent = 'Done. If any step surprised you, reread that part and try the step again without peeking.'; w.appendChild(f);
    const all = document.createElement('a'); all.href = '#'; all.className = 'retry'; all.textContent = 'Reset';
    all.addEventListener('click', (e) => { e.preventDefault(); w.classList.remove('complete'); st.forEach((s, i) => { s.hidden = !!i; s.classList.remove('shown'); $$('button', s).forEach((x, k) => (x.hidden = k === 1)); }); });
    $('h4', w)?.appendChild(all);
  });

  // ---------------- exam timers ----------------
  $$('[data-timer]').forEach((el) => {
    let left = 150 * 60, id = null;
    const fmt = () => { const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60; el.querySelector('b').textContent = `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };
    const btn = el.querySelector('button'), rst = el.querySelectorAll('button')[1];
    btn.addEventListener('click', () => {
      if (id) { clearInterval(id); id = null; btn.textContent = 'Resume'; return; }
      btn.textContent = 'Pause';
      id = setInterval(() => { left = Math.max(0, left - 1); fmt(); if (!left) { clearInterval(id); el.classList.add('over'); } }, 1000);
    });
    rst.addEventListener('click', () => { clearInterval(id); id = null; left = 150 * 60; btn.textContent = 'Start 2:30 timer'; el.classList.remove('over'); fmt(); });
    fmt();
  });

  // ---------------- generic stepper ----------------
  function stepper(host, frames, draw) {
    let k = 0, timer = null;
    host.innerHTML = `<div class="stage"></div><p class="note" aria-live="polite"></p><div class="ctl">
      <button data-a="first" aria-label="First step">⏮</button><button data-a="prev">◀ Back</button>
      <button data-a="next" class="pri">Next ▶</button><button data-a="last" aria-label="Last step">⏭</button>
      <button data-a="play">Play</button><span class="cnt"></span></div>`;
    const stage = $('.stage', host), note = $('.note', host), cnt = $('.cnt', host), play = $('[data-a=play]', host);
    const paint = () => {
      const f = frames[k];
      stage.innerHTML = draw(f);
      note.innerHTML = esc(f.note || '');
      note.classList.toggle('fin', !!f.done);
      cnt.textContent = `step ${k + 1} / ${frames.length}`;
    };
    const go = (a) => {
      if (a === 'first') k = 0; else if (a === 'last') k = frames.length - 1;
      else if (a === 'prev') k = Math.max(0, k - 1); else if (a === 'next') k = Math.min(frames.length - 1, k + 1);
      paint();
    };
    host.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'play') {
        if (timer) { clearInterval(timer); timer = null; play.textContent = 'Play'; return; }
        if (k === frames.length - 1) k = 0;
        play.textContent = 'Pause';
        timer = setInterval(() => { if (k >= frames.length - 1) { clearInterval(timer); timer = null; play.textContent = 'Play'; return; } go('next'); }, 900);
        return;
      }
      go(a);
    });
    host.tabIndex = 0;
    host.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go('next'); if (e.key === 'ArrowLeft') go('prev'); });
    paint();
  }

  // ---------------- drawing: trees ----------------
  function treeSVG(root, hl = [], opts = {}) {
    if (!root) return '<p class="empty">(empty tree)</p>';
    let x = 0;
    const pts = [];
    const lay = (n, d, par) => {
      if (!n) return;
      lay(n.l, d + 1, n);
      n._x = x++; n._d = d; pts.push(n);
      lay(n.r, d + 1, n);
    };
    lay(root, 0);
    const W = 46, H = 62, R = 17;
    const w = Math.max(x * W, 120), h = (A.treeHeight(root)) * H + 10;
    let edges = '', nodes = '';
    const walk = (n) => {
      if (!n) return;
      for (const c of [n.l, n.r]) if (c) {
        const red = c.red;
        edges += `<line x1="${n._x * W + W / 2}" y1="${n._d * H + 28}" x2="${c._x * W + W / 2}" y2="${c._d * H + 28}" class="${red ? 'redl' : ''}"/>`;
        walk(c);
      }
    };
    walk(root);
    for (const n of pts) {
      const cls = [n.red ? 'red' : '', hl.includes(n.v) ? 'hl' : ''].join(' ');
      nodes += `<g class="nd ${cls}"><circle cx="${n._x * W + W / 2}" cy="${n._d * H + 28}" r="${R}"/><text x="${n._x * W + W / 2}" y="${n._d * H + 33}">${esc(n.v)}</text></g>`;
    }
    return `<div class="scroll"><svg class="tree" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="tree">${edges}${nodes}</svg></div>` +
      (opts.text !== false ? `<p class="tt">Text form: <code>${esc(A.treeText(root))}</code></p>` : '');
  }
  function arrRow(arr, hl = [], extra = {}) {
    return `<div class="arr">${arr.map((v, i) => `<div class="cell ${hl.includes(i) ? 'hl' : ''} ${extra.cls ? extra.cls(i) : ''}"><span>${esc(v)}</span><small>${i}</small></div>`).join('')}</div>`;
  }

  // ---------------- drawing: graphs ----------------
  const graphs = {
    w: { // weighted undirected
      nodes: { A: [50, 50], B: [190, 30], C: [330, 60], D: [90, 170], E: [230, 150], F: [370, 180], G: [220, 260] },
      edges: [['A', 'B', 4], ['A', 'D', 2], ['B', 'C', 5], ['B', 'E', 3], ['D', 'E', 6], ['C', 'F', 2], ['E', 'F', 7], ['D', 'G', 8], ['E', 'G', 1], ['F', 'G', 9], ['C', 'E', 4]],
    },
    dag: {
      directed: true,
      nodes: { A: [50, 60], B: [170, 30], C: [170, 150], D: [290, 70], E: [400, 120], F: [290, 220] },
      edges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E'], ['C', 'F'], ['F', 'E']],
    },
    bip: {
      nodes: { A: [50, 50], B: [200, 40], C: [350, 60], D: [60, 200], E: [200, 220], F: [350, 200] },
      edges: [['A', 'B'], ['B', 'C'], ['A', 'D'], ['D', 'E'], ['E', 'F'], ['C', 'F']],
    },
  };
  function graphSVG(g, f) {
    const weighted = g.edges.some((e) => e[2] !== undefined);
    let s = `<defs><marker id="ar" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="currentColor"/></marker></defs>`;
    for (const [u, v, w] of g.edges) {
      const [x1, y1] = g.nodes[u], [x2, y2] = g.nodes[v];
      const st = f.es[A.ek(u, v)] || '';
      s += `<line class="e ${st}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${g.directed ? 'marker-end="url(#ar)"' : ''}/>`;
      if (weighted) s += `<text class="w" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 5}">${w}</text>`;
    }
    for (const [n, [x, y]] of Object.entries(g.nodes)) {
      s += `<g class="gn ${f.ns[n] || ''}"><circle cx="${x}" cy="${y}" r="18"/><text x="${x}" y="${y + 5}">${n}</text>${f.lab[n] ? `<text class="lab" x="${x}" y="${y + 36}">${esc(f.lab[n])}</text>` : ''}</g>`;
    }
    return `<div class="scroll"><svg class="graph" viewBox="0 0 430 300" width="430" height="300" role="img" aria-label="graph">${s}</svg></div><p class="ds">${esc(f.ds || '')}</p>`;
  }

  // ---------------- visualizers ----------------
  const V = {};
  const form = (host, inner, onRun) => {
    host.innerHTML = `<form class="vf">${inner}<button class="pri">Run</button></form><div class="out"></div>`;
    const f = $('form', host);
    f.addEventListener('submit', (e) => { e.preventDefault(); onRun(f, $('.out', host)); });
    onRun(f, $('.out', host));
  };
  const fld = (id, label, val, w) => `<label>${label}<input id="${id}" value="${esc(val)}" ${w ? `style="width:${w}"` : ''}></label>`;
  const sel = (id, label, opts) => `<label>${label}<select id="${id}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;

  V.heap = (h) => form(h, fld(h.id + 'v', 'Values', h.dataset.vals || '10, 80, 9, 19, 76, 35, 37', '17em') + sel(h.id + 'k', 'Heap', [['max', 'max-heap'], ['min', 'min-heap']]) + sel(h.id + 'o', 'Operation', [['ins', 'add one by one'], ['del', 'build, then remove top']]), (f, out) => {
    const vals = A.parseList(f[h.id + 'v'].value).slice(0, 31), k = f[h.id + 'k'].value;
    const fr = f[h.id + 'o'].value === 'ins' ? A.heapInsertFrames(vals, k) : A.heapDelFrames(A.heapBuild(vals, k), k);
    stepper(out, fr, (x) => treeSVG(A.arrToTree(x.arr), x.hl.map((i) => x.arr[i]), {}) + arrRow(x.arr, x.hl));
  });
  V.bst = (h) => form(h, fld(h.id + 'v', 'Values', h.dataset.vals || '10, 80, 9, 19, 76, 35, 37', '17em') + sel(h.id + 'k', 'Tree', [['bst', 'plain BST'], ['llrb', 'left-leaning red-black']]), (f, out) => {
    const vals = A.parseList(f[h.id + 'v'].value).slice(0, 31);
    const fr = f[h.id + 'k'].value === 'bst' ? A.bstFrames(vals) : A.llrbFrames(vals);
    stepper(out, fr, (x) => treeSVG(x.tree, x.hl));
  });
  V.llrb = (h) => { h.dataset.vals = h.dataset.vals || '3, 42, 39, 86, 49, 89, 99, 20, 88, 51, 64'; V.bst(h); $('select', h).value = 'llrb'; $('form', h).requestSubmit(); };
  V.hash = (h) => form(h, fld(h.id + 'v', 'Values', h.dataset.vals || '10, 80, 41, 9, 19, 77, 76, 35, 50, 37', '16em') + fld(h.id + 'a', 'a', h.dataset.a || 2, '3.5em') + fld(h.id + 'b', 'b', h.dataset.b || 3, '3.5em') + fld(h.id + 'm', 'M', h.dataset.m || 10, '3.5em') + sel(h.id + 'k', 'Collisions', [['chain', 'separate chaining'], ['probe', 'linear probing']]), (f, out) => {
    const vals = A.parseList(f[h.id + 'v'].value).slice(0, 40);
    const M = Math.min(31, Math.max(1, +f[h.id + 'm'].value || 10));
    const fr = A.hashFrames(vals, +f[h.id + 'a'].value || 0, +f[h.id + 'b'].value || 0, M, f[h.id + 'k'].value);
    stepper(out, fr, (x) => `<div class="htab">${x.table.map((c, i) => `<div class="hs ${x.hl === i ? 'hl' : ''} ${x.probes && x.probes.includes(i) ? 'pr' : ''}"><small>${i}</small><span>${Array.isArray(c) ? (c.length ? c.join(' → ') : '·') : c === null ? '·' : c}</span></div>`).join('')}</div><p class="ds">Load factor α = N/M = ${x.table.reduce((s, c) => s + (Array.isArray(c) ? c.length : c === null ? 0 : 1), 0)}/${x.table.length}</p>`);
  });
  V.sort = (h) => form(h, fld(h.id + 'v', 'Values', h.dataset.vals || '3, 1, 2, 3, 1, 2', '13em') + sel(h.id + 'k', 'Algorithm', Object.entries(A.sorts).map(([k, s]) => [k, s.name])), (f, out) => {
    const vals = A.parseList(f[h.id + 'v'].value).slice(0, 14);
    const fr = A.sortFrames(vals, f[h.id + 'k'].value);
    const mx = Math.max(...vals, 1);
    stepper(out, fr, (x) => `<div class="bars">${x.arr.map((e, i) => `<div class="bar ${x.hl.includes(i) ? 'hl' : ''} ${x.fixed.includes(i) ? 'fx' : ''} t${e.t}"><i style="height:${12 + (88 * e.v) / mx}%"></i><span>${e.v}<sub>${e.t}</sub></span><small>${i}</small></div>`).join('')}</div>` + (x.done ? `<p class="badge ${x.stable ? 'ok' : 'bad'}">${x.stable ? 'Stable on this input' : 'Not stable'}</p>` : ''));
    if (h.dataset.alg && !h._set) { h._set = 1; f[h.id + 'k'].value = h.dataset.alg; f.requestSubmit(); }
  });
  V.partition = (h) => form(h, fld(h.id + 'v', 'Values', '21, 45, 7, 12, 28, 11, 17', '15em'), (f, out) => {
    const fr = A.partitionFrames(A.parseList(f[h.id + 'v'].value).slice(0, 14));
    stepper(out, fr, (x) => arrRow(x.arr, [], { cls: (i) => (i === 0 && !x.done ? 'piv' : '') + (i === x.i ? ' pi' : '') + (i === x.j && !x.done ? ' pj' : '') + (i > 0 && i <= x.i && !x.done ? ' le' : '') + (i > x.i && i < x.j && !x.done ? ' gt' : '') }) + `<p class="ds">i = ${x.i}, j = ${x.j}. <span class="k le">≤ pivot</span> <span class="k gt">&gt; pivot</span> <span class="k un">untouched</span></p>`);
  });
  V.merge = (h) => form(h, fld(h.id + 'v', 'Values', '38, 27, 43, 3, 9, 82, 10, 5', '15em'), (f, out) => {
    const fr = A.mergeFrames(A.parseList(f[h.id + 'v'].value).slice(0, 16));
    stepper(out, fr, (x) => `<div class="runs">${x.runs.map((r) => `<div class="run">${r.join(' ')}</div>`).join('')}</div>`);
  });
  V.graph = (h) => {
    const algs = (h.dataset.algs || 'bfs,dfs,dijkstra,prim,kruskal').split(',');
    const names = { bfs: 'BFS', dfs: 'DFS', dijkstra: 'Dijkstra', prim: 'Prim (MST)', kruskal: 'Kruskal (MST)', topo: 'DFS → topological order', color: 'Two-coloring (BFS)' };
    form(h, sel(h.id + 'a', 'Algorithm', algs.map((a) => [a, names[a]])) + sel(h.id + 's', 'Start', Object.keys(graphs[h.dataset.g || 'w'].nodes).map((n) => [n, n])) + (h.dataset.g === 'dag' ? `<label class="ck"><input type="checkbox" id="${h.id}c"> add edge E→C (makes a cycle)</label>` : '') + (h.dataset.g === 'bip' ? `<label class="ck"><input type="checkbox" id="${h.id}c"> add edge A–C (odd cycle)</label>` : ''), (f, out) => {
      const base = graphs[h.dataset.g || 'w'];
      const g = { ...base, edges: base.edges.slice() };
      if (f[h.id + 'c'] && f[h.id + 'c'].checked) g.edges.push(h.dataset.g === 'dag' ? ['E', 'C'] : ['A', 'C']);
      const a = f[h.id + 'a'].value, s = f[h.id + 's'].value;
      const fr = a === 'bfs' ? A.bfsFrames(g, s) : a === 'dfs' || a === 'topo' ? A.dfsFrames(g, s) : a === 'dijkstra' ? A.dijkstraFrames(g, s) : a === 'prim' ? A.primFrames(g, s) : a === 'kruskal' ? A.kruskalFrames(g) : A.twoColorFrames(g);
      stepper(out, fr, (x) => graphSVG(g, x));
    });
  };
  V.binsearch = (h) => form(h, fld(h.id + 'v', 'Sorted list', '2, 3, 5, 7, 7, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43', '20em') + fld(h.id + 'x', 'Find v', '7', '4em') + sel(h.id + 'k', 'Method', [['lb', 'LowerBound (binary search)'], ['exp', 'Exponential (galloping) search']]), (f, out) => {
    const L = A.parseList(f[h.id + 'v'].value).slice(0, 40).sort((a, b) => a - b), v = +f[h.id + 'x'].value, F = [];
    const lb = (b, e, pre) => {
      let n = 0;
      while (b !== e) {
        const m = (b + e) >> 1; n++;
        const lt = L[m] < v;
        F.push({ L, b, e, m, note: `${pre}begin=${b}, end=${e}, mid=${m}: L[mid]=${L[m]} < ${v}? ${lt ? 'yes → begin = mid+1' : 'no → end = mid'}` });
        if (lt) b = m + 1; else e = m;
      }
      return [b, n];
    };
    if (f[h.id + 'k'].value === 'lb') {
      F.push({ L, b: 0, e: L.length, note: `Search [0, ${L.length}) for the first position p with v ≤ L[p].` });
      const [r, n] = lb(0, L.length, '');
      F.push({ L, b: r, e: r, m: r, done: true, note: `begin = end = ${r}. ${r < L.length && L[r] === v ? 'L[' + r + '] = ' + v + ' found' : 'Not present; ' + r + ' is where it would go'}. ${n} probes for N = ${L.length} (log₂N ≈ ${Math.log2(L.length || 1).toFixed(1)}).` });
    } else {
      let k = 1, n = 1;
      if (L[0] >= v) F.push({ L, b: 0, e: 1, m: 0, done: true, note: `L[0] = ${L[0]} ≥ ${v}: answer is 0.` });
      else {
        F.push({ L, b: 0, e: 1, m: 0, note: `L[0] = ${L[0]} < ${v}. Start galloping: probe 1, 2, 4, 8, …` });
        while (k < L.length && L[k] < v) { F.push({ L, b: k, e: k + 1, m: k, note: `L[${k}] = ${L[k]} < ${v} → double k to ${2 * k}.` }); k *= 2; n++; }
        F.push({ L, b: (k >> 1) + 1, e: Math.min(k + 1, L.length), m: k < L.length ? k : undefined, note: k < L.length ? `L[${k}] = ${L[k]} ≥ ${v}: stop. The answer is in (k/2, k] = [${(k >> 1) + 1}, ${Math.min(k + 1, L.length)}). That range has ≤ k/2 ≤ p values.` : `k = ${k} ran past the end: answer is in [${(k >> 1) + 1}, ${L.length}).` });
        const [r, m] = lb((k >> 1) + 1, Math.min(k + 1, L.length), 'LowerBound: ');
        F.push({ L, b: r, e: r, m: r, done: true, note: `Answer p = ${r}. ${n} gallop probes + ${m} binary-search probes. Both are about log₂(p), not log₂(N).` });
      }
    }
    stepper(out, F, (x) => arrRow(x.L, x.m !== undefined ? [x.m] : [], { cls: (i) => (i >= x.b && i < x.e ? 'live' : 'out') }) + `<p class="ds"><span class="k live">still possible</span> <span class="k hlk">probed</span></p>`);
  });
  V.dynarr = (h) => form(h, fld(h.id + 'n', 'Push N values', '33', '4em'), (f, out) => {
    const N = Math.min(80, Math.max(1, +f[h.id + 'n'].value || 33));
    let cap = 1, size = 0, tot = 0;
    const cost = [];
    for (let i = 0; i < N; i++) {
      let c = 1;
      if (size === cap) { c += size; cap *= 2; }
      size++; tot += c; cost.push(c);
    }
    const mx = Math.max(...cost);
    out.innerHTML = `<div class="spark">${cost.map((c, i) => `<i title="push ${i + 1}: cost ${c}" class="${c > 1 ? 'big' : ''}" style="height:${8 + (92 * c) / mx}%"></i>`).join('')}</div><p class="ds">Total cost of ${N} pushes = <b>${tot}</b>, average <b>${(tot / N).toFixed(2)}</b> per push (always &lt; 3). Tall bars are the resizes that copy everything; they get rarer as the array doubles.</p>`;
  });
  V.growth = (h) => {
    const fns = [['log₂ n', (n) => Math.log2(n)], ['n', (n) => n], ['n log₂ n', (n) => n * Math.log2(n)], ['n²', (n) => n * n], ['n³', (n) => n ** 3], ['2ⁿ', (n) => 2 ** n]];
    form(h, `<label>n up to <input id="${h.id}n" type="range" min="4" max="40" value="16"></label>`, (f, out) => {
      const N = +f[h.id + 'n'].value, W = 420, H = 220, ymax = N * N * 1.2;
      const paths = fns.map(([nm, fn], k) => {
        let d = '';
        for (let n = 1; n <= N; n += 0.25) { const y = Math.min(fn(n), ymax); d += (d ? 'L' : 'M') + ((n - 1) / (N - 1)) * W + ',' + (H - (y / ymax) * H); }
        const yE = fn(N);
        return `<path class="c${k}" d="${d}"/><text class="c${k}" x="${W + 4}" y="${Math.max(10, H - (Math.min(yE, ymax) / ymax) * H + 4)}">${nm}</text>`;
      }).join('');
      out.innerHTML = `<div class="scroll"><svg class="growth" viewBox="-4 -6 500 236" width="500" height="236">${paths}<line x1="0" y1="${H}" x2="${W}" y2="${H}" class="ax"/></svg></div>` +
        `<table class="mini"><tr><th>n = ${N}</th>${fns.map((f) => `<th>${f[0]}</th>`).join('')}</tr><tr><td>value</td>${fns.map((f) => `<td>${Math.round(f[1](N)).toLocaleString()}</td>`).join('')}</tr></table>`;
    });
    $('input', h).addEventListener('input', () => $('form', h).requestSubmit());
  };
  V.master = (h) => form(h, fld(h.id + 'a', 'a', 2, '3.5em') + fld(h.id + 'b', 'b', 2, '3.5em') + fld(h.id + 'k', 'f(n) = n^k, k =', 1, '3.5em') + fld(h.id + 'j', '× log^j n, j =', 0, '3.5em'), (f, out) => {
    const a = +f[h.id + 'a'].value, b = +f[h.id + 'b'].value, k = +f[h.id + 'k'].value, j = Math.max(0, Math.round(+f[h.id + 'j'].value));
    if (!(a >= 1) || !(b > 1)) { out.innerHTML = '<p class="note">Need a ≥ 1 and b &gt; 1.</p>'; return; }
    const r = A.master(a, b, k, j);
    // recursion tree level work: a^i * (n/b^i)^k  -> ratio per level = a / b^k
    const ratio = a / Math.pow(b, k), lv = 7;
    const work = []; let w = 1; for (let i = 0; i < lv; i++) { work.push(w); w *= ratio; }
    const mx = Math.max(...work);
    out.innerHTML = `<p class="big">${tex(`T(n) = ${a}\\,T(n/${b}) + ${r.f}`)}</p>
      <p>${tex(`\\log_b a = \\log_{${b}} ${a} = ${r.critS}`)} &nbsp;→&nbsp; <b>Case ${r.case}</b>: ${tex(`T(n) = ${r.ans}`)}</p><p class="ds">${esc(r.why)}</p>
      <p class="ds">Recursion tree: work per level (relative to the root) changes by a factor a/b<sup>k</sup> = ${ratio.toFixed(3)} each level ${ratio < 0.999 ? '(shrinks → root level dominates)' : ratio > 1.001 ? '(grows → the leaves dominate)' : '(flat → every level equal, times the number of levels)'}.</p>
      <div class="lvls">${work.map((x, i) => `<div><span>level ${i}</span><i style="width:${Math.max(1, (100 * x) / mx)}%"></i></div>`).join('')}</div>`;
  });

  function initViz(h) {
    if (h._init) return; h._init = 1;
    if (!h.id) h.id = 'v' + Math.random().toString(36).slice(2, 7);
    const fn = V[h.dataset.viz];
    try { fn && fn(h); } catch (e) { h.innerHTML = '<p class="note">Visualizer failed to load: ' + esc(e.message) + '</p>'; }
  }

  // run
  paintNav();
  const boot = () => show();
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
}
