/* Pure rules + solver. No drawing, no DOM: also loaded by tools/verify.js under node. */
(function (root) {
const W = 12, H = 8, N = W * H, DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
const EMBER = 0, MOSS = 1, HONEY = 2, WHO = ['Ember','Moss','Honey'];
// object -> who clears it, iron tool needed, what it yields
const CLEAR = {
  r:{who:EMBER, stone:1, name:'rock'},        R:{who:EMBER, iron:'p', stone:3, name:'boulder'},
  t:{who:HONEY, log:1, name:'young pine'},    T:{who:HONEY, iron:'a', log:3, name:'tall pine'},
  L:{who:HONEY, log:2, name:'fallen log'},    b:{who:HONEY, log:1, name:'broken rail'},
  o:{who:MOSS, name:'dirt mound'},            1:{who:MOSS, iron:'s', name:'burrow'}, 2:{who:MOSS, iron:'s', name:'burrow'},
};
const COST = { '~':{log:1, to:'B', name:'gap'}, '#':{stone:2, to:'S', name:'ledge'} };
const isHole = o => o === '!' || o === '@';            // opened burrows 1 / 2
function load(def) {
  const t = [], o = [], mon = []; let b = 0, flowers = 0, lanterns = 0; const buried = {};
  def.map.join('').split('').forEach((c, i) => {
    let T = '.', O = '';
    if (',~#CF'.includes(c)) T = c;
    else if ('EMH'.includes(c)) { mon['EMH'.indexOf(c)] = i; if (c === 'M') T = ','; }
    else if (c !== '.') O = c;
    if (c === 'o') { buried[i] = def.buried[b++] || ''; if (buried[i] === '*') flowers++; }
    if (c === '*') flowers++; if (c === 'n') lanterns++;
    t.push(T); o.push(O);
  });
  // things standing in the trail sit on trail, not grass
  o.forEach((x, i) => { if (x && t[i] === '.' && i % W && i % W < W-1 && t[i-1] === ',' && ',C~'.includes(t[i+1])) t[i] = ','; });
  return { t, o, mon, buried, log:0, stone:0, iron:{p:false,a:false,s:false}, got:0, lit:0, flowers, lanterns };
}
const clone = s => ({ ...s, t:s.t.slice(), o:s.o.slice(), mon:s.mon.slice(), iron:{...s.iron} });
function near(i) { const x = i % W, y = (i / W) | 0, r = [];
  for (const [dx,dy] of DIRS) { const a = x+dx, b = y+dy; if (a>=0 && b>=0 && a<W && b<H) r.push(b*W+a); } return r; }
function open(s, i, who) {
  if ('~#F'.includes(s.t[i])) return false;
  const o = s.o[i]; if (isHole(o)) return who === MOSS;
  return !CLEAR[o] && o !== 'n' && o !== 'N';
}
const twin = (s, i) => s.o.findIndex((o, j) => j !== i && o === s.o[i]);
const land = (s, i) => isHole(s.o[i]) ? twin(s, i) : i;        // where a step onto i ends up
function pickup(s, i) {                                         // auto-collect; returns what was found
  const o = s.o[i];
  if ('pas'.includes(o) && o) { s.iron[o] = true; s.o[i] = ''; return o; }
  if (o === 'l') { s.log++; s.o[i] = ''; return o; }
  if (o === '*') { s.got++; s.o[i] = ''; return o; }
  return '';
}
/* Use whatever makes sense on cell i. Returns {ok, kind, ...} or {ok:false, why, need}. Mutates s when ok. */
function act(s, who, i) {
  const o = s.o[i], c = CLEAR[o];
  if (c) {
    if (c.who !== who) return { ok:false, why:'who', need:c.who, iron:c.iron, name:c.name };
    if (c.iron && !s.iron[c.iron]) return { ok:false, why:'iron', need:c.who, iron:c.iron, name:c.name };
    if (o === '1' || o === '2') { const h = o === '1' ? '!' : '@'; s.o = s.o.map(x => x === o ? h : x); return { ok:true, kind:'burrow', o }; }
    s.o[i] = o === 'o' ? s.buried[i] : '';
    s.log += c.log || 0; s.stone += c.stone || 0;
    return { ok:true, kind:'clear', o, log:c.log||0, stone:c.stone||0, found:s.o[i] };
  }
  if (o === 'n') { s.o[i] = 'N'; s.lit++; return { ok:true, kind:'lantern', o }; }
  const b = COST[s.t[i]];
  if (b) {
    if (s.log < (b.log||0) || s.stone < (b.stone||0)) return { ok:false, why:'cost', cost:b, name:b.name };
    s.log -= b.log||0; s.stone -= b.stone||0; const was = s.t[i]; s.t[i] = b.to; return { ok:true, kind:'build', was, cost:b };
  }
  return { ok:false, why:'none' };
}
function flood(s, who, from) {                                  // prev[] map of everywhere `who` can walk
  const prev = new Int16Array(N).fill(-1); prev[from] = from; const q = [from];
  for (let k = 0; k < q.length; k++) for (const n of near(q[k])) {
    if (!open(s, n, who)) continue; const to = land(s, n);
    if (prev[to] < 0) { prev[to] = q[k]; q.push(to); }
  }
  return prev;
}
function path(s, who, from, goals) {                            // shortest walk to any goal cell
  const prev = flood(s, who, from); let best = null;
  for (const g of goals) { if (prev[g] < 0) continue; const p = []; for (let c = g; c !== from; c = prev[c]) p.unshift(c); if (!best || p.length < best.length) best = p; }
  return best;
}
const won = s => s.lit === s.lanterns && s.mon.every(i => s.t[i] === 'C');

/* Solver. Clearing things is never bad and walking is always reversible, so the only real
   decisions are builds. settle() does everything free; then we branch on each affordable build. */
function settle(s) {
  for (let again = true; again;) { again = false; s.reach = s.mon.map((m, w) => flood(s, w, m));
    for (let w = 0; w < 3 && !again; w++) for (let i = 0; i < N; i++) {
      if (s.reach[w][i] < 0) continue;
      if (pickup(s, i)) again = true;
      for (const n of near(i)) if ((CLEAR[s.o[n]] || s.o[n] === 'n') && act(s, w, n).ok) again = true;
    } }
  return s;
}
function finished(s, all) {
  if (s.lit < s.lanterns || (all && s.got < s.flowers)) return false;
  return s.reach.every(r => s.t.some((t, i) => t === 'C' && r[i] >= 0));
}
function solve(start, all, cap = 60000) {
  const first = settle(clone(start)); first.plan = []; const seen = new Set(), q = [first]; let dead = 0;
  for (let k = 0; k < q.length; k++) { const s = q[k];
    if (finished(s, all)) return { ok:true, plan:s.plan, states:k+1, dead };
    if (k > cap) return { ok:null, states:k, dead };
    const cells = new Set();
    for (let w = 0; w < 3; w++) for (let i = 0; i < N; i++) if (s.reach[w][i] >= 0) for (const n of near(i)) {
      const c = COST[s.t[n]]; if (c && !s.o[n] && s.log >= (c.log||0) && s.stone >= (c.stone||0)) cells.add(n); }
    if (!cells.size) dead++;
    for (const n of cells) { const z = clone(s); act(z, 0, n); settle(z);
      const key = z.t.join('') + z.o.join('|') + z.log + '/' + z.stone + z.reach.map(r => r.findIndex(v => v >= 0)).join();
      if (seen.has(key)) continue; seen.add(key); z.plan = s.plan.concat(n); q.push(z); }
  }
  return { ok:false, states:q.length, dead };
}
const api = { W, H, N, WHO, EMBER, MOSS, HONEY, CLEAR, COST, load, clone, near, open, land, isHole, pickup, act, flood, path, won, settle, solve };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
