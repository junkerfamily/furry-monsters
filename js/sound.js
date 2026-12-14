/* All sound is synthesised: small percussive hits, and a slow plucked tune. */
window.Sound = (() => {
  let ac, out, on = true, next = 0, step = 0, timer, night = false;
  try { on = localStorage.getItem('fm-sound') !== 'off'; } catch {}
  function wake() {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      ac = new C(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination);
      next = ac.currentTime + .4; timer = setInterval(tune, 200); }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f, t, d, type, v, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
  function hiss(t, d, v, freq, q = 1) { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random()*2-1) * (1 - i/n) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = v;
    s.connect(f).connect(g).connect(out); s.start(t); }
  const FX = {
    step: t => hiss(t, .05, .12, 900), pick: t => { tone(1900, t, .12, 'triangle', .2, 1300); hiss(t, .12, .6, 2600); },
    chop: t => { tone(210, t, .12, 'square', .13, 90); hiss(t, .09, .7, 1100); }, dig: t => hiss(t, .2, .8, 520, .7),
    crack: t => { hiss(t, .35, 1, 420, .6); tone(120, t, .25, 'triangle', .4, 45); },
    build: t => [0,.12,.24].forEach(d => { tone(330, t+d, .07, 'square', .1, 180); hiss(t+d, .05, .5, 1600); }),
    get: t => [659,988].forEach((f,i) => tone(f, t+i*.07, .2, 'triangle', .25)), iron: t => [523,784,1047,1568].forEach((f,i) => tone(f, t+i*.08, .35, 'triangle', .22)),
    lamp: t => [440,554,659].forEach((f,i) => tone(f, t+i*.06, .7, 'sine', .22)), no: t => { tone(190, t, .1, 'triangle', .3, 150); tone(150, t+.1, .14, 'triangle', .3, 110); },
    swap: t => tone(520, t, .07, 'triangle', .2, 700), undo: t => tone(600, t, .14, 'triangle', .2, 300),
    win: t => [523,659,784,1047,784,1047,1319].forEach((f,i) => tone(f, t+i*.11, .5, 'triangle', .24)),
  };
  // pentatonic loop, one bar per chord
  const DAY = [[0,7,12,16,14,12,7,9],[-3,9,12,14,12,9,4,7],[5,12,14,17,16,14,12,9],[-5,7,11,14,12,-99,7,-99]], NIGHT = [[-3,4,9,-99,12,-99,11,-99],[-7,5,9,-99,12,-99,9,-99],[0,4,7,-99,11,-99,7,-99],[-5,2,7,-99,11,-99,9,-99]];
  function tune() { if (!on || document.hidden) { next = Math.max(next, ac.currentTime + .1); return; }
    while (next < ac.currentTime + .4) { const s = night ? NIGHT : DAY, bar = s[(step >> 3) % 4], n = bar[step % 8];
      if (n > -50 && !(step % 64 > 47 && step % 2)) { tone(261.6 * 2 ** (n/12), next, night ? 1.4 : .7, 'triangle', step % 8 ? .045 : .075); if (!(step % 8)) tone(130.8 * 2 ** (n/12), next, 1.6, 'sine', .1); }
      step++; next += night ? .42 : .3; } }
  return { wake, play(n) { if (ac && on && FX[n]) FX[n](ac.currentTime + .005); }, setNight(v) { night = v; }, get on() { return on; },
    toggle() { wake(); on = !on; if (out) out.gain.value = on ? .5 : 0; try { localStorage.setItem('fm-sound', on ? 'on' : 'off'); } catch {} return on; } };
})();
