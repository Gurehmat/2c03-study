// UI layer: routing, quizzes, walkthroughs, glossary, step engine and all visualizers.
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
  const courseOf = (s) => s.dataset.course || 'c03';
  const COURSES = {
    hub: { t: 'Study repo', s: 'Fall 2026 finals' },
    c03: { t: '2C03 Final', s: 'Data Structures &amp; Algorithms · Fall 2026 final' },
    me3: { t: '2ME3 Final', s: 'Intro to Software Development · Fall 2026 final' },
  };
  const show = () => {
    const id = (location.hash || '#hub').slice(1);
    const v = views.find((s) => s.id === id) || views[0];
    views.forEach((s) => (s.hidden = s !== v));
    const c = courseOf(v);
    document.body.dataset.course = c;
    $$('nav[data-course]').forEach((n) => (n.hidden = n.dataset.course !== c));
    $$('.top .cs a').forEach((a) => a.classList.toggle('on', a.dataset.c === c));
    $('#topT').innerHTML = COURSES[c].t; $('#topS').innerHTML = COURSES[c].s;
    $$('nav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + v.id));
    document.body.classList.remove('menu');
    window.scrollTo(0, 0);
    if (c === 'c03') renderMath(v);
    defineTerms(v);
    v.querySelectorAll('[data-viz]').forEach(initViz);
  };
  addEventListener('hashchange', show);
  $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('menu'));

  // ---------------- light / dark ----------------
  const tb = $('#themeBtn');
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const paintTheme = () => { tb.textContent = isDark() ? 'Light mode' : 'Dark mode'; };
  tb.addEventListener('click', () => { const t = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('2c03:theme', t); } catch (e) {} paintTheme(); });
  paintTheme();

  // ---------------- math ----------------
  const mathDone = new WeakSet();
  function renderMath(el) {
    if (!window.renderMathInElement || mathDone.has(el)) return;
    renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false });
    mathDone.add(el);
  }
  const tex = (s) => (window.katex ? katex.renderToString(s, { throwOnError: false }) : esc(s));

  // ---------------- glossary: tap-to-define ----------------
  const GL = window.GLOSSARY || [];
  const matcher = (list) => {
    const alias = new Map();
    list.forEach(([t, al, d]) => al.forEach((a) => alias.set(a.toLowerCase(), { t, d })));
    const keys = [...alias.keys()].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return { alias, re: keys.length ? new RegExp('(^|[^\\w-])(' + keys.join('|') + ')(?![\\w-])', 'i') : null };
  };
  const M = { c03: matcher(GL), me3: matcher(window.GLOSSARY_ME || []) };
  const defDone = new WeakSet();
  function defineTerms(sec) {
    const m = M[courseOf(sec)];
    if (!m || !m.re || defDone.has(sec) || sec.id === 'glossary' || sec.id === 'me-glossary') return;
    const termRe = m.re, alias = m.alias;
    defDone.add(sec);
    const used = new Set();
    const skip = ['CODE', 'PRE', 'BUTTON', 'A', 'SUMMARY', 'H1', 'H2', 'H3', 'H4', 'SCRIPT', 'STYLE', 'LABEL', 'SELECT', 'OPTION', 'TEXTAREA'];
    const walker = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        for (let p = n.parentElement; p && p !== sec; p = p.parentElement) {
          if (skip.includes(p.tagName) || p.namespaceURI !== 'http://www.w3.org/1999/xhtml' || p.classList.contains('katex') || p.classList.contains('term') || p.hasAttribute('data-viz') || p.classList.contains('stk')) return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (let node of nodes) {
      let guard = 0;
      while (node && guard++ < 30) {
        const m = termRe.exec(node.nodeValue);
        if (!m) break;
        const word = m[2], info = alias.get(word.toLowerCase());
        const start = m.index + m[1].length;
        if (used.has(info.t)) { node = node.splitText(start + word.length); continue; }
        used.add(info.t);
        const mid = node.splitText(start);
        const after = mid.splitText(word.length);
        const span = document.createElement('span');
        span.className = 'term'; span.tabIndex = 0; span.textContent = word;
        span.dataset.t = info.t; span.dataset.d = info.d;
        span.setAttribute('role', 'button'); span.setAttribute('aria-label', word + ': show definition');
        mid.replaceWith(span);
        node = after;
      }
    }
  }
  const tip = document.createElement('div');
  tip.className = 'tip-pop'; tip.hidden = true; tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  let tipFor = null;
  const showTip = (el) => {
    tipFor = el;
    tip.innerHTML = `<b>${esc(el.dataset.t)}</b>${esc(el.dataset.d)}`;
    tip.hidden = false;
    const r = el.getBoundingClientRect(), w = Math.min(340, innerWidth - 24);
    tip.style.width = w + 'px';
    tip.style.left = Math.min(Math.max(12, r.left), innerWidth - w - 12) + 'px';
    const h = tip.offsetHeight;
    tip.style.top = (r.bottom + 8 + h > innerHeight ? Math.max(8, r.top - h - 8) : r.bottom + 8) + 'px';
  };
  const hideTip = () => { tip.hidden = true; tipFor = null; };
  const hover = () => matchMedia('(hover: hover)').matches;
  document.addEventListener('click', (e) => { const t = e.target.closest('.term'); if (t) { e.preventDefault(); tipFor === t && !hover() ? hideTip() : showTip(t); } else if (!e.target.closest('.tip-pop')) hideTip(); });
  document.addEventListener('mouseover', (e) => { const t = e.target.closest('.term'); if (t && hover()) showTip(t); });
  document.addEventListener('mouseout', (e) => { if (e.target.closest('.term') && hover()) hideTip(); });
  document.addEventListener('focusin', (e) => { const t = e.target.closest('.term'); if (t) showTip(t); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  addEventListener('scroll', hideTip, { passive: true });

  const gl = $('#glossList');
  if (gl) {
    const rows = GL.slice().sort((a, b) => a[0].localeCompare(b[0]));
    gl.innerHTML = rows.map(([t, , d]) => `<div class="gl"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('');
    const f = $('#glossFind');
    f.addEventListener('input', () => { const q = f.value.toLowerCase(); $$('.gl', gl).forEach((r) => (r.hidden = !!q && !r.textContent.toLowerCase().includes(q))); });
  }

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
    [['c03', '#progbar', '#progtxt'], ['me3', '#me-progbar', '#me-progtxt']].forEach(([c, b, tx]) => {
      const ks = $$('[data-done]').filter((x) => courseOf(x.closest('section')) === c).map((x) => x.dataset.done);
      const n = ks.filter((k) => prog[k]).length, t = ks.length;
      const bar = $(b); if (bar && t) { bar.style.width = (100 * n) / t + '%'; $(tx).textContent = `${n} of ${t} lessons marked understood`; }
      const hb = $('#hub-' + c); if (hb && t) hb.textContent = `${n} of ${t} lessons done`;
    });
  }

  // ---------------- quizzes ----------------
  $$('.q').forEach((q) => {
    const opts = $$('button', q);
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
    const mins = +el.dataset.timer || 150, lbl = `Start ${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')} timer`;
    let left = mins * 60, id = null;
    const fmt = () => { const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60; el.querySelector('b').textContent = `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };
    const btn = el.querySelector('button'), rst = el.querySelectorAll('button')[1];
    btn.addEventListener('click', () => {
      if (id) { clearInterval(id); id = null; btn.textContent = 'Resume'; return; }
      btn.textContent = 'Pause';
      id = setInterval(() => { left = Math.max(0, left - 1); fmt(); if (!left) { clearInterval(id); el.classList.add('over'); } }, 1000);
    });
    rst.addEventListener('click', () => { clearInterval(id); id = null; left = mins * 60; btn.textContent = lbl; el.classList.remove('over'); fmt(); });
    fmt();
  });

  // =====================================================================
  // STEP ENGINE
  // =====================================================================
  let predictOn = store.get('predict', true);
  function stepper(host, frames, draw, code) {
    let k = 0, timer = null, asked = new Set(), right = 0, total = 0;
    host.innerHTML = `<div class="sv">
      <div class="stage"></div>
      ${code ? `<div class="codep"><div class="lbl">Pseudocode (current line highlighted)</div><ol class="code">${code.map((l) => `<li>${esc(l)}</li>`).join('')}</ol></div>` : ''}
    </div>
    <div class="vars"></div>
    <div class="expl"><p class="note" aria-live="polite"></p><p class="why"></p><p class="invp"></p></div>
    <div class="askbox" hidden></div>
    <div class="ctl">
      <button type="button" data-a="first" aria-label="First step">⏮</button><button type="button" data-a="prev">◀ Back</button>
      <button type="button" data-a="next" class="pri">Next ▶</button><button type="button" data-a="last" aria-label="Last step">⏭</button>
      <button type="button" data-a="play">Play</button>
      <label class="pm"><input type="checkbox" ${predictOn ? 'checked' : ''}> Predict before each step</label>
      <span class="cnt"></span>
    </div>`;
    const stage = $('.stage', host), note = $('.note', host), why = $('.why', host), invp = $('.invp', host), cnt = $('.cnt', host), vars = $('.vars', host), askbox = $('.askbox', host), play = $('[data-a=play]', host), nextB = $('[data-a=next]', host);
    const lines = $$('.code li', host), pm = $('.pm input', host);
    pm.addEventListener('change', () => { predictOn = pm.checked; store.set('predict', predictOn); $$('.pm input').forEach((x) => (x.checked = predictOn)); });
    const paint = () => {
      const f = frames[k];
      stage.innerHTML = draw(f);
      note.innerHTML = '<b>Step:</b> ' + esc(f.note || '');
      why.innerHTML = f.why ? '<b>Why:</b> ' + esc(f.why) : '';
      invp.innerHTML = f.inv ? '<b>True right now:</b> ' + esc(f.inv) : '';
      why.hidden = !f.why; invp.hidden = !f.inv;
      host.classList.toggle('fin', !!f.done);
      vars.innerHTML = Object.entries(f.vars || {}).map(([n, v]) => `<span class="chip"><i>${esc(n)}</i> ${esc(v)}</span>`).join('');
      lines.forEach((li, i) => li.classList.toggle('on', i === f.line));
      cnt.textContent = `step ${k + 1} / ${frames.length}` + (total ? ` · predictions right: ${right}/${total}` : '');
      nextB.disabled = k === frames.length - 1;
    };
    const askFor = (i) => {
      const f = frames[i];
      askbox.hidden = false;
      askbox.innerHTML = `<p><b>Predict:</b> ${esc(f.ask.q)}</p><div class="aopts">${f.ask.opts.map((o) => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><button type="button" class="skip">Just show me</button>`;
      nextB.disabled = true;
      $$('[data-o]', askbox).forEach((b) => b.addEventListener('click', () => {
        const ok = b.dataset.o === f.ask.a;
        total++; if (ok) right++;
        asked.add(i); k = i; paint();
        askbox.innerHTML = `<p class="${ok ? 'good' : 'bad'}">${ok ? 'Correct.' : `Not quite: the answer is <b>${esc(f.ask.a)}</b>.`} Read the "Why" line below, then press Next.</p>`;
      }));
      $('.skip', askbox).addEventListener('click', () => { asked.add(i); askbox.hidden = true; k = i; paint(); });
      askbox.querySelector('button').focus({ preventScroll: true });
    };
    const go = (a) => {
      askbox.hidden = true;
      if (a === 'first') { k = 0; asked = new Set(); right = total = 0; }
      else if (a === 'last') k = frames.length - 1;
      else if (a === 'prev') k = Math.max(0, k - 1);
      else if (a === 'next') {
        const n = Math.min(frames.length - 1, k + 1);
        if (predictOn && frames[n].ask && !asked.has(n) && !timer) { askFor(n); return; }
        k = n;
      }
      paint();
    };
    host.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'play') {
        if (timer) { clearInterval(timer); timer = null; play.textContent = 'Play'; return; }
        askbox.hidden = true;
        if (k === frames.length - 1) k = 0;
        play.textContent = 'Pause';
        timer = setInterval(() => { if (k >= frames.length - 1) { clearInterval(timer); timer = null; play.textContent = 'Play'; return; } k++; paint(); }, 1300);
        return;
      }
      go(a);
    });
    host.tabIndex = 0;
    host.addEventListener('keydown', (e) => { if (e.target.closest('input,select,button')) return; if (e.key === 'ArrowRight') go('next'); if (e.key === 'ArrowLeft') go('prev'); });
    paint();
  }

  // ---------------- drawing helpers ----------------
  function treeSVG(root, hl = [], opts = {}) {
    if (!root) return '<p class="empty">(empty tree)</p>';
    let x = 0;
    const pts = [];
    const lay = (n, d) => { if (!n) return; lay(n.l, d + 1); n._x = x++; n._d = d; pts.push(n); lay(n.r, d + 1); };
    lay(root, 0);
    const W = 46, H = 62, R = 17;
    const w = Math.max(x * W, 120), h = A.treeHeight(root) * H + (opts.idx ? 18 : 6);
    let edges = '', nodes = '';
    const walk = (n) => { if (!n) return; for (const c of [n.l, n.r]) if (c) { edges += `<line x1="${n._x * W + W / 2}" y1="${n._d * H + 26}" x2="${c._x * W + W / 2}" y2="${c._d * H + 26}" class="${c.red ? 'redl' : ''}"/>`; walk(c); } };
    walk(root);
    for (const n of pts) {
      const cx = n._x * W + W / 2, cy = n._d * H + 26;
      nodes += `<g class="nd ${n.red ? 'red' : ''} ${hl.includes(n.v) ? 'hl' : ''}"><circle cx="${cx}" cy="${cy}" r="${R}"/><text x="${cx}" y="${cy + 5}">${esc(n.v)}</text>${opts.idx && n._i !== undefined ? `<text class="ix" x="${cx}" y="${cy + 31}">[${n._i}]</text>` : ''}</g>`;
    }
    return `<div class="scroll"><svg class="tree" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="tree">${edges}${nodes}</svg></div>` + (opts.text !== false ? `<p class="tt">Text form: <code>${esc(A.treeText(root))}</code>${opts.legend ? ' · thick red line / red ring = red link (ʳ in text form)' : ''}</p>` : '');
  }
  const heapTree = (arr) => { const t = A.arrToTree(arr); const tag = (n, i) => { if (!n) return; n._i = i; tag(n.l, 2 * i + 1); tag(n.r, 2 * i + 2); }; tag(t, 0); return t; };
  function arrRow(arr, opts = {}) {
    const ptr = opts.ptr || {};
    return `<div class="arr">${arr.map((v, i) => {
      const names = Object.entries(ptr).filter(([, p]) => p === i).map(([n]) => n);
      return `<div class="cell ${(opts.hl || []).includes(i) ? 'hl' : ''} ${opts.cls ? opts.cls(i) : ''}"><span>${esc(v)}</span><small>${i}</small><em>${names.map(esc).join(' ')}</em></div>`;
    }).join('')}</div>`;
  }
  const dsBox = (ds) => (ds ? `<div class="dsb"><div class="lbl">${esc(ds.name)}</div><div class="dsi">${ds.items.length ? ds.items.map((x) => `<span>${esc(x)}</span>`).join('') : '<i>empty</i>'}</div></div>` : '');

  // ---------------- graphs ----------------
  const graphs = {
    w: {
      nodes: { A: [50, 50], B: [190, 30], C: [330, 60], D: [90, 170], E: [230, 150], F: [370, 180], G: [220, 260] },
      edges: [['A', 'B', 4], ['A', 'D', 2], ['B', 'C', 5], ['B', 'E', 3], ['D', 'E', 6], ['C', 'F', 2], ['E', 'F', 7], ['D', 'G', 8], ['E', 'G', 1], ['F', 'G', 9], ['C', 'E', 4]],
    },
    dag: { directed: true, nodes: { A: [50, 60], B: [170, 30], C: [170, 150], D: [290, 70], E: [400, 120], F: [290, 220] }, edges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E'], ['C', 'F'], ['F', 'E']] },
    bip: { nodes: { A: [50, 50], B: [200, 40], C: [350, 60], D: [60, 200], E: [200, 220], F: [350, 200] }, edges: [['A', 'B'], ['B', 'C'], ['A', 'D'], ['D', 'E'], ['E', 'F'], ['C', 'F']] },
  };
  function graphSVG(g, f) {
    const weighted = g.edges.some((e) => e[2] !== undefined);
    let s = `<defs><marker id="ar" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="currentColor"/></marker></defs>`;
    for (const [u, v, w] of g.edges) {
      const [x1, y1] = g.nodes[u], [x2, y2] = g.nodes[v], key = A.ek(u, v);
      s += `<line class="e ${f.es[key] || ''} ${f.cur === key ? 'cur' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${g.directed ? 'marker-end="url(#ar)"' : ''}/>`;
      if (weighted) s += `<text class="w" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 5}">${w}</text>`;
    }
    for (const [n, [x, y]] of Object.entries(g.nodes)) s += `<g class="gn ${f.ns[n] || ''}"><circle cx="${x}" cy="${y}" r="18"/><text x="${x}" y="${y + 5}">${n}</text>${f.lab[n] ? `<text class="lab" x="${x}" y="${y + 36}">${esc(f.lab[n])}</text>` : ''}</g>`;
    const table = f.table ? `<div class="lbl">dist[] and path[]</div><table class="mini dt"><tr><th>node</th>${f.table.map((r) => `<th>${r[0]}</th>`).join('')}</tr><tr><td>dist</td>${f.table.map((r) => `<td class="${r[3] ? 'fin' : ''}">${r[1]}</td>`).join('')}</tr><tr><td>path</td>${f.table.map((r) => `<td>${r[2]}</td>`).join('')}</tr></table>` : '';
    return `<div class="gwrap"><div class="scroll"><svg class="graph" viewBox="0 0 430 300" width="430" height="300" role="img" aria-label="graph">${s}</svg></div><div class="gside">${dsBox(f.ds)}${table}</div></div>
      <p class="ds legend"><span class="k cur">yellow: current</span> <span class="k fr">blue: discovered / waiting</span> <span class="k dn">dark: finished</span> <span class="k tr">red edge: chosen</span> <span class="k bk">dashed purple: rejected / cycle</span></p>`;
  }

  // =====================================================================
  // VISUALIZERS
  // =====================================================================
  const V = {};
  const form = (host, inner, onRun, auto) => {
    host.innerHTML = `<form class="vf">${inner}${auto ? '' : '<button class="pri">Load</button>'}</form>${auto ? '' : '<p class="ds hint2">Change the values or options, then press Load. Step with Next (or the arrow keys).</p>'}<div class="out"></div>`;
    const f = $('form', host);
    const run = () => onRun(f, $('.out', host));
    f.addEventListener('submit', (e) => { e.preventDefault(); run(); });
    if (auto) f.addEventListener('change', run);
    else $$('select', f).forEach((s) => s.addEventListener('change', run));
    run();
  };
  const fld = (id, label, val, w) => `<label>${label}<input id="${id}" value="${esc(val)}" ${w ? `style="width:${w}"` : ''}></label>`;
  const sel = (id, label, opts) => `<label>${label}<select id="${id}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;

  V.heap = (h) => form(h, fld(h.id + 'v', 'Values', h.dataset.vals || '10, 80, 9, 19, 76, 35, 37', '17em') + sel(h.id + 'k', 'Heap', [['max', 'max-heap'], ['min', 'min-heap']]) + sel(h.id + 'o', 'Operation', [['ins', 'add one by one'], ['del', 'build, then remove the top']]), (f, out) => {
    const vals = A.parseList(f[h.id + 'v'].value).slice(0, 31), kind = f[h.id + 'k'].value, ins = f[h.id + 'o'].value === 'ins';
    const fr = ins ? A.heapInsertFrames(vals, kind) : A.heapDelFrames(A.heapBuild(vals, kind), kind);
    stepper(out, fr, (x) => treeSVG(heapTree(x.arr), x.hl.map((i) => x.arr[i]), { idx: true }) + '<div class="lbl">The same heap as an array. [index] is under each tree node. Children of i: 2i+1 and 2i+2. Parent of i: (i−1) div 2.</div>' + arrRow(x.arr, { hl: x.hl }), ins ? A.heapInsCode : A.heapDelCode);
  });
  V.bst = (h) => form(h, fld(h.id + 'v', 'Values', h.dataset.vals || '10, 80, 9, 19, 76, 35, 37', '17em') + sel(h.id + 'k', 'Tree', [['bst', 'plain BST'], ['llrb', 'left-leaning red-black']]), (f, out) => {
    const vals = A.parseList(f[h.id + 'v'].value).slice(0, 31), llrb = f[h.id + 'k'].value === 'llrb';
    stepper(out, llrb ? A.llrbFrames(vals) : A.bstFrames(vals), (x) => treeSVG(x.tree, x.hl, { legend: llrb }), llrb ? A.llrbCode : A.bstCode);
  });
  V.llrb = (h) => { h.dataset.vals = h.dataset.vals || '3, 42, 39, 86, 49, 89, 99, 20, 88, 51, 64'; V.bst(h); $('select', h).value = 'llrb'; $('form', h).requestSubmit(); };
  V.hash = (h) => form(h, fld(h.id + 'v', 'Values', h.dataset.vals || '10, 80, 41, 9, 19, 77, 76, 35, 50, 37', '16em') + fld(h.id + 'a', 'a', h.dataset.a || 2, '3.5em') + fld(h.id + 'b', 'b', h.dataset.b || 3, '3.5em') + fld(h.id + 'm', 'M (slots)', h.dataset.m || 10, '4em') + sel(h.id + 'k', 'Collisions', [['chain', 'separate chaining'], ['probe', 'linear probing']]), (f, out) => {
    const vals = A.parseList(f[h.id + 'v'].value).slice(0, 40);
    const M = Math.min(31, Math.max(1, +f[h.id + 'm'].value || 10)), a = +f[h.id + 'a'].value || 0, b = +f[h.id + 'b'].value || 0, mode = f[h.id + 'k'].value;
    stepper(out, A.hashFrames(vals, a, b, M, mode), (x) => `<div class="htab">${x.table.map((c, i) => `<div class="hs ${x.hl === i ? 'hl' : ''} ${x.probe === i ? 'pr' : ''}"><small>slot ${i}</small><span>${Array.isArray(c) ? (c.length ? c.join(' → ') : '·') : c === null ? '·' : c}</span></div>`).join('')}</div>`, A.hashCode(a, b, M, mode));
  });
  V.sort = (h) => form(h, fld(h.id + 'v', 'Values (repeat some!)', h.dataset.vals || '3, 1, 2, 3, 1, 2', '13em') + sel(h.id + 'k', 'Algorithm', Object.entries(A.sorts).map(([k, s]) => [k, s.name])), (f, out) => {
    if (h.dataset.alg && !h._set) { h._set = 1; f[h.id + 'k'].value = h.dataset.alg; }
    const vals = A.parseList(f[h.id + 'v'].value).slice(0, 12), key = f[h.id + 'k'].value, mx = Math.max(...vals, 1);
    stepper(out, A.sortFrames(vals, key), (x) => `<div class="bars">${x.arr.map((e, i) => {
      const names = Object.entries(x.ptr || {}).filter(([, p]) => p === i).map(([n]) => n);
      return `<div class="bar ${x.hl.includes(i) ? 'hl' : ''} ${x.fixed.includes(i) ? 'fx' : ''} t${e.t}"><i style="height:${14 + (86 * e.v) / mx}%"></i><span>${e.v}<sub>${e.t}</sub></span><small>${i}</small><em>${names.join(' ')}</em></div>`;
    }).join('')}</div><p class="ds">Yellow outline: being compared. Faded: in its final place. Colours/letters mark equal values.</p>` + (x.done ? `<p class="badge ${x.stable ? 'ok' : 'bad'}">${x.stable ? 'Stable on this input' : 'Not stable'}</p>` : ''), A.sorts[key].code);
  });
  V.partition = (h) => form(h, fld(h.id + 'v', 'Values', h.dataset.vals || '30, 12, 45, 7, 33, 21', '15em'), (f, out) => {
    stepper(out, A.partitionFrames(A.parseList(f[h.id + 'v'].value).slice(0, 14)), (x) => arrRow(x.arr, { ptr: x.done ? { pivot: x.i } : { i: x.i, j: x.j }, cls: (i) => (x.done ? (i < x.i ? 'le' : i > x.i ? 'gt' : 'piv') : (i === 0 ? 'piv' : '') + (i > 0 && i <= x.i ? ' le' : '') + (i > x.i && i <= x.j ? ' gt' : '')) }) + `<p class="ds"><span class="k pvk">pivot</span> <span class="k le">≤ pivot</span> <span class="k gt">&gt; pivot</span> <span class="k un">not looked at yet</span></p>`, A.partitionCode);
  });
  V.merge = (h) => form(h, fld(h.id + 'v', 'Values', h.dataset.vals || '6, 2, 9, 1, 5, 3, 8, 4', '15em'), (f, out) => {
    stepper(out, A.mergeFrames(A.parseList(f[h.id + 'v'].value).slice(0, 16)), (x) => {
      const runs = `<div class="lbl">All runs right now</div><div class="runs">${x.runs.map((r, i) => `<div class="run ${x.act && i === x.active ? 'act' : ''}">${r.length ? r.join(' ') : '…'}</div>`).join('')}</div>`;
      if (!x.act) return runs;
      const a = x.act;
      return runs + `<div class="mg"><div><div class="lbl">Left run (p = ${a.p})</div>${arrRow(a.A, { cls: (i) => (i < a.p ? 'out' : i === a.p ? 'hl' : '') })}</div><div><div class="lbl">Right run (q = ${a.q})</div>${arrRow(a.B, { cls: (i) => (i < a.q ? 'out' : i === a.q ? 'hl' : '') })}</div><div><div class="lbl">Output</div>${a.out.length ? arrRow(a.out, {}) : '<p class="empty">(nothing yet)</p>'}</div></div><p class="ds">Yellow: the current front of each run. Faded: already moved to the output.</p>`;
    }, A.mergeCode);
  });
  V.graph = (h) => {
    const algs = (h.dataset.algs || 'bfs,dfs,dijkstra,prim,kruskal').split(',');
    const names = { bfs: 'BFS', dfs: 'DFS', dijkstra: 'Dijkstra', prim: 'Prim (MST)', kruskal: 'Kruskal (MST)', topo: 'DFS → topological order', color: 'Two-colouring (BFS)' };
    const gk = h.dataset.g || 'w';
    form(h, sel(h.id + 'a', 'Algorithm', algs.map((a) => [a, names[a]])) + sel(h.id + 's', 'Start node', Object.keys(graphs[gk].nodes).map((n) => [n, n])) + (gk === 'dag' ? `<label class="ck"><input type="checkbox" id="${h.id}c"> add edge E→C (makes a cycle)</label>` : '') + (gk === 'bip' ? `<label class="ck"><input type="checkbox" id="${h.id}c"> add edge A–C (odd cycle)</label>` : ''), (f, out) => {
      const base = graphs[gk], g = { ...base, edges: base.edges.slice() };
      if (f[h.id + 'c'] && f[h.id + 'c'].checked) g.edges.push(gk === 'dag' ? ['E', 'C'] : ['A', 'C']);
      const a = f[h.id + 'a'].value, s = f[h.id + 's'].value;
      const fr = a === 'bfs' ? A.bfsFrames(g, s) : a === 'dfs' || a === 'topo' ? A.dfsFrames(g, s) : a === 'dijkstra' ? A.dijkstraFrames(g, s) : a === 'prim' ? A.primFrames(g, s) : a === 'kruskal' ? A.kruskalFrames(g) : A.twoColorFrames(g);
      stepper(out, fr, (x) => graphSVG(g, x), A.graphCode[a]);
    }, true);
  };
  V.binsearch = (h) => form(h, fld(h.id + 'v', 'Sorted list', '2, 3, 5, 7, 7, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43', '20em') + fld(h.id + 'x', 'Find v', '7', '4em') + sel(h.id + 'k', 'Method', [['lb', 'LowerBound (binary search)'], ['gal', 'Exponential (galloping) search']]), (f, out) => {
    const L = A.parseList(f[h.id + 'v'].value).slice(0, 40).sort((a, b) => a - b), v = +f[h.id + 'x'].value, mode = f[h.id + 'k'].value;
    stepper(out, A.searchFrames(L, v, mode), (x) => {
      const ptr = {};
      if (x.b !== undefined && x.b < x.L.length) ptr.begin = x.b;
      if (x.e !== undefined && x.e < x.L.length && x.e !== x.b) ptr.end = x.e;
      if (x.m !== undefined) ptr[x.mode === 'gal' && x.line === 2 ? 'k' : 'mid'] = x.m;
      return arrRow(x.L, { hl: x.m !== undefined ? [x.m] : [], ptr, cls: (i) => (i >= x.b && i < x.e ? 'live' : 'out') }) + `<p class="ds"><span class="k live">still possible</span> <span class="k hlk">being checked</span> · the range is [begin, end): end itself is NOT included</p>`;
    }, mode === 'lb' ? A.lbCode : A.galCode);
  });
  V.dynarr = (h) => form(h, fld(h.id + 'n', 'Push how many values', '17', '4em'), (f, out) => {
    const N = Math.min(40, Math.max(1, +f[h.id + 'n'].value || 17));
    stepper(out, A.dynFrames(N), (x) => {
      const cells = []; for (let i = 0; i < x.cap; i++) cells.push(`<div class="dc ${i < x.buf.length ? 'full' : ''} ${x.copied && x.copied.includes(i) ? 'cp' : ''} ${i === x.newi ? 'nw' : ''}">${i < x.buf.length ? x.buf[i] : ''}</div>`);
      return `<div class="lbl">Buffer: capacity ${x.cap}, size ${x.buf.length}</div><div class="dyn">${cells.join('')}</div><p class="ds"><span class="k cpk">copied during a resize</span> <span class="k nwk">just written</span> <span class="k un">reserved but empty</span></p>`;
    }, A.dynCode);
  });

  // ---------------- growth explorer ----------------
  // each entry: [label, log2 of f(n)]
  const FN = [
    ['1', () => 0], ['log₂ n', (n) => Math.log2(Math.max(1e-9, Math.log2(n)))], ['√n', (n) => 0.5 * Math.log2(n)], ['n', (n) => Math.log2(n)],
    ['n log₂ n', (n) => Math.log2(n) + Math.log2(Math.max(1e-9, Math.log2(n)))], ['n²', (n) => 2 * Math.log2(n)], ['n³', (n) => 3 * Math.log2(n)],
    ['2ⁿ', (n) => n], ['3ⁿ', (n) => n * Math.log2(3)], ['n!', (n) => (n < 2 ? 0 : (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) / Math.LN2)],
  ];
  const LG10_2 = Math.log10(2);
  const COL = ['#8a8a8a', '#2a9d8f', '#3d9c4a', '#2457c5', '#7a5cff', '#e09f00', '#d1495b', '#c2185b', '#8a3ffc', '#c8371e'];
  const human = (l2) => {
    if (l2 > 200) return 'longer than the age of the universe';
    const s = Math.pow(2, l2) / 1e9;
    if (s < 0.9995e-6) return Math.max(1, Math.round(s * 1e9)) + ' ns';
    if (s < 0.9995e-3) return +(s * 1e6).toPrecision(3) + ' µs';
    if (s < 0.9995) return +(s * 1e3).toPrecision(3) + ' ms';
    if (s < 60) return +s.toPrecision(3) + ' s';
    if (s < 3600) return (s / 60).toFixed(1) + ' min';
    if (s < 86400) return (s / 3600).toFixed(1) + ' hours';
    if (s < 3.15e7) return (s / 86400).toFixed(1) + ' days';
    if (s < 3.15e10) return +(s / 3.15e7).toPrecision(3) + ' years';
    if (s < 4.3e17) return (s / 3.15e7).toExponential(1).replace('e+', ' × 10^') + ' years';
    return 'longer than the age of the universe';
  };
  const fmtVal = (l2) => (l2 < 40 ? Math.round(Math.pow(2, l2)).toLocaleString() : '≈ 10^' + (l2 * LG10_2).toFixed(0));
  V.growth = (h) => {
    const def = store.get('growthOn', [1, 3, 4, 5, 6, 7]);
    h.innerHTML = `<form class="vf gf" onsubmit="return false">
      <label>Largest n shown: <b class="nval">20</b><input type="range" id="${h.id}n" min="2" max="60" value="20"></label>
      ${sel(h.id + 's', 'Y axis', [['log', 'log scale (see every curve)'], ['lin', 'normal scale (see the real gap)']])}
      </form>
      <div class="fchk">${FN.map((f, i) => `<label class="ck"><input type="checkbox" data-i="${i}" ${def.includes(i) ? 'checked' : ''}><span class="sw" style="background:${COL[i]}"></span> ${f[0]}</label>`).join('')}</div>
      <div class="gout"></div>
      <div class="cmp"><div class="lbl">Compare two functions: is f = O(g), Ω(g) or Θ(g)?</div>
      <form class="vf" onsubmit="return false">${sel(h.id + 'f', 'f(n) =', FN.map((f, i) => [i, f[0]]))}${sel(h.id + 'g', 'g(n) =', FN.map((f, i) => [i, f[0]]))}</form><div class="cout"></div></div>
      <div class="lbl" style="margin-top:14px">How long would that many steps take on a computer doing 10⁹ (a billion) steps per second?</div><div class="tout scroll"></div>`;
    const fN = $('#' + h.id + 'n', h), fS = $('#' + h.id + 's', h), fF = $('#' + h.id + 'f', h), fG = $('#' + h.id + 'g', h);
    fF.value = 4; fG.value = 5;
    const draw = () => {
      const N = +fN.value, log = fS.value === 'log';
      $('.nval', h).textContent = N;
      const on = $$('.fchk input', h).filter((c) => c.checked).map((c) => +c.dataset.i);
      store.set('growthOn', on);
      const W = 540, H = 270, L = 54, T = 12, B = 30, R = 84;
      const step = N > 30 ? 0.5 : 0.25;
      const vals = on.map((i) => { const pts = []; for (let n = 1; n <= N + 1e-9; n += step) pts.push([n, FN[i][1](n)]); return pts; });
      const top = Math.max(1, ...on.map((i) => FN[i][1](N)));
      const ymaxE = Math.max(2, Math.ceil(top * LG10_2)); // log scale: powers of 10
      const linMax = Math.pow(2, top);
      const X = (n) => L + ((n - 1) / (N - 1)) * (W - L - R);
      const Y = (l2) => log ? T + (H - T - B) * (1 - Math.max(0, l2 * LG10_2) / ymaxE) : T + (H - T - B) * (1 - Math.pow(2, l2) / linMax);
      let grid = '';
      if (log) { const st = Math.max(1, Math.ceil(ymaxE / 6)); for (let e = 0; e <= ymaxE; e += st) { const yy = Y(e / LG10_2); grid += `<line class="gl" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text class="ytk" x="${L - 5}" y="${yy + 4}">${e === 0 ? '1' : e === 1 ? '10' : e === 2 ? '100' : '10^' + e}</text>`; } }
      else for (let q = 0; q <= 4; q++) { const v = (linMax * q) / 4, yy = T + (H - T - B) * (1 - q / 4); grid += `<line class="gl" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text class="ytk" x="${L - 5}" y="${yy + 4}">${v >= 1e6 ? v.toExponential(1).replace('e+', 'e') : Math.round(v).toLocaleString()}</text>`; }
      for (let q = 0; q <= 4; q++) { const n = 1 + ((N - 1) * q) / 4; grid += `<text class="xtk" x="${X(n)}" y="${H - 12}">${Math.round(n)}</text>`; }
      const ends = on.map((i, q) => ({ i, y: Math.min(H - B, Y(vals[q][vals[q].length - 1][1])) })).sort((a, b) => a.y - b.y);
      for (let q = 1; q < ends.length; q++) if (ends[q].y - ends[q - 1].y < 14) ends[q].y = ends[q - 1].y + 14;
      const paths = on.map((i, q) => `<path d="${vals[q].map((p, j) => (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('')}" stroke="${COL[i]}"/>`).join('');
      const labels = ends.map((e) => `<text class="fl" x="${W - R + 6}" y="${e.y + 4}" fill="${COL[e.i]}">${FN[e.i][0]}</text>`).join('');
      $('.gout', h).innerHTML = `<div class="scroll"><svg class="growth" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="growth chart"><defs><clipPath id="${h.id}cp"><rect x="${L}" y="0" width="${W - L - R}" height="${H - B + 2}"/></clipPath></defs>${grid}<g clip-path="url(#${h.id}cp)">${paths}</g><line class="ax" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>${labels}<text class="xtk" x="${(W - R + L) / 2}" y="${H}">input size n</text></svg></div>
        <p class="ds">${log ? 'Log scale: each grid line is 10 times the one below, so huge and tiny values fit on one chart. Exponentials (2ⁿ, 3ⁿ) become straight lines that keep climbing at the same steepness; polynomials (n, n², n³) bend and flatten out. That is the picture of "any exponential eventually beats any polynomial".' : 'Normal scale: the axis is set by the biggest curve, so slower ones look flat. That flatness is the lesson: next to the fastest-growing function, the others barely register.'}</p>`;
      const fi = +fF.value, gi = +fG.value, ns = [10, 100, 1000, 1e6];
      const ratio = ns.map((n) => FN[fi][1](n) - FN[gi][1](n));
      const trend = ratio[3] - ratio[2];
      let verdict;
      if (fi === gi) verdict = 'Same function, so f = Θ(g).';
      else if (trend > 0.5) verdict = `f / g keeps growing without limit, so f grows strictly faster: f = Ω(g) but NOT O(g). (Equivalently g = O(f).)`;
      else if (trend < -0.5) verdict = `f / g shrinks towards 0, so f grows strictly slower: f = O(g) but NOT Ω(g).`;
      else verdict = 'f / g settles to a constant, so f = Θ(g): the same growth rate.';
      let cross = '';
      if (fi !== gi) { let last = null; for (let n = 2; n <= 300; n++) { const s = Math.sign(FN[fi][1](n) - FN[gi][1](n)); if (last !== null && s !== last && s !== 0) cross = `For small n the order is different: they cross near n = ${n}, and after that the order never changes again. Θ only cares about large n.`; if (s !== 0) last = s; } }
      $('.cout', h).innerHTML = `<div class="scroll"><table class="mini"><tr><th>n</th>${ns.map((n) => `<th>${n.toLocaleString()}</th>`).join('')}</tr>
        <tr><td>f(n) = ${FN[fi][0]}</td>${ns.map((n) => `<td>${fmtVal(FN[fi][1](n))}</td>`).join('')}</tr>
        <tr><td>g(n) = ${FN[gi][0]}</td>${ns.map((n) => `<td>${fmtVal(FN[gi][1](n))}</td>`).join('')}</tr>
        <tr><td>f / g</td>${ratio.map((r) => { const v = Math.pow(2, r); return `<td>${Math.abs(r) > 40 ? '≈ 10^' + (r * LG10_2).toFixed(0) : v < 0.01 ? v.toExponential(1).replace('e-', ' × 10^-') : Number(v.toPrecision(3)).toLocaleString()}</td>`; }).join('')}</tr></table></div>
        <p class="verdict">${esc(verdict)} ${esc(cross)}</p>`;
      $('.tout', h).innerHTML = `<table class="mini"><tr><th>steps</th>${ns.map((n) => `<th>n = ${n.toLocaleString()}</th>`).join('')}</tr>${on.map((i) => `<tr><td style="color:${COL[i]};font-weight:700">${FN[i][0]}</td>${ns.map((n) => `<td>${human(FN[i][1](n))}</td>`).join('')}</tr>`).join('')}</table>`;
    };
    h.addEventListener('input', draw); h.addEventListener('change', draw);
    draw();
  };
  V.master = (h) => form(h, fld(h.id + 'a', 'a (how many calls)', 2, '4em') + fld(h.id + 'b', 'b (size divided by)', 2, '4em') + fld(h.id + 'k', 'f(n) = n^k: k =', 1, '4em') + fld(h.id + 'j', '× (log n)^j: j =', 0, '4em'), (f, out) => {
    const a = +f[h.id + 'a'].value, b = +f[h.id + 'b'].value, k = +f[h.id + 'k'].value, j = Math.max(0, Math.round(+f[h.id + 'j'].value));
    if (!(a >= 1) || !(b > 1) || !(k >= 0)) { out.innerHTML = '<p class="note">Need a ≥ 1, b &gt; 1 and k ≥ 0.</p>'; return; }
    const r = A.master(a, b, k, j);
    const ratio = a / Math.pow(b, k), work = []; let w = 1; for (let i = 0; i < 7; i++) { work.push(w); w *= ratio; }
    const mx = Math.max(...work);
    out.innerHTML = `<p class="big">${tex(`T(n) = ${a}\\,T(n/${b}) + ${r.f}`)}</p>
      <ol class="steps"><li>Critical exponent: ${tex(`\\log_b a = \\log_{${b}} ${a} = ${r.critS}`)}. Compare ${tex('f(n)=' + r.f)} with ${tex('n^{' + r.critS + '}')}.</li>
      <li><b>Case ${r.case}</b>: ${esc(r.why)}</li><li>Answer: ${tex(`T(n) = ${r.ans}`)}</li></ol>
      <p class="ds">Recursion tree: each level's total work is a/b<sup>k</sup> = ${ratio.toFixed(3)} times the level above ${ratio < 0.999 ? '(shrinking, so the root level dominates: case 3)' : ratio > 1.001 ? '(growing, so the leaves dominate: case 1)' : '(flat: every level is equal, total = one level × number of levels: case 2)'}.</p>
      <div class="lvls">${work.map((x, i) => `<div><span>level ${i}</span><i style="width:${Math.max(1, (100 * x) / mx)}%"></i></div>`).join('')}</div>`;
  }, true);

  function initViz(h) {
    if (h._init) return; h._init = 1;
    if (!h.id) h.id = 'v' + Math.random().toString(36).slice(2, 7);
    const fn = V[h.dataset.viz];
    try { fn && fn(h); } catch (e) { h.innerHTML = '<p class="note">Visualizer failed to load: ' + esc(e.message) + '</p>'; console.error(e); }
  }

  paintNav();
  const boot = () => show();
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
}
