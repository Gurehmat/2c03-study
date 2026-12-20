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
