// Pure algorithm "frame generators" for the visualizers.
// Every function returns an array of frames (snapshots) that the UI steps through.
// No DOM in this file, so it can be tested with node.
(function (root) {
  const A = {};

  // ---------- helpers ----------
  const clone = (x) => JSON.parse(JSON.stringify(x));
  A.parseList = (s) =>
    String(s)
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number)
      .filter((n) => !Number.isNaN(n));

  // tag duplicates: [2,1,2] -> [{v:2,t:'a'},{v:1,t:''},{v:2,t:'b'}]
  A.tag = (vals) => {
    const cnt = {}, tot = {};
    vals.forEach((v) => (tot[v] = (tot[v] || 0) + 1));
    return vals.map((v) => {
      cnt[v] = (cnt[v] || 0) + 1;
      return { v, t: tot[v] > 1 ? 'abcdefghij'[cnt[v] - 1] : '' };
    });
  };
  A.isStable = (orig, res) => {
    // for each value, the tag order must be a, b, c...
    const seen = {};
    for (const x of res) {
      if (!x.t) continue;
      const exp = seen[x.v] || 'a';
      if (x.t !== exp) return false;
      seen[x.v] = String.fromCharCode(exp.charCodeAt(0) + 1);
    }
    return true;
  };

  // ---------- trees ----------
  // node: {v, l, r, red}
  A.arrToTree = (arr, i = 0) =>
    i < arr.length ? { v: arr[i], l: A.arrToTree(arr, 2 * i + 1), r: A.arrToTree(arr, 2 * i + 2) } : null;

  // course's compact text notation: 3 (42 (86 *) 39)
  A.treeText = (n) => {
    if (!n) return '*';
    const lab = n.v + (n.red ? 'ʳ' : '');
    if (!n.l && !n.r) return String(lab);
    return lab + ' (' + A.treeText(n.l) + ' ' + A.treeText(n.r) + ')';
  };
  A.treeHeight = (n) => (n ? 1 + Math.max(A.treeHeight(n.l), A.treeHeight(n.r)) : 0);

  // ---------- heaps ----------
  A.heapInsertFrames = (vals, kind = 'max') => {
    const better = kind === 'max' ? (a, b) => a > b : (a, b) => a < b;
    const H = [], F = [];
    F.push({ arr: [], hl: [], note: 'Empty ' + kind + '-heap.' });
    for (const v of vals) {
      H.push(v);
      let i = H.length - 1;
      F.push({ arr: H.slice(), hl: [i], note: `Add ${v}: put it in the next free spot (index ${i}).` });
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (better(H[i], H[p])) {
          F.push({ arr: H.slice(), hl: [i, p], note: `Swim: ${H[i]} ${kind === 'max' ? '>' : '<'} parent ${H[p]} → swap.` });
          [H[i], H[p]] = [H[p], H[i]];
          i = p;
        } else {
          F.push({ arr: H.slice(), hl: [i, p], note: `Stop: ${H[i]} vs parent ${H[p]} is fine. Heap property holds.` });
          break;
        }
      }
      if (i === 0) F.push({ arr: H.slice(), hl: [0], note: `${H[0]} reached the root.` });
    }
    F.push({ arr: H.slice(), hl: [], note: 'Done. Array: [' + H.join(', ') + ']', done: true });
    return F;
  };
  A.heapBuild = (vals, kind = 'max') => {
    const f = A.heapInsertFrames(vals, kind);
    return f[f.length - 1].arr;
  };
  A.heapDelFrames = (arr, kind = 'max') => {
    const better = kind === 'max' ? (a, b) => a > b : (a, b) => a < b;
    const H = arr.slice(), F = [];
    F.push({ arr: H.slice(), hl: [0], note: `Remove the ${kind} (${H[0]}).` });
    const top = H[0];
    H[0] = H[H.length - 1];
    H.pop();
    F.push({ arr: H.slice(), hl: [0], note: `Move the last value (${H[0]}) to the root, shrink by one. Now sink.` });
    let i = 0;
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let c = l;
      if (l >= H.length) break;
      if (r < H.length && better(H[r], H[l])) c = r;
      if (better(H[c], H[i])) {
        F.push({ arr: H.slice(), hl: [i, c], note: `Sink: child ${H[c]} beats ${H[i]} → swap with the ${kind === 'max' ? 'larger' : 'smaller'} child.` });
        [H[i], H[c]] = [H[c], H[i]];
        i = c;
      } else break;
    }
    F.push({ arr: H.slice(), hl: [i], note: `Settled. Returned ${top}.`, done: true });
    return F;
  };

  // ---------- BST ----------
  A.bstFrames = (vals) => {
    let root = null;
    const F = [{ tree: null, hl: [], note: 'Empty tree.' }];
    for (const v of vals) {
      const path = [];
      if (!root) root = { v, l: null, r: null };
      else {
        let n = root;
        for (;;) {
          path.push(n.v);
          if (v < n.v) {
            if (!n.l) { n.l = { v, l: null, r: null }; break; }
            n = n.l;
          } else {
            if (!n.r) { n.r = { v, l: null, r: null }; break; }
            n = n.r;
          }
        }
      }
      F.push({
        tree: clone(root), hl: [v],
        note: path.length ? `Add ${v}: ` + path.map((p) => `${v} ${v < p ? '<' : '>'} ${p} → go ${v < p ? 'left' : 'right'}`).join(', ') + '.' : `Add ${v}: becomes the root.`,
      });
    }
    F[F.length - 1].done = true;
    return F;
  };
  A.bstBuild = (vals) => { const f = A.bstFrames(vals); return f[f.length - 1].tree; };

  // ---------- Left-leaning red-black tree (Sedgewick) ----------
  A.llrbFrames = (vals) => {
    const F = [{ tree: null, hl: [], note: 'Empty tree.' }];
    let root = null, log;
    const isRed = (n) => !!(n && n.red);
    const rotL = (h) => { const x = h.r; h.r = x.l; x.l = h; x.red = h.red; h.red = true; log.push(`rotate left at ${h.v}`); return x; };
    const rotR = (h) => { const x = h.l; h.l = x.r; x.r = h; x.red = h.red; h.red = true; log.push(`rotate right at ${h.v}`); return x; };
    const flip = (h) => { h.red = true; h.l.red = false; h.r.red = false; log.push(`color flip at ${h.v}`); };
    const ins = (h, v) => {
      if (!h) return { v, l: null, r: null, red: true };
      if (v < h.v) h.l = ins(h.l, v);
      else if (v > h.v) h.r = ins(h.r, v);
      if (isRed(h.r) && !isRed(h.l)) h = rotL(h);
      if (isRed(h.l) && isRed(h.l.l)) h = rotR(h);
      if (isRed(h.l) && isRed(h.r)) flip(h);
      return h;
    };
    for (const v of vals) {
      log = [];
      root = ins(root, v);
      if (root.red) { root.red = false; log.push('root back to black'); }
      F.push({ tree: clone(root), hl: [v], note: `Add ${v} (new node is red). ` + (log.length ? 'Fixes: ' + log.join(' → ') + '.' : 'No fixes needed.') });
    }
    F[F.length - 1].done = true;
    return F;
  };
  A.llrbBuild = (vals) => { const f = A.llrbFrames(vals); return f[f.length - 1].tree; };

  // ---------- hashing ----------
  A.hashFrames = (vals, a, b, M, mode) => {
    const h = (x) => (((a * x + b) % M) + M) % M;
    const F = [];
    const T = mode === 'chain' ? Array.from({ length: M }, () => []) : Array(M).fill(null);
    F.push({ table: clone(T), hl: -1, note: `Empty table, M = ${M}, h(x) = (${a}·x + ${b}) mod ${M}.` });
    for (const v of vals) {
      const s = h(v);
      if (mode === 'chain') {
        T[s].push(v);
        F.push({ table: clone(T), hl: s, note: `h(${v}) = (${a}·${v}+${b}) mod ${M} = ${a * v + b} mod ${M} = ${s}. Append to slot ${s}'s list.` });
      } else {
        let i = s, probes = [];
        let n = 0;
        while (T[i] !== null && n < M) { probes.push(i); i = (i + 1) % M; n++; }
        if (n === M) { F.push({ table: clone(T), hl: -1, note: `h(${v}) = ${s}, but the table is full! Cannot insert ${v}.` }); continue; }
        T[i] = v;
        F.push({ table: clone(T), hl: i, probes, note: `h(${v}) = ${a * v + b} mod ${M} = ${s}.` + (probes.length ? ` Slot${probes.length > 1 ? 's' : ''} ${probes.join(', ')} taken → probe forward → slot ${i}.` : ` Slot ${s} is free.`) });
      }
    }
    if (F.length) F[F.length - 1].done = true;
    return F;
  };

  // ---------- sorting (with stability tags) ----------
  // Each algorithm: frames of {arr:[{v,t}], hl:[idx], fixed:[idx], note}
  const S = {};
  S.examSel = { // Try-out exam 1: selection sort with <=
    name: 'Exam 1 Sort (selection, uses ≤)',
    run(L, F) {
      const N = L.length;
      for (let i = 0; i < N - 1; i++) {
        let p = i;
        for (let j = i + 1; j < N; j++) {
          const take = L[j].v <= L[p].v;
          F.push({ arr: clone(L), hl: [j, p], fixed: range(0, i), note: `i=${i}: L[${j}]=${lab(L[j])} ≤ L[p]=${lab(L[p])}? ${take ? 'yes → p=' + j : 'no'}` });
          if (take) p = j;
        }
        F.push({ arr: clone(L), hl: [i, p], fixed: range(0, i), note: `Exchange L[${i}]=${lab(L[i])} and L[${p}]=${lab(L[p])}.` });
        [L[i], L[p]] = [L[p], L[i]];
      }
    },
  };
  S.examBubbleRev = { // Try-out exam 2
    name: 'Exam 2 Sort (bubble with <, then reverse)',
    run(L, F) {
      const N = L.length;
      for (let i = 1; i < N; i++) {
        for (let j = 0; j < N - i; j++) {
          const sw = L[j].v < L[j + 1].v;
          F.push({ arr: clone(L), hl: [j, j + 1], fixed: range(N - i + 1, N), note: `i=${i}, j=${j}: ${lab(L[j])} < ${lab(L[j + 1])}? ${sw ? 'yes → swap' : 'no'}` });
          if (sw) [L[j], L[j + 1]] = [L[j + 1], L[j]];
        }
      }
      F.push({ arr: clone(L), hl: [], fixed: range(0, N), note: 'Loops done: list is sorted DESCENDING. Now reverse it.' });
      L.reverse();
    },
  };
  S.examBubble = { // Try-out exam 3
    name: 'Exam 3 Sort (bubble, uses ≥)',
    run(L, F) {
      const N = L.length;
      for (let i = 0; i < N - 1; i++) {
        for (let j = 0; j < N - 1 - i; j++) {
          const sw = L[j].v >= L[j + 1].v;
          F.push({ arr: clone(L), hl: [j, j + 1], fixed: range(N - i, N), note: `i=${i}, j=${j}: ${lab(L[j])} ≥ ${lab(L[j + 1])}? ${sw ? 'yes → swap' : 'no'}` });
          if (sw) [L[j], L[j + 1]] = [L[j + 1], L[j]];
        }
      }
    },
  };
  S.bubble = {
    name: 'Bubble sort (fixed: uses >, stable)',
    run(L, F) {
      const N = L.length;
      for (let i = 0; i < N - 1; i++)
        for (let j = 0; j < N - 1 - i; j++) {
          const sw = L[j].v > L[j + 1].v;
          F.push({ arr: clone(L), hl: [j, j + 1], fixed: range(N - i, N), note: `${lab(L[j])} > ${lab(L[j + 1])}? ${sw ? 'yes → swap' : 'no (equal values never swap)'}` });
          if (sw) [L[j], L[j + 1]] = [L[j + 1], L[j]];
        }
    },
  };
  S.insertion = {
    name: 'Insertion sort (uses >, stable)',
    run(L, F) {
      for (let i = 1; i < L.length; i++) {
        let j = i - 1;
        F.push({ arr: clone(L), hl: [i], fixed: range(0, i), note: `Insert ${lab(L[i])} into the sorted prefix L[0, ${i}).` });
        while (j >= 0 && L[j].v > L[j + 1].v) {
          F.push({ arr: clone(L), hl: [j, j + 1], fixed: [], note: `${lab(L[j])} > ${lab(L[j + 1])} → swap, move left.` });
          [L[j], L[j + 1]] = [L[j + 1], L[j]];
          j--;
        }
      }
    },
  };
  S.selection = {
    name: 'Selection sort (textbook: <, swap)',
    run(L, F) {
      const N = L.length;
      for (let i = 0; i < N - 1; i++) {
        let p = i;
        for (let j = i + 1; j < N; j++) if (L[j].v < L[p].v) p = j;
        F.push({ arr: clone(L), hl: [i, p], fixed: range(0, i), note: `Smallest in L[${i}..] is ${lab(L[p])} at ${p}. Exchange with L[${i}]=${lab(L[i])}.` + (p !== i ? ' (this long jump is what can break stability)' : '') });
        [L[i], L[p]] = [L[p], L[i]];
      }
    },
  };
  function range(a, b) { const r = []; for (let i = a; i < b; i++) r.push(i); return r; }
  function lab(x) { return x.v + (x.t || ''); }
  A.sorts = S;
  A.sortFrames = (vals, key) => {
    const L = A.tag(vals), orig = clone(L), F = [{ arr: clone(L), hl: [], fixed: [], note: 'Start. Equal values get letters (a, b, …) so you can track stability.' }];
    S[key].run(L, F);
    const st = A.isStable(orig, L);
    F.push({ arr: clone(L), hl: [], fixed: range(0, L.length), done: true, stable: st, note: `Sorted: [${L.map(lab).join(', ')}]. ` + (orig.some((x) => x.t) ? (st ? 'Equal values kept their original order → stable on this input.' : 'Equal values changed order → NOT stable.') : 'Add duplicate values to test stability.') });
    return F;
  };

  // ---------- Partition (course version, pivot = L[start]) ----------
  A.partitionFrames = (vals) => {
    const L = vals.slice(), F = [];
    const start = 0, end = L.length;
    const v = L[start];
    let i = start, j = start + 1;
    F.push({ arr: L.slice(), i, j, note: `Pivot v = L[start] = ${v}. i = start, j = start+1.` });
    while (j !== end) {
      if (L[j] <= v) {
        i++;
        [L[i], L[j]] = [L[j], L[i]];
        F.push({ arr: L.slice(), i, j, note: `L[j] ≤ ${v}: i := i+1 = ${i}, exchange L[i] and L[j].` });
      } else F.push({ arr: L.slice(), i, j, note: `L[j] = ${L[j]} > ${v}: leave it, it joins the "> pivot" zone.` });
      j++;
    }
    [L[i], L[start]] = [L[start], L[i]];
    F.push({ arr: L.slice(), i, j, done: true, note: `Loop done. Exchange L[i] and L[start]: pivot ${v} lands at its final position ${i}. Return ${i}.` });
    return F;
  };

  // ---------- Merge sort (levels) ----------
  A.mergeFrames = (vals) => {
    const F = [];
    let runs = vals.map((x) => [x]);
    F.push({ runs: clone(runs), note: `Split all the way down: ${vals.length} runs of size 1 (base cases are already sorted).` });
    let lvl = 1;
    while (runs.length > 1) {
      const nx = [];
      for (let k = 0; k < runs.length; k += 2) {
        if (k + 1 < runs.length) {
          const a = runs[k], b = runs[k + 1], m = [];
          let p = 0, q = 0;
          while (p < a.length || q < b.length) {
            if (q === b.length || (p < a.length && a[p] <= b[q])) m.push(a[p++]);
            else m.push(b[q++]);
          }
          nx.push(m);
        } else nx.push(runs[k]);
      }
      runs = nx;
      F.push({ runs: clone(runs), note: `Level ${lvl++}: merge neighbours. Each level touches all ${vals.length} values once → Θ(N) work per level.` });
    }
    F[F.length - 1].done = true;
    F[F.length - 1].note += ` Levels ≈ log₂N, so total Θ(N log N).`;
    return F;
  };

  // ---------- graphs ----------
  // graph: {nodes:{A:[x,y]}, edges:[[u,v,w]], directed}
  const adj = (g) => {
    const m = {};
    Object.keys(g.nodes).forEach((n) => (m[n] = []));
    for (const [u, v, w] of g.edges) {
      m[u].push([v, w || 1]);
      if (!g.directed) m[v].push([u, w || 1]);
    }
    Object.values(m).forEach((l) => l.sort((a, b) => (a[0] < b[0] ? -1 : 1)));
    return m;
  };
  const ek = (u, v) => (u < v ? u + '-' + v : v + '-' + u);
  A.ek = ek;
  A.bfsFrames = (g, s) => {
    const m = adj(g), F = [], ns = {}, es = {}, lab = {}, Q = [s];
    Object.keys(g.nodes).forEach((n) => (ns[n] = ''));
    ns[s] = 'frontier'; lab[s] = 'd=0';
    const d = { [s]: 0 };
    F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Queue: [' + Q + ']', note: `Mark ${s}, enqueue it.` });
    while (Q.length) {
      const n = Q.shift();
      ns[n] = 'current';
      F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Queue: [' + Q + ']', note: `Dequeue ${n}. Look at its neighbours.` });
      for (const [x] of m[n]) {
        if (d[x] === undefined) {
          d[x] = d[n] + 1; ns[x] = 'frontier'; es[ek(n, x)] = 'tree'; lab[x] = 'd=' + d[x]; Q.push(x);
          F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Queue: [' + Q + ']', note: `${x} unmarked → mark, path[${x}] = ${n}, dist ${d[x]}, enqueue.` });
        } else if (!es[ek(n, x)]) es[ek(n, x)] = 'seen';
      }
      ns[n] = 'done';
    }
    F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Queue: []', done: true, note: 'Queue empty. Tree edges = shortest paths (fewest edges) from ' + s + '.' });
    return F;
  };
  A.dfsFrames = (g, s) => {
    const m = adj(g), F = [], ns = {}, es = {}, lab = {};
    Object.keys(g.nodes).forEach((n) => (ns[n] = ''));
    let t = 0;
    const stack = [];
    const post = [];
    const go = (n, from) => {
      ns[n] = 'current'; lab[n] = 'in ' + ++t; stack.push(n);
      if (from) es[ek(from, n)] = 'tree';
      F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Call stack: [' + stack + ']', note: `Visit ${n}` + (from ? ` (from ${from})` : '') + '. Mark it.' });
      for (const [x] of m[n]) {
        if (!ns[x]) { ns[n] = 'frontier'; go(x, n); ns[n] = 'current'; }
        else if (!es[ek(n, x)]) {
          es[ek(n, x)] = g.directed ? (ns[x] === 'frontier' || ns[x] === 'current' ? 'back' : 'seen') : 'seen';
          if (g.directed && es[ek(n, x)] === 'back') F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Call stack: [' + stack + ']', note: `Edge ${n}→${x} goes to a node still on the stack: back edge → CYCLE.` });
        }
      }
      ns[n] = 'done'; lab[n] += ' / out ' + ++t; stack.pop(); post.push(n);
      F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Call stack: [' + stack + ']', note: `${n} finished (all neighbours explored).` + (g.directed ? ` Finish order so far: ${post.join(', ')}` : '') });
    };
    go(s, null);
    for (const n of Object.keys(g.nodes)) if (!ns[n]) go(n, null);
    F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: '', done: true, note: g.directed ? `Done. Reverse finish order = topological order (if no back edges): ${post.slice().reverse().join(', ')}` : 'Done. Tree edges form a spanning tree of each connected component.' });
    return F;
  };
  A.dijkstraFrames = (g, s) => {
    const m = adj(g), F = [], ns = {}, es = {}, lab = {}, dist = {}, path = {};
    const N = Object.keys(g.nodes);
    N.forEach((n) => { ns[n] = ''; dist[n] = Infinity; lab[n] = '∞'; });
    dist[s] = 0; lab[s] = '0';
    const done = new Set();
    const pq = () => N.filter((n) => !done.has(n) && dist[n] < Infinity).sort((a, b) => dist[a] - dist[b] || (a < b ? -1 : 1));
    F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'PQ: ' + pq().map((n) => n + ':' + dist[n]).join(', '), note: `dist[${s}] = 0, everything else ∞.` });
    for (;;) {
      const q = pq();
      if (!q.length) break;
      const u = q[0];
      done.add(u); ns[u] = 'current';
      F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'PQ: ' + pq().map((n) => n + ':' + dist[n]).join(', '), note: `Remove min from PQ: ${u} (dist ${dist[u]}). Its distance is now FINAL.` });
      for (const [x, w] of m[u]) {
        if (done.has(x)) continue;
        if (dist[u] + w < dist[x]) {
          if (path[x]) es[ek(path[x], x)] = 'seen';
          const old = dist[x];
          dist[x] = dist[u] + w; path[x] = u; lab[x] = String(dist[x]); es[ek(u, x)] = 'tree'; ns[x] = 'frontier';
          F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'PQ: ' + pq().map((n) => n + ':' + dist[n]).join(', '), note: `Relax ${u}→${x}: ${dist[u]} + ${w} = ${dist[x]} < ${old === Infinity ? '∞' : old} → update dist[${x}], path[${x}] = ${u}.` });
        } else if (!es[ek(u, x)]) {
          es[ek(u, x)] = 'seen';
          F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'PQ: ' + pq().map((n) => n + ':' + dist[n]).join(', '), note: `Relax ${u}→${x}: ${dist[u]} + ${w} = ${dist[u] + w} ≥ ${dist[x]} → no change.` });
        }
      }
      ns[u] = 'done';
    }
    F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: '', done: true, note: 'PQ empty. Bold edges = shortest-path tree from ' + s + '.' });
    return F;
  };
  A.primFrames = (g, s) => {
    const m = adj(g), F = [], ns = {}, es = {}, lab = {}, inT = new Set([s]);
    Object.keys(g.nodes).forEach((n) => (ns[n] = ''));
    ns[s] = 'done';
    let total = 0;
    F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: '', note: `Start the tree at ${s}.` });
    for (;;) {
      let best = null;
      for (const u of inT) for (const [x, w] of m[u]) if (!inT.has(x) && (!best || w < best[2] || (w === best[2] && ek(u, x) < ek(best[0], best[1])))) best = [u, x, w];
      if (!best) break;
      const [u, x, w] = best;
      inT.add(x); ns[x] = 'done'; es[ek(u, x)] = 'tree'; total += w;
      F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Total weight: ' + total, note: `Cheapest edge leaving the tree: ${u}–${x} (${w}). Add ${x}.` });
    }
    F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Total weight: ' + total, done: true, note: `MST done: ${Object.keys(g.nodes).length - 1} edges, weight ${total}.` });
    return F;
  };
  A.kruskalFrames = (g) => {
    const F = [], ns = {}, es = {}, lab = {}, par = {};
    Object.keys(g.nodes).forEach((n) => { ns[n] = ''; par[n] = n; });
    const find = (x) => (par[x] === x ? x : (par[x] = find(par[x])));
    const E = g.edges.slice().sort((a, b) => a[2] - b[2] || (ek(a[0], a[1]) < ek(b[0], b[1]) ? -1 : 1));
    let total = 0;
    F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Sorted: ' + E.map((e) => e[0] + e[1] + ':' + e[2]).join(' '), note: 'Sort all edges by weight. Every node is its own component.' });
    for (const [u, v, w] of E) {
      const a = find(u), b = find(v);
      if (a !== b) {
        par[a] = b; es[ek(u, v)] = 'tree'; ns[u] = ns[v] = 'done'; total += w;
        F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Total weight: ' + total, note: `${u}–${v} (${w}) joins two different components → take it.` });
      } else {
        es[ek(u, v)] = 'back';
        F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Total weight: ' + total, note: `${u}–${v} (${w}) would close a cycle (same component) → skip.` });
      }
    }
    F[F.length - 1].done = true;
    F[F.length - 1].note += ` Done, MST weight ${total}.`;
    return F;
  };
  A.twoColorFrames = (g) => {
    const m = adj(g), F = [], ns = {}, es = {}, lab = {}, col = {};
    Object.keys(g.nodes).forEach((n) => (ns[n] = ''));
    let ok = true;
    for (const s of Object.keys(g.nodes)) {
      if (col[s] !== undefined) continue;
      col[s] = 0; ns[s] = 'teamA'; lab[s] = 'T1';
      const Q = [s];
      F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Queue: [' + Q + ']', note: `New component: put ${s} on team T1.` });
      while (Q.length && ok) {
        const n = Q.shift();
        for (const [x] of m[n]) {
          if (col[x] === undefined) {
            col[x] = 1 - col[n]; ns[x] = col[x] ? 'teamB' : 'teamA'; lab[x] = col[x] ? 'T2' : 'T1'; es[ek(n, x)] = 'tree'; Q.push(x);
            F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: 'Queue: [' + Q + ']', note: `${x} is ${n}'s enemy → forced onto the other team (${lab[x]}).` });
          } else if (col[x] === col[n]) {
            es[ek(n, x)] = 'back'; ok = false;
            F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: '', note: `CONFLICT: ${n} and ${x} are enemies but forced onto the same team → odd cycle → no valid teams.` });
            break;
          }
        }
      }
      if (!ok) break;
    }
    F.push({ ns: clone(ns), es: clone(es), lab: clone(lab), ds: '', done: true, note: ok ? 'No conflicts: graph is two-colorable (bipartite). Teams found.' : 'Report: no grouping exists.' });
    return F;
  };

  // ---------- Master theorem ----------
  // f(n) = n^k * log^j(n)
  A.master = (a, b, k, j) => {
    const c = Math.log(a) / Math.log(b);
    const eps = 1e-9;
    const fmtE = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(4));
    const nC = c < eps ? '1' : Math.abs(c - 1) < eps ? 'n' : 'n^{' + fmtE(c) + '}';
    const fstr = (k === 0 && j === 0 ? '1' : (k ? (k === 1 ? 'n' : 'n^{' + fmtE(k) + '}') : '') + (j ? (j === 1 ? '\\log n' : '\\log^{' + j + '} n') : ''));
    const out = { crit: c, critS: fmtE(c), f: fstr };
    if (k < c - eps) {
      out.case = 1;
      out.ans = '\\Theta(' + nC + ')';
      out.why = `f(n) = ${fstr} grows polynomially slower than n^{log_b a} = ${nC} (exponent ${fmtE(k)} < ${fmtE(c)}), so the leaves dominate.`;
    } else if (Math.abs(k - c) < eps && j >= 0) {
      out.case = 2;
      out.ans = '\\Theta(' + (c < eps ? '' : nC + ' ') + (j + 1 === 1 ? '\\log n' : '\\log^{' + (j + 1) + '} n') + ')';
      out.why = `f(n) matches n^{log_b a} = ${nC} up to log^${j} n, so every level does the same work: multiply by one more log.`;
    } else if (k > c + eps) {
      out.case = 3;
      out.ans = '\\Theta(' + fstr + ')';
      out.why = `f(n) grows polynomially faster than ${nC} (exponent ${fmtE(k)} > ${fmtE(c)}), so the root dominates. Regularity: a·f(n/b) = ${a}/${b}^{${fmtE(k)}}·f(n) = ${(a / Math.pow(b, k)).toFixed(3)}·f(n), and that factor is < 1. ✓`;
    } else {
      out.case = 0; out.ans = 'Master Theorem does not apply'; out.why = 'Gap case.';
    }
    return out;
  };

  root.Algos = A;
  if (typeof module !== 'undefined') module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
