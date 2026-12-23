/* ---------- 7: без кольца (ведёшь солнце, Лапуля идёт в тени) ---------- */
/*garden:crossing.js*/
function lvlSun(area, done){
  const C = setupCanvas(area), {cv, g} = C;
  const crossing = sunCrossing(area,C);
  const D2R = Math.PI/180, AMIN = 14*D2R, AMAX = 166*D2R, OMEGA = 118*D2R, SPEED = 72;
  const BURN_UP = perk("shades", 7) ? .29 : .42, BURN_DOWN = .1, START = -70, END = 2580;
  const objs = [];
  const crypt = (x, w, h) => objs.push({k:"crypt", x, w, h, polys:[[[x,0],[x+w,0],[x+w,h*.72],[x+w/2,h],[x,h*.72]]]});
  const grave = (x, w, h) => objs.push({k:"grave", x, w, h, polys:[[[x,0],[x+w,0],[x+w,h*.8],[x+w*.82,h*.95],[x+w/2,h],[x+w*.18,h*.95],[x,h*.8]]]});
  const cypress = (x, w, h) => objs.push({k:"cypress", x, w, h, polys:[[[x,0],[x+w,0],[x+w*.7,h*.7],[x+w/2,h],[x+w*.3,h*.7]]]});
  const oak = (x, w, h) => { const cx = x + w/2, cy = h*.66, rx = w/2, ry = h*.34, ring = [];
    for (let i=0;i<12;i++){ const a = i/12*Math.PI*2; ring.push([cx + Math.cos(a)*rx, cy + Math.sin(a)*ry]); }
    objs.push({k:"oak", x, w, h, cx, cy, rx, ry, polys:[[[cx-8,0],[cx+8,0],[cx+6,cy],[cx-6,cy]], ring]}); };
  const angel = (x, w, h) => objs.push({k:"angel", x, w, h, polys:[[[x,0],[x+w,0],[x+w,h*.34],[x,h*.34]], [[x+w*.2,h*.34],[x+w*.8,h*.34],[x+w*.7,h*.84],[x+w*.5,h],[x+w*.3,h*.84]]]});
  // Две низкие галереи дают время перевести солнце через зенит.
  // Между ними тропу поочерёдно укрывают тени слева и справа.
  const firstArch = 560, lastArch = 2100;
  crypt(-95, 155, 194);
  grave(66, 26, 42);
  crypt(firstArch, 160, 46);
  oak(1190, 166, 198);
  angel(1340, 44, 150);
  grave(1450, 30, 45);
  cypress(1570, 72, 182);
  crypt(lastArch, 160, 46);
  grave(2540, 34, 54);
  const HOUSE = 2600;
  objs.push({k:"house", x:HOUSE, w:320, h:236, polys:[[[HOUSE,0],[HOUSE+320,0],[HOUSE+320,172],[HOUSE+160,236],[HOUSE,172]]]});

  let G = 0, cxS = 0, R = 0;
  const geo = () => { G = Math.round(C.H*.8); cxS = C.W/2; R = Math.min(C.W*.47, G*.84); };
  geo();
  const cot = a => Math.cos(a)/Math.sin(a);
  const proj = (poly, k) => { let lo = 1e9, hi = -1e9; for (const p of poly){ const v = p[0] - p[1]*k; if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi]; };
  function shadedAt(x, a){
    const k = cot(a);
    for (const o of objs){ if (x < o.x - 1000 || x > o.x + o.w + 1000) continue;
      for (const poly of o.polys){ const [lo, hi] = proj(poly, k); if (x >= lo + 3 && x <= hi - 3) return true; } }
    return false;
  }
  const sunPos = a => [cxS + R*Math.cos(a), G - R*Math.sin(a)];
  const CLOUDS = [{x0:1.25, y:.30, w:170, h:50, v:-15}, {x0:-.9, y:.18, w:130, h:40, v:11}];
  function cloudAt(c, t){ const span = C.W + 2*c.w; let x = c.x0*C.W + c.v*t; x = ((x + c.w) % span + span) % span - c.w; return [x, c.y*G]; }
  function cloudCover(t, a){ const [sx, sy] = sunPos(a); for (const c of CLOUDS){ const [x, y] = cloudAt(c, t); if (Math.abs(sx - x) < c.w*.36 && Math.abs(sy - y) < c.h*.55) return true; } return false; }

  let a = 90*D2R, target = a, t = 0, burn = 0, expT = 0, alive = false, ended = false, last = 0, raf, exposed = false, flash = 0;
  const GRACE = setOn("day") ? 1.2 : 0; let sunT = 0;
  // Шесть секунд на отражения, ещё две на передачу солнца обратно.
  const STORM_AT = START + (END - START)*.5, STORM_DUR = 8; let storm = -1;
  const smoke = [];
  let smokeClock = 0;
  let hissL = { set(){}, stop(){} };
  const catX = () => Math.min(END, START + SPEED*t);
  const cues = [
    [firstArch - 16, "Солнце к правому краю →"],
    [lastArch - 16, "Солнце к правому краю →"]
  ];
  const upd = () => stat("🔥", Math.round(burn*100) + "%", "🏠", Math.round((catX()-START)/(END-START)*100) + "%");
  upd();
  const setT = e => {
    const r = cv.getBoundingClientRect();
    if (crossing.active){ crossing.steer(e.clientX-r.left<r.width/2 ? 0 : 1); return; }
    // Крайние тени доступны без жеста от самой рамки Safari.
    const inset = e.pointerType === "touch" ? Math.min(34, r.width*.09) : 0;
    const k = Math.max(0, Math.min(1, (e.clientX - r.left - inset)/(r.width - 2*inset)));
    target = AMAX - k*(AMAX - AMIN);
  };
  const pd = e => { if (e.target.closest && e.target.closest(".overlay")) return; setT(e); };
  const pm = e => { if (alive) setT(e); };
  cv.addEventListener("pointerdown", pd); cv.addEventListener("pointermove", pm);
  const kd = e => {
    if (!alive || levelTime.paused || !["ArrowLeft","ArrowRight"].includes(e.key)) return;
    if (crossing.active) return crossing.steer(e.key==="ArrowLeft"?0:1);
    if (e.key === "ArrowLeft") target = Math.min(AMAX, a + 40*D2R);
    if (e.key === "ArrowRight") target = Math.max(AMIN, a - 40*D2R);
  };
  addEventListener("keydown", kd);
  const hint = document.createElement("div"); hint.className = "ghint"; hint.textContent = gardenLayout.matches ? "Веди курсор или нажимай ← и →" : "← Сдвинь солнце к левому краю"; area.appendChild(hint);

  // фон: холмы и ряд деревьев (детерминированно)
  const hill = (x, k) => 34 + 22*Math.sin(x*.006 + k) + 12*Math.sin(x*.017 + k*2.3) + 6*Math.sin(x*.041 + k);
  const treeH = i => { const s = Math.sin(i*12.9898)*43758.5453; return 40 + (s - Math.floor(s))*70; };

  const windowGlow = levelGlow(g,2,40,"rgba(255,180,90,.35)");
  const heatGlow = levelGlow(g,4,60,"rgba(255,110,60,.45)");
  const feather = g.createLinearGradient(-8,0,0,0);
  feather.addColorStop(0,"rgba(14,8,26,0)"); feather.addColorStop(1,"rgba(14,8,26,.78)");
  function shadowEdge(x,dir){
    g.save(); g.translate(x,G); g.scale(dir,1);
    g.fillStyle = feather; g.fillRect(-8,0,8,30); g.restore();
  }
  let ground, pathLight, groundHeight, groundY, pathK;
  function drawObj(o, camX, sunRight, rimCol){
    const X = v => v - camX, Y = v => G - v;
    if (X(o.x + o.w) < -60 || X(o.x) > C.W + 60) return;
    g.fillStyle = "#130d19";
    for (const poly of o.polys){
      g.beginPath(); poly.forEach(([px,py], i) => i ? g.lineTo(X(px), Y(py)) : g.moveTo(X(px), Y(py))); g.closePath(); g.fill();
    }
    if (o.k === "oak"){ // мягкая крона поверх многоугольника
      g.beginPath(); g.ellipse(X(o.cx), Y(o.cy), o.rx*1.02, o.ry*1.05, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(X(o.cx - o.rx*.45), Y(o.cy + o.ry*.25), o.rx*.55, o.ry*.7, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(X(o.cx + o.rx*.42), Y(o.cy + o.ry*.3), o.rx*.5, o.ry*.65, 0, 0, 7); g.fill();
    }
    if (o.k === "crypt"){ g.fillStyle = "#0a0710"; g.fillRect(X(o.x + o.w*.38), Y(o.h*.42), o.w*.24, o.h*.42);
      g.fillStyle = "#130d19"; g.fillRect(X(o.x + o.w/2) - 2, Y(o.h + 22), 4, 22); g.fillRect(X(o.x + o.w/2) - 8, Y(o.h + 16), 16, 4); }
    if (o.k === "angel"){ g.beginPath(); g.moveTo(X(o.x + o.w*.5), Y(o.h*.8)); g.quadraticCurveTo(X(o.x - o.w*.4), Y(o.h*.98), X(o.x - o.w*.2), Y(o.h*.55)); g.quadraticCurveTo(X(o.x + o.w*.2), Y(o.h*.66), X(o.x + o.w*.5), Y(o.h*.8));
      g.moveTo(X(o.x + o.w*.5), Y(o.h*.8)); g.quadraticCurveTo(X(o.x + o.w*1.4), Y(o.h*.98), X(o.x + o.w*1.2), Y(o.h*.55)); g.quadraticCurveTo(X(o.x + o.w*.8), Y(o.h*.66), X(o.x + o.w*.5), Y(o.h*.8)); g.fill(); }
    if (o.k === "house"){
      for (let i=0;i<4;i++) for (let j=0;j<2;j++){ const wx = X(o.x + 34 + i*70), wy = Y(70 + j*62);
        g.fillStyle = "rgba(255,190,110,.9)"; g.fillRect(wx, wy, 22, 34);
        windowGlow(wx+11,wy+17); }
      g.fillStyle = flash > 0 ? `rgba(255,220,150,${.6 + flash*.4})` : "rgba(255,200,120,.75)"; g.fillRect(X(o.x - 6), Y(54), 26, 54);
    }
    // контровой свет со стороны солнца
    if (o.rimColor !== rimCol || o.right !== sunRight){
      o.rimColor = rimCol; o.right = sunRight;
      o.rim = g.createLinearGradient(o.x,0,o.x+o.w,0);
      o.rim.addColorStop(sunRight ? 0 : 1, "rgba(0,0,0,0)");
      o.rim.addColorStop(sunRight ? 1 : 0, rimCol);
    }
    g.save(); g.translate(-camX,0);
    g.strokeStyle = o.rim; g.lineWidth = 2; g.lineJoin = "round";
    if (o.k === "oak"){ g.beginPath(); if (sunRight) g.ellipse(o.cx,Y(o.cy),o.rx*1.02,o.ry*1.05,0,-1.9,.5); else g.ellipse(o.cx,Y(o.cy),o.rx*1.02,o.ry*1.05,0,Math.PI-.5,Math.PI+1.9); g.stroke(); }
    else for (const poly of o.polys){ g.beginPath(); poly.forEach(([px,py], i) => i ? g.lineTo(px,Y(py)) : g.moveTo(px,Y(py))); g.stroke(); }
    g.restore();
  }

  let cachedSky = null, previousAngle, cachedAngle, skyWidth, skyHeight;
  function paintSky(painter, W, k, sx, sy){
    const sky = painter.createLinearGradient(0, 0, 0, G);
    sky.addColorStop(0, mixHex("#211a3d", "#3f6aa8", k)); sky.addColorStop(.62, mixHex("#b9527a", "#9cc0e4", k)); sky.addColorStop(1, mixHex("#ffb070", "#f3e6c8", k));
    painter.fillStyle = sky; painter.fillRect(0, 0, W, G + 2);
    const glow = painter.createRadialGradient(sx, sy, 4, sx, sy, 230); const gc = k < .5 ? "#ffa25e" : "#fff2c2";
    glow.addColorStop(0, rgba(gc, .75)); glow.addColorStop(.25, rgba(gc, .25)); glow.addColorStop(1, rgba(gc, 0));
    painter.fillStyle = glow; painter.fillRect(0, 0, W, G);
  }

  function draw(dt = 0){
    geo();
    const W = C.W, H = C.H, x = catX();
    const camX = Math.min(END + 120 - W*.62, x - W*crossing.pos);
    const e = Math.sin(a), k = Math.max(0, Math.min(1, (e - .24)/.76)), sunRight = a < Math.PI/2;
    const [sx, sy] = sunPos(a);
    // Пока палец ведёт солнце, рисуем напрямую. В установившемся положении переиспользуем небо.
    if (previousAngle === a){
      cachedSky ??= document.createElement("canvas");
      if (cachedAngle !== a || skyWidth !== cv.width || skyHeight !== cv.height){
        skyWidth = cv.width; skyHeight = cv.height; cachedAngle = a;
        const height = Math.min(cv.height, Math.ceil((G + 2)*C.dpr));
        if (cachedSky.width !== cv.width) cachedSky.width = cv.width;
        if (cachedSky.height !== height) cachedSky.height = height;
        const skyContext = cachedSky.getContext("2d");
        skyContext.setTransform(C.dpr, 0, 0, C.dpr, 0, 0);
        paintSky(skyContext, W, k, sx, sy);
      }
      g.drawImage(cachedSky, 0, 0, cachedSky.width/C.dpr, cachedSky.height/C.dpr);
    } else paintSky(g, W, k, sx, sy);
    previousAngle = a;
    // облака
    CLOUDS.forEach(c => { const [cx2, cy2] = cloudAt(c, t);
      g.fillStyle = mixHex("#e7a9b8", "#ffffff", k).replace("rgb", "rgba").replace(")", ",.82)");
      g.beginPath(); g.ellipse(cx2, cy2, c.w*.5, c.h*.42, 0, 0, 7); g.ellipse(cx2 - c.w*.22, cy2 - c.h*.22, c.w*.26, c.h*.4, 0, 0, 7); g.ellipse(cx2 + c.w*.18, cy2 - c.h*.28, c.w*.22, c.h*.36, 0, 0, 7); g.fill(); });
    // солнце и блики
    const sk = storm >= 0 && storm < STORM_DUR ? Math.min(1, storm/.8, (STORM_DUR - storm)/.8) : 0;      /* насколько туча закрыла небо, 0..1 */
    g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(sx, sy, 15, 0, 7); g.fill();
    if (sk > 0){
      g.fillStyle = `rgba(38,30,62,${(.34*sk).toFixed(3)})`; g.fillRect(0, 0, W, G + 40);
      const tx = W*1.25 - (W*1.5)*(storm/STORM_DUR), ty = G*.2, tw = W*.95, th = 92;
      g.fillStyle = `rgba(58,48,84,${(.93*sk).toFixed(3)})`; g.beginPath();
      [[0, 0, .5, .44], [-.27, -.1, .28, .46], [.2, -.2, .27, .5], [.38, .06, .22, .36], [-.42, .1, .2, .32], [-.05, -.3, .2, .38]].forEach(([dx, dy, rw, rh]) => { g.moveTo(tx + dx*tw + rw*tw, ty + dy*th); g.ellipse(tx + dx*tw, ty + dy*th, rw*tw, rh*th, 0, 0, 7); }); g.fill();
      g.fillStyle = `rgba(120,104,160,${(.3*sk).toFixed(3)})`; g.beginPath(); g.ellipse(tx - tw*.05, ty - th*.34, tw*.3, th*.16, 0, 0, 7); g.fill();
    }
    const fx = (cxS - sx), fy = (G*.55 - sy);
    [[.55, 10, .1], [.9, 22, .06], [1.35, 6, .14], [1.7, 34, .04]].forEach(([m, r, al]) => { g.fillStyle = `rgba(255,236,200,${al})`; g.beginPath(); g.arc(sx + fx*m, sy + fy*m, r, 0, 7); g.fill(); });
    // дуга-подсказка и цель
    g.strokeStyle = "rgba(255,255,255,.12)"; g.setLineDash([2, 8]); g.lineWidth = 2; g.beginPath(); g.arc(cxS, G, R, Math.PI + AMIN, 2*Math.PI - AMIN); g.stroke(); g.setLineDash([]);
    if (crossing.active){
      // Алиса подхватила солнце. Защитный свет отделяет её от тёмной тучи.
      const xx=Math.max(46,Math.min(W-46,sx)), yy=Math.min(G*.56,Math.max(G*.40,sy-66));
      g.save();g.fillStyle="#cab6e7";g.beginPath();g.ellipse(xx,yy,43,9,0,0,Math.PI*2);g.fill();
      g.strokeStyle="#ffe396";g.setLineDash([3,5]);g.beginPath();g.moveTo(xx,yy+6);g.lineTo(sx,sy);g.stroke();g.restore();
      drawCatCanvas(g,xx,yy-20,CONFIG.alisa,.73);
    } else if (Math.abs(target - a) > .02){ const [tx, ty] = sunPos(target); g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 1.5; g.beginPath(); g.arc(tx, ty, 11, 0, 7); g.stroke(); }
    // дальние холмы и деревья
    g.fillStyle = mixHex("#5d3b63", "#7d8fb0", k); g.beginPath(); g.moveTo(0, G);
    for (let px=0; px<=W+8; px+=8) g.lineTo(px, G - 40 - hill(px + camX*.15, 1)); g.lineTo(W, G); g.fill();
    g.fillStyle = mixHex("#3a2442", "#4b5a73", k);
    const i0 = Math.floor(camX*.45/34) - 1;
    g.beginPath();
    for (let i=i0; i<i0 + W/34 + 3; i++){ const tx = i*34 - camX*.45, th = treeH(i);
      g.moveTo(tx - 13, G); g.lineTo(tx, G - th); g.lineTo(tx + 13, G); }
    g.fill();
    // земля
    const PATH = 30;
    if (groundHeight !== H || groundY !== G){
      groundHeight = H; groundY = G; pathK = null;
      ground = g.createLinearGradient(0,G,0,H);
      ground.addColorStop(0,"#241a20"); ground.addColorStop(.3,"#140e14"); ground.addColorStop(1,"#08060a");
    }
    if (pathK !== k){
      pathK = k;
      pathLight = g.createLinearGradient(0,G,0,G+PATH);
      pathLight.addColorStop(0,mixHex("#b9775a","#c9b48e",k));
      pathLight.addColorStop(1,mixHex("#5a3a38","#6a5e50",k));
    }
    g.fillStyle = ground; g.fillRect(0,G,W,H-G);
    g.fillStyle = pathLight; g.fillRect(0,G,W,PATH);
    g.fillStyle = "rgba(0,0,0,.18)"; for (let px = -((camX % 46) + 46) % 46; px < W; px += 46){ g.fillRect(px, G + 9, 30, 2); g.fillRect(px + 20, G + 20, 26, 2); }
    // тени на земле
    const kk = cot(a), segs = [];
    objs.forEach(o => o.polys.forEach(p => { const [lo, hi] = proj(p, kk); if (hi - camX > -20 && lo - camX < W + 20) segs.push([lo - camX, hi - camX]); }));
    segs.sort((p, q) => p[0] - q[0]); const merged = [];
    segs.forEach(s => { const m = merged[merged.length - 1]; if (m && s[0] <= m[1]) m[1] = Math.max(m[1], s[1]); else merged.push(s.slice()); });
    merged.forEach(([lo, hi]) => { g.fillStyle = "rgba(14,8,26,.78)"; g.fillRect(lo, G, hi - lo, 30);
      shadowEdge(lo,1); shadowEdge(hi,-1);
    });
    /* превью: куда ляжет ближайшая к Лапуле тень, когда солнце доедет до цели. Пунктир на тропе и луч от вершины препятствия */
    if (alive && !crossing.active && Math.abs(target - a) > .03){
      const kt = cot(target); let best = null, bd = 1e9;
      objs.forEach(o => o.polys.forEach(p => { const [lo, hi] = proj(p, kt), d = x < lo ? lo - x : x > hi ? x - hi : 0; if (hi - camX > -40 && lo - camX < W + 40 && d < bd){ bd = d; best = {lo, hi, p}; } }));
      if (best){ const lo = best.lo - camX, hi = best.hi - camX;
        g.save(); g.strokeStyle = "rgba(255,226,150,.9)"; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.lineDashOffset = -t*18;
        g.strokeRect(lo, G + 1.5, hi - lo, 27);
        let vt = best.p[0]; best.p.forEach(q => { if (q[1] > vt[1]) vt = q; });                 /* самая высокая вершина даёт край тени */
        const ex = vt[0] - vt[1]*kt - camX; g.globalAlpha = .55; g.beginPath(); g.moveTo(vt[0] - camX, G - vt[1]); g.lineTo(ex, G); g.stroke();
        g.restore(); }
    }
    // объекты
    const rimCol = rgba(k < .5 ? "#ffb27a" : "#fff4d6", .9);
    objs.forEach(o => drawObj(o, camX, sunRight, rimCol));
    // У горизонта диск мог целиком скрыться за деревом. Указатель остаётся над силуэтом.
    if (sy>G-170){
      g.save();
      const aura=g.createRadialGradient(sx,sy,7,sx,sy,39);
      aura.addColorStop(0,"#ffdf9de0");aura.addColorStop(1,"#ffb45200");
      g.fillStyle=aura;g.fillRect(sx-39,sy-39,78,78);
      g.fillStyle="#fff6c4";g.beginPath();g.arc(sx,sy,11,0,Math.PI*2);g.fill();
      g.lineWidth=1.5;g.strokeStyle="#ffe5ab";g.beginPath();g.arc(sx,sy,16,0,Math.PI*2);g.stroke();
      g.restore();
    }
    crossing.draw(camX,G,storm);
    // Лапуля
    const cx = x - camX, bob = alive ? Math.abs(Math.sin(t*9))*3 : 0;
    if (exposed && sunT <= GRACE){ g.strokeStyle = "rgba(255,226,150,.85)"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.arc(cx - 6, G - 22, 40, -Math.PI/2, -Math.PI/2 + 6.283*(1 - sunT/GRACE)); g.stroke(); }
    if (exposed && sunT > GRACE) heatGlow(cx,G-28);
    g.save(); g.translate(0, -bob);
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(cx, G + 2 + bob, 30, 5, 0, 0, 7); g.fill();
    if (crossing.glow>=0 && t-crossing.glow<.48 && !reduced()){
      g.fillStyle="rgba(255,223,137,"+(.48-(t-crossing.glow))+")";
      g.beginPath();g.arc(cx,G-25,37+(t-crossing.glow)*19,0,Math.PI*2);g.fill();
    }
    g.translate(cx,0);g.scale(crossing.facing,1);
    drawStride(g,0,G,alive ? t*9 : 0,false,true);
    g.restore();
    // дым
    for (let i = smoke.length - 1; i >= 0; i--){ const p = smoke[i]; p.l -= dt; if (p.l <= 0){ smoke.splice(i, 1); continue; }
      p.x += p.vx*dt; p.y += p.vy*dt; g.fillStyle = `rgba(210,200,210,${p.l*.35})`; g.beginPath(); g.arc(p.x - camX, p.y, 5 + (1 - p.l)*12, 0, 7); g.fill(); }
    if (exposed && alive) smokeClock += dt; else smokeClock = 0;
    while (smokeClock >= 1/60){
      smokeClock -= 1/60;
      if (Math.random() < .5) smoke.push({x: x + 10 + Math.random()*16, y: G - 40 - Math.random()*10, vx: (Math.random() - .5)*20, vy: -40 - Math.random()*30, l: 1});
    }
    // передний план: трава
    g.fillStyle = "#060408";
    g.beginPath();
    for (let i = Math.floor(camX*1.3/22) - 1; i < camX*1.3/22 + W/22 + 2; i++){ const gx = i*22 - camX*1.3, hh = 14 + treeH(i*3)*.32;
      g.moveTo(gx - 9, H); g.quadraticCurveTo(gx - 4, H - hh*.6, gx + (i % 2 ? 6 : -6), H - hh); g.quadraticCurveTo(gx + 2, H - hh*.5, gx + 9, H); }
    g.fill();
    // ожог: виньетка
    if (burn > .02){ const v = g.createRadialGradient(W/2, H/2, Math.min(W,H)*.35, W/2, H/2, Math.max(W,H)*.75); v.addColorStop(0, "rgba(255,80,40,0)"); v.addColorStop(1, `rgba(255,80,40,${burn*.38})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    if (flash > 0) flash = Math.max(0, flash - dt);
  }
  let updT = 0;
  function frame(now){ try { frameBody(now); } catch(err){ console.warn(err); if (!ended) raf = levelTime.frame(frame); } }
  function frameBody(now){
    const dt = Math.min(.04, (now - last)/1000); last = now;
    if (alive){
      t += dt;
      const x = catX();
      if (storm === -1 && x >= STORM_AT){ storm = 0; if (ensureRunning()) noise({type: "lowpass", freq: 180, Q: .7, envOpts: {a: .3, d: 1.5, peak: .07}}); haptic([8, 60, 8]); }
      else if (storm >= 0 && storm < STORM_DUR){ storm += dt; if (storm >= STORM_DUR) storm = 99; }
      const stormy = storm >= 0 && storm < STORM_DUR;
      const replay = crossing.step(t,dt,storm,(a-AMIN)/(AMAX-AMIN));
      const da = (replay===null ? target : AMIN+replay*(AMAX-AMIN)) - a, step = OMEGA*dt;
      a += Math.abs(da) <= step ? da : Math.sign(da)*step;
      if(t>=3.5 && hint.isConnected) hint.remove();
      if (cues.length && x >= cues[0][0]) flashBanner(area, cues.shift()[1], 2300);
      exposed = !(stormy || shadedAt(x, a) || cloudCover(t, a));
      crossing.shade(x,dt,t,!exposed,a);
      sunT = exposed ? sunT + dt : 0; const burning = exposed && sunT > GRACE;
      if (burning){ burn += BURN_UP*dt; expT += dt; } else if (!exposed) burn = Math.max(0, burn - BURN_DOWN*dt*(stormy ? 2 : 1));
      hissL.set(burning ? .05 + burn*.05 : 0);
      updT -= dt; if (updT <= 0){ upd(); updT = .2; }
      if (burn >= 1) return end(false);
      if (x >= END) return end(true);
    }
    draw(dt);
    raf = levelTime.frame(frame);
  }
  function end(ok){
    if (ended) return; ended = true; alive = false; hissL.stop(); upd(); exposed = false; draw();
    const count=crossing.count;
    area.remark=!ok ? "Скорее в тень…" : count===6 ? "Все огоньки с нами!" : "С нами огоньков — "+count+" из 6.";
    if (!ok){ shake(area, 9); return levelTime.delay(() => done(0, "Лапуля перегрелась и вернулась в тень."), 500); }
    flash = 1; snd.collect(true);
    const st = count<4 ? 0 : count===6 && expT<=2.5 ? 3 : count>=5 && expT<=5 ? 2 : 1;
    const secs = expT.toFixed(1).replace(".", ",");
    levelTime.delay(() => {
      if(st) area.keepsake={id:crossing.both && crossing.first===0?"moon":"sun",light:crossing.glints,score:count};
      done(st, "Лапуля у дома Сальваторе. Огоньков — " + count + " из 6. На солнце " + secs + " с.");
    }, 700);
  }
  const drawPreview = () => { if (!alive && !ended) draw(); };
  drawPreview();
  C.layout = () => {geo(); draw();};
  area.__sun = { crossing, shadedAt, cloudCover, SPEED, START, END, AMIN, AMAX, OMEGA, get a(){ return a; }, get t(){ return t; }, get alive(){ return alive; }, setTarget(v){ target = Math.max(AMIN, Math.min(AMAX, v)); }, get expT(){ return expT; } };
  intro(area, LEVELS[6], "Сдвинь солнце влево. В тени Лапуля собирает огоньки. Под крышей меняй сторону. Когда придёт туча, коснись обоих отражений. Нужно 4 огонька из 6.", () => {
    alive = true; hissL = hissLoop();
    raf = levelTime.frame(tt => { last = tt; frame(tt); });
  });
  // В заставке сцена неподвижна. Следующий кадр запустит intro при входе в уровень.

  return () => { alive = false; ended = true; levelTime.cancel(raf); hissL.stop();  removeEventListener("keydown", kd); };
}

