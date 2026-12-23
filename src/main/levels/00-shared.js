/* ================= ОБЩЕЕ ДЛЯ НОВЫХ УРОВНЕЙ ================= */
function catmull(pts, closed=false, seg=14){
  const out = [], n = pts.length;
  const P = i => closed ? pts[(i % n + n) % n] : pts[Math.max(0, Math.min(n-1, i))];
  const last = closed ? n : n - 1;
  for (let i=0;i<last;i++){
    const p0 = P(i-1), p1 = P(i), p2 = P(i+1), p3 = P(i+2);
    for (let k=0;k<seg;k++){
      const t = k/seg, t2 = t*t, t3 = t2*t;
      out.push([
        .5*((2*p1[0]) + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
        .5*((2*p1[1]) + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)
      ]);
    }
  }
  out.push(closed ? out[0].slice() : pts[n-1].slice());
  return out;
}
function resample(poly, sp){
  if (!poly.length) return [];
  const out = [poly[0].slice()]; let carry = 0;
  for (let i=1;i<poly.length;i++){
    const [ax,ay] = poly[i-1], [bx,by] = poly[i], dx = bx-ax, dy = by-ay, L = Math.hypot(dx,dy);
    if (!L) continue;
    let d = sp - carry;
    while (d <= L){ out.push([ax + dx*d/L, ay + dy*d/L]); d += sp; }
    carry = L - (d - sp);
  }
  return out;
}
const cssVar = n => { try { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); } catch(e){ return ""; } };
function hexRGB(h){ const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mixHex(a, b, k){ const A = hexRGB(a), B = hexRGB(b); return `rgb(${A.map((v,i) => Math.round(v + (B[i]-v)*k)).join(",")})`; }
function rgba(h, a){ const [r,g2,b] = hexRGB(h); return `rgba(${r},${g2},${b},${a})`; }
function rrect(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x+r, y); g.arcTo(x+w, y, x+w, y+h, r); g.arcTo(x+w, y+h, x, y+h, r); g.arcTo(x, y+h, x, y, r); g.arcTo(x, y, x+w, y, r); g.closePath(); }
function lvBanner(area, text){
  let b = area.querySelector(".lvbanner");
  if (!b){ b = document.createElement("div"); b.className = "lvbanner lg"; b.setAttribute("aria-live", "polite"); area.appendChild(b); }
  b.textContent = text;
  if (!reduced()) b.animate([{transform:"translate(-50%,-14px) scale(.92)", opacity:0}, {transform:"translate(-50%,0) scale(1)", opacity:1}], {duration:700, easing: cssVar("--spring-soft") || "ease-out"});
  return b;
}
/* звуки новых уровней */
function hissLoop(){
  if (!ensureRunning()) return { set(){}, stop(){} };
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2600;
  const bp = ctx.createBiquadFilter(); bp.type = "peaking"; bp.frequency.value = 5200; bp.gain.value = 5;
  const gn = ctx.createGain(); gn.gain.value = .0001;
  src.connect(hp).connect(bp).connect(gn).connect(sfxBus); src.start();
  let cur = 0;
  return {
    set(v){ if (Math.abs(v - cur) < .005) return; cur = v; gn.gain.setTargetAtTime(Math.max(.0001, v), ctx.currentTime, .06); },
    stop(){ gn.gain.setTargetAtTime(.0001, ctx.currentTime, .08); setTimeout(() => { try { src.stop(); } catch(e){} gn.disconnect(); }, 500); }
  };
}
function beatSnd(pan=0, v=1){
  if (!ensureRunning()) return;
  const t = ctx.currentTime; let dest = sfxBus, p = null;
  if (ctx.createStereoPanner){ p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(sfxBus); dest = p; }
  [[0, 1], [.16, .62]].forEach(([dt, k]) => {
    voice({type:"sine", f:128, f2:62, glide:.09, t:t+dt, dest, envOpts:{a:.004, d:.15, peak:.4*v*k}});
    voice({type:"triangle", f:240, f2:120, glide:.05, t:t+dt, dest, lp:600, envOpts:{a:.002, d:.05, peak:.1*v*k}});
    noise({t:t+dt, type:"lowpass", freq:300, Q:.8, dest, envOpts:{a:.003, d:.06, peak:.1*v*k}});
  });
  if (p) setTimeout(() => p.disconnect(), 900);
}
function shutterSnd(open){
  if (!ensureRunning()) return;
  const t = ctx.currentTime;
  noise({t, type:"bandpass", freq:open ? 2400 : 3200, Q:2.2, envOpts:{a:.001, d:.03, peak:.16}});
  noise({t:t+.035, type:"bandpass", freq:open ? 1600 : 2600, Q:2, envOpts:{a:.001, d:.025, peak:.1}});
  voice({type:"sine", f:open ? 180 : 240, f2:open ? 90 : 140, glide:.05, t, envOpts:{a:.001, d:.06, peak:.12}});
}
function duckMusic(on){ if (!ctx || !musicBus || !Music.playing) return; musicBus.gain.setTargetAtTime(on ? musicVol*.22 : musicVol, ctx.currentTime, .25); }

