// node tools/verify.js : proves every level can be finished, and finished with every flower.
global.window = {}; require('../js/levels.js'); const E = require('../js/engine.js');
let bad = 0; const at = i => `r${(i/E.W)|0}c${i%E.W}`;
window.LEVELS.forEach((d, n) => {
  if (d.map.length !== E.H || d.map.some(r => r.length !== E.W)) { console.log('BAD SIZE', n+1, d.map.map(r => r.length)); bad++; return; }
  const s = E.load(d), any = E.solve(s, false), all = E.solve(s, true), c = s.t.filter(t => t === 'C').length;
  if (!any.ok || !all.ok || c < 3 || s.flowers < 1) bad++;
  console.log(`${n+1} ${d.name}: camp ${any.ok} in ${any.plan?.map(at)} | all ${s.flowers} flowers ${all.ok} in ${all.plan?.map(at)} | states ${all.states} dead-ends ${all.dead}`);
});
process.exit(bad ? 1 : 0);
