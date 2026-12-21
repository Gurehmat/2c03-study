// 2ME3 interactive pieces: pattern code drill, pattern table, cheat-sheet table, glossary list.
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const P = window.PATTERNS || [], S = window.SPOT || [];

  // ---------- Drill A: which pattern is this code? ----------
  const spot = $('#me-spot');
  if (spot && S.length) {
    const names = [...new Set(S.map((s) => s.a))];
    let order = [], i = 0, right = 0, done = 0, streak = 0;
    const shuffle = (a) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
    const start = () => { order = shuffle(S.map((_, k) => k)); i = 0; right = 0; done = 0; draw(); };
    const draw = () => {
      if (i >= order.length) {
        spot.innerHTML = `<div class="panel"><b>Round done: ${right} / ${order.length}.</b> ${right === order.length ? 'Perfect. Do one more round to prove it wasn\'t luck.' : 'Go back to the lesson for the ones you missed, then try again.'}<p><button type="button" class="pri" id="me-spot-again">New round (shuffled)</button></p></div>`;
        $('#me-spot-again').addEventListener('click', start);
        return;
      }
      const it = S[order[i]];
      const opts = shuffle([it.a, ...shuffle(names.filter((n) => n !== it.a)).slice(0, 3)]);
      spot.innerHTML = `<div class="panel spotq"><div class="mute">Code ${i + 1} of ${order.length} · score ${right}/${done}</div>
        <pre class="jv">${esc(it.code)}</pre>
        <div class="opts">${opts.map((o) => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
        <div class="spotex" hidden></div></div>`;
      $$('[data-o]', spot).forEach((b) => b.addEventListener('click', () => {
        if (spot.querySelector('.spotq.answered')) return;
        const ok = b.dataset.o === it.a;
        done++; if (ok) right++;
        $('.spotq', spot).classList.add('answered');
        $$('[data-o]', spot).forEach((x) => x.classList.add(x.dataset.o === it.a ? 'right' : x === b ? 'wrong' : 'dim'));
        const ex = $('.spotex', spot);
        ex.hidden = false;
        ex.innerHTML = `<p><b>${ok ? 'Correct.' : 'Not quite: it\'s ' + esc(it.a) + '.'}</b> ${esc(it.why)}</p><button type="button" class="pri">Next code</button>`;
        $('button', ex).addEventListener('click', () => { i++; draw(); });
      }));
    };
    start();
  }

  // ---------- pattern table with category filter ----------
  const tbl = $('#me-pattable');
  if (tbl && P.length) {
    const cats = ['All', 'Creational', 'Structural', 'Behavioral'];
    let cur = 'All', onlyLect = false;
    const draw = () => {
      const rows = P.filter((p) => (cur === 'All' || p.c === cur) && (!onlyLect || p.slides));
      tbl.innerHTML = `<div class="filt">${cats.map((c) => `<button type="button" data-c="${c}" class="${c === cur ? 'on' : ''}">${c}</button>`).join('')}
        <label><input type="checkbox" ${onlyLect ? 'checked' : ''}> Only the 14 from lectures</label></div>
        ${rows.map((p) => `<details class="pcard"><summary><b>${esc(p.n)}</b> <span class="tag t-${p.c}">${p.c}</span>${p.slides ? '' : ' <span class="tag">not in lectures</span>'}<span class="pint">${esc(p.intent)}</span></summary>
          <dl><dt>When to use</dt><dd>${esc(p.when)}</dd><dt>Spot it in code</dt><dd>${esc(p.spot)}</dd><dt>Example</dt><dd>${esc(p.ex)}</dd><dt>Drawback</dt><dd>${esc(p.con)}</dd></dl></details>`).join('')}`;
      $$('[data-c]', tbl).forEach((b) => b.addEventListener('click', () => { cur = b.dataset.c; draw(); }));
      $('input', tbl).addEventListener('change', (e) => { onlyLect = e.target.checked; draw(); });
    };
    draw();
  }

  // ---------- cheat-sheet pattern table ----------
  const ch = $('#me-cheatpat');
  if (ch && P.length) {
    ch.innerHTML = `<div class="scroll"><table class="stack"><thead><tr><th>Pattern</th><th>Cat.</th><th>Intent</th><th>Spot it</th></tr></thead><tbody>${P.filter((p) => p.slides).map((p) => `<tr><td><b>${esc(p.n)}</b></td><td>${p.c[0]}</td><td>${esc(p.intent)}</td><td>${esc(p.spot)}</td></tr>`).join('')}</tbody></table></div>
      <p class="mute" style="font-size:14px">Others: Prototype (C, clone), Facade (S, simple front for a subsystem), Flyweight (S, share tiny objects), Observer (B, notify dependents), Strategy (B, swappable algorithms), State (B, behaviour by state), Template Method (B, skeleton + steps), Memento (B, save/restore state), Interpreter (B, grammar).</p>`;
  }

  // ---------- 2ME3 glossary page ----------
  const gl = $('#me-glossList'), GM = window.GLOSSARY_ME || [];
  if (gl) {
    gl.innerHTML = GM.slice().sort((a, b) => a[0].localeCompare(b[0])).map(([t, , d]) => `<div class="gl"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('');
    const f = $('#me-glossFind');
    f.addEventListener('input', () => { const q = f.value.toLowerCase(); $$('.gl', gl).forEach((r) => (r.hidden = !!q && !r.textContent.toLowerCase().includes(q))); });
  }
}

// ---------- Code gym ----------
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const tabKeys = (ta) => ta.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const s = ta.selectionStart, en = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + '    ' + ta.value.slice(en);
    ta.selectionStart = ta.selectionEnd = s + 4;
    ta.dispatchEvent(new Event('input'));
  });

  // trace drill
  const tr = $('#me-trace'), G = window.TRACE_GENS || [];
  if (tr && G.length) {
    const topics = [...new Set(G.map((g) => g().t))];
    let topic = 'All', cur = null, right = 0, done = 0, streak = 0;
    const norm = (s) => s.replace(/\r/g, '').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '').replace(/^\n+/, '');
    tr.innerHTML = `<div class="filt"><label for="me-trace-topic">Topic</label>
      <select id="me-trace-topic"><option>All</option>${topics.map((t) => `<option>${esc(t)}</option>`).join('')}</select>
      <span class="mute" id="me-trace-score"></span></div>
      <div class="panel"><pre class="jv" id="me-trace-code"></pre>
      <label for="me-trace-in"><b>What does it print?</b> One line per println.</label>
      <textarea id="me-trace-in" class="codebox" rows="5" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
      <div class="gymbtns"><button type="button" class="pri" id="me-trace-check">Check</button><button type="button" id="me-trace-show">Show answer</button><button type="button" id="me-trace-new">New code</button></div>
      <div id="me-trace-res" class="spotex" hidden></div></div>`;
    const sel = $('#me-trace-topic'), code = $('#me-trace-code'), inp = $('#me-trace-in'), res = $('#me-trace-res');
    const score = () => { $('#me-trace-score').textContent = done ? `Score ${right} / ${done} · streak ${streak}` : 'Type your answer, then Check.'; };
    const next = () => {
      const pool = G.filter((g) => topic === 'All' || g().t === topic);
      cur = pool[Math.floor(Math.random() * pool.length)]();
      code.textContent = `// ${cur.t}\n` + cur.code;
      inp.value = ''; res.hidden = true; inp.rows = Math.max(3, cur.out.split('\n').length + 1); score();
    };
    let checked = false;
    const reveal = (ok) => {
      res.hidden = false;
      res.innerHTML = `<p><b>${ok === true ? 'Correct.' : ok === false ? 'Not quite.' : 'Answer:'}</b></p>${ok === true ? '' : `<pre class="jv">${esc(cur.out)}</pre>`}<p>${esc(cur.why)}</p>`;
    };
    $('#me-trace-check').addEventListener('click', () => {
      if (!inp.value.trim()) { inp.focus(); return; }
      const ok = norm(inp.value) === norm(cur.out);
      done++; if (ok) { right++; streak++; } else streak = 0;
      score(); reveal(ok);
    });
    $('#me-trace-show').addEventListener('click', () => { streak = 0; score(); reveal(null); });
    $('#me-trace-new').addEventListener('click', next);
    sel.addEventListener('change', () => { topic = sel.value; next(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#me-trace-check').click(); });
    next();
  }

  // write-it drill
  const wr = $('#me-write'), W = window.WRITE_EX || [];
  if (wr && W.length) {
    let cur = W[0];
    wr.innerHTML = `<div class="filt" id="me-write-list">${W.map((w, i) => `<button type="button" data-w="${i}">${i + 1}. ${esc(w.t)}</button>`).join('')}</div>
      <div class="panel"><p id="me-write-q" style="white-space:pre-wrap"></p>
      <label for="me-write-in"><b>Your code</b> (Tab indents; saved in this browser)</label>
      <textarea id="me-write-in" class="codebox" rows="14" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
      <div class="gymbtns"><button type="button" class="pri" id="me-write-check">Check my code</button><button type="button" id="me-write-show">Show model answer</button><button type="button" id="me-write-next">Next exercise</button></div>
      <div id="me-write-res" class="spotex" hidden></div></div>`;
    const inp = $('#me-write-in'), res = $('#me-write-res');
    tabKeys(inp);
    const load = (i) => {
      cur = W[i];
      $$('[data-w]', wr).forEach((b) => b.classList.toggle('on', +b.dataset.w === i));
      $('#me-write-q').textContent = cur.q;
      inp.value = store.get('me3:w:' + cur.id) || '';
      res.hidden = true;
    };
    inp.addEventListener('input', () => store.set('me3:w:' + cur.id, inp.value));
    $$('[data-w]', wr).forEach((b) => b.addEventListener('click', () => load(+b.dataset.w)));
    $('#me-write-check').addEventListener('click', () => {
      const src = inp.value.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      const rows = cur.need.map(([lab, re]) => [lab, re.test(src)]);
      const n = rows.filter((r) => r[1]).length;
      res.hidden = false;
      res.innerHTML = `<p><b>${n} / ${rows.length} key pieces found.</b> ${n === rows.length ? 'Nice. Compare with the model answer for anything you did differently.' : 'Fix the missing ones, or peek at the model answer.'}</p>
        <ul class="chk">${rows.map(([l, ok]) => `<li class="${ok ? 'y' : 'n'}">${ok ? 'Has' : 'Missing'}: ${esc(l)}</li>`).join('')}</ul>
        <p class="mute" style="font-size:14px">This checks for the key pieces, not whether it compiles. Small typos won't be caught, so read the model answer too.</p>`;
    });
    $('#me-write-show').addEventListener('click', () => {
      res.hidden = false;
      res.innerHTML = `<p><b>Model answer</b></p><pre class="jv">${esc(cur.ans)}</pre>`;
    });
    $('#me-write-next').addEventListener('click', () => load((W.indexOf(cur) + 1) % W.length));
    load(0);
  }
}

// in-page jumps on the Exam path (hash routing owns location.hash)
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-jump]');
  if (!a) return;
  e.preventDefault();
  const t = document.getElementById(a.dataset.jump);
  if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
