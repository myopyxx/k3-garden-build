/* ---------- 11: гроза (ивент «Ссора», примирение) ---------- */
/* три фазы. Отчуждение: кошки сидят по краям дивана, между ними холодный ветер. Тёплую нить ведут пальцем от одной к другой, резкий рывок её рвёт.
   Сближение: каждая донесённая нить сдвигает кошек ближе, дождь редеет, шкатулка из глухой становится чистой, кончик нити идёт за пальцем всё легче.
   Синхронность: снимок порван пополам. Половинки сводят пальцем или держат двумя пальцами сразу, и они защёлкиваются магнитом */
function lvlStorm(area, done){
  const nameFont = "400 20px " + getComputedStyle(document.documentElement).getPropertyValue("--script");
  const C = setupCanvas(area), {cv, g} = C;
  const NEED = 4, GEN = {alisa: "Алисы", lapula: "Лапули"};
  let VMAX = 1050, VDARK = 780;
  let t = 0, last = 0, raf, alive = false, ended = false, flash = 0, stage = "thread", succ = 0, snaps = 0, from = 0, dark = 0, thunderAt = 0, updT = 0, plaid = -1, joined = 0, holdBoth = 0, helped = false, rainN = 46, flick = 0;
  const cat = (c, side, key) => ({c, side, key, name: c.name, x: 0, tx: 0, look: 0, puff: 0, warm: 0});
  const L = cat(CONFIG.alisa, -1, "alisa"), R = cat(CONFIG.lapula, 1, "lapula");
  let seatY = 0, sofaL = 0, sofaR = 0;
  const geo = () => { seatY = Math.round(C.H*.6); sofaL = Math.max(14,(C.W-Math.min(1040,C.H*1.38))/2); sofaR = C.W-sofaL; };
  const spot = k => { const a0 = sofaL + 62, b0 = sofaR - 62, a1 = C.W/2 - 37, b1 = C.W/2 + 37; return [a0 + (a1 - a0)*k, b0 + (b1 - b0)*k]; };
  geo(); { const [a, b] = spot(0); L.x = L.tx = a; R.x = R.tx = b; }
  const rain = Array.from({length: 46}, () => ({x: Math.random(), y: Math.random(), v: .6 + Math.random()*.6}));
  const wind = Array.from({length: 12}, () => ({x: Math.random(), y: Math.random(), v: .5 + Math.random()*.7, l: 18 + Math.random()*34}));
  const bar = document.createElement("div"); bar.className = "phasebar"; bar.setAttribute("aria-hidden", "true"); bar.innerHTML = '<i class="on"></i><i></i><i></i>'; area.appendChild(bar);
  const phase = n => bar.querySelectorAll("i").forEach((x, i) => x.classList.toggle("on", i <= n));
  const upd = () => stat("🧶", succ + "/" + NEED, "💔", snaps);
  upd();
  const src = () => from ? R : L, dst = () => from ? L : R;
  const chest = c => [c.x, seatY - 46];
  const visc = () => helped ? .5 : [.12, .18, .27, .4][Math.min(3, succ)];       /* вязкость: сначала кончик нити заметно отстаёт от пальца */
  let th = null;
  const loc = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  /* звук ливня внутри уровня: тише и чище с каждой нитью */
  let rs = null;
  function rainStart(){ if (rs || !ensureRunning()) return; const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1300; const gg = ctx.createGain(); gg.gain.value = .0001;
    s.connect(lp).connect(gg).connect(sfxBus); s.start(); gg.gain.setTargetAtTime(.032, ctx.currentTime, .8); rs = {s, lp, gg}; }
  function rainLevel(k){ rainN = Math.round(46*(.2 + .8*k)); if (rs){ rs.gg.gain.setTargetAtTime(.006 + .026*k, ctx.currentTime, .9); rs.lp.frequency.setTargetAtTime(1300 + (1 - k)*2600, ctx.currentTime, .9); } }
  function rainStop(){ if (!rs) return; const r = rs; rs = null; try { r.gg.gain.setTargetAtTime(.0001, ctx.currentTime, .4); setTimeout(() => { try { r.s.stop(); } catch(e){} }, 1600); } catch(e){} }
  /* половинки снимка */
  const halves = [{x: 0, y: 0, w: 70, h: 88, rot: -9, c: L, id: null, ox: 0, oy: 0}, {x: 0, y: 0, w: 70, h: 88, rot: 8, c: R, id: null, ox: 0, oy: 0}];
  const placeHalves = () => { halves[0].x = C.W*.12; halves[0].y = C.H*.74; halves[1].x = C.W*.88 - 70; halves[1].y = C.H*.71; };
  let joinT = null;
  C.layout=old=>{
    const before=spot(0), previousY=seatY;
    geo();
    const after=spot(0), sx=(after[1]-after[0])/(before[1]-before[0]);
    const mapX=x=>after[0]+(x-before[0])*sx;
    const target=spot(succ/NEED);
    [L,R].forEach((cat,i)=>{cat.x=mapX(cat.x); cat.tx=target[i];});
    if(th){
      th.tx=mapX(th.tx); th.ty+=seatY-previousY;
      th.fx=mapX(th.fx); th.fy+=seatY-previousY;
      th.v=0; th.lt=levelTime.now(); th.rebase=true;
    }
    if(stage!=="thread"){
      for(const h of halves){
        h.x=Math.max(4,Math.min(C.W-h.w-4,(h.x+h.w/2)*C.W/old.W-h.w/2));
        h.y=Math.max(4,Math.min(C.H-h.h-6,(h.y+h.h/2)*C.H/old.H-h.h/2));
        h.id=null;
      }
      holdBoth=0;
      if(joinT){
        joinT.ax=C.W/2-70; joinT.bx=C.W/2;
        joinT.y=Math.min(C.H-94,joinT.y*C.H/old.H);
        if(stage==="cover"){
          halves[0].x=joinT.ax; halves[1].x=joinT.bx;
          halves.forEach(h=>h.y=joinT.y);
        }
      }
    }
    draw();
  };
  fieldKey(area,key=>{
    if(!alive) return false;
    if(stage==="thread"){
      if(!th && (key===" "||key==="Enter")){
        const [x,y]=chest(src());
        th={id:-1,fx:x,fy:y,tx:x,ty:y,v:0,lt:levelTime.now(),prog:0,step:0,warn:0};
      } else if(th?.id===-1 && (key==="ArrowLeft"||key==="ArrowRight")){
        th.fx=Math.max(0,Math.min(C.W,th.fx+(key==="ArrowLeft"?-1:1)*26));
      } else return false;
    } else if(stage==="photo"){
      const delta={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]}[key];
      if(!delta) return false;
      const h=halves[0];
      h.x=Math.max(4,Math.min(C.W-h.w-4,h.x+delta[0]));
      h.y=Math.max(C.H*.3,Math.min(C.H-h.h-6,h.y+delta[1]));
      checkJoin();
    } else return false;
  });
  cv.addEventListener("pointerdown", e => {
    if (!alive) return; const [x, y] = loc(e);
    if (stage === "thread"){
      if (th) return; const s = src(), [cx, cy] = chest(s);
      if (Math.hypot(x - cx, y - cy) > 72){ s.warm = 1; return; }
      th = {id: e.pointerId, fx: x, fy: y, tx: cx, ty: cy, v: 0, lt: levelTime.now(), prog: 0, step: 0, warn: 0}; try { cv.setPointerCapture(e.pointerId); } catch(_){}
      haptic(6); if (ensureRunning()) fmBell({f: 523.25, dur: .4, peak: .05, send: .3});
    } else if (stage === "photo"){
      const h = halves.find(q => q.id === null && x > q.x - 16 && x < q.x + q.w + 16 && y > q.y - 16 && y < q.y + q.h + 16); if (!h) return;
      h.id = e.pointerId; h.ox = x - h.x; h.oy = y - h.y; try { cv.setPointerCapture(e.pointerId); } catch(_){} snd.tap(); haptic(6);
    }
  });
  cv.addEventListener("pointermove", e => {
    if (!alive) return; const [x, y] = loc(e);
    if (th && e.pointerId === th.id){
      const now = levelTime.now(), dt = Math.max(.008, (now - th.lt)/1000), vv = Math.hypot(x - th.fx, y - th.fy)/dt; th.lt = now;
      th.v = th.rebase ? 0 : th.v*.6 + vv*.4; th.rebase=false; th.fx = x; th.fy = y;
      const lim = dark > 0 ? VDARK : VMAX;
      if (th.v > lim*.78 && !th.warn){ th.warn = 1; haptic(3); } else if (th.v < lim*.55) th.warn = 0;
      if (th.v > lim) snapThread();
    }
    const h = halves.find(q => q.id === e.pointerId);
    if (h && stage === "photo"){ h.x = Math.max(4, Math.min(C.W - h.w - 4, x - h.ox)); h.y = Math.max(C.H*.3, Math.min(C.H - h.h - 6, y - h.oy)); checkJoin(); }
  });
  const up = e => { if (th && e.pointerId === th.id) th = null; halves.forEach(h => { if (h.id === e.pointerId) h.id = null; }); };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(t => cv.addEventListener(t, up));
  function snapThread(){
    if (!th) return; const r0 = cv.getBoundingClientRect(); snaps++; upd();
    FX.burst(r0.left + th.tx, r0.top + th.ty, {emojis: ["✨"], n: 8, size: [8, 14], speed: [90, 220], grav: 260, life: [.4, .8]});
    snd.snap(); haptic([10, 30, 10]); shake(area, 4); th = null;
    if (snaps === 1 || snaps === 4) lvBanner(area, "Слишком резко, нить порвалась. Веди медленнее");
  }
  function delivered(){
    const d = dst(), s = src(); th = null; succ++; upd(); d.look = 1; s.look = 1; d.warm = 1;
    const r0 = cv.getBoundingClientRect(), [x, y] = chest(d);
    FX.burst(r0.left + x, r0.top + y - 20, {emojis: ["🤍", "✨"], n: 7, size: [12, 20], speed: [60, 150], grav: -40, life: [.8, 1.2]});
    snd.collect(succ === NEED); haptic([8, 26, 12]);
    const [a, b] = spot(succ/NEED); L.tx = a; R.tx = b;
    musicMuffle(1 - succ/NEED, .8); rainLevel(1 - succ/NEED);
    from = 1 - from;
    if (succ === 1) phase(1);
    if (succ === 2) thunderAt = t + 1.6;
    if (succ >= NEED){ stage = "photo"; phase(2); placeHalves(); levelTime.delay(() => { if (!ended) lvBanner(area, "Снимок порван пополам. Сведи половинки"); }, 600); }
    else lvBanner(area, "Дошла. Теперь от " + GEN[src().key]);
  }
  /* поворот: гром гасит свет на 4,5 с, нить еле видна, рвётся легче */
  function thunder(){
    flash = 1; dark = 4.5; snd.thunder(); shake(area, 9); haptic(40); [L, R].forEach(c => c.puff = 1);
    lvBanner(area, "Гром, свет погас. Веди ещё медленнее");
  }
  function checkJoin(){
    if (joined) return; const [a, b] = halves, gx = b.x - (a.x + a.w), gy = Math.abs(a.y - b.y);
    if (Math.abs(gx) < 30 && gy < 36) startJoin();
  }
  function startJoin(){
    if (joined) return; joined = 1; halves.forEach(h => h.id = null); stage = "join";
    const cx = C.W/2, cy = Math.min(C.H*.74, (halves[0].y + halves[1].y)/2); joinT = {ax: cx - 70, bx: cx, y: cy};
    snd.bassChord(); haptic([12, 30, 20]);
  }
  function finishJoin(){
    stage = "cover"; flash = .7; plaid = 0; const r0 = cv.getBoundingClientRect();
    FX.burst(r0.left + C.W/2, r0.top + joinT.y + 44, {emojis: ["💞", "✨"], n: 14, size: [14, 24], grav: -40, life: [1, 1.6]});
    const p1 = startPurr(.2); setTimeout(() => p1 && p1.stop(), 2600);
    levelTime.delay(() => { if (!ended) lvBanner(area, "Помирились. Плед общий"); }, 300);
    levelTime.delay(finishStorm, 2300);
  }
  const warmth = levelGlow(g,4,70,"rgba(255,214,140,.32)");
  const threadLight = levelGlow(g,0,16,"rgba(255,240,200,.9)");
  const paperSky = g.createLinearGradient(0,0,0,halves[0].h-26);
  paperSky.addColorStop(0,"#2a2050"); paperSky.addColorStop(1,"#5a2f62");
  let wall, sky, lightning, skyHeight, skyCalm;
  function drawCat(c){
    const look = c.look > 0, dir = look ? -c.side : c.side, s = 1 + c.puff*.12, x = c.x, y = seatY;
    if (c.warm > 0 || (stage === "thread" && c === src() && !th)){
      warmth(x,y-46,c.warm > 0 ? c.warm : .55 + .45*Math.sin(t*4));
    }
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(0, 2, 36, 7, 0, 0, 7); g.fill();
    drawSeated(g,c.c,c.side,dir*2.5,look && stage !== "thread" ? .55 : 1,c.puff > .3 ? 1.25 : 1);
    g.restore();
    g.font = nameFont; g.textAlign = "center"; g.fillStyle = "rgba(255,255,255,.72)"; g.fillText(c.name, x, y + 46); g.textAlign = "left";
  }
  function drawHalf(h, side, joinedNow){
    g.save(); g.translate(h.x + h.w/2, h.y + h.h/2); g.rotate(h.rot*Math.PI/180);
    const w = h.w, H = h.h, x0 = -w/2, y0 = -H/2;
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x0 + 3, y0 + 5, w, H);
    g.beginPath();
    if (side === 0){ g.moveTo(x0, y0); g.lineTo(x0 + w, y0); for (let i = 1; i <= 8; i++) g.lineTo(x0 + w + (i % 2 ? -5 : 0), y0 + H*i/8); g.lineTo(x0, y0 + H); }
    else { g.moveTo(x0 + w, y0); g.lineTo(x0, y0); for (let i = 1; i <= 8; i++) g.lineTo(x0 + (i % 2 ? -5 : 0), y0 + H*i/8); g.lineTo(x0 + w, y0 + H); }
    g.closePath(); g.fillStyle = "#f4efe6"; g.fill();
    const ix = side === 0 ? x0 + 8 : x0 + 2, iw = w - 10, iy = y0 + 8, ih = H - 26;
    g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip();
    g.translate(ix,iy);
    g.fillStyle = paperSky; g.fillRect(0,0,iw,ih);
    // Оставляем обе мордочки целыми по разные стороны рваного края.
    g.translate(iw*(side ? .43 : .57),ih-3);
    const scale = Math.min((ih-5)/111,iw/92);
    g.scale(scale,scale);
    drawSeated(g,h.c.c,side ? 1 : -1,side ? -2 : 2);
    g.restore();
    if (!joinedNow && stage === "photo"){ g.strokeStyle = `rgba(245,200,76,${(.35 + .3*Math.sin(t*5)).toFixed(2)})`; g.lineWidth = 2; g.strokeRect(x0 - 4, y0 - 4, w + 8, H + 8); }
    g.restore();
  }
  function draw(){
    geo();
    const W = C.W, H = C.H, calm = succ/NEED;
    const wx = W*.2, wy = H*.06, ww = W*.6, wh = H*.28;
    if (skyHeight !== H){
      skyHeight = H; skyCalm = null;
      wall = g.createLinearGradient(0,0,0,H);
      wall.addColorStop(0,"#141228"); wall.addColorStop(.7,"#1d1530"); wall.addColorStop(1,"#0c0a14");
      lightning = g.createLinearGradient(0,wy,0,wy+wh);
      lightning.addColorStop(0,"#dce6ff"); lightning.addColorStop(1,"rgba(220,230,255,0)");
    }
    if (skyCalm !== calm){
      skyCalm = calm;
      sky = g.createLinearGradient(0,wy,0,wy+wh);
      sky.addColorStop(0,mixHex("#0c1430","#2a2a5a",calm));
      sky.addColorStop(1,mixHex("#1a2440","#5a3a6a",calm));
    }
    g.fillStyle = wall; g.fillRect(0,0,W,H);
    g.fillStyle = sky; g.fillRect(wx,wy,ww,wh);
    if (flash > 0){
      g.save(); g.globalAlpha = .3 + flash*.7;
      g.fillStyle = lightning; g.fillRect(wx,wy,ww,wh); g.restore();
    }
    if (calm >= 1){ g.fillStyle = "rgba(243,227,176,.9)"; g.beginPath(); g.arc(wx + ww*.72, wy + wh*.36, 12, 0, 7); g.fill(); }
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); g.strokeStyle = "rgba(170,190,255,.35)"; g.lineWidth = 1;
    for (let i = 0; i < rainN; i++){ const r = rain[i], x = wx + r.x*ww, y = wy + r.y*wh; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 14); g.stroke(); } g.restore();
    g.strokeStyle = "#0a0812"; g.lineWidth = 6; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 3; g.beginPath(); g.moveTo(wx + ww/2, wy); g.lineTo(wx + ww/2, wy + wh); g.moveTo(wx, wy + wh/2); g.lineTo(wx + ww, wy + wh/2); g.stroke();
    const sy = seatY;
    g.fillStyle = "#3a1630"; rrect(g, sofaL, sy - 120, sofaR - sofaL, 90, 22); g.fill();
    g.fillStyle = "#4a1f3a"; rrect(g, sofaL, sy - 6, sofaR - sofaL, 58, 16); g.fill();
    g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(sofaL + 10, sy - 4, sofaR - sofaL - 20, 4);
    g.fillStyle = "#2e1026"; rrect(g, sofaL - 6, sy - 64, 30, 116, 14); g.fill(); rrect(g, sofaR - 24, sy - 64, 30, 116, 14); g.fill();
    /* холодный ветер между ними, стихает с каждой нитью */
    if (stage === "thread"){ g.strokeStyle = `rgba(200,215,255,${(.22*(1 - calm)).toFixed(3)})`; g.lineWidth = 1.4; g.lineCap = "round";
      wind.forEach(w => { const x = L.x + 30 + w.x*(R.x - L.x - 60), y = sy - 120 + w.y*90; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w.l*(1 - calm*.6), y + 3); g.stroke(); }); }
    drawCat(L); drawCat(R);
    if (th){
      const [sx, sy2] = chest(src()), lim = dark > 0 ? VDARK : VMAX, ten = Math.max(0, Math.min(1, (th.v/lim - .45)/.5)), col = mixHex("#f5c84c", "#ff5a6a", ten);
      const mx = (sx + th.tx)/2, my = (sy2 + th.ty)/2 + 26*(1 - visc()), a = dark > 0 ? .35 + flick*.65 : 1;
      g.lineCap = "round"; g.strokeStyle = col; g.globalAlpha = .2*a; g.lineWidth = 8; g.beginPath(); g.moveTo(sx, sy2); g.quadraticCurveTo(mx, my, th.tx, th.ty); g.stroke();
      g.globalAlpha = .95*a; g.lineWidth = 2.2; g.beginPath(); g.moveTo(sx, sy2); g.quadraticCurveTo(mx, my, th.tx, th.ty); g.stroke(); g.globalAlpha = 1;
      threadLight(th.tx,th.ty);
    }
    if (stage === "photo" || stage === "join" || stage === "cover"){ drawHalf(halves[0], 0, stage !== "photo"); drawHalf(halves[1], 1, stage !== "photo"); }
    if (plaid >= 0){
      const k = Math.min(1, plaid), py = sy - 150 + k*100, x0 = Math.min(L.x, R.x) - 52, x1 = Math.max(L.x, R.x) + 52;
      g.save(); g.globalAlpha = Math.min(1, k*2);
      g.fillStyle = "#7a1c2e"; rrect(g, x0, py, x1 - x0, 64, 18); g.fill();
      g.strokeStyle = "rgba(245,200,76,.35)"; g.lineWidth = 2; for (let i = x0 + 14; i < x1; i += 22){ g.beginPath(); g.moveTo(i, py + 4); g.lineTo(i, py + 60); g.stroke(); }
      for (let j = py + 16; j < py + 60; j += 18){ g.beginPath(); g.moveTo(x0 + 4, j); g.lineTo(x1 - 4, j); g.stroke(); }
      g.restore();
    }
    if (dark > 0){ g.fillStyle = `rgba(4,3,10,${(.62*(1 - flick)*Math.min(1, dark)).toFixed(3)})`; g.fillRect(0, 0, W, H); }
    if (flash > 0){ g.fillStyle = `rgba(230,236,255,${flash*.5})`; g.fillRect(0, 0, W, H); }
  }
  function frame(now){ try { frameBody(now); } catch(err){ console.warn(err); if (!ended) raf = levelTime.frame(frame); } }
  function frameBody(now){
    const dt = Math.min(.04, (now - last)/1000); last = now;
    rain.forEach(r => { r.y += r.v*dt*1.6; if (r.y > 1){ r.y = -.1; r.x = Math.random(); } });
    wind.forEach(w => { w.x += w.v*dt*.5; if (w.x > 1){ w.x = 0; w.y = Math.random(); } });
    flash = Math.max(0, flash - dt*1.8);
    if (alive){
      t += dt;
      [L, R].forEach(c => { c.x += (c.tx - c.x)*Math.min(1, dt*5); c.puff = Math.max(0, c.puff - dt*1.2); c.warm = Math.max(0, c.warm - dt*1.4); c.look = Math.max(stage === "thread" ? 0 : 1, c.look - dt*.35); });
      if (thunderAt && t >= thunderAt){ thunderAt = 0; thunder(); }
      if (dark > 0){ dark -= dt; flick = Math.max(0, flick - dt*3); if (Math.random() < dt*.9) flick = .8; }
      if (!helped && t > 100 && stage === "thread"){ helped = true; VMAX = VDARK = 1e9; lvBanner(area, "Ветер стих. Теперь нить не порвётся"); }
      if (th){ const k = 1 - Math.pow(1 - visc(), dt*60); th.tx += (th.fx - th.tx)*k; th.ty += (th.fy - th.ty)*k;
        const [sx, sy] = chest(src()), [dx, dy] = chest(dst()), total = Math.hypot(dx - sx, dy - sy), rest = Math.hypot(dx - th.tx, dy - th.ty), p = Math.max(0, Math.min(1, 1 - rest/total));
        const st = Math.floor(p*6); if (st > th.step){ th.step = st; snd.tick(Math.min(.97, .3 + p*.65)); haptic(3); }
        th.prog = p; if (rest < 44) delivered(); }
      if (stage === "photo"){ const both = halves[0].id !== null && halves[1].id !== null; holdBoth = both ? holdBoth + dt : 0; if (holdBoth > .6) startJoin(); }
      if (stage === "join"){ const [a, b] = halves, k = Math.min(1, dt*9); a.x += (joinT.ax - a.x)*k; b.x += (joinT.bx - b.x)*k; a.y += (joinT.y - a.y)*k; b.y += (joinT.y - b.y)*k; a.rot += (0 - a.rot)*k; b.rot += (0 - b.rot)*k;
        if (Math.abs(a.x - joinT.ax) + Math.abs(b.x - joinT.bx) + Math.abs(a.y - joinT.y) < 1.2) finishJoin(); }
      if (stage === "cover") plaid += dt*1.6;
      updT -= dt; if (updT <= 0){ upd(); updT = .3; }
    }
    draw();
    if (!ended) raf = levelTime.frame(frame);
  }
  function restore(){ rainStop(); musicMuffle(muffleBase, .8); bar.remove(); }
  function finishStorm(){
    if (ended) return; ended = true; alive = false; levelTime.cancel(raf); restore();
    const secs = Math.round(t), st = snaps <= 1 && t <= 80 ? 3 : snaps <= 3 ? 2 : 1;
    area.remark=snaps===0 ? "Нить не порвалась!" : "Нить порвалась, а мы всё равно вместе.";
    done(st, `Помирились за ${secs} с, нить порвалась ${snaps} ${plural(snaps, "раз", "раза", "раз")}.`);
  }
  area.__storm = { L, R, halves, get seatY(){ return seatY; }, get stage(){ return stage; }, get succ(){ return succ; }, get snaps(){ return snaps; }, get alive(){ return alive; }, get t(){ return t; },
    get src(){ return chest(src()); }, get dst(){ return chest(dst()); }, get thread(){ return th; }, get dark(){ return dark; } };
  raf = levelTime.frame(tt => { last = tt; frame(tt); });
  const memory=S.duet?.heart ? "Помнишь сердце из двух огоньков? Теперь соедини кошек." :
    S.duet?.passes>=3 ? "Помнишь, как вы передавали огонёк? Помоги им снова быть вместе." : "Алиса и Лапуля дуются по краям дивана.";
  intro(area, LEVELS[10], memory + " Медленно веди нить от светящейся кошки к другой. В конце сведи половинки снимка.", () => {
    alive = true; rainStart(); musicMuffle(1, .6); lvBanner(area, "Веди нить от Алисы. Медленно");
  });
  return () => { alive = false; ended = true; levelTime.cancel(raf); restore(); };
}

