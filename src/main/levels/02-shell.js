/* ---------- 2: кольцо (напёрстки) ---------- */
/* Деймон прячет кольцо дневного света под рубиновый бокал и тасует. Ки: 3 бокала медленно; Сё: 4 бокала, двойные обмены; Тэн: Лапуля лапой меняет два бокала сама; Кэцу: последний быстрый раунд */
const RING_GOALS = [3, 5, 6];
const SHELL_ROUNDS = [
  {n: 3, swaps: 3, ms: 560}, {n: 3, swaps: 4, ms: 480}, {n: 3, swaps: 6, ms: 420},
  {n: 4, swaps: 6, ms: 440}, {n: 4, swaps: 7, ms: 390, dbl: true}, {n: 4, swaps: 6, ms: 380, paw: true}, {n: 4, swaps: 9, ms: 340, dbl: true}
];
const GOBLET_SVG = '<svg viewBox="0 0 80 104" aria-hidden="true"><defs>'
  + '<linearGradient id="gbRuby" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a0712"/><stop offset=".28" stop-color="#9c1a32"/><stop offset=".5" stop-color="#c8324d"/><stop offset=".78" stop-color="#7a1024"/><stop offset="1" stop-color="#2c050e"/></linearGradient>'
  + '<linearGradient id="gbSilver" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d6676"/><stop offset=".45" stop-color="#f1ebf4"/><stop offset="1" stop-color="#5d5667"/></linearGradient></defs>'
  + '<ellipse cx="40" cy="9" rx="21" ry="5" fill="url(#gbSilver)"/><rect x="36.5" y="9" width="7" height="25" fill="url(#gbSilver)"/><ellipse cx="40" cy="35" rx="8" ry="4" fill="url(#gbSilver)"/>'
  + '<path d="M11 97 C11 70 21 43 40 41 C59 43 69 70 69 97 Z" fill="url(#gbRuby)"/>'
  + '<path d="M19 90 C19 70 25 54 34 47" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="3" stroke-linecap="round"/>'
  + '<ellipse cx="40" cy="97" rx="29" ry="5.5" fill="#3a0a14"/><ellipse cx="40" cy="96" rx="29" ry="5" fill="none" stroke="#f3d27a" stroke-opacity=".55" stroke-width="1.4"/></svg>';
const RING_SVG = '<svg viewBox="0 0 44 30" aria-hidden="true"><ellipse cx="22" cy="19" rx="15" ry="7.5" fill="none" stroke="#f5c84c" stroke-width="4.4"/><ellipse cx="22" cy="17.6" rx="15" ry="7.5" fill="none" stroke="#fff1c2" stroke-opacity=".6" stroke-width="1.2"/>'
  + '<path d="M16 11 L22 3 L28 11 L22 15 Z" fill="#2f6fd8"/><path d="M22 3 L28 11 L22 9 Z" fill="#7fb2ff"/></svg>';
const PAW_SVG = shellPaw();
function lvlShell(area, done){
  const wrap = document.createElement("div"); wrap.className = "shell"; area.appendChild(wrap);
  wrap.innerHTML = '<div class="sh-glow"></div><div class="sh-table"></div><span class="sh-candle l e">🕯️</span><span class="sh-candle r e">🕯️</span><div class="sh-ring">' + RING_SVG + '</div><div class="sh-paw">' + PAW_SVG + '</div>';
  const ringEl = wrap.querySelector(".sh-ring"), pawEl = wrap.querySelector(".sh-paw");
  let gobs = [], round = -1, found = 0, state = "idle", alive = true, tok = 0, W = 0, H = 0, gw = 80;
  const upd = () => stat("💍", found + "/" + SHELL_ROUNDS.length, "🍷", Math.max(1, round + 1) + "/" + SHELL_ROUNDS.length); upd();
  const wait = ms => new Promise(r => levelTime.delay(r, ms));
  const alivep = t => alive && t === tok;
  const slotX = (i, n) => { const gap = Math.min(gw*1.32, (W - 24)/n); return W/2 + (i - (n - 1)/2)*gap; };
  const baseY = () => H*.6;
  const place = (g, x, lift = 0) => { g.x = x; g.el.style.transform = `translate(${(x - gw/2).toFixed(1)}px,${(baseY() - gw*1.3 - lift).toFixed(1)}px)`; };
  function layout(){
    W = wrap.clientWidth; H = wrap.clientHeight; gw = Math.max(66, Math.min(gardenLayout.matches ? 192 : 116, W/(gobs.length > 3 ? 4.5 : 3.5), H*.2));
    wrap.style.setProperty("--gw", gw + "px");
    gobs.forEach(g => {
      place(g,slotX(g.slot,gobs.length),g.up ? gw*.62 : 0);
      if (g.up && g.ring) showRing(g);
      // A resize during a shuffle must never restore the old pixel endpoints.
      if (g.motion){
        if (levelTime.paused) g.motion.effect.setKeyframes([]);
        else g.motion.finish();
      }
    });
  }
  function build(n){
    gobs.forEach(g => g.el.remove()); gobs = [];
    for (let i = 0; i < n; i++){
      const el = document.createElement("button"); el.className = "gob"; el.setAttribute("aria-label", "Бокал " + (i + 1)); el.innerHTML = GOBLET_SVG + '<i class="gsh"></i>';
      const g = {el, slot: i, ring: false, x: 0}; el.onclick = () => pick(g); wrap.appendChild(el); gobs.push(g);
    }
    layout();
  }
  const whoosh = (k = 0) => { if (ensureRunning()) noise({type: "bandpass", freq: 900 + k*120, Q: 1.2, envOpts: {a: .02, d: .12, peak: .05}}); };
  const clink = () => { if (ensureRunning()) fmBell({f: 1975*rnd(.02), ratio: 3.2, index: 1.2, dur: .5, peak: .06, send: .25}); };
  /* поднять бокал: под ним видно кольцо или пусто */
  async function lift(g, up, ms = 320){
    const from = g.el.style.transform, x = g.x, y0 = baseY() - gw*1.3;
    if (up){ if (g.ring) showRing(g); clink(); }
    g.up = up;
    const a = g.motion = g.el.animate([{transform: from}, {transform: `translate(${(x - gw/2).toFixed(1)}px,${(y0 - (up ? gw*.62 : 0)).toFixed(1)}px) rotate(${up ? -6 : 0}deg)`}], {duration: reduced() ? 1 : ms, easing: up ? "cubic-bezier(.2,.9,.3,1.2)" : "cubic-bezier(.5,0,.8,.4)", fill: "forwards"});
    await a.finished.catch(() => {}); a.cancel(); g.motion = null;
    place(g,slotX(g.slot,gobs.length),up ? gw*.62 : 0);
    if (!up) hideRing();
  }
  function showRing(g){ ringEl.style.width = (gw*.52) + "px"; ringEl.style.transform = `translate(${(g.x - gw*.26).toFixed(1)}px,${(baseY() - gw*.38).toFixed(1)}px)`; ringEl.classList.add("on"); }
  function hideRing(){ ringEl.classList.remove("on"); }
  /* обмен двух бокалов по дугам: один идёт перед другим */
  function swap(a, b, ms){
    const n = gobs.length, xa = slotX(a.slot, n), xb = slotX(b.slot, n), y0 = baseY() - gw*1.3, arc = Math.min(46, Math.abs(xb - xa)*.35 + 14);
    const mk = (g, from, to, dy, front) => { g.el.style.zIndex = front ? 3 : 1;
      return g.el.animate([{transform: `translate(${(from - gw/2).toFixed(1)}px,${y0}px)`}, {transform: `translate(${((from + to)/2 - gw/2).toFixed(1)}px,${(y0 + dy).toFixed(1)}px) scale(${front ? 1.07 : .93})`}, {transform: `translate(${(to - gw/2).toFixed(1)}px,${y0}px)`}],
        {duration: ms, easing: "ease-in-out", fill: "forwards"}); };
    const A = mk(a, xa, xb, arc*.55, true), B = mk(b, xb, xa, -arc, false);
    a.motion=A; b.motion=B;
    [a.slot, b.slot] = [b.slot, a.slot];
    return Promise.all([A.finished, B.finished]).catch(() => {}).then(() => { place(a, slotX(a.slot,n)); place(b, slotX(b.slot,n)); A.cancel(); B.cancel(); a.motion=b.motion=null; a.el.style.zIndex = b.el.style.zIndex = ""; });
  }
  const bySlot = s => gobs.find(g => g.slot === s);
  function pairs(n, dbl, last){
    let a, b;
    do { a = Math.floor(Math.random()*n); b = Math.random() < .6 ? a + (Math.random() < .5 ? -1 : 1) : Math.floor(Math.random()*n); } while (b < 0 || b >= n || a === b || (last && ((a === last[0] && b === last[1]) || (a === last[1] && b === last[0]))));
    const out = [[a, b]];
    if (dbl && n === 4 && Math.random() < .45){ const rest = [0, 1, 2, 3].filter(i => i !== a && i !== b); out.push(rest); }
    return out;
  }
  /* Лапуля: лапа заезжает справа и быстро меняет два бокала */
  async function pawSwap(t){
    flashBanner(area, "Лапуля решила помочь", 1600); snd.meow("lapula");
    const n = gobs.length, a = bySlot(n - 1), b = bySlot(Math.random() < .5 ? n - 2 : n - 3);
    pawEl.style.setProperty("--py", (baseY() - gw*.9) + "px"); pawEl.classList.add("in"); await wait(420); if (!alivep(t)) return;
    snd.hmph(); haptic(10); await swap(a, b, 260); if (!alivep(t)) return;
    pawEl.classList.remove("in"); await wait(300);
  }
  async function playRound(){
    const t = ++tok; round++; upd();
    if (round >= SHELL_ROUNDS.length) return end();
    const R = SHELL_ROUNDS[round];
    if (!gobs.length || gobs.length !== R.n) build(R.n);
    gobs.forEach((g, i) => { g.ring = false; g.slot = i; place(g, slotX(i, R.n)); });
    const ringG = gobs[Math.floor(R.n/2)]; ringG.ring = true;
    state = "show"; wrap.classList.remove("pick");
    flashBanner(area, round === SHELL_ROUNDS.length - 1 ? "Последний раунд. Самый быстрый" : R.n === 4 && SHELL_ROUNDS[round - 1].n === 3 ? "Теперь бокалов четыре" : R.dbl && !SHELL_ROUNDS[round - 1].dbl ? "Теперь меняются парами" : "Раунд " + (round + 1) + " из " + SHELL_ROUNDS.length + ". Следи за кольцом", 1900);
    // Первый показ и смену числа бокалов оставляем медленными.
    const teach = round === 0 || R.n !== SHELL_ROUNDS[round - 1].n;
    await wait(teach ? 500 : 160); if (!alivep(t)) return;
    await lift(ringG, true, teach ? 360 : 220); await wait(teach ? 750 : 480); if (!alivep(t)) return;
    await lift(ringG, false, 220); await wait(140); if (!alivep(t)) return;
    state = "shuffle"; let last = null;
    for (let s = 0; s < R.swaps; s++){
      const P = pairs(R.n, R.dbl, last); last = P[0]; whoosh(s % 5);
      await Promise.all(P.map(([x, y]) => swap(bySlot(x), bySlot(y), R.ms))); if (!alivep(t)) return;
      await wait(40);
    }
    if (R.paw){ await wait(250); await pawSwap(t); if (!alivep(t)) return; }
    state = "pick"; wrap.classList.add("pick"); haptic(6);
    if (round === SHELL_ROUNDS.length - 1 && perk("ring", 2)){ const rg = gobs.find(g => g.ring); if (rg){ rg.el.classList.add("ringhint"); levelTime.delay(() => rg.el.classList.remove("ringhint"), 950); } }
    lvBanner(area, "Где кольцо?");
  }
  async function pick(g){
    if (state !== "pick" || !alive) return;
    state = "reveal"; wrap.classList.remove("pick"); const t = tok, ok = g.ring;
    await lift(g, true, 300); if (!alivep(t)) return;
    const [x, y] = centerOf(g.el);
    if (ok){ found++; upd(); snd.collect(true); haptic(14); FX.burst(x, y + gw*.5, {emojis: ["✨", "💍"], n: 10, size: [12, 22], grav: 160}); flashBanner(area, pick.okLines[Math.floor(Math.random()*pick.okLines.length)], 1400); }
    else { snd.wrong(); haptic(30); shake(g.el, 4); const r = gobs.find(x => x.ring); await wait(300); await lift(r, true, 280); flashBanner(area, "Кольцо было тут", 1400); await wait(650); if (!alivep(t)) return; await lift(r, false, 220); }
    await wait(ok ? 450 : 180); if (!alivep(t)) return;
    await lift(g, false, 200); await wait(120); if (!alivep(t)) return;
    playRound();
  }
  pick.okLines = ["Нашла", "Глаз не обманешь", "Кольцо твоё", "Деймон в шоке"];
  function end(){
    alive = false; state = "end";
    const N = SHELL_ROUNDS.length, st = RING_GOALS.filter(goal => found >= goal).length;
    area.remark=found===N ? "Все колечки наши!" : found ? "Нашли "+found+" из "+N+"!" : "Как же быстро их прячут…";
    levelTime.delay(() => done(st, `Верных ответов — ${found} из ${N}.`), 500);
  }
  watchField(area,layout);
  area.__shell = {get gobs(){ return gobs; }, get state(){ return state; }, get round(){ return round; }, get found(){ return found; }};
  build(3);
  intro(area, LEVELS[1], `Следи за бокалом с кольцом и коснись его после перемешивания. Найди кольцо хотя бы ${RING_GOALS[0]} раза за семь раундов.`, () => { playRound(); });
  return () => { alive = false; tok++;  };
}

