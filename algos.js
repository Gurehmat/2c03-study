// Algorithm "frame generators" for the visualizers. No DOM here (testable with node).
// A frame is one snapshot. Common fields:
//   line  : index of the pseudocode line being executed (highlighted in the code panel)
//   vars  : { name: value } shown as variable chips
//   note  : what happened in this step
//   why   : why it happened / why it is correct
//   inv   : the invariant (or key fact) that holds right now
//   ask   : { q, opts:[...], a } a question asked BEFORE this frame is shown in predict mode
//   done  : last frame
(function (root) {
  const A = {};
  const clone = (x) => JSON.parse(JSON.stringify(x));
  A.parseList = (s) => String(s).split(/[\s,]+/).filter(Boolean).map(Number).filter((n) => !Number.isNaN(n));
  const YN = (c) => ({ opts: ['Yes', 'No'], a: c ? 'Yes' : 'No' });

  // ---------- stability tags ----------
  A.tag = (vals) => {
    const cnt = {}, tot = {};
    vals.forEach((v) => (tot[v] = (tot[v] || 0) + 1));
    return vals.map((v) => { cnt[v] = (cnt[v] || 0) + 1; return { v, t: tot[v] > 1 ? 'abcdefghij'[cnt[v] - 1] : '' }; });
  };
  A.isStable = (res) => {
    const seen = {};
    for (const x of res) {
      if (!x.t) continue;
      const exp = seen[x.v] || 'a';
      if (x.t !== exp) return false;
      seen[x.v] = String.fromCharCode(exp.charCodeAt(0) + 1);
    }
    return true;
  };
  const lab = (x) => x.v + (x.t || '');
  const range = (a, b) => { const r = []; for (let i = a; i < b; i++) r.push(i); return r; };

  // ---------- trees ----------
  A.arrToTree = (arr, i = 0) => (i < arr.length ? { v: arr[i], l: A.arrToTree(arr, 2 * i + 1), r: A.arrToTree(arr, 2 * i + 2) } : null);
  A.treeText = (n) => {
    if (!n) return '*';
    const l = n.v + (n.red ? 'ʳ' : '');
    if (!n.l && !n.r) return String(l);
    return l + ' (' + A.treeText(n.l) + ' ' + A.treeText(n.r) + ')';
  };
  A.treeHeight = (n) => (n ? 1 + Math.max(A.treeHeight(n.l), A.treeHeight(n.r)) : 0);

  // =====================================================================
  // SORTS
  // =====================================================================
  const S = {};
  S.examSel = {
    name: 'Mock exam 1 sort (selection, uses ≤)',
    code: ['for i := 0 upto N − 1 (excluding N − 1) do', '  p := i.', '  for j := i + 1 upto N (excluding N) do', '    if L[j] ≤ L[p] then', '      p := j.', '  Exchange L[i] and L[p].'],
    run(L, F) {
      const N = L.length;
      for (let i = 0; i < N - 1; i++) {
        let p = i;
        F.push({ arr: clone(L), hl: [i], ptr: { i, p }, fixed: range(0, i), line: 1, vars: { i, p }, note: `Round i = ${i}. Guess that the minimum of L[${i}..] is at p = ${i}.`, why: 'The inner loop scans the rest and moves p whenever it finds something at least as small.', inv: `L[0, ${i}) is sorted and holds the ${i} smallest values; everything in L[${i}, ${N}) is ≥ them.` });
        for (let j = i + 1; j < N; j++) {
          const take = L[j].v <= L[p].v, old = p;
          if (take) p = j;
          F.push({ arr: clone(L), hl: [j, old], ptr: { i, j, p }, fixed: range(0, i), line: take ? 4 : 3, vars: { i, j, p }, ask: { q: `Is L[${j}] = ${lab(L[j])} ≤ L[p] = ${lab(L[old])}?`, ...YN(take) }, note: `Compare L[${j}] = ${lab(L[j])} with the current minimum L[${old}] = ${lab(L[old])}: ${take ? 'yes, so p := ' + j : 'no, p stays ' + old}.`, why: take && L[j].v === L[old].v ? 'Equal values also move p (because of ≤). That picks the LAST copy of the minimum, one reason this sort is not stable.' : 'p always points at a minimum of the part scanned so far.', inv: `L[p] = ${lab(L[p])} is a minimum of L[${i}, ${j + 1}).` });
        }
        F.push({ arr: clone(L), hl: [i, p], ptr: { i, p }, fixed: range(0, i), line: 5, vars: { i, p }, note: `Exchange L[${i}] = ${lab(L[i])} and L[${p}] = ${lab(L[p])}.`, why: p !== i ? `The minimum moves to position ${i}. Watch ${lab(L[i])}: it jumps to position ${p}, possibly past equal values (stability breaks here).` : 'The minimum is already in place.', inv: '' });
        [L[i], L[p]] = [L[p], L[i]];
      }
    },
  };
  S.examBubbleRev = {
    name: 'Mock exam 2 sort (bubble with <, then reverse)',
    code: ['for i := 1 to |L| (excluding |L|) do', '  j := 0.', '  while j < |L| − i do', '    if L[j] < L[j + 1] then', '      Exchange L[j] and L[j + 1].', '    j := j + 1.', 'Reverse L.'],
    run(L, F) {
      const N = L.length;
      for (let i = 1; i < N; i++)
        for (let j = 0; j < N - i; j++) {
          const sw = L[j].v < L[j + 1].v, b = [lab(L[j]), lab(L[j + 1])];
          if (sw) [L[j], L[j + 1]] = [L[j + 1], L[j]];
          F.push({ arr: clone(L), hl: [j, j + 1], ptr: { j, 'j+1': j + 1 }, fixed: range(N - i + 1, N), line: sw ? 4 : 3, vars: { i, j }, ask: { q: `Is ${b[0]} < ${b[1]}? (swap?)`, ...YN(sw) }, note: `Compare ${b[0]} and ${b[1]}: ${sw ? 'left is smaller → swap' : 'no swap'}.`, why: 'This pass carries the SMALLEST value to the right end, so the list ends up in descending order.', inv: `L[${j + 1}] is a minimum of L[0, ${j + 2}). The last ${i - 1} positions hold the ${i - 1} smallest values, descending.` });
        }
      F.push({ arr: clone(L), hl: [], ptr: {}, fixed: range(0, N), line: 6, vars: {}, note: 'Loops done: the list is sorted in DESCENDING order. Now reverse it.', why: 'Equal values were never swapped, so they are still in their original order. Reversing flips them: that breaks stability.', inv: '' });
      L.reverse();
    },
  };
  S.examBubble = {
    name: 'Mock exam 3 sort (bubble, uses ≥)',
    code: ['for i := 0 upto N − 1 (excluding N − 1) do', '  for j := 0 upto N − 1 − i (excluding N − 1 − i) do', '    if L[j] ≥ L[j + 1] then', '      Exchange L[j] and L[j + 1].'],
    run(L, F) {
      const N = L.length;
      for (let i = 0; i < N - 1; i++)
        for (let j = 0; j < N - 1 - i; j++) {
          const sw = L[j].v >= L[j + 1].v, eq = L[j].v === L[j + 1].v, b = [lab(L[j]), lab(L[j + 1])];
          if (sw) [L[j], L[j + 1]] = [L[j + 1], L[j]];
          F.push({ arr: clone(L), hl: [j, j + 1], ptr: { j, 'j+1': j + 1 }, fixed: range(N - i, N), line: sw ? 3 : 2, vars: { i, j }, ask: { q: `Is ${b[0]} ≥ ${b[1]}? (swap?)`, ...YN(sw) }, note: `Compare ${b[0]} and ${b[1]}: ${sw ? 'swap' : 'no swap'}.`, why: eq ? 'Equal values get swapped because of ≥. That is exactly why this sort is not stable. With > they would stay put.' : 'The big value is carried to the right.', inv: `L[${j + 1}] is a maximum of L[0, ${j + 2}). The last ${i} positions hold the ${i} largest values, sorted.` });
        }
    },
  };
  S.bubble = {
    name: 'Bubble sort (strict >, stable)',
    code: ['for i := 0 upto N − 1 (excluding N − 1) do', '  for j := 0 upto N − 1 − i (excluding N − 1 − i) do', '    if L[j] > L[j + 1] then', '      Exchange L[j] and L[j + 1].'],
    run(L, F) {
      const N = L.length;
      for (let i = 0; i < N - 1; i++)
        for (let j = 0; j < N - 1 - i; j++) {
          const sw = L[j].v > L[j + 1].v, eq = L[j].v === L[j + 1].v, b = [lab(L[j]), lab(L[j + 1])];
          if (sw) [L[j], L[j + 1]] = [L[j + 1], L[j]];
          F.push({ arr: clone(L), hl: [j, j + 1], ptr: { j, 'j+1': j + 1 }, fixed: range(N - i, N), line: sw ? 3 : 2, vars: { i, j }, ask: { q: `Is ${b[0]} > ${b[1]}? (swap?)`, ...YN(sw) }, note: `Compare ${b[0]} and ${b[1]}: ${sw ? 'swap' : 'no swap'}.`, why: eq ? 'Equal values are never swapped with strict >: this is what keeps it stable.' : 'The larger value moves right; after this pass the max of the unsorted part sits at the end.', inv: `L[${j + 1}] is a maximum of L[0, ${j + 2}). The last ${i} positions are final.` });
        }
    },
  };
  S.insertion = {
    name: 'Insertion sort (strict >, stable)',
    code: ['for i := 1 upto N (excluding N) do', '  j := i − 1.', '  while j ≥ 0 and L[j] > L[j + 1] do', '    Exchange L[j] and L[j + 1].', '    j := j − 1.'],
    run(L, F) {
      for (let i = 1; i < L.length; i++) {
        F.push({ arr: clone(L), hl: [i], ptr: { i }, fixed: range(0, i), line: 0, vars: { i }, note: `Take L[${i}] = ${lab(L[i])} and slide it left into the sorted prefix L[0, ${i}).`, why: 'Everything left of i is already sorted (but not necessarily the smallest values overall).', inv: `L[0, ${i}) is sorted.` });
        for (let j = i - 1; j >= 0; j--) {
          const sw = L[j].v > L[j + 1].v, b = [lab(L[j]), lab(L[j + 1])];
          if (sw) [L[j], L[j + 1]] = [L[j + 1], L[j]];
          F.push({ arr: clone(L), hl: [j, j + 1], ptr: { j, 'j+1': j + 1 }, fixed: [], line: sw ? 3 : 2, vars: { i, j }, ask: { q: `Is ${b[0]} > ${b[1]}? (keep sliding?)`, ...YN(sw) }, note: sw ? `${b[0]} > ${b[1]} → swap, keep going left.` : `${b[0]} > ${b[1]} is false → stop, it's in place.`, why: sw ? 'The new value is still smaller than its left neighbour.' : 'Strict > means an equal value stops the slide: equal values never pass each other (stable).', inv: '' });
          if (!sw) break;
        }
      }
    },
  };
  S.selection = {
    name: 'Textbook selection sort (strict <, swap)',
    code: ['for i := 0 upto N − 1 (excluding N − 1) do', '  p := i.', '  for j := i + 1 upto N (excluding N) do', '    if L[j] < L[p] then p := j.', '  Exchange L[i] and L[p].'],
    run(L, F) {
      const N = L.length;
      for (let i = 0; i < N - 1; i++) {
        let p = i;
        for (let j = i + 1; j < N; j++) if (L[j].v < L[p].v) p = j;
        const opts = [...new Set([p, i, i + 1 < N ? i + 1 : i])].sort((a, b) => a - b).map(String);
        F.push({ arr: clone(L), hl: [i, p], ptr: { i, p }, fixed: range(0, i), line: 4, vars: { i, p }, ask: opts.length > 1 ? { q: `Which position holds the first minimum of L[${i}..]?`, opts, a: String(p) } : null, note: `The first minimum of L[${i}..] is ${lab(L[p])} at p = ${p}. Exchange it with L[${i}] = ${lab(L[i])}.`, why: p !== i ? `${lab(L[i])} jumps from ${i} to ${p}, possibly past an equal value: that's how a swap-based selection sort loses stability even with strict <.` : 'Already in place.', inv: `After this, L[0, ${i + 1}) holds the ${i + 1} smallest, sorted.` });
        [L[i], L[p]] = [L[p], L[i]];
      }
    },
  };
  A.sorts = S;
  A.sortFrames = (vals, key) => {
    const L = A.tag(vals);
    const F = [{ arr: clone(L), hl: [], ptr: {}, fixed: [], line: null, vars: {}, note: 'Start. Equal values get letters (a, b, …) so you can see whether they keep their order (stability).', why: 'Bars are coloured by letter: watch whether a stays left of b.', inv: '' }];
    S[key].run(L, F);
    const st = A.isStable(L), hasDup = L.some((x) => x.t);
    F.push({ arr: clone(L), hl: [], ptr: {}, fixed: range(0, L.length), done: true, stable: st, line: null, vars: {}, note: `Sorted: [${L.map(lab).join(', ')}] in ${F.length - 1} steps.`, why: hasDup ? (st ? 'Every group of equal values is still in a, b, c order: stable on this input.' : 'Some equal values swapped order: NOT stable. One counterexample like this is enough to prove it.') : 'Add duplicate values to test stability.', inv: '' });
    return F;
  };

  // =====================================================================
  // PARTITION
  // =====================================================================
  A.partitionCode = ['v, i, j := L[start], start, start + 1.', 'while j ≠ end do', '  if L[j] ≤ v then', '    i := i + 1.  Exchange L[i] and L[j].', '  j := j + 1.', 'Exchange L[i] and L[start].', 'return i.'];
  A.partitionFrames = (vals) => {
    const L = vals.slice(), F = [], v = L[0];
    let i = 0;
    F.push({ arr: L.slice(), i, j: 1, line: 0, vars: { v, i, j: 1 }, note: `The pivot is the first value, v = ${v}.`, why: 'Goal: everything ≤ v ends up left of it, everything > v right of it.', inv: 'Green zone L[1..i] is ≤ v (empty now). Red zone L[i+1, j) is > v (empty now).' });
    for (let j = 1; j < L.length; j++) {
      const le = L[j] <= v, x = L[j];
      if (le) { i++; [L[i], L[j]] = [L[j], L[i]]; }
      F.push({ arr: L.slice(), i, j, line: le ? 3 : 2, vars: { v, i, j }, ask: { q: `L[j] = ${x}. Is it ≤ pivot ${v}?`, ...YN(le) }, note: le ? `${x} ≤ ${v}: grow the green zone (i := ${i}) and exchange L[i] with L[j], so ${x} joins it.` : `${x} > ${v}: do nothing; it becomes part of the red zone as j moves on.`, why: le ? 'Swapping with the first red value keeps both zones in one piece.' : 'The red zone grows automatically when j passes a big value.', inv: `L[1..${i}] ≤ ${v}, L[${i + 1}..${j}] > ${v}, L[${j + 1}..] untouched.` });
    }
    [L[i], L[0]] = [L[0], L[i]];
    F.push({ arr: L.slice(), i, j: L.length, line: 5, vars: { v, i }, done: true, note: `Exchange the pivot with L[i]: ${v} lands at position ${i}. Return ${i}.`, why: `Everything left of ${i} is ≤ ${v}, everything right is > ${v}, so ${v} is in its final sorted position. QuickSort now recurses on both sides.`, inv: '' });
    return F;
  };

  // =====================================================================
  // MERGE SORT (bottom-up, pointer-level merges)
  // =====================================================================
  A.mergeCode = ['split into runs of size 1 (already sorted)', 'while more than one run do', '  merge neighbouring runs A and B:', '    if A[p] ≤ B[q] then output A[p], p := p + 1', '    else output B[q], q := q + 1', '    when one run is empty, copy the rest of the other'];
  A.mergeFrames = (vals) => {
    const F = [];
    let runs = vals.map((x) => [x]);
    F.push({ runs: clone(runs), act: null, line: 0, vars: {}, note: `${vals.length} runs of size 1. A single value is always sorted.`, why: 'MergeSort splits all the way down, then does all the work while merging back up.', inv: '' });
    let lvl = 1, cmp = 0;
    while (runs.length > 1) {
      const nx = [];
      for (let k = 0; k < runs.length; k += 2) {
        if (k + 1 >= runs.length) { nx.push(runs[k]); continue; }
        const Ar = runs[k], Br = runs[k + 1], out = [];
        let p = 0, q = 0;
        const snap = (extra) => ({ runs: clone(nx.concat([out.slice()], runs.slice(k + 2))), active: nx.length, act: { A: Ar, B: Br, p, q, out: out.slice() }, vars: { level: lvl, p, q }, ...extra });
        F.push(snap({ line: 2, note: `Level ${lvl}: merge [${Ar}] and [${Br}].`, why: 'Both runs are sorted, so the smallest remaining value is always at one of the two fronts.', inv: '' }));
        while (p < Ar.length || q < Br.length) {
          if (p < Ar.length && q < Br.length) {
            const a = Ar[p], b = Br[q], left = a <= b, pick = left ? a : b;
            out.push(pick); left ? p++ : q++; cmp++;
            F.push(snap({ line: left ? 3 : 4, ask: { q: `Fronts are ${a} (left run) and ${b} (right run). Which goes out next?`, opts: [a + ' (left)', b + ' (right)'], a: left ? a + ' (left)' : b + ' (right)' }, note: `${a} vs ${b}: output ${pick}.`, why: a === b ? 'Tie: take from the LEFT run. That keeps equal values in their original order (stable).' : 'Smaller front wins; its pointer moves forward.', inv: `Output [${out}] is sorted and holds the ${out.length} smallest values of the two runs.` }));
          } else {
            const rest = p < Ar.length ? Ar.slice(p) : Br.slice(q);
            out.push(...rest); p = Ar.length; q = Br.length;
            F.push(snap({ line: 5, note: `One run is empty: copy the rest [${rest}].`, why: 'No more comparisons needed: the rest is sorted and larger than everything already output.', inv: '' }));
          }
        }
        nx.push(out);
      }
      runs = nx;
      F.push({ runs: clone(runs), act: null, line: 1, vars: { level: lvl }, note: `Level ${lvl} done: ${runs.length} run${runs.length > 1 ? 's' : ''}. This level touched all ${vals.length} values once: Θ(N) work.`, why: `There are about log₂N = ${Math.ceil(Math.log2(vals.length))} levels, so the total is Θ(N log N).`, inv: '' });
      lvl++;
    }
    F[F.length - 1].done = true;
    F[F.length - 1].note += ` Total comparisons: ${cmp}.`;
    return F;
  };

  // =====================================================================
  // HEAPS
  // =====================================================================
  A.heapInsCode = ['H[N] := v;  i := N;  N := N + 1.', 'while i > 0 and H[i] beats its parent H[(i − 1) div 2] do', '  Exchange H[i] and H[(i − 1) div 2].', '  i := (i − 1) div 2.'];
  A.heapDelCode = ['top := H[0].  H[0] := H[N − 1].  N := N − 1.  i := 0.', 'while i has a child do', '  c := the better child of i (larger for a max-heap)', '  if H[c] does not beat H[i] then stop', '  Exchange H[i] and H[c];  i := c.', 'return top.'];
  A.heapInsertFrames = (vals, kind = 'max') => {
    const beats = kind === 'max' ? (a, b) => a > b : (a, b) => a < b, word = kind === 'max' ? '>' : '<';
    const H = [], F = [];
    F.push({ arr: [], hl: [], line: null, vars: {}, note: `Empty ${kind}-heap.`, why: `Rule: every parent ${kind === 'max' ? '≥' : '≤'} its children, and the tree fills level by level from the left.`, inv: '' });
    for (const v of vals) {
      H.push(v);
      let i = H.length - 1;
      F.push({ arr: H.slice(), hl: [i], line: 0, vars: { v, i }, note: `Add ${v} at the next free spot: index ${i}.`, why: 'That keeps the tree complete. It may break the heap rule with its parent, so it swims up.', inv: '' });
      while (i > 0) {
        const p = (i - 1) >> 1, a = H[i], b = H[p], sw = beats(a, b);
        if (sw) [H[i], H[p]] = [H[p], H[i]];
        F.push({ arr: H.slice(), hl: [p, i], arrow: sw ? [i, p] : null, line: sw ? 2 : 1, vars: { v, i: sw ? p : i, parent: p }, ask: { q: `${a} is at index ${i}; its parent is index (${i}−1) div 2 = ${p}, value ${b}. Swap?`, ...YN(sw) }, note: sw ? `${a} ${word} ${b}: swap, ${a} moves up to index ${p}.` : `${a} ${word} ${b} is false: stop.`, why: sw ? 'Child beats parent, breaking the rule; swapping fixes this pair, and the new parent also beats its other child.' : 'Parent already beats it, so the whole heap is valid again.', inv: '' });
        if (!sw) break;
        i = p;
      }
    }
    F.push({ arr: H.slice(), hl: [], line: null, vars: {}, done: true, note: `Done. Array: [${H.join(', ')}]`, why: `Each add swims at most log₂N levels: O(log N). The ${kind} sits at index 0.`, inv: '' });
    return F;
  };
  A.heapBuild = (vals, kind = 'max') => A.heapInsertFrames(vals, kind).at(-1).arr;
  A.heapDelFrames = (arr, kind = 'max') => {
    const beats = kind === 'max' ? (a, b) => a > b : (a, b) => a < b;
    const H = arr.slice(), F = [];
    if (!H.length) return [{ arr: [], hl: [], vars: {}, note: 'Empty heap.', why: '', inv: '', done: true }];
    F.push({ arr: H.slice(), hl: [0], line: null, vars: {}, note: `Remove the ${kind} (${H[0]}), the root.`, why: 'We cannot leave a hole at the root, and the tree must stay complete.', inv: '' });
    const top = H[0];
    H[0] = H[H.length - 1]; H.pop();
    F.push({ arr: H.slice(), hl: [0], line: 0, vars: { top, i: 0 }, note: `Move the last value (${H[0]}) into the root and shrink the heap.`, why: 'That keeps the shape complete. The new root is probably too small, so it sinks.', inv: '' });
    let i = 0;
    while (H.length) {
      const l = 2 * i + 1, r = l + 1;
      if (l >= H.length) { F.push({ arr: H.slice(), hl: [i], line: 1, vars: { top, i }, note: `${H[i]} has no children: stop.`, why: 'Reached the bottom.', inv: '' }); break; }
      let c = l;
      if (r < H.length && beats(H[r], H[l])) c = r;
      const cur = H[i], lv = H[l], rv = r < H.length ? H[r] : undefined, cv = H[c];
      const sw = beats(cv, cur);
      if (sw) [H[i], H[c]] = [H[c], H[i]];
      const opts = rv !== undefined ? [`swap with ${lv}`, `swap with ${rv}`, 'stop'] : [`swap with ${lv}`, 'stop'];
      F.push({ arr: H.slice(), hl: [i, c], arrow: sw ? [c, i] : null, line: sw ? 4 : 3, vars: { top, i: sw ? c : i, c }, ask: { q: `${cur} at index ${i} has children ${rv !== undefined ? `${lv} and ${rv}` : lv}. What happens?`, opts, a: sw ? `swap with ${cv}` : 'stop' }, note: sw ? `The ${kind === 'max' ? 'larger' : 'smaller'} child is ${cv}, and it beats ${cur}: swap.` : `The ${kind === 'max' ? 'larger' : 'smaller'} child ${cv} does not beat ${cur}: stop.`, why: sw ? `Swap with the ${kind === 'max' ? 'LARGER' : 'SMALLER'} child so the new parent also beats the other child.` : 'The heap rule holds everywhere again.', inv: '' });
      if (!sw) break;
      i = c;
    }
    F.push({ arr: H.slice(), hl: [], line: 5, vars: { top }, done: true, note: `Returned ${top}. Heap: [${H.join(', ')}]`, why: 'At most one swap per level: O(log N).', inv: '' });
    return F;
  };

  // =====================================================================
  // BST
  // =====================================================================
  A.bstCode = ['n := root  (if the tree is empty, v becomes the root)', 'loop:', '  if v < n.value: go to n.left (if empty, put v there)', '  else: go to n.right (if empty, put v there)'];
  A.bstFrames = (vals) => {
    let root = null;
    const F = [{ tree: null, hl: [], line: null, vars: {}, note: 'Empty tree.', why: 'BST rule: everything in a node’s left subtree is smaller, everything in its right subtree is bigger.', inv: '' }];
    for (const v of vals) {
      if (!root) { root = { v, l: null, r: null }; F.push({ tree: clone(root), hl: [v], line: 0, vars: { v }, note: `${v} becomes the root.`, why: 'The tree was empty.', inv: '' }); continue; }
      let n = root;
      for (;;) {
        const left = v < n.v, nv = n.v, nxt = left ? n.l : n.r;
        const ask = { q: `Insert ${v}. At node ${nv}: left or right?`, opts: ['Left', 'Right'], a: left ? 'Left' : 'Right' };
        if (!nxt) {
          if (left) n.l = { v, l: null, r: null }; else n.r = { v, l: null, r: null };
          F.push({ tree: clone(root), hl: [v], line: left ? 2 : 3, vars: { v, n: nv }, ask, note: `${v} ${left ? '<' : '>'} ${nv} → ${left ? 'left' : 'right'}, which is empty: put ${v} there.`, why: 'New values always become leaves.', inv: '' });
          break;
        }
        F.push({ tree: clone(root), hl: [nv], line: left ? 2 : 3, vars: { v, n: nv }, ask, note: `${v} ${left ? '<' : '>'} ${nv} → go ${left ? 'left' : 'right'} to ${nxt.v}.`, why: `${v} must end up in ${nv}'s ${left ? 'left' : 'right'} subtree to keep the BST rule.`, inv: '' });
        n = nxt;
      }
    }
    if (root) { F[F.length - 1].done = true; F[F.length - 1].note += ` Height ${A.treeHeight(root)} for ${vals.length} values.`; }
    return F;
  };
  A.bstBuild = (vals) => A.bstFrames(vals).at(-1).tree;

  // =====================================================================
  // LEFT-LEANING RED-BLACK TREE: every fix is its own step
  // =====================================================================
  A.llrbCode = ['insert v as in a BST; the new node is RED', 'walk back up; at each node h:', '  if h.right is red and h.left is black: rotate h left', '  if h.left is red and h.left.left is red: rotate h right', '  if h.left and h.right are both red: flip colours', 'make the root black'];
  A.llrbFrames = (vals) => {
    const F = [{ tree: null, hl: [], line: null, vars: {}, note: 'Empty tree.', why: 'Rules: red links lean left; no node touches two red links; every root-to-empty path has the same number of black nodes; the root is black.', inv: '' }];
    let root = null;
    const isRed = (n) => !!(n && n.red);
    const snap = (o) => F.push({ tree: clone(root), ...o });
    const FIXES = ['rotate left', 'rotate right', 'colour flip'];
    for (const v of vals) {
      const ins = (h, set) => {
        if (!h) { const n = { v, l: null, r: null, red: true }; set(n); snap({ hl: [v], line: 0, vars: { v }, note: `Insert ${v} as a red leaf (like a BST insert).`, why: 'A red node is "glued to its parent" (a 3-node in the 2-3 tree). Adding a red node never changes the black count on any path.', inv: '' }); return n; }
        if (v < h.v) h.l = ins(h.l, (n) => (h.l = n)); else if (v > h.v) h.r = ins(h.r, (n) => (h.r = n)); else return h;
        const ask = (a) => ({ q: `Back at node ${h.v}: which fix applies?`, opts: FIXES, a });
        if (isRed(h.r) && !isRed(h.l)) {
          const x = h.r, hv = h.v; h.r = x.l; x.l = h; x.red = h.red; h.red = true; h = x; set(h);
          snap({ hl: [hv, x.v], line: 2, vars: { h: hv }, ask: ask('rotate left'), note: `At ${hv}: right child ${x.v} is red, left is black → rotate left. ${x.v} moves up; ${hv} becomes its red left child.`, why: 'Red links must lean left. A rotation keeps the BST order and every black count.', inv: '' });
        }
        if (isRed(h.l) && isRed(h.l.l)) {
          const x = h.l, hv = h.v; h.l = x.r; x.r = h; x.red = h.red; h.red = true; h = x; set(h);
          snap({ hl: [hv, x.v], line: 3, vars: { h: hv }, ask: ask('rotate right'), note: `At ${hv}: two reds in a row on the left (${x.v}, then ${x.l.v}) → rotate right. ${x.v} moves up.`, why: 'This turns a left-left red chain into a node with two red children (a temporary 4-node), which the colour flip then splits.', inv: '' });
        }
        if (isRed(h.l) && isRed(h.r)) {
          h.red = true; h.l.red = false; h.r.red = false;
          snap({ hl: [h.v, h.l.v, h.r.v], line: 4, vars: { h: h.v }, ask: ask('colour flip'), note: `At ${h.v}: both children red → colour flip. ${h.l.v} and ${h.r.v} turn black, ${h.v} turns red.`, why: `In 2-3 tree terms: a 4-node splits and pushes its middle key (${h.v}) up into its parent.`, inv: '' });
        }
        return h;
      };
      root = ins(root, (n) => (root = n));
      if (root.red) { root.red = false; snap({ hl: [root.v], line: 5, vars: {}, note: `Make the root (${root.v}) black.`, why: 'Turning the root black adds one black node to EVERY path equally, so balance is kept.', inv: '' }); }
      else snap({ hl: [v], line: 5, vars: {}, note: `Insert of ${v} done. All rules hold.`, why: 'Check: reds lean left, no red has a red child, equal black counts.', inv: '' });
    }
    F[F.length - 1].done = true;
    F[F.length - 1].note += ` Text form: ${A.treeText(root)}`;
    return F;
  };
  A.llrbBuild = (vals) => A.llrbFrames(vals).at(-1).tree;

  // =====================================================================
  // HASHING
  // =====================================================================
  A.hashCode = (a, b, M, mode) => mode === 'chain'
    ? [`s := (${a}·x + ${b}) mod ${M}`, 'append x to the list in slot s']
    : [`s := (${a}·x + ${b}) mod ${M}`, 'while slot s is taken do', `  s := (s + 1) mod ${M}`, 'put x in slot s'];
  A.hashFrames = (vals, a, b, M, mode) => {
    const h = (x) => (((a * x + b) % M) + M) % M;
    const F = [];
    const T = mode === 'chain' ? Array.from({ length: M }, () => []) : Array(M).fill(null);
    const count = () => T.reduce((s, c) => s + (Array.isArray(c) ? c.length : c === null ? 0 : 1), 0);
    F.push({ table: clone(T), hl: -1, line: null, vars: { M }, note: `Empty table with M = ${M} slots. h(x) = (${a}·x + ${b}) mod ${M}.`, why: mode === 'chain' ? 'Separate chaining: each slot holds a list, so collisions just make that list longer.' : 'Linear probing: one value per slot; on a collision, walk forward to the next free slot.', inv: '' });
    const opt3 = (s) => [...new Set([s, (s + 1) % M, (s + M - 1) % M])].sort((x, y) => x - y).map(String);
    for (const v of vals) {
      const s = h(v);
      F.push({ table: clone(T), hl: s, line: 0, vars: { x: v, s }, ask: { q: `h(${v}) = (${a}·${v} + ${b}) mod ${M} = ?`, opts: opt3(s), a: String(s) }, note: `h(${v}) = (${a}·${v} + ${b}) mod ${M} = ${a * v + b} mod ${M} = ${s}.`, why: '"mod M" is the remainder after dividing by M, so it is always a slot number from 0 to M−1.', inv: '' });
      if (mode === 'chain') {
        const coll = T[s].slice();
        T[s].push(v);
        F.push({ table: clone(T), hl: s, line: 1, vars: { x: v, s }, note: `Append ${v} to slot ${s}'s list${coll.length ? ` (collides with ${coll.join(', ')})` : ''}.`, why: coll.length ? 'Collisions are fine with chaining; searching just scans this one list.' : 'Empty list: no collision.', inv: `Load factor α = N/M = ${count()}/${M} = ${(count() / M).toFixed(2)}.` });
      } else {
        let i = s, n = 0;
        while (T[i] !== null && n < M) {
          F.push({ table: clone(T), hl: i, probe: i, line: 2, vars: { x: v, s: i }, note: `Slot ${i} is taken by ${T[i]} → try slot ${(i + 1) % M}.`, why: i === M - 1 ? 'Past the end we wrap around to slot 0 (that is what the mod does).' : 'Linear probing: try the next slot.', inv: '' });
          i = (i + 1) % M; n++;
        }
        if (n === M) { F.push({ table: clone(T), hl: -1, line: 1, vars: { x: v }, note: `The table is full: ${v} cannot be inserted.`, why: 'Linear probing needs load factor α < 1.', inv: '' }); continue; }
        T[i] = v;
        F.push({ table: clone(T), hl: i, line: 3, vars: { x: v, s: i }, ask: n ? { q: `Where does ${v} end up?`, opts: opt3(i), a: String(i) } : null, note: `Slot ${i} is free: put ${v} there${n ? ` (after ${n} probe${n > 1 ? 's' : ''})` : ''}.`, why: n ? 'Runs of full slots make later values probe further: that is clustering, and why probing slows down as α grows.' : 'No collision.', inv: `Load factor α = N/M = ${count()}/${M} = ${(count() / M).toFixed(2)}.` });
      }
    }
    if (F.length) F[F.length - 1].done = true;
    return F;
  };

  // =====================================================================
  // BINARY SEARCH / GALLOPING
  // =====================================================================
  A.lbCode = ['while begin ≠ end do', '  mid := (begin + end) div 2.', '  if L[mid] < v then begin := mid + 1.', '  else end := mid.', 'return begin.'];
  A.galCode = ['if L[0] = v then return 0.', 'k := 1.', 'while k < |L| and L[k] < v do k := 2·k.', 'return LowerBound(L, v, k div 2 + 1, min(k + 1, |L|)).'];
  A.searchFrames = (L, v, mode) => {
    const F = [];
    const lb = (b, e) => {
      let n = 0;
      while (b !== e) {
        const m = (b + e) >> 1, lt = L[m] < v; n++;
        F.push({ L, b, e, m, mode: 'lb', line: lt ? 2 : 3, vars: { begin: b, end: e, mid: m }, ask: { q: `begin = ${b}, end = ${e}, so mid = ${m} and L[mid] = ${L[m]}. Is ${L[m]} < ${v}?`, ...YN(lt) }, note: `mid = (${b} + ${e}) div 2 = ${m}. L[${m}] = ${L[m]} ${lt ? '<' : '≥'} ${v} → ${lt ? `begin := ${m + 1}` : `end := ${m}`}.`, why: lt ? `Everything up to ${m} is < ${v} (the list is sorted), so the answer is to the right.` : `L[${m}] ≥ ${v}, so ${m} could be the answer; everything after it is also ≥ ${v}.`, inv: `Everything before begin is < ${v}; everything from end on is ≥ ${v}.` });
        if (lt) b = m + 1; else e = m;
      }
      return [b, n];
    };
    if (mode === 'lb') {
      F.push({ L, b: 0, e: L.length, mode: 'lb', line: null, vars: { begin: 0, end: L.length }, note: `Find the first position p with ${v} ≤ L[p], searching [0, ${L.length}).`, why: 'Blue cells are still possible answers. Each step throws away half of them.', inv: '' });
      const [r, n] = lb(0, L.length);
      F.push({ L, b: r, e: r, m: r, mode: 'lb', line: 4, vars: { begin: r, end: r }, done: true, note: `begin = end = ${r}. ${r < L.length && L[r] === v ? `L[${r}] = ${v}: found (the first copy).` : `${v} is not present; it would go at position ${r}.`}`, why: `${n} probes for ${L.length} values; log₂(${L.length}) ≈ ${Math.log2(L.length || 1).toFixed(1)}.`, inv: '' });
    } else {
      if (L[0] >= v) { F.push({ L, b: 0, e: 1, m: 0, mode: 'gal', line: 0, vars: {}, done: true, note: `L[0] = ${L[0]} ≥ ${v}: answer 0.`, why: '', inv: '' }); return F; }
      let k = 1, g = 0;
      F.push({ L, b: 1, e: L.length, m: 0, mode: 'gal', line: 0, vars: { k: 1 }, note: `L[0] = ${L[0]} < ${v}. Now gallop: probe positions 1, 2, 4, 8, …`, why: 'Doubling finds a range containing the answer p in about log₂(p) steps, no matter how long the list is.', inv: '' });
      while (k < L.length && L[k] < v) {
        F.push({ L, b: k + 1, e: L.length, m: k, mode: 'gal', line: 2, vars: { k }, ask: { q: `L[${k}] = ${L[k]}. Is it < ${v}? (keep doubling?)`, ...YN(true) }, note: `L[${k}] = ${L[k]} < ${v} → k := ${2 * k}.`, why: `So the answer is after position ${k}.`, inv: `p > ${k}.` });
        k *= 2; g++;
      }
      const hi = Math.min(k + 1, L.length);
      F.push({ L, b: (k >> 1) + 1, e: hi, m: k < L.length ? k : undefined, mode: 'gal', line: 3, vars: { k }, ask: k < L.length ? { q: `L[${k}] = ${L[k]}. Is it < ${v}? (keep doubling?)`, ...YN(false) } : null, note: k < L.length ? `L[${k}] = ${L[k]} ≥ ${v}: stop. The answer is in [${(k >> 1) + 1}, ${hi}).` : `k = ${k} passed the end: the answer is in [${(k >> 1) + 1}, ${hi}).`, why: 'That range has at most k/2 values, fewer than p, so binary searching it costs O(log p).', inv: '' });
      const [r, n] = lb((k >> 1) + 1, hi);
      F.push({ L, b: r, e: r, m: r, mode: 'gal', line: 3, vars: { p: r }, done: true, note: `Answer p = ${r}.`, why: `${g + 1} gallop probes + ${n} binary-search probes: both about log₂(p) = ${Math.log2(r || 1).toFixed(1)}, independent of the list length ${L.length}.`, inv: '' });
    }
    return F;
  };

  // =====================================================================
  // DYNAMIC ARRAY
  // =====================================================================
  A.dynCode = ['if size < capacity: write the value (cost 1)', 'else: allocate 2 × capacity, copy every value over (cost = size), then write'];
  A.dynFrames = (N) => {
    const F = [];
    let cap = 1, buf = [], tot = 0;
    F.push({ buf: [], cap, copied: [], line: null, vars: { size: 0, capacity: 1, 'total cost': 0 }, note: 'Empty dynamic array with capacity 1.', why: 'Capacity = space reserved. Size = values actually stored.', inv: '' });
    for (let i = 1; i <= N; i++) {
      const full = buf.length === cap, oldCap = cap;
      let cost = 1, copied = [];
      if (full) { copied = range(0, buf.length); cost += buf.length; cap *= 2; }
      buf.push(i); tot += cost;
      F.push({ buf: buf.slice(), cap, copied, newi: buf.length - 1, line: full ? 1 : 0, vars: { size: buf.length, capacity: cap, 'this push': cost, 'total cost': tot, average: (tot / i).toFixed(2) }, ask: { q: `Push #${i}: size ${i - 1}, capacity ${oldCap}. Does it resize?`, ...YN(full) }, note: full ? `Full! Allocate capacity ${cap}, copy the ${i - 1} values (orange), then write: cost ${cost}.` : 'Room available: just write. Cost 1.', why: full ? `Expensive, but the next ${cap - i} pushes are cheap: each doubling buys as much free space as it copied.` : `Average cost so far ${(tot / i).toFixed(2)}: it always stays below 3, so push is amortized Θ(1).`, inv: '' });
    }
    F[F.length - 1].done = true;
    return F;
  };

  // =====================================================================
  // GRAPHS
  // =====================================================================
  const adjOf = (g) => {
    const m = {};
    Object.keys(g.nodes).forEach((n) => (m[n] = []));
    for (const [u, v, w] of g.edges) { m[u].push([v, w || 1]); if (!g.directed) m[v].push([u, w || 1]); }
    Object.values(m).forEach((l) => l.sort((a, b) => (a[0] < b[0] ? -1 : 1)));
    return m;
  };
  const ek = (u, v) => (u < v ? u + '-' + v : v + '-' + u);
  A.ek = ek;
  A.graphCode = {
    bfs: ['mark s; enqueue s', 'while the queue is not empty do', '  n := dequeue', '  for each neighbour m of n do', '    if m is unmarked: mark m, path[m] := n, dist[m] := dist[n] + 1, enqueue m'],
    dfs: ['DFS(n): mark n', '  for each neighbour m of n do', '    if m is unmarked: path[m] := n, DFS(m)', '  n is finished'],
    topo: ['DFS(n): mark n', '  for each neighbour m of n do', '    if m is unmarked: path[m] := n, DFS(m)', '  n is finished (record it)'],
    dijkstra: ['dist[s] := 0, all others ∞; all nodes in a min-priority queue', 'while the PQ is not empty do', '  u := remove the node with the smallest dist', '  for each edge (u, v) with weight w do', '    if dist[u] + w < dist[v]: dist[v] := dist[u] + w, path[v] := u'],
    prim: ['tree := {s}', 'while some node is outside the tree do', '  e := cheapest edge with one end in the tree and one outside', '  add e and its outside end to the tree'],
    kruskal: ['sort all edges by weight', 'for each edge (u, v) in that order do', '  if u and v are in different components:', '    take the edge; merge the components', '  else skip it (it would make a cycle)'],
    color: ['for each node s with no team: put s on team 1, enqueue s', '  n := dequeue', '  for each neighbour m of n do', '    if m has no team: give m the other team, enqueue m', '    else if m has n’s team: CONFLICT, no valid split'],
  };
  const G = (st, o) => ({ ns: clone(st.ns), es: clone(st.es), lab: clone(st.lab), ...o });
  A.bfsFrames = (g, s) => {
    const m = adjOf(g), F = [], st = { ns: {}, es: {}, lab: {} }, Q = [s], d = { [s]: 0 };
    Object.keys(g.nodes).forEach((n) => (st.ns[n] = ''));
    st.ns[s] = 'frontier'; st.lab[s] = 'd=0';
    F.push(G(st, { ds: { name: 'Queue (front on the left)', items: Q.slice() }, line: 0, vars: { s }, note: `Mark ${s} (distance 0) and put it in the queue.`, why: 'BFS explores in rings: all nodes 1 edge away, then 2, then 3…', inv: '' }));
    while (Q.length) {
      const opts = Q.slice(0, 3);
      const n = Q.shift();
      st.ns[n] = 'current';
      F.push(G(st, { ds: { name: 'Queue (front on the left)', items: Q.slice() }, line: 2, vars: { n }, ask: opts.length > 1 ? { q: `Queue is [${opts.join(', ')}${opts.length < 3 ? '' : ', …'}]. Which node is dequeued next?`, opts: opts.slice().sort(), a: n } : null, note: `Dequeue ${n} (oldest in the queue). Look at its neighbours.`, why: 'First in, first out: nodes leave in order of distance.', inv: '' }));
      for (const [x] of m[n]) {
        if (d[x] === undefined) {
          d[x] = d[n] + 1; st.ns[x] = 'frontier'; st.es[ek(n, x)] = 'tree'; st.lab[x] = 'd=' + d[x]; Q.push(x);
          F.push(G(st, { cur: ek(n, x), ds: { name: 'Queue (front on the left)', items: Q.slice() }, line: 4, vars: { n, m: x }, note: `${x} is unmarked: mark it, path[${x}] = ${n}, distance ${d[x]}, enqueue.`, why: `The first time BFS reaches ${x} is along a shortest path.`, inv: '' }));
        } else {
          if (!st.es[ek(n, x)]) st.es[ek(n, x)] = 'seen';
          F.push(G(st, { cur: ek(n, x), ds: { name: 'Queue (front on the left)', items: Q.slice() }, line: 3, vars: { n, m: x }, note: `${x} is already marked: skip.`, why: 'It was already reached by a path at least as short.', inv: '' }));
        }
      }
      st.ns[n] = 'done';
    }
    F.push(G(st, { ds: { name: 'Queue', items: [] }, line: 1, vars: {}, done: true, note: 'Queue empty: done.', why: `Red edges form the BFS tree: follow path[] back from any node to ${s} for a shortest (fewest-edge) path.`, inv: '' }));
    return F;
  };
  A.dfsFrames = (g, s) => {
    const m = adjOf(g), F = [], st = { ns: {}, es: {}, lab: {} };
    Object.keys(g.nodes).forEach((n) => (st.ns[n] = ''));
    let t = 0; const stack = [], post = [];
    const go = (n, from) => {
      st.ns[n] = 'current'; st.lab[n] = 'in ' + ++t; stack.push(n);
      if (from) st.es[ek(from, n)] = 'tree';
      F.push(G(st, { ds: { name: 'Call stack (bottom → top)', items: stack.slice() }, line: from ? 2 : 0, vars: { n }, note: `Visit ${n}${from ? ` (from ${from})` : ''}: mark it.`, why: 'DFS goes as deep as it can before backing up.', inv: '' }));
      for (const [x] of m[n]) {
        if (!st.ns[x]) { st.ns[n] = 'frontier'; go(x, n); st.ns[n] = 'current'; }
        else if (!st.es[ek(n, x)]) {
          const back = g.directed && (st.ns[x] === 'frontier' || st.ns[x] === 'current');
          st.es[ek(n, x)] = back ? 'back' : 'seen';
          F.push(G(st, { cur: ek(n, x), ds: { name: 'Call stack (bottom → top)', items: stack.slice() }, line: 1, vars: { n, m: x }, note: back ? `Edge ${n}→${x} leads to ${x}, which is still on the call stack: a back edge, so there is a CYCLE.` : `${x} is already marked: skip.`, why: back ? 'With a cycle, no topological order exists.' : 'Each node is visited once.', inv: '' }));
        }
      }
      st.ns[n] = 'done'; st.lab[n] += ', out ' + ++t; stack.pop(); post.push(n);
      F.push(G(st, { ds: { name: 'Call stack (bottom → top)', items: stack.slice() }, line: 3, vars: { n }, note: `${n} is finished: all its neighbours are explored.${g.directed ? ` Finish order: ${post.join(', ')}.` : ''}`, why: g.directed ? `Everything reachable from ${n} finished before ${n}, so reversing the finish order puts ${n} before everything it points to.` : 'Back up to the node that called us.', inv: '' }));
    };
    go(s, null);
    for (const n of Object.keys(g.nodes)) if (!st.ns[n]) go(n, null);
    F.push(G(st, { ds: { name: g.directed ? 'Topological order (reverse finish order)' : 'Done', items: g.directed ? post.slice().reverse() : [] }, line: null, vars: {}, done: true, note: g.directed ? `Reverse finish order: ${post.slice().reverse().join(', ')}.` : 'Done.', why: g.directed ? 'That is a valid topological order if no back edge was found.' : 'The red edges form a spanning tree of each connected piece.', inv: '' }));
    return F;
  };
  A.dijkstraFrames = (g, s) => {
    const m = adjOf(g), F = [], st = { ns: {}, es: {}, lab: {} }, dist = {}, path = {};
    const N = Object.keys(g.nodes);
    N.forEach((n) => { st.ns[n] = ''; dist[n] = Infinity; st.lab[n] = '∞'; });
    dist[s] = 0; st.lab[s] = '0';
    const fin = new Set();
    const pq = () => N.filter((n) => !fin.has(n) && dist[n] < Infinity).sort((a, b) => dist[a] - dist[b] || (a < b ? -1 : 1));
    const box = () => ({ name: 'Priority queue (smallest dist first)', items: pq().map((n) => n + ':' + dist[n]) });
    const tbl = () => N.map((n) => [n, dist[n] === Infinity ? '∞' : dist[n], path[n] || '', fin.has(n)]);
    F.push(G(st, { ds: box(), table: tbl(), line: 0, vars: { s }, note: `dist[${s}] = 0; every other node ∞ (not reached yet).`, why: 'dist[] holds the best distance found so far. path[] remembers where it came from.', inv: '' }));
    for (;;) {
      const q = pq();
      if (!q.length) break;
      const u = q[0];
      fin.add(u); st.ns[u] = 'current';
      F.push(G(st, { ds: box(), table: tbl(), line: 2, vars: { u }, ask: q.length > 1 ? { q: `Priority queue: ${q.map((n) => n + ':' + dist[n]).join(', ')}. Which node is removed next?`, opts: q.slice(0, 3).sort(), a: u } : null, note: `Remove ${u} (dist ${dist[u]}, the smallest). Its distance is now FINAL.`, why: `Any other route to ${u} must leave the finished nodes through a node that is already at least ${dist[u]} away, and weights are ≥ 0, so nothing can beat ${dist[u]}.`, inv: '' }));
      for (const [x, w] of m[u]) {
        if (fin.has(x)) continue;
        const nd = dist[u] + w, old = dist[x], better = nd < old;
        if (better) { if (path[x]) st.es[ek(path[x], x)] = 'seen'; dist[x] = nd; path[x] = u; st.lab[x] = String(nd); st.es[ek(u, x)] = 'tree'; st.ns[x] = 'frontier'; }
        else if (!st.es[ek(u, x)]) st.es[ek(u, x)] = 'seen';
        F.push(G(st, { cur: ek(u, x), ds: box(), table: tbl(), line: 4, vars: { u, v: x, w }, ask: { q: `Relax ${u}→${x}: dist[${u}] + ${w} = ${nd}; current dist[${x}] = ${old === Infinity ? '∞' : old}. Update?`, ...YN(better) }, note: better ? `${dist[u]} + ${w} = ${nd} < ${old === Infinity ? '∞' : old}: update dist[${x}] = ${nd}, path[${x}] = ${u}.` : `${dist[u]} + ${w} = ${nd} ≥ ${old}: no improvement.`, why: better ? `Found a shorter route to ${x} through ${u}.` : 'The old route is at least as good.', inv: '' }));
      }
      st.ns[u] = 'done';
    }
    F.push(G(st, { ds: box(), table: tbl(), line: 1, vars: {}, done: true, note: 'PQ empty: all distances are final.', why: `Red edges = the shortest-path tree. Follow path[] back to ${s} to read any route.`, inv: '' }));
    return F;
  };
  A.primFrames = (g, s) => {
    const m = adjOf(g), F = [], st = { ns: {}, es: {}, lab: {} }, inT = new Set([s]);
    Object.keys(g.nodes).forEach((n) => (st.ns[n] = ''));
    st.ns[s] = 'done';
    let total = 0;
    F.push(G(st, { ds: { name: 'Tree weight', items: ['0'] }, line: 0, vars: { s }, note: `Start the tree at ${s}.`, why: 'Prim grows ONE tree, always adding the cheapest edge that reaches a new node.', inv: '' }));
    for (;;) {
      const c = [];
      for (const u of inT) for (const [x, w] of m[u]) if (!inT.has(x)) c.push([u, x, w]);
      if (!c.length) break;
      c.sort((a, b) => a[2] - b[2] || (ek(a[0], a[1]) < ek(b[0], b[1]) ? -1 : 1));
      const [u, x, w] = c[0];
      const names = [...new Set(c.map((e) => `${e[0]}–${e[1]} (${e[2]})`))];
      inT.add(x); st.ns[x] = 'done'; st.es[ek(u, x)] = 'tree'; total += w;
      F.push(G(st, { cur: ek(u, x), ds: { name: 'Edges that were leaving the tree', items: names.slice(0, 6) }, line: 2, vars: { edge: `${u}–${x}`, w, total }, ask: names.length > 1 ? { q: 'Which edge does Prim add next?', opts: names.slice(0, 3), a: names[0] } : null, note: `Cheapest edge leaving the tree: ${u}–${x} (${w}). Add ${x}.`, why: 'Cut property: the cheapest edge crossing from the tree to the rest is always safe to take.', inv: `Tree weight ${total}.` }));
    }
    F.push(G(st, { ds: { name: 'Tree weight', items: [String(total)] }, line: 1, vars: {}, done: true, note: `MST done: ${Object.keys(g.nodes).length - 1} edges, total weight ${total}.`, why: 'A spanning tree on N nodes always has N − 1 edges.', inv: '' }));
    return F;
  };
  A.kruskalFrames = (g) => {
    const F = [], st = { ns: {}, es: {}, lab: {} }, par = {};
    Object.keys(g.nodes).forEach((n) => { st.ns[n] = ''; par[n] = n; });
    const find = (x) => (par[x] === x ? x : (par[x] = find(par[x])));
    const comps = () => { const c = {}; Object.keys(g.nodes).forEach((n) => (c[find(n)] = (c[find(n)] || '') + n)); return Object.values(c).map((x) => '{' + x.split('').join(',') + '}'); };
    const E = g.edges.slice().sort((a, b) => a[2] - b[2] || (ek(a[0], a[1]) < ek(b[0], b[1]) ? -1 : 1));
    let total = 0;
    F.push(G(st, { ds: { name: 'Components', items: comps() }, line: 0, vars: {}, note: 'Sort the edges by weight: ' + E.map((e) => `${e[0]}${e[1]}:${e[2]}`).join(' ') + '.', why: 'Kruskal looks at edges cheapest first, anywhere in the graph (not one growing tree).', inv: '' }));
    for (const [u, v, w] of E) {
      const a = find(u), b = find(v), take = a !== b;
      if (take) { par[a] = b; st.es[ek(u, v)] = 'tree'; st.ns[u] = st.ns[v] = 'done'; total += w; } else st.es[ek(u, v)] = 'back';
      F.push(G(st, { cur: ek(u, v), ds: { name: 'Components', items: comps() }, line: take ? 3 : 4, vars: { edge: `${u}–${v}`, w, total }, ask: { q: `Next edge: ${u}–${v} (weight ${w}). Take it or skip it?`, opts: ['Take', 'Skip'], a: take ? 'Take' : 'Skip' }, note: take ? `${u} and ${v} are in different components: take ${u}–${v}, merging them.` : `${u} and ${v} are already connected: skip (it would close a cycle).`, why: take ? 'The cheapest edge joining two separate pieces is safe (cut property).' : 'A tree has no cycles.', inv: `Total so far ${total}.` }));
    }
    F[F.length - 1].done = true;
    F[F.length - 1].note += ` Done: MST weight ${total}.`;
    return F;
  };
  A.twoColorFrames = (g) => {
    const m = adjOf(g), F = [], st = { ns: {}, es: {}, lab: {} }, col = {};
    Object.keys(g.nodes).forEach((n) => (st.ns[n] = ''));
    let ok = true;
    for (const s of Object.keys(g.nodes)) {
      if (col[s] !== undefined) continue;
      col[s] = 0; st.ns[s] = 'teamA'; st.lab[s] = 'team 1';
      const Q = [s];
      F.push(G(st, { ds: { name: 'Queue', items: Q.slice() }, line: 0, vars: { s }, note: `${s} has no team yet: put it on team 1.`, why: 'Any choice works for the first node of a piece; then everything else in that piece is forced.', inv: '' }));
      while (Q.length && ok) {
        const n = Q.shift();
        for (const [x] of m[n]) {
          if (col[x] === undefined) {
            col[x] = 1 - col[n]; st.ns[x] = col[x] ? 'teamB' : 'teamA'; st.lab[x] = col[x] ? 'team 2' : 'team 1'; st.es[ek(n, x)] = 'tree'; Q.push(x);
            F.push(G(st, { cur: ek(n, x), ds: { name: 'Queue', items: Q.slice() }, line: 3, vars: { n, m: x }, ask: { q: `${n} is on ${col[n] ? 'team 2' : 'team 1'}. Which team must ${x} join?`, opts: ['team 1', 'team 2'], a: col[x] ? 'team 2' : 'team 1' }, note: `${x} is connected to ${n} → forced onto ${st.lab[x]}.`, why: 'An edge means "cannot be on the same team".', inv: '' }));
          } else if (col[x] === col[n]) {
            st.es[ek(n, x)] = 'back'; ok = false;
            F.push(G(st, { cur: ek(n, x), ds: { name: 'Queue', items: Q.slice() }, line: 4, vars: { n, m: x }, note: `CONFLICT: ${n} and ${x} are connected but both forced onto ${st.lab[n]}.`, why: 'This happens exactly when there is a cycle of odd length. No valid split exists.', inv: '' }));
            break;
          }
        }
      }
      if (!ok) break;
    }
    F.push(G(st, { ds: { name: 'Result', items: [ok ? 'two-colourable' : 'impossible'] }, line: null, vars: {}, done: true, note: ok ? 'No conflicts: valid teams found.' : 'Report: no valid split.', why: ok ? 'Every edge joins team 1 and team 2.' : 'One odd cycle is enough to make it impossible.', inv: '' }));
    return F;
  };

  // ---------- Master theorem ----------
  A.master = (a, b, k, j) => {
    const c = Math.log(a) / Math.log(b), eps = 1e-9;
    const fmtE = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(4));
    const nC = c < eps ? '1' : Math.abs(c - 1) < eps ? 'n' : 'n^{' + fmtE(c) + '}';
    const fstr = k === 0 && j === 0 ? '1' : (k ? (k === 1 ? 'n' : 'n^{' + fmtE(k) + '}') : '') + (j ? (j === 1 ? '\\log n' : '\\log^{' + j + '} n') : '');
    const out = { crit: c, critS: fmtE(c), f: fstr };
    if (k < c - eps) { out.case = 1; out.ans = '\\Theta(' + nC + ')'; out.why = `f(n) = ${fstr} grows polynomially slower than n^{log_b a} = ${nC} (exponent ${fmtE(k)} < ${fmtE(c)}), so the leaves dominate.`; }
    else if (Math.abs(k - c) < eps) { out.case = 2; out.ans = '\\Theta(' + (c < eps ? '' : nC + ' ') + (j + 1 === 1 ? '\\log n' : '\\log^{' + (j + 1) + '} n') + ')'; out.why = `f(n) matches n^{log_b a} = ${nC} up to log^${j} n, so every level does about the same work: multiply by one more log.`; }
    else { out.case = 3; out.ans = '\\Theta(' + fstr + ')'; out.why = `f(n) grows polynomially faster than ${nC} (exponent ${fmtE(k)} > ${fmtE(c)}), so the root dominates. Regularity: a·f(n/b) = ${(a / Math.pow(b, k)).toFixed(3)}·f(n), and that factor is < 1.`; }
    return out;
  };

  root.Algos = A;
  if (typeof module !== 'undefined') module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
