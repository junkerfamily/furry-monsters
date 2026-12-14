(() => {
const E = Engine, { W, H, N } = E, $ = id => document.getElementById(id);
const cv = $('game'), g = cv.getContext('2d'), IDS = ['ember','moss','honey'], COL = ['#b4502d','#557f3a','#c48a2c'];
const TOOL = [['pick_rust','pick'],['shovel_rust','shovel'],['axe_rust','axe']], IRON = ['p','s','a'], IRONNAME = { p:'iron pick', s:'iron shovel', a:'iron axe' };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let atlas, T = 64, ox = 0, oy = 0, vw = 0, vh = 0, dpr = 1, ground, dirty = true;
let lvl = -1, st, sel = 0, undo = [], mons = [], parts = [], floats = [], bubble = null, hintAt = null, hover = -1, over = false, held = null, now = 0;
let save = {}; try { save = JSON.parse(localStorage.getItem('fm-save')) || {}; } catch {}

/* ---------- sprites ---------- */
const UP = 3;                                                  // sharpen before smooth scaling
function spr(c, n, x, y, s, flip) { const a = ATLAS[n];
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(flip ? -s : s, s);
  c.drawImage(atlas, a[0]*UP, a[1]*UP, a[2]*UP, a[3]*UP, -a[4], -a[5], a[2], a[3]); c.restore(); }
function bit(c, n, sx, sy, sw, sh, x, y, w, h) { const a = ATLAS[n];
  c.drawImage(atlas, (a[0]+sx)*UP, (a[1]+sy)*UP, sw*UP, sh*UP, Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); }
const tile = (c, n, x, y) => bit(c, n, .5, .5, 63, 63, x, y, T, T);
function icon(n, cls) { const a = ATLAS[n], c = document.createElement('canvas'); c.width = a[2]*UP; c.height = a[3]*UP; if (cls) c.className = cls;
  c.getContext('2d').drawImage(atlas, a[0]*UP, a[1]*UP, c.width, c.height, 0, 0, c.width, c.height); return c; }
const rnd = (x, y, k = 0) => { let h = (x*374761393 + y*668265263 + k*69069 + 1013) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ---------- layout ---------- */
function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2.5); vw = innerWidth; vh = innerHeight;
  cv.width = Math.round(vw*dpr); cv.height = Math.round(vh*dpr);
  const title = document.body.classList.contains('on-title');
  const top = title ? 0 : document.querySelector('.top').offsetHeight + 24, bot = title ? 0 : document.querySelector('.bottom').offsetHeight + 22;
  T = Math.max(20, Math.floor(Math.min((vw-16)/W, (vh-top-bot)/(H+.15)) * dpr / 2) * 2);
  if (title) T = Math.floor(Math.max(44, Math.min(72, vh/11)) * dpr);
  ox = Math.round((cv.width - T*W)/2); oy = Math.round(title ? (cv.height - T*H)/2 : (top + (vh-top-bot)/2)*dpr - T*H/2); dirty = true;
}
const X = i => ox + (i % W)*T, Y = i => oy + ((i / W) | 0)*T;
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
function terr(x, y) {                                          // terrain, continued past the playable edge
  if (inMap(x, y)) return st.t[y*W+x];
  const cx = Math.max(0, Math.min(W-1, x)), cy = Math.max(0, Math.min(H-1, y));
  if (cx !== x && cy !== y) return st.t[cy*W+cx] === '#' ? '#' : '.';
  const t = st.t[cy*W+cx]; if (lvl < 0) return t;              // the title trail runs right off screen
  return t === '#' || t === '~' ? t : '.';
}
const gap = t => t === '~' || t === 'B', trail = t => t === ',' || t === 'C';

/* ---------- ground (redrawn only when terrain changes) ---------- */
function drawGround() {
  dirty = false; ground = ground || document.createElement('canvas'); ground.width = cv.width; ground.height = cv.height;
  const c = ground.getContext('2d'); c.imageSmoothingQuality = 'high'; const p = T/64;
  const x0 = -Math.ceil(ox/T), x1 = W + Math.ceil((cv.width-ox-T*W)/T), y0 = -Math.ceil(oy/T), y1 = H + Math.ceil((cv.height-oy-T*H)/T);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const px = ox+x*T, py = oy+y*T, t = terr(x, y), nb = [terr(x,y-1), terr(x+1,y), terr(x,y+1), terr(x-1,y)];
    if (gap(t)) {
      c.fillStyle = '#2a2124'; c.fillRect(px, py, T, T);
      c.fillStyle = '#352a2b'; for (let k = 0; k < 4; k++) c.fillRect(px+rnd(x,y,k)*T*.8, py+rnd(x,y,k+9)*T*.8, 8*p, 4*p);
      if (!gap(nb[0])) bit(c, 't04', 0, 21, 64, 43, px, py-5*p, T, 43*p);
      if (!gap(nb[3])) bit(c, 't13', 22, 0, 22, 64, px-2*p, py, 22*p, T);
      if (!gap(nb[1])) { c.save(); c.translate(px+T, 0); c.scale(-1, 1); bit(c, 't13', 22, 0, 22, 64, -2*p, py, 22*p, T); c.restore(); }
      if (!gap(nb[2])) { c.fillStyle = '#1b1518'; c.fillRect(px, py+T-11*p, T, 4*p); bit(c, 't33', 33, 19, 31, 9, px, py+T-8*p, T/2, 9*p); bit(c, 't34', 0, 19, 30, 9, px+T/2, py+T-8*p, T/2, 9*p); }
    } else if (t === '#' || t === 'S') {
      const n = 't3' + (rnd(x,y)*3|0), up = nb[0] === '#' || nb[0] === 'S';
      if (up) bit(c, n, .5, 21, 63, 42.5, px, py, T, T); else tile(c, n, px, py);
    } else if (trail(t)) {
      const on = q => trail(q) || q === 'B' || q === 'S'; tile(c, 'p' + nb.reduce((b, q, k) => b | (on(q) ? 1 << k : 0), 0), px, py);
    } else {
      const r = rnd(x, y); tile(c, r < .5 ? 't00' : r < .92 ? 't20' : r < .96 ? 't02' : 't22', px, py);
    }
    if (t !== '#' && t !== 'S' && !gap(t) && nb[0] === '#') { c.fillStyle = 'rgba(28,30,24,.34)'; c.fillRect(px, py, T, 8*p); }
    if (t === 'F') spr(c, 'fence1', px+T/2, py+T*.9, p);
    if (t === 'B') bridge(c, x, y, px, py, p);
    if (t === 'S') steps(c, x, y, px, py, p);
  }
  // beyond the edge of play: a dim, dense pine wood
  if (lvl >= 0) { c.fillStyle = 'rgba(20,44,32,.34)'; c.fillRect(0,0,cv.width,oy); c.fillRect(0,oy+T*H,cv.width,cv.height); c.fillRect(0,oy,ox,T*H); c.fillRect(ox+T*W,oy,cv.width,T*H); }
  for (let y = y0; y < y1+1; y++) for (let x = x0-1; x <= x1; x++) {
    if (inMap(x, y) || terr(x, y) !== '.') continue;
    if (lvl < 0 && Math.hypot((x-5.5)/7.6, (y-4)/5.4) < 1 + rnd(x,y,8)*.28) { const q = rnd(x,y,11); if (q < .12) spr(c, FL[q*50|0], ox+x*T+T/2, oy+y*T+T*.8, p*.8); continue; }   // ragged glade on the title
    const r = rnd(x, y, 5), below = y >= H, px = ox+x*T+T/2+(rnd(x,y,6)-.5)*T*.3, py = oy+y*T+T*.86;
    if (below && y === H) { if (r < .45) spr(c, 'tuft'+(1+r*6.6|0), px, py, p); else if (r < .6) spr(c, 'rock5', px, py, p); continue; }
    const tall = !below || y > H+1; spr(c, r < .2 ? 'pine_s' : !tall || r < .6 ? 'pine_m' : 'pine_l', px, py, p*(r < .6 ? .95 : .85));
  }
}
function bridge(c, x, y, px, py, p) {                          // planks are fence pickets laid flat
  const solid = t => t !== '~' && t !== '#' && t !== 'F', across = [terr(x-1,y), terr(x+1,y)].filter(solid).length >= [terr(x,y-1), terr(x,y+1)].filter(solid).length;
  c.save(); c.translate(px+T/2, py+T/2); if (!across) c.rotate(Math.PI/2);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-T/2, 22*p, T, 8*p);
  for (let k = 0; k < 5; k++) bit(c, 'fence1', 4.5, 11, 12.5, 33, -T/2 + k*T/5, -24*p + (k%2)*2*p, T/5+1, 46*p);
  c.fillStyle = '#54301f'; for (const yy of [-17, 14]) { c.fillRect(-T/2, yy*p, T, 5*p); c.fillStyle = '#54301f'; }
  c.fillStyle = '#a56b40'; for (const yy of [-17, 14]) c.fillRect(-T/2, yy*p, T, 2*p);
  c.restore();
}
function steps(c, x, y, px, py, p) {
  const ok = t => t !== '~' && t !== '#' && t !== 'F', side = [terr(x-1,y), terr(x+1,y)].filter(ok).length > [terr(x,y-1), terr(x,y+1)].filter(ok).length;
  if (side) { c.save(); c.translate(px, py+T); c.rotate(-Math.PI/2); px = 0; py = 0; }
  c.fillStyle = '#2e2624'; c.fillRect(px+7*p, py, 50*p, T);
  for (let k = 0; k < 4; k++) { const y = py + k*16*p; c.fillStyle = '#b7ad95'; c.fillRect(px+10*p, y+1*p, 44*p, 9*p); c.fillStyle = '#d0c7ac'; c.fillRect(px+10*p, y+1*p, 44*p, 2*p);
    c.fillStyle = '#7d7265'; c.fillRect(px+10*p, y+10*p, 44*p, 4*p); c.fillStyle = '#978c79'; c.fillRect(px+(18+k*7%24)*p, y+5*p, 8*p, 3*p); }
  if (side) c.restore();
}

/* ---------- living things ---------- */
const FL = ['fl6','fl2','fl1','fl5','fl3','fl4'];
const flowerOf = i => FL[(i*7 + lvl) % 6];
function drawObj(i, t) {
  const o = st.o[i]; if (!o) return; const p = T/64, x = X(i)+T/2, y = Y(i)+T*.88, sway = calm ? 0 : Math.sin(t/900 + i)*.8*p;
  const behind = k => { const j = i - W*k; return j >= 0 && (mons.some(m => Math.round(m.y) * W + Math.round(m.x) === j) || (st.o[j] && '*pasnlo'.includes(st.o[j]))); };
  switch (o) {
    case 'r': spr(g, ['rock1','rock5','rock2'][i%3], x, y, p*.95); break;
    case 'R': spr(g, 'rock3', x, y+2*p, p*1.02); break;
    case 't': if (behind(1)) g.globalAlpha = .6; spr(g, 'pine_s', x, y, p); break;
    case 'T': if (behind(1)) g.globalAlpha = .5; spr(g, 'pine_l', x, y, p*.84); break;
    case 'L': spr(g, 'log', x, y, p*.92); break;
    case 'b': spr(g, 'rail', x, y, p*.95); break;
    case 'o': spr(g, 'mound', x, y-4*p, p*1.25); break;
    case '1': case '2': spr(g, 'mound', x, y-10*p, p*1.15); hole(x, y-10*p, p*.62); break;
    case '!': case '@': hole(x, y-14*p, p); break;
    case '*': spr(g, flowerOf(i), x+sway, y, p*.9); break;
    case 'l': spr(g, 'logs', x, y-6*p, p*1.1); break;
    case 'p': case 'a': case 's': { const by = calm ? 0 : Math.sin(t/300)*3*p; g.fillStyle = 'rgba(255,240,180,.35)'; g.beginPath(); g.ellipse(x, y-6*p, 24*p, 9*p, 0, 0, 7); g.fill();
      spr(g, { p:'pick', a:'axe', s:'shovel' }[o], x, y-12*p+by, p); glint(x+14*p, y-44*p+by, t, p); } break;
    case 'n': spr(g, 'lantern_off', x, y, p*.95); g.fillStyle = 'rgba(34,32,44,.62)'; g.fillRect(x-9*p, y-31*p, 18*p, 20*p); break;
    case 'N': spr(g, 'lantern', x, y, p*.95); break;
  }
  g.globalAlpha = 1;
}
function hole(x, y, p) { for (const [c, w, h] of [['#8d6337',27,15],['#54351f',24,12],['#1d1416',20,9]]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w*p, h*p, 0, 0, 7); g.fill(); } }
function glint(x, y, t, p) { const k = (t/1400) % 1; if (k > .25) return; const s = Math.sin(k*4*Math.PI)*7*p; g.fillStyle = '#fffbe2'; g.fillRect(x-s, y-p, s*2, 2*p); g.fillRect(x-p, y-s, 2*p, s*2); }
function drawMon(m, w, t) {
  const p = T/64, x = ox + (m.x+.5)*T + m.nudge*T*.17, y = oy + m.y*T + T*.88; let n, hop = 0;
  if (m.act) n = IDS[w] + (m.act.tool ? '_act' : '_idle') + (Math.floor((t-m.act.t0)/85) % 4);
  else if (m.step) n = IDS[w] + '_walk' + (Math.floor(t/90) % 4);
  else n = IDS[w] + '_idle' + [0,0,1,2,3,2,1][Math.floor(t/260 + w*2) % 7];
  if (over && !calm) hop = Math.abs(Math.sin(t/190 + w*.9))*13*p;
  if (m.step && !calm) hop = Math.abs(Math.sin(m.step.k*Math.PI))*4*p;
  g.globalAlpha = m.fade; 
  if (w === sel && !over) { g.strokeStyle = '#fff3c9'; g.lineWidth = Math.max(2, 2.5*p); g.beginPath(); g.ellipse(x, y-3*p, 27*p, 10*p, 0, 0, 7); g.stroke(); }
  spr(g, n, x, y-hop, p*1.02, m.flip); g.globalAlpha = 1;
}
function chips(i, cols, n = 14) { if (calm) n = 4; for (let k = 0; k < n; k++) parts.push({ x:(i%W)+.5+(Math.random()-.5)*.5, y:((i/W)|0)+.55, vx:(Math.random()-.5)*3.4, vy:-1.5-Math.random()*2.6, t:0, life:.45+Math.random()*.3, c:cols[k%cols.length], s:2+Math.random()*4 }); }
const gain = (i, n, txt) => floats.push({ i, n, txt, t:0 });

function plate(x, y, w, h, tipX, p) { g.fillStyle = '#2e1c18'; g.fillRect(x-3*p, y, w+6*p, h); g.fillRect(x, y-3*p, w, h+6*p); g.fillStyle = '#f3dfb4'; g.fillRect(x, y, w, h);
  g.fillStyle = '#2e1c18'; g.fillRect(tipX-7*p, y+h+3*p, 14*p, 4*p); g.fillStyle = '#f3dfb4'; g.fillRect(tipX-5*p, y+h-1*p, 10*p, 5*p); g.fillStyle = '#2e1c18'; g.fillRect(tipX-3*p, y+h+7*p, 6*p, 3*p); }
function iconAt(n, cx, by, hgt) { const a = ATLAS[n], s = hgt/a[3]; bit(g, n, 0, 0, a[2], a[3], cx-a[2]*s/2, by-hgt, a[2]*s, hgt); }
function drawBubble(t) {
  if (!bubble || now > bubble.until) { bubble = null; return; }
  const p = Math.max(T/64, .62*dpr), b = bubble, cx = ox+(b.x+.5)*T, w = b.icons.reduce((s, q) => s + (q.txt ? 24 : 42), 14)*p, h = 48*p;
  const x = Math.max(8, Math.min(cv.width-w-8, cx-w/2)), y = Math.max(8, oy+b.y*T - h - 12*p);
  plate(x, y, w, h, cx, p); let q = x+7*p; g.fillStyle = '#2e1c18'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${30*p}px "Jersey 15",sans-serif`;
  for (const k of b.icons) if (k.txt) { g.fillText(k.txt, q+12*p, y+h/2+1*p); q += 24*p; } else { iconAt(k.n, q+21*p, y+43*p, 38*p); q += 42*p; }
}

/* ---------- night ---------- */
let dark;
function drawNight(t) {
  const q = 4, w = Math.ceil(cv.width/q), h = Math.ceil(cv.height/q); dark = dark || document.createElement('canvas'); if (dark.width !== w || dark.height !== h) { dark.width = w; dark.height = h; }
  const c = dark.getContext('2d'), fl = calm ? 0 : Math.sin(t/170)*.03 + Math.sin(t/97)*.02; c.globalCompositeOperation = 'source-over'; c.clearRect(0,0,w,h); c.fillStyle = 'rgba(13,18,48,.86)'; c.fillRect(0,0,w,h); c.globalCompositeOperation = 'destination-out';
  const lamp = (x, y, r) => { for (const [k, a] of [[1,.32],[.8,.4],[.58,.6],[.36,.5]]) { c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); c.arc((ox+x*T)/q, (oy+y*T)/q, r*k*T/q, 0, 7); c.fill(); } };
  mons.forEach((m, i) => lamp(m.x+.5, m.y+.5, (i === sel ? 2.6 : 1.9) + fl)); const glow = [];
  for (let i = 0; i < N; i++) { if (st.o[i] === 'N') { lamp(i%W+.5, (i/W|0)+.5, 3.6+fl*2); glow.push(i); } if (st.t[i] === 'C') lamp(i%W+.5, (i/W|0)+.5, 1.3); }
  g.imageSmoothingEnabled = false; g.drawImage(dark, 0, 0, w*q, h*q); g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'lighter';
  for (const i of glow) { const x = X(i)+T/2, y = Y(i)+T*.5, r = g.createRadialGradient(x,y,0,x,y,T*2.4); r.addColorStop(0,'rgba(255,176,70,.34)'); r.addColorStop(1,'rgba(255,140,40,0)'); g.fillStyle = r; g.fillRect(x-T*3,y-T*3,T*6,T*6); }
  g.globalCompositeOperation = 'source-over'; for (let i = 0; i < N; i++) if (st.o[i] === 'n') glint(X(i)+T/2, Y(i)+T*.45, t + i*170, T/64);
}

/* ---------- frame ---------- */
let last = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t-last)/1000); last = t; now = t;
  update(t, dt); if (dirty) drawGround();
  g.imageSmoothingQuality = 'high'; g.drawImage(ground, 0, 0); const p = T/64;
  if (document.body.classList.contains('on-title')) return;
  const camp = []; for (let i = 0; i < N; i++) if (st.t[i] === 'C') camp.push(i);
  const ready = st.lit === st.lanterns; g.fillStyle = ready ? `rgba(255,226,130,${.2+.08*Math.sin(t/400)})` : 'rgba(30,24,40,.25)';
  for (const i of camp) g.fillRect(X(i), Y(i), T, T);
  g.fillStyle = ready ? '#fff0b4' : '#6d6266'; const d = Math.max(2, Math.round(3*p));
  for (const i of camp) for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const x = i%W+dx, y = (i/W|0)+dy; if (inMap(x,y) && st.t[y*W+x] === 'C') continue;
    for (let k = 0; k < 4; k++) { const a = T*(k*.25+.06), l = T*.13; dx ? g.fillRect(X(i)+(dx>0?T-d:0), Y(i)+a, d, l) : g.fillRect(X(i)+a, Y(i)+(dy>0?T-d:0), l, d); } }
  if (hover >= 0 && !over) { g.strokeStyle = 'rgba(255,247,214,.7)'; g.lineWidth = d; g.strokeRect(X(hover)+d, Y(hover)+d, T-2*d, T-2*d); }
  const cnt = {}; mons.forEach(m => { const k = Math.round(m.x)+','+Math.round(m.y); cnt[k] = (cnt[k]||0)+1; }); const seen = {};
  mons.forEach(m => { const k = Math.round(m.x)+','+Math.round(m.y), n = cnt[k], s = seen[k] = (seen[k] ?? -1)+1; const to = n > 1 ? (s*2/(n-1)-1) : 0; m.nudge += (to-m.nudge)*Math.min(1, dt*12); });
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) drawObj(y*W+x, t);
    if (camp[0] !== undefined && (camp[0]/W|0) === y && ready) spr(g, 'lantern', X(camp[0])+T*.84, Y(camp[0])+T*.36, p*.62);
    mons.map((m, i) => [m, i]).filter(([m]) => Math.round(m.y) === y).sort((a, b) => a[0].y-b[0].y || (a[1] === sel) - (b[1] === sel)).forEach(([m, i]) => drawMon(m, i, t));
  }
  mons.forEach(m => { if (m.act && m.act.build) { const a = m.act, k = ((t-a.t0)/150) % 1, x = X(a.i)+T*.35, y = Y(a.i)+T*.75; g.save(); g.translate(x, y); g.rotate(-.9 + k*1.1); spr(g, 'hammer', 10*p, 0, p*.9); g.restore(); } });
  for (const q of parts) { g.fillStyle = q.c; g.fillRect(ox+q.x*T, oy+q.y*T, q.s*p, q.s*p); }
  if (LEVELS[lvl].night) drawNight(t);
  if (hintAt !== null) { const k = calm ? .5 : (Math.sin(t/160)+1)/2, e = k*5*p, x = X(hintAt)-e, y = Y(hintAt)-e, s = T+2*e, l = s*.28, b = Math.max(3, 4*p); for (const [c, o] of [['#2e1c18', 2*p], ['#ffe27a', 0]]) { g.fillStyle = c;
    for (const [a, z] of [[0,0],[1,0],[0,1],[1,1]]) { const cx = x+a*(s-b), cy = y+z*(s-b); g.fillRect(cx-(a?l-b:0)-o, cy-o, l+2*o, b+2*o); g.fillRect(cx-o, cy-(z?l-b:0)-o, b+2*o, l+2*o); } } }
  g.textBaseline = 'middle'; g.textAlign = 'left';
  for (const f of floats) { const z = Math.max(p, .6*dpr), x = X(f.i)+T/2, y = Y(f.i) - f.t*T*.5; g.globalAlpha = Math.min(1, (1.3-f.t)*3); iconAt(f.n, x+(f.txt ? 14*z : 0), y+16*z, 32*z); if (f.txt) { g.font = `${32*z}px "Jersey 15",sans-serif`; g.lineWidth = 6*z; g.strokeStyle = '#2e1c18'; g.fillStyle = '#fff3c9'; g.strokeText(f.txt, x-30*z, y); g.fillText(f.txt, x-30*z, y); } g.globalAlpha = 1; }
  drawBubble(t);
}

/* ---------- play ---------- */
const STEP = .135;
function update(t, dt) {
  parts = parts.filter(q => (q.t += dt) < q.life); for (const q of parts) { q.vy += 11*dt; q.x += q.vx*dt; q.y += q.vy*dt; }
  floats = floats.filter(f => (f.t += dt) < 1.3); if (!st || lvl < 0) return;
  mons.forEach((m, w) => {
    if (m.act) { if (t - m.act.t0 >= m.act.dur) { const a = m.act; m.act = null; finish(w, a); } else { const k = Math.floor((t-m.act.t0)/170); if (k !== m.act.k) { m.act.k = k; Sound.play(m.act.snd); if (m.act.cols) chips(m.act.i, m.act.cols, 4); } } return; }
    if (m.step) { const s = m.step; s.k += dt/(s.hole ? .5 : STEP);
      if (s.hole) { m.fade = Math.abs(1-2*Math.min(1, s.k)); const b = s.k < .5 ? s.via : s.to; m.x = b%W; m.y = b/W|0; }
      else { const k = Math.min(1, s.k); m.x = s.from%W + (s.to%W - s.from%W)*k; m.y = (s.from/W|0) + ((s.to/W|0) - (s.from/W|0))*k; }
      if (s.k < 1) return; m.step = null; m.fade = 1; m.x = s.to%W; m.y = s.to/W|0; arrive(w, s.to); if (over) return; }
    if (m.route.length) { const n = m.route.shift(); if (!go(w, n)) m.route = []; }
    else if (m.then) { const i = m.then; m.then = null; use(w, i); }
    else if (w === sel && held && !over) nudge(held[0], held[1], true);
  });
}
function go(w, to) {                                             // one step; `to` may be the far end of a burrow
  const m = mons[w], from = st.mon[w]; let via = null;
  if (!E.near(from).includes(to) || E.isHole(st.o[to])) { via = E.near(from).find(n => E.isHole(st.o[n]) && E.land(st, n) === to && n !== to); if (via === undefined) via = null; }
  if (via === null && (!E.near(from).includes(to) || !E.open(st, to, w))) return false;
  const face = via ?? to, dx = face%W - from%W; if (dx) m.flip = dx < 0; st.mon[w] = to; m.step = { from, to, via, hole: via !== null, k:0 }; Sound.play(via !== null ? 'dig' : 'step'); return true;
}
function arrive(w, i) {
  const f = E.pickup(st, i);
  if (f === '*') { Sound.play('get'); gain(i, flowerOf(i), ''); }
  else if (f === 'l') { Sound.play('get'); gain(i, 'logs', '+1'); }
  else if (f) { Sound.play('iron'); const o = IRON.indexOf(f); gain(i, TOOL[o][1], ''); say(`${E.WHO[o]} has an ${IRONNAME[f]}. ${['Boulders will break now.','Burrows will open now, and only Moss fits inside.','Tall pines will fall now.'][o]}`); }
  if (f) { hintAt = null; hud(f); }
  check();
}
function check() {
  if (over || mons.some(m => m.step || m.act)) return;
  if (E.won(st)) return win();
  if (st.lit < st.lanterns && st.mon.every(i => st.t[i] === 'C')) say(`Too dark to make camp. ${st.lanterns-st.lit} ${st.lanterns-st.lit > 1 ? 'lanterns still need' : 'lantern still needs'} lighting.`);
}
const busy = m => m.act || m.step;
function nudge(dx, dy, rep) {
  const m = mons[sel]; if (over || busy(m)) return; m.route = []; m.then = null; const i = st.mon[sel], x = i%W+dx, y = (i/W|0)+dy; if (dx) m.flip = dx < 0;
  if (!inMap(x, y)) return; const n = y*W+x; m.face = n;
  if (E.open(st, n, sel)) { go(sel, E.land(st, n)); return; }
  if (rep && m.told === n) return; m.told = n; const keep = held; setTimeout(() => { if (m.told === n) m.told = -1; }, keep ? 900 : 0);
  if (E.COST[st.t[n]] && !st.o[n]) offer(n); else use(sel, n);
}
function offer(i) { const b = E.COST[st.t[i]], c = b.log ? { n:'logs', k:b.log } : { n:'rock1', k:b.stone }, can = st.log >= (b.log||0) && st.stone >= (b.stone||0);
  speak([{ n:'hammer' }, { n:c.n }, { txt:'×'+c.k }]); say(can ? `Press Space to build ${b.log ? 'a bridge here for 1 log' : 'steps here for 2 stones'}.` : `${b.log ? 'A bridge needs 1 log' : 'Steps need 2 stones'}. You have ${b.log ? st.log : st.stone}.`); if (!can) Sound.play('no'); }
function speak(icons, w = sel) { bubble = { x:mons[w].x, y:mons[w].y, icons, until:now+2200 }; }
const JOB = { r:['pick',['#8f8a80','#b9b3a4','#5c564f']], R:['pick',['#8f8a80','#b9b3a4','#5c564f']], t:['chop',['#3c7a45','#6b4026','#2c5a38']], T:['chop',['#3c7a45','#6b4026','#2c5a38']], L:['chop',['#8a5a36','#d9a468']], b:['chop',['#8a5a36','#d9a468']], o:['dig',['#a58a63','#7d6545']], 1:['dig',['#a58a63','#5a3d25']], 2:['dig',['#a58a63','#5a3d25']] };
function use(w, i) {
  const m = mons[w]; if (over || m.act) return; const trial = E.act(E.clone(st), w, i), dx = i%W - st.mon[w]%W; if (dx) m.flip = dx < 0; m.face = i;
  if (!trial.ok) {
    if (trial.why === 'none') { if (st.t[i] === 'F') say('That fence is in good shape. Leave it be.'); return; } Sound.play('no');
    if (trial.why === 'cost') return offer(i);
    const c = trial.need, needsIron = trial.iron && !st.iron[trial.iron];
    speak([...(trial.why === 'who' ? [{ n:IDS[c]+'_idle0' }] : []), { n:TOOL[c][trial.iron ? 1 : 0] }], w);
    say(needsIron ? `That ${trial.name} needs ${E.WHO[c]} with an ${IRONNAME[trial.iron]}. Look around for one.` : `That ${trial.name} is a job for ${E.WHO[c]}.`); return;
  }
  const o = st.o[i], j = JOB[o], build = trial.kind === 'build';
  m.act = { i, t0:now, k:-1, dur: trial.kind === 'lantern' ? 180 : build ? 460 : (E.CLEAR[o].iron ? 680 : 440), tool:!!j, build, snd: build ? 'build' : j ? j[0] : '', cols: j && j[1] };
}
function finish(w, a) {
  const before = E.clone(st), r = E.act(st, w, a.i); if (!r.ok) return; before.mon = st.mon.slice(); mons.forEach((m, k) => { if (m.step) before.mon[k] = m.step.from; }); undo.push(before); hintAt = null;
  if (r.kind === 'build') { dirty = true; chips(a.i, r.was === '~' ? ['#a56b40','#7a4a2c'] : ['#b7ad95','#7d7265']); }
  else if (r.kind === 'lantern') { Sound.play('lamp'); chips(a.i, ['#ffe27a','#ffb04a']); const left = st.lanterns-st.lit; say(left ? `${left} more to light.` : 'Every lantern is lit. Time to make camp.'); }
  else { Sound.play('crack'); chips(a.i, a.cols, 20); if (r.log) gain(a.i, 'logs', '+'+r.log); if (r.stone) gain(a.i, 'rock1', '+'+r.stone); if (r.kind === 'burrow') say('The burrow is open at both ends. Only Moss will fit.'); }
  hud(r.log ? 'l' : r.stone ? 'r' : ''); check();
}
function send(w, i, then) {                                      // walk w to i, or next to it then use it
  const m = mons[w], at = st.mon[w]; const goals = then ? E.near(i).filter(n => n === at || E.open(st, n, w)) : [i]; const p = E.path(st, w, at, goals); if (!p) return false;
  m.route = p; m.then = then ? i : null; return true;
}
function tap(i) {
  if (over) return; const here = mons.findIndex((m, w) => w !== sel && st.mon[w] === i && !busy(m)); if (here >= 0) return pick(here);
  hintAt = null; const o = st.o[i], c = E.CLEAR[o];
  if (c) { if (c.iron && !st.iron[c.iron]) { Sound.play('no'); speak([{ n:IDS[c.who]+'_idle0' }, { n:TOOL[c.who][1] }]); return say(`That ${c.name} needs ${E.WHO[c.who]} with an ${IRONNAME[c.iron]}. Look around for one.`); }
    if (send(c.who, i, true)) return pick(c.who, true); Sound.play('no'); speak([{ n:IDS[c.who]+'_idle0' }, { n:TOOL[c.who][c.iron ? 1 : 0] }]); return say(`${E.WHO[c.who]} can't reach that ${c.name} yet.`); }
  const order = [sel, 0, 1, 2];
  if (o === 'n' || E.COST[st.t[i]]) { const b = E.COST[st.t[i]]; const w = order.find(w => E.path(st, w, st.mon[w], E.near(i).filter(n => n === st.mon[w] || E.open(st, n, w)))); if (w === undefined) return say('Nobody can reach that yet.');
    if (b && (st.log < (b.log||0) || st.stone < (b.stone||0))) return offer(i); pick(w, true); send(w, i, true); return; }
  if (!send(sel, E.land(st, i), false)) { if (E.isHole(o)) { Sound.play('no'); return say('Only Moss fits down a burrow.'); } Sound.play('no'); say(`${E.WHO[sel]} can't get there yet.`); }
}
function pick(w, quiet) { if (sel !== w) { mons[sel].told = -1; sel = w; if (!quiet) Sound.play('swap'); } crew(); }
function gather() {
  if (over) return; const here = st.mon[sel], camp = st.t[here] === 'C', taken = new Set([here]); let stuck = [];
  mons.forEach((m, w) => { if (w === sel) return; const f = E.flood(st, w, st.mon[w]); const want = camp ? st.t.map((t, i) => t === 'C' ? i : -1).filter(i => i >= 0) : [here, ...E.near(here), ...E.near(here).flatMap(E.near)];
    if (camp && st.t[st.mon[w]] === 'C' && !taken.has(st.mon[w])) { taken.add(st.mon[w]); return; }
    const goal = want.find(i => f[i] >= 0 && !taken.has(i) && !st.o[i]); if (goal === undefined) { stuck.push(E.WHO[w]); return; } taken.add(goal); send(w, goal, false); });
  Sound.play(stuck.length ? 'no' : 'swap'); say(stuck.length ? `${stuck.join(' and ')} can't get here yet.` : 'Everyone, over here.');
}
function doUndo() { if (over || !undo.length) return say('Nothing to undo.'); st = undo.pop(); place(); Sound.play('undo'); say(''); }
function place() { mons = st.mon.map((i, w) => ({ x:i%W, y:i/W|0, route:[], then:null, step:null, act:null, flip:mons[w]?.flip || false, nudge:0, fade:1, told:-1 })); hintAt = null; bubble = null; dirty = true; hud(''); }
function hint() {
  if (over) return; let r = E.solve(st, true, 4000), lost = false; if (!r.ok) { lost = r.ok === false; r = E.solve(st, false, 4000); }
  if (r.ok === false) { say('You can\'t reach camp from here any more. Undo a few jobs and spend differently.'); return; }
  const pre = lost && r.ok ? 'Camp is still possible, though not every flower. ' : '', floods = st.mon.map((m, w) => E.flood(st, w, m)), near = (w, i) => E.near(i).some(n => floods[w][n] >= 0), b = r.plan && r.plan[0];
  if (b !== undefined) { const c = E.COST[st.t[b]]; if (st.log >= (c.log||0) && st.stone >= (c.stone||0) && [0,1,2].some(w => near(w, b))) { hintAt = b; return say(pre + (c.log ? 'Try a bridge here.' : 'Try steps here.')); } }
  let job = null, item = null;
  for (let i = 0; i < N; i++) { const c = E.CLEAR[st.o[i]]; if (c && (!c.iron || st.iron[c.iron]) && near(c.who, i)) job = job ?? [i, c.who]; if (st.o[i] === 'n' && [0,1,2].some(w => near(w, i))) item = i; if (st.o[i] && '*pasl'.includes(st.o[i]) && floods.some(f => f[i] >= 0)) item = i; }
  if (item !== null) { hintAt = item; return say(pre + (st.o[item] === 'n' ? 'This lantern needs lighting.' : 'Something worth picking up is here.')); }
  if (job) { hintAt = job[0]; return say(pre + `${E.WHO[job[1]]} can do this one.`); }
  const c = st.t.indexOf('C'); hintAt = c; say(pre + 'The way is open. Walk one friend into camp, then press Gather.');
}

/* ---------- hud ---------- */
function say(t) { $('say').textContent = t; }
function hud(bump) {
  const box = $('pack'); box.textContent = ''; const add = (k, n, v, label) => { const d = document.createElement('div'); d.append(icon(n), document.createTextNode(v)); d.title = label; d.setAttribute('aria-label', `${label}: ${v}`); if (k === bump) d.className = 'bump'; box.append(d); };
  add('l', 'logs', st.log, 'Logs'); add('r', 'rock1', st.stone, 'Stones'); add('*', 'fl6', `${st.got}/${st.flowers}`, 'Flowers'); if (st.lanterns) add('n', 'lantern', `${st.lit}/${st.lanterns}`, 'Lanterns lit'); crew();
}
function crew() {
  const box = $('crew'); if (!box.children.length) for (let w = 0; w < 3; w++) { const b = document.createElement('button'); b.className = 'mon'; b.style.setProperty('--c', COL[w]); b.onclick = () => { pick(w); cv.focus(); }; const k = document.createElement('span'); k.className = 'key'; k.textContent = w+1; b.append(icon(IDS[w]+'_big', 'face'), k); box.append(b); }
  [...box.children].forEach((b, w) => { const iron = st.iron[IRON[w]]; b.setAttribute('aria-pressed', w === sel); b.setAttribute('aria-label', `${E.WHO[w]}, ${iron ? 'iron' : 'rusty'} ${['pick','shovel','axe'][w]}`); if (b.dataset.iron !== String(iron)) { b.dataset.iron = iron; b.querySelector('.tool')?.remove(); b.append(icon(TOOL[w][iron ? 1 : 0], 'tool')); } });
}
function start(n) {
  lvl = n; const d = LEVELS[n]; st = E.load(d); sel = 0; over = false; undo = []; parts = []; floats = []; held = null; mons = []; $('win').hidden = true; document.body.classList.remove('on-title');
  $('lvlnum').textContent = `${n+1}`; $('lvlname').textContent = d.name; say(d.say); Sound.setNight(!!d.night); place(); layout(); cv.focus(); history.replaceState(null, '', '#'+(n+1));
}
function win() {
  over = true; held = null; Sound.play('win'); const id = lvl+1; save[id] = Math.max(save[id] ?? 0, st.got); try { localStorage.setItem('fm-save', JSON.stringify(save)); } catch {}
  const at = lvl, end = lvl === LEVELS.length-1, all = st.got === st.flowers; const box = $('posy'); box.textContent = ''; for (let k = 0; k < st.flowers; k++) box.append(icon(FL[k%6], k < st.got ? '' : 'missed'));
  $('wintitle').textContent = end ? 'Home at last' : 'Camp made'; $('wintext').textContent = end ? (all ? 'The whole trail is mended, and the flowers made it home too.' : 'The whole trail is mended. A few flowers are still out there.') : all ? 'Every flower picked.' : `${st.got} of ${st.flowers} flowers picked. The rest will wait for you.`;
  $('next').textContent = end ? 'Back to the map' : 'Next camp'; say(''); setTimeout(() => { if (over && lvl === at) { $('win').hidden = false; $('next').focus(); } }, 1100);
}
function title() {
  over = false; held = null; $('win').hidden = true; document.body.classList.add('on-title'); history.replaceState(null, '', location.pathname + location.search);
  st = E.load({ map:['............','............','............','............',',,,,,,,,,,,,','............','............','............'] }); lvl = -1; mons = []; Sound.setNight(false);
  const ol = $('stops'); ol.textContent = ''; let first = LEVELS.findIndex((_, i) => save[i+1] === undefined);
  LEVELS.forEach((d, i) => { const li = document.createElement('li'), b = document.createElement('button'), done = save[i+1] !== undefined, f = E.load(d).flowers; b.className = 'stop' + (d.night ? ' night' : '') + (done ? ' done' : ''); b.textContent = i+1; b.title = d.name; b.setAttribute('aria-label', `Camp ${i+1}, ${d.name}${done ? `, finished with ${save[i+1]} of ${f} flowers` : ''}`); if (done) b.append(icon(save[i+1] >= f ? 'fl6' : 'lantern')); b.onclick = () => { Sound.wake(); start(i); }; li.append(b); ol.append(li); });
  $('play').textContent = first > 0 ? `Walk on to camp ${first+1}` : 'Start walking'; $('play').onclick = () => { Sound.wake(); start(Math.max(0, first)); }; layout();
}

/* ---------- input ---------- */
const KEYS = { ArrowRight:[1,0], ArrowLeft:[-1,0], ArrowDown:[0,1], ArrowUp:[0,-1], d:[1,0], a:[-1,0], s:[0,1], w:[0,-1] }; let down = [];
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.body.classList.contains('on-title') || over) return; Sound.wake(); const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, onBtn = document.activeElement?.tagName === 'BUTTON';
  if (KEYS[k]) { e.preventDefault(); if (!e.repeat) { down = down.filter(q => q !== k).concat(k); held = KEYS[k]; mons[sel].told = -1; nudge(...held); } return; }
  if (k === ' ' || k === 'Enter') { if (onBtn) return; e.preventDefault(); const m = mons[sel]; if (!e.repeat && !busy(m) && m.face >= 0 && E.near(st.mon[sel]).includes(m.face)) use(sel, m.face); return; }
  if (k === 'Tab' && !e.shiftKey && document.activeElement === cv) { e.preventDefault(); pick((sel+1)%3); held = null; return; }
  if ('123'.includes(k)) { pick(+k-1); return; }
  ({ z:doUndo, u:doUndo, r:() => start(lvl), g:gather, h:hint, q:() => pick((sel+2)%3), e:() => pick((sel+1)%3), Escape:title })[k]?.();
});
addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; down = down.filter(q => q !== k); held = down.length ? KEYS[down[down.length-1]] : null; });
addEventListener('blur', () => { down = []; held = null; });
const cell = e => { const x = Math.floor((e.clientX*dpr-ox)/T), y = Math.floor((e.clientY*dpr-oy)/T); return inMap(x, y) ? y*W+x : -1; };
cv.addEventListener('pointerdown', e => { if (document.body.classList.contains('on-title')) return; Sound.wake(); const i = cell(e); if (i >= 0) tap(i); });
cv.addEventListener('pointermove', e => { hover = e.pointerType === 'mouse' ? cell(e) : -1; cv.style.cursor = hover >= 0 ? 'pointer' : ''; }); cv.addEventListener('pointerleave', () => hover = -1);
const on = (id, f) => $(id).onclick = () => { Sound.wake(); f(); if (!document.body.classList.contains('on-title') && $('win').hidden) cv.focus(); };
on('menu', title); on('undo', doUndo); on('restart', () => start(lvl)); on('gather', gather); on('hint', hint); on('again', () => start(lvl)); on('next', () => lvl === LEVELS.length-1 ? title() : start(lvl+1));
const snd = () => { $('sound').textContent = Sound.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', Sound.on); }; on('sound', () => { Sound.toggle(); snd(); }); snd();
addEventListener('resize', layout);

const img = new Image(); img.onload = () => {
  atlas = document.createElement('canvas'); atlas.width = img.width*UP; atlas.height = img.height*UP; const c = atlas.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(img, 0, 0, atlas.width, atlas.height);
  for (const n of IDS) $('trio').append(icon(n+'_big')); const l = document.createElement('link'); l.rel = 'icon'; l.href = 'assets/icon.png'; document.head.append(l);
  const h = +location.hash.slice(1); if (h >= 1 && h <= LEVELS.length) start(h-1); else title(); requestAnimationFrame(frame); document.fonts?.ready.then(layout);
}; img.src = 'assets/atlas.png';
window.FM = { get st() { return st; }, get mons() { return mons; }, get over() { return over; }, start, tap, gather, hint, undo:doUndo, get geo() { return { T, ox, oy, dpr }; } };
})();
