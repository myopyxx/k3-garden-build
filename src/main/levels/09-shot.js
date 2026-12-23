/* ---------- 9: длинная выдержка (рисуй светом) ---------- */
const SHOT_GOALS = [36, 56, 74];
function lvlShot(area, done){
  const C = setupCanvas(area), {cv, g} = C;
  const exposures=[];
  const strip = document.createElement("div"); strip.className = "shotstrip"; area.appendChild(strip);
  const slots = [0,1,2].map(i => { const s = document.createElement("div"); s.className = "shotslot"; s.innerHTML = `<div class="sph"></div><span class="num">кадр ${i+1}</span>`; strip.appendChild(s); return s; });
  const SH = [
    {name:"сердце", speed:150, lights:1},
    {name:"месяц", speed:182, lights:1},
    {name:"кошка", speed:158, lights:2}
  ];
  let guidePath, trailPaths = [], gapTime = 0, gapClosed = 0;
  let F, S0, shot = -1, phase = "idle", pt = 0, open = false, trail = [], lights = [], scores = [], last = 0, raf, ended = false, prevPos = [], openT = 0, flash = 0, cd = 0;
  const frameRect = (size=C) => {
    const h=Math.max(1,size.H-120), w=Math.min(size.W-32,h*1.35);
    return {x:(size.W-w)/2,y:12,w,h};
  };
  // У каждого огонька свой штрих. Не соединяем их друг с другом или через паузу затвора.
  function tracePoint(p){
    const path = trailPaths[p.li];
    if (p.start) path.moveTo(p[0], p[1]);
    else path.lineTo(p[0], p[1]);
  }
  // Move the guide, already exposed trail and the remaining light paths together.
  // Keep the same indices and exposure time, even in the middle of a shot.
  C.layout=old=>{
    const f=frameRect(), before=frameRect(old);
    const scale=Math.min(f.w,f.h)/Math.min(before.w,before.h);
    const x=v=>C.W/2+(v-old.W/2)*scale;
    const y=v=>f.y+f.h/2+(v-before.y-before.h/2)*scale;
    const project=p=>{p[0]=x(p[0]);p[1]=y(p[1]);};
    setStencil(Math.max(0,shot));
    for(const light of lights){
      light.x=x(light.x); light.y=y(light.y);
      light.tail.forEach(project);
      for(const point of light.path){point.x=x(point.x);point.y=y(point.y);}
    }
    prevPos.forEach(project);
    trailPaths = lights.map(() => new Path2D());
    trail.forEach(p => { project(p); tracePoint(p); });
    // При изменении высоты панели Safari canvas очищается до следующего кадра.
    if (!levelTime.paused) paintShot();
  };
  function stencil(kind){
    const f = frameRect(), size = Math.min(f.w, f.h)*.66, cx = f.x + f.w/2, cy = f.y + f.h*.5;
    const T = ([u, v]) => [cx + u*size/2, cy - v*size/2];
    if (kind === 0){ const pts = []; for (let i=0;i<=360;i++){ const t = i/360*Math.PI*2; pts.push([16*Math.pow(Math.sin(t),3)/17, (13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t) + 2)/17]); }
      const all = pts.map(T); return {loop: all, parts: [all.slice(0, 181), all.slice(180).reverse()]}; }
    if (kind === 1){
      const c2 = [.38, .16], r1 = 1, r2 = .84, d = Math.hypot(c2[0], c2[1]), aa = (r1*r1 - r2*r2 + d*d)/(2*d), hh = Math.sqrt(r1*r1 - aa*aa);
      const ux = c2[0]/d, uy = c2[1]/d, bx = ux*aa, by = uy*aa, P1 = [bx - uy*hh, by + ux*hh], P2 = [bx + uy*hh, by - ux*hh];
      const arc = (cx2, cy2, r, a0, a1, dir) => { const out = []; let da = a1 - a0; if (dir > 0 && da < 0) da += Math.PI*2; if (dir < 0 && da > 0) da -= Math.PI*2; for (let i=0;i<=120;i++){ const a = a0 + da*i/120; out.push([cx2 + Math.cos(a)*r, cy2 + Math.sin(a)*r]); } return out; };
      const o0 = Math.atan2(P1[1], P1[0]), o1 = Math.atan2(P2[1], P2[0]);
      const outer = arc(0, 0, 1, o0, o1, 1);
      const i0 = Math.atan2(P2[1] - c2[1], P2[0] - c2[0]), i1 = Math.atan2(P1[1] - c2[1], P1[0] - c2[0]);
      const inner = arc(c2[0], c2[1], r2, i0, i1, -1);
      const Ot = outer.map(p => T([p[0]*.95 - .12, p[1]*.95])), It = inner.map(p => T([p[0]*.95 - .12, p[1]*.95]));
      const half = Math.floor(Ot.length/2);
      return {loop: Ot.concat(It), parts: [Ot.slice(0, half + 1), Ot.slice(half), It]};
    }
    // От подбородка к макушке. Обе дорожки света стыкуются в тех же двух точках.
    const half = [[0,-.8],[-.47,-.72],[-.83,-.47],[-.97,-.12],[-.93,.26],[-.82,.48],
      [-.91,.86],[-.87,1.02],[-.66,.96],[-.42,.74]];
    const key = half.concat([[0,.81]], half.slice(1).reverse().map(([x,y])=>[-x,y]));
    const loop = catmull(key,true,11).map(T), mid = (loop.length-1)/2;
    return {loop, parts: [loop.slice(0, mid + 1).reverse(), loop.slice(mid)]};
  }
  function buildPath(seg, rand){
    const f = frameRect(), raw = [];
    const R = () => [f.x + f.w*(.08 + rand()*.84), f.y + f.h*(.08 + rand()*.84)];
    const wander = (a, b, k, out) => { const pts = [a]; for (let i=0;i<k;i++) pts.push(out && i === 0 ? [a[0] + (rand() - .5)*80, f.y + f.h + 60] : R()); pts.push(b); return catmull(pts, false, 18); };
    seg.forEach((s, i) => {
      if (s.wander){ const a = raw.length ? raw[raw.length - 1].p : s.from, b = s.to; wander(a, b, s.k || 2, s.out).forEach(p => raw.push({p, on:false})); }
      else s.pts.forEach(p => raw.push({p, on:true}));
    });
    const out = [];
    for (let i=1;i<raw.length;i++){ const a = raw[i-1], b = raw[i], L = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]), n = Math.max(1, Math.ceil(L/2));
      for (let k=0;k<n;k++) out.push({x: a.p[0] + (b.p[0] - a.p[0])*k/n, y: a.p[1] + (b.p[1] - a.p[1])*k/n, on: a.on && b.on}); }
    return out;
  }
  function setStencil(i){
    S0 = stencil(i);
    guidePath = new Path2D();
    S0.loop.forEach(([x,y], index) => index ? guidePath.lineTo(x,y) : guidePath.moveTo(x,y));
  }
  function setupShot(i){
    shot = i; setStencil(i);
    trail = []; prevPos = []; open = false; openT = 0;
    const f = frameRect(), rand = mulberry32(101 + i*17), P = S0.parts;
    const L = [f.x - 40, f.y + f.h*.3], Rr = [f.x + f.w + 40, f.y + f.h*.7];
    let paths;
    if (i === 0) paths = [buildPath([{wander:true, from:L, to:P[0][0], k:2}, {pts:P[0]}, {wander:true, to:P[1][0], k:3}, {pts:P[1]}, {wander:true, to:Rr, k:1}], rand)];
    else if (i === 1) paths = [buildPath([{wander:true, from:Rr, to:P[0][0], k:2}, {pts:P[0]}, {wander:true, to:P[2][0], k:2}, {pts:P[2]}, {wander:true, to:P[1][0], k:3}, {pts:P[1]}, {wander:true, to:L, k:1}], rand)];
    else {
      const A = buildPath([{wander:true, from:L, to:P[0][0], k:1}, {pts:P[0]}, {wander:true, to:[f.x - 50, f.y + f.h*.85], k:2}], rand);
      const B = buildPath([{wander:true, from:Rr, to:[f.x + f.w*.5, f.y + f.h*.2], k:3}, {wander:true, to:P[1][0], k:1}, {pts:P[1]}, {wander:true, to:[f.x + f.w + 50, f.y + f.h*.9], k:1}], rand);
      // Затвор общий. Короткий маршрут ждёт за кадром, чтобы оба огонька
      // пришли на макушку одновременно и не засветили середину мордочки.
      const gap = A.findIndex(p => p.on) - B.findIndex(p => p.on);
      const waitOutside = (path,count) => count <= 0 ? path :
        Array.from({length:count},() => ({...path[0]})).concat(path);
      paths = [waitOutside(A,-gap), waitOutside(B,gap)];
    }
    lights = paths.map(p => ({path: p, idx: 0, x: p[0].x, y: p[0].y, tail: []}));
    trailPaths = lights.map(() => new Path2D());
    phase = "ready"; pt = 0; cd = i === 0 ? 3 : 1; gapTime = gapClosed = 0;
    slots[i].classList.add("cur"); upd();
  }
  const sp = () => SH[shot].speed;
  function lightOn(){ return lights.some(l => l.idx < l.path.length && l.path[l.idx].on && inFrame(l.x, l.y)); }
  const inFrame = (x, y) => { const f = frameRect(); return x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h; };
  function setOpen(v){
    if (phase !== "run" || v === open) return; open = v; shutterSnd(v); haptic(v ? 12 : 6); if (v) openT = 0;
    levelTime.cancel(setOpen.iv); if (v) setOpen.iv = levelTime.delay(function tick(){ if (!open || phase !== "run" || ended || !cv.isConnected) return levelTime.cancel(setOpen.iv);
      /* огонёк на контуре: хрустальный тик, тон растёт по мере того, как рисунок заполняется. Мимо контура: сухой стрекот плёнки, пора отпускать */
      if (lightOn()){ const k = Math.max(...lights.map(l => l.idx/Math.max(1, l.path.length))); snd.tick(.1 + .9*Math.min(1, k)); haptic(3); } else snd.ratchet(.15); setOpen.iv=levelTime.delay(tick,160); }, 160);
    prevPos = [];
  }
  function score(){
    const pts = resample(S0.loop, 6), grid = new Map(), cell = 14, key = (x, y) => Math.floor(x/cell) + "," + Math.floor(y/cell);
    trail.forEach(p => { const k = key(p[0], p[1]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); });
    const near = (x, y, r) => { const cx = Math.floor(x/cell), cy = Math.floor(y/cell); for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++){ const a = grid.get((cx+i) + "," + (cy+j)); if (a) for (const p of a) if (Math.hypot(p[0] - x, p[1] - y) <= r) return true; } return false; };
    const cov = pts.length ? pts.filter(p => near(p[0], p[1], 10)).length/pts.length : 0;
    // Сохраняется лишь покрытие трафарета. Изображения и координаты касаний не нужны.
    exposures[shot]=Array.from({length:24},(_,i)=>{
      const part=pts.slice(Math.floor(i*pts.length/24),Math.floor((i+1)*pts.length/24));
      return Math.round(15*part.filter(p=>near(p[0],p[1],10)).length/Math.max(1,part.length));
    });
    const sg2 = new Map(); pts.forEach(p => { const k = key(p[0], p[1]); if (!sg2.has(k)) sg2.set(k, []); sg2.get(k).push(p); });
    const nearS = (x, y, r) => { const cx = Math.floor(x/cell), cy = Math.floor(y/cell); for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++){ const a = sg2.get((cx+i) + "," + (cy+j)); if (a) for (const p of a) if (Math.hypot(p[0] - x, p[1] - y) <= r) return true; } return false; };
    const spill = trail.length ? trail.filter(p => !nearS(p[0], p[1], 12)).length/trail.length : 0;
    // Оцениваем и рисунок, и паузы. В третьем кадре затвор общий для двух огней.
    // Держать его открытым весь кадр означает засветить все промежутки.
    return Math.min(cov*(1 - spill), gapTime > 0 ? gapClosed/gapTime : 1);
  }
  function develop(i, m){
    const f = frameRect(), snap = document.createElement("canvas"), side = Math.min(f.w, f.h);
    snap.width = 240; snap.height = 240; const s = snap.getContext("2d");
    const bgr = s.createRadialGradient(120, 150, 10, 120, 120, 200); bgr.addColorStop(0, "#1d1838"); bgr.addColorStop(1, "#05040a"); s.fillStyle = bgr; s.fillRect(0, 0, 240, 240);
    s.save(); s.scale(240/side, 240/side); s.translate(-(f.x + (f.w - side)/2), -(f.y + (f.h - side)/2)); drawTrail(s); s.restore();
    const ph = slots[i].querySelector(".sph"); ph.innerHTML = ""; const im = document.createElement("img"); im.alt = "Кадр " + (i+1); im.src = snap.toDataURL("image/jpeg", .85); ph.appendChild(im);
    slots[i].classList.remove("cur"); slots[i].classList.add("done"); slots[i].querySelector("span").textContent = Math.round(m*100) + "%";
    if (!reduced()){ im.animate([{filter:"brightness(2.4) contrast(.35) sepia(.5) blur(3px)", opacity:.4}, {filter:"brightness(1) contrast(1) sepia(0) blur(0)", opacity:1}], {duration:1800, easing:"cubic-bezier(.2,.7,.2,1)"});
      slots[i].animate([{transform:"translateY(-40px) scale(1.25) rotate(-6deg)", opacity:0}, {transform:"none", opacity:1}], {duration:800, easing: getComputedStyle(document.documentElement).getPropertyValue("--spring-pop").trim() || "ease-out"}); }
  }
  function finishShot(){
    phase = "done"; levelTime.cancel(setOpen.iv); if (open) open = false;
    const m = score(); scores.push(m); flash = .7; snd.camClick(); haptic([14, 45, 10]); levelTime.delay(() => snd.collect(m > .7), 430);
    if (!reduced()){ const fl = document.createElement("div"); fl.className = "flash"; area.appendChild(fl); fl.animate([{opacity: 0}, {opacity: .5, offset: .12}, {opacity: 0}], {duration: 460, easing: "ease-out"}).onfinish = () => fl.remove(); }
    if (Math.round(m*100) > (S.bestShot || 0)){ S.bestShot = Math.round(m*100); save(); }
    develop(shot, m);
    levelTime.delay(() => { if (ended) return; if (shot < 2) setupShot(shot + 1); else end(); }, 1700);
  }
  function end(){
    ended = true; levelTime.cancel(raf);
    const pct = scores.map(v => Math.round(v*100));
    const avg = Math.round(pct.reduce((a,b) => a+b, 0)/pct.length);
    const st = SHOT_GOALS.filter(goal => avg >= goal).length;
    if(st) {
      const cat=pct[2]>=SHOT_GOALS[2];
      area.keepsake={id:cat?"cat":"film",light:exposures[cat?2:1],film:exposures[1],score:avg};
    }
    area.remark="Лучший кадр — "+Math.max(...pct)+"%!";
    done(st, "Снимки " + pct.join("% · ") + "%. В среднем " + avg + "%.");
  }
  const STARS = Array.from({length:70}, () => [Math.random(), Math.random()*.7, Math.random()*1.2 + .3, Math.random()*6]);
  function drawScene(){
    const W = C.W, H = C.H, f = frameRect();
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#070814"); sky.addColorStop(.7, "#141634"); sky.addColorStop(1, "#1c1430");
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    STARS.forEach(([x, y, r, ph]) => { g.fillStyle = `rgba(255,255,255,${.25 + .25*Math.sin(pt*1.5 + ph)})`; g.fillRect(x*W, y*H, r, r); });
    // колесо обозрения и набережная
    const wx = W*.9, wy = f.y + f.h*.74, wr = Math.min(W, H)*.17;
    g.strokeStyle = "rgba(255,200,150,.07)"; g.lineWidth = 1.5; g.beginPath(); g.arc(wx, wy, wr, 0, 7); g.stroke();
    for (let i=0;i<12;i++){ const a = i/12*Math.PI*2 + pt*.05; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + Math.cos(a)*wr, wy + Math.sin(a)*wr); g.stroke();
      g.fillStyle = `rgba(255,${170 + (i%3)*25},120,${.12 + .08*Math.sin(pt*2 + i)})`; g.beginPath(); g.arc(wx + Math.cos(a)*wr, wy + Math.sin(a)*wr, 3, 0, 7); g.fill(); }
    g.fillStyle = "#06050c"; g.fillRect(0, f.y + f.h*.82, W, H);
    g.fillStyle = "rgba(255,190,120,.08)"; for (let i=0;i<9;i++) g.fillRect(i*W/9 + 8, f.y + f.h*.82 + 6 + Math.sin(pt + i)*1.5, 18, 2);
    if (open){ g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, 0, W, H); }
  }
  function drawGuide(){
    if (!S0) return;
    g.save(); g.setLineDash([3, 7]); g.strokeStyle = phase === "ready" ? "rgba(255,255,255,.42)" : "rgba(255,255,255,.2)"; g.lineWidth = 1.4;
    g.stroke(guidePath); g.restore();
    lights.forEach(l => {
      const look = phase === "ready" ? l.path.length : Math.round(sp()*1.0/2);
      g.fillStyle = phase === "ready" ? "rgba(255,230,180,.18)" : "rgba(255,230,180,.32)";
      for (let k = l.idx; k < Math.min(l.path.length, l.idx + look); k += 7){ const p = l.path[k]; g.fillRect(p.x - 1, p.y - 1, 2, 2); }
    });
  }
  function drawTrail(c=g){
    if (!trail.length) return;
    c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; c.lineJoin = "round";
    const pass = (lw, col) => { c.strokeStyle = col; c.lineWidth = lw; for (const path of trailPaths) c.stroke(path); };
    pass(14, "rgba(255,150,60,.10)"); pass(6, "rgba(255,190,110,.35)"); pass(2.2, "rgba(255,248,230,.95)");
    c.restore();
  }
  function drawLights(){
    g.save(); g.globalCompositeOperation = "lighter";
    lights.forEach(l => {
      l.tail.forEach((p, i) => { g.fillStyle = `rgba(255,210,150,${(i/l.tail.length)*.35})`; g.beginPath(); g.arc(p[0], p[1], 2 + i/l.tail.length*2, 0, 7); g.fill(); });
      if (l.idx >= l.path.length) return;
      const r = 22 + Math.sin(pt*30)*2, rg = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
      rg.addColorStop(0, "rgba(255,255,245,1)"); rg.addColorStop(.18, "rgba(255,220,150,.9)"); rg.addColorStop(1, "rgba(255,140,60,0)");
      g.fillStyle = rg; g.beginPath(); g.arc(l.x, l.y, r, 0, 7); g.fill();
      for (let k=0;k<4;k++){ const a = Math.random()*Math.PI*2, d = 6 + Math.random()*16; g.fillStyle = "rgba(255,230,170,.8)"; g.fillRect(l.x + Math.cos(a)*d, l.y + Math.sin(a)*d, 1.6, 1.6); }
    });
    g.restore();
  }
  function drawFinder(){
    const f = frameRect(), L = 22;
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2; g.lineCap = "round";
    [[f.x, f.y, 1, 1], [f.x + f.w, f.y, -1, 1], [f.x, f.y + f.h, 1, -1], [f.x + f.w, f.y + f.h, -1, -1]].forEach(([x, y, sx, sy]) => { g.beginPath(); g.moveTo(x, y + sy*L); g.lineTo(x, y); g.lineTo(x + sx*L, y); g.stroke(); });
    g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 1; const cx = f.x + f.w/2, cy = f.y + f.h/2; g.beginPath(); g.moveTo(cx - 8, cy); g.lineTo(cx + 8, cy); g.moveTo(cx, cy - 8); g.lineTo(cx, cy + 8); g.stroke();
    g.font = "600 9.5px Unbounded, sans-serif"; g.fillStyle = "rgba(255,255,255,.7)"; g.textBaseline = "top";
    g.fillText("B · f/1.8 · ISO 1600", f.x + 12, f.y + 10);
    const rt = shot >= 0 ? "КАДР " + (shot + 1) + "/3 · " + SH[shot].name.toUpperCase() : ""; g.textAlign = "right"; g.fillText(rt, f.x + f.w - 12, f.y + 10); g.textAlign = "left";
    if (open){ g.fillStyle = "#ff3048"; g.beginPath(); g.arc(f.x + 18, f.y + f.h - 16, 5, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.85)"; g.fillText(openT.toFixed(1).replace(".", ",") + "″", f.x + 30, f.y + f.h - 21); }
    if (phase === "ready"){ g.font = "600 44px Unbounded, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = `rgba(255,255,255,${.25 + (cd % 1)*.6})`; g.fillText(String(Math.ceil(cd)), cx, f.y + f.h*.12 + 20); g.textAlign = "left"; g.textBaseline = "alphabetic"; }
    if (flash > 0){ g.fillStyle = `rgba(255,255,255,${flash*.85})`; g.fillRect(0, 0, C.W, C.H); }
  }
  let lastCd = 4;
  function frame(now){ try { frameBody(now); } catch(err){ console.warn(err); if (!ended) raf = levelTime.frame(frame); } }
  function frameBody(now){
    const dt = Math.min(.05, (now - last)/1000); last = now; pt += dt; flash = Math.max(0, flash - dt*3);
    if (phase === "ready"){ cd -= dt*1.35; const c = Math.ceil(cd); if (c !== lastCd && c > 0){ lastCd = c; if (ensureRunning()) fmBell({f: 1318.5, dur:.25, peak:.08, send:.2}); }
      if (cd <= 0){ phase = "run"; lastCd = 4; if (ensureRunning()) fmBell({f: 1760, dur:.5, peak:.12, send:.3}); } }
    if (phase === "run"){
      if (open) openT += dt;
      if (!lightOn() && lights.some(l => l.idx < l.path.length && inFrame(l.x, l.y))){
        gapTime += dt;
        if (!open) gapClosed += dt;
      }
      lights.forEach((l, i) => {
        if (l.idx >= l.path.length) return;
        l.f = (l.f || 0) + sp()*dt/2; l.idx = Math.min(l.path.length, Math.floor(l.f));
        const p = l.path[Math.min(l.idx, l.path.length - 1)]; l.x = p.x; l.y = p.y;
        l.tail.push([l.x, l.y]); if (l.tail.length > 18) l.tail.shift();
        if (open){ const pv = prevPos[i] || [l.x, l.y], d = Math.hypot(l.x - pv[0], l.y - pv[1]), n = Math.max(1, Math.ceil(d/3));
          let first = true;
          for (let k=1;k<=n;k++){
            const x = pv[0] + (l.x - pv[0])*k/n, y = pv[1] + (l.y - pv[1])*k/n;
            if (!inFrame(x, y)) continue;
            const point = [x, y]; point.li = i;
            point.start = first && (!prevPos[i] || !inFrame(...prevPos[i]));
            tracePoint(point); trail.push(point); first = false;
          }
          prevPos[i] = [l.x, l.y]; }
      });
      if (lights.every(l => l.idx >= l.path.length)) finishShot();
    }
    paintShot();
    if (!ended) raf = levelTime.frame(frame);
  }
  function paintShot(){
    drawScene(); drawGuide(); drawTrail(); drawLights(); drawFinder();
  }
  const press = e => { if (e.target.closest && e.target.closest(".overlay")) return; setOpen(true); };
  const release = () => setOpen(false);
  cv.addEventListener("pointerdown", press); addEventListener("pointerup", release); addEventListener("pointercancel", release);
  const kd = e => { if (e.target.closest?.("button")) return; if (e.code === "Space" || e.key === "Enter"){ e.preventDefault(); setOpen(true); } }, ku = e => { if (e.code === "Space" || e.key === "Enter") setOpen(false); };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const upd = () => stat("📷", Math.max(1, shot + 1) + "/3");
  upd();
  area.__shot = { get on(){ return lightOn(); }, get phase(){ return phase; }, get shot(){ return shot; }, get scores(){ return scores; } };
  setStencil(0);
  raf = levelTime.frame(tt => { last = tt; frame(tt); });
  intro(area, LEVELS[8], `Держи палец на экране, пока огонёк идёт по пунктиру. На разрывах отпускай, иначе засветишь кадр. Цель — в среднем ${SHOT_GOALS[0]}% за три снимка.`, () => {
    setupShot(0); upd();
  });
  return () => { ended = true; levelTime.cancel(raf); levelTime.cancel(setOpen.iv); removeEventListener("pointerup", release); removeEventListener("pointercancel", release); removeEventListener("keydown", kd); removeEventListener("keyup", ku); };
}


