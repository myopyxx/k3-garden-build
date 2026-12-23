/* ---------- 8: маскарад (слушай сердца) ---------- */
function lvlMask(area, done){
  const LENSK = perk("mask", 8) ? 1.25 : 1, LISTEN = setOn("ball") ? .75 : 1.1;
  const C = setupCanvas(area), {cv, g} = C;
  const traceColor = getComputedStyle(document.body).getPropertyValue("--accent-hi").trim() || "#ff7a8c";
  const sc = document.createElement("canvas"), sg = sc.getContext("2d");
  const fitSc = () => { const dpr = Math.min(2, devicePixelRatio||1); sc.width = Math.round(C.W*dpr); sc.height = Math.round(C.H*dpr); sg.setTransform(dpr,0,0,dpr,0,0); bg = null; };
  let bg = null;
  fitSc();
  const ROUNDS = [
    {q:"Раунд 1 из 3 · у кого нет пульса", n:6, kind:"vamp", bpm:[60,68,76,86,96]},
    {q:"Раунд 2 из 3 · кто-то лжёт, сердце колотится", n:7, kind:"liar", bpm:[54,60,66,72,78,84]},
    {q:"Раунд 3 из 3 · двое, чьи сердца бьются в такт", n:8, kind:"pair", bpm:[46,54,94,104,114,124]}
  ];
  const CLOTH = ["#3a1626","#1e2340","#2b1838","#143029","#3b2a14","#2a2a32","#401a1a","#1c1c2c"];
  const MASKC = [["#f3d27a","#a0702a"],["#e8e6ee","#8d8a9a"],["#d23a52","#6b0f1f"],["#1d1a22","#5b4a6a"],["#f0c08a","#9a5a2a"],["#b78cf0","#54308a"]];
  const shuffle = arr => arr.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  let round = -1, guests = [], mistakes = 0, sel = null, rTime = 50, hintShown = false, alive = false, ended = false, t = 0, last = 0, raf, busy = false;
  let lens = {on:false, x:0, y:0, tx:0, ty:0, k:0, pulse:0}, heard = null, trace = {id:null, beats:[]}, ghost = null;
  const upd = () => stat("✖️", mistakes + "/3", "⏱️", Math.ceil(Math.max(0, rTime)));
  function seatGuests(){
    const back=Math.ceil(guests.length/2), W=C.W, H=C.H;
    const wide=gardenLayout.matches;
    const scale=wide ? Math.min(W/680,(H-144)/365,2.4) : 1;
    guests.forEach((gu,i)=>{
      const rear=i<back, count=rear?back:guests.length-back, idx=rear?i:i-back;
      const margin=wide ? W*(rear?.17:.21) : rear?34:48;
      const span=W-2*margin;
      const stagger=wide ? (rear?-1:1)*W*.038 : rear?0:span/(count*2.2)*(idx%2?1:-1)*.2;
      gu.x=margin+span*(count===1?.5:idx/(count-1))+stagger;
      gu.y=wide ? (H-140)*(rear?.28:.5) : H*(rear?.33:.53);
      gu.s=scale*(rear?.74:1);
    });
  }
  C.layout=old=>{
    fitSc(); seatGuests();
    lens.x*=C.W/old.W; lens.y*=C.H/old.H;
    lens.tx*=C.W/old.W; lens.ty*=C.H/old.H;
    if (lens.on && !pdn && guests[keyboardGuest]){
      lens.tx=guests[keyboardGuest].x; lens.ty=guests[keyboardGuest].y;
    }
    if(pdn){pdn.x*=C.W/old.W;pdn.y*=C.H/old.H;pdn.moved=Infinity;}
  };
  function build(R){
    const n = R.n, bpms = shuffle(R.bpm).slice(0, R.kind === "pair" ? n - 2 : n - 1);
    if (R.kind === "vamp") bpms.push(0); if (R.kind === "liar") bpms.push(130); if (R.kind === "pair") bpms.push(72, 72);
    const order = shuffle(bpms.map((b, i) => ({b, special: i >= bpms.length - (R.kind === "pair" ? 2 : 1)})));
    const pairPhase = Math.random()*.8;
    guests = order.map((o,i) => {
      return {bpm:o.b, special:o.special, phase: o.special && R.kind === "pair" ? pairPhase : Math.random(), seed: Math.random()*6, cloth: CLOTH[Math.floor(Math.random()*CLOTH.length)],
        mask: MASKC[Math.floor(Math.random()*MASKC.length)], hair: Math.floor(Math.random()*4), gown: Math.random() < .5, glint:0, hb:0, known:false, listen:0, sel:false, state:"", lastBeat:-1, id:i};
    });
    seatGuests();
    sel = null; heard = null; trace = {id:null, beats:[]}; ghost = null; rTime = 50; hintShown = false;
  }
  function nextRound(){
    round++; if (round >= ROUNDS.length) return win();
    keyboardGuest=-1; lens.on=false; area.focus({preventScroll:true});
    build(ROUNDS[round]); lvBanner(area, ROUNDS[round].q); upd(); busy = false; paintConfirm(); confirmBtn.hidden = false;
  }
  function drawBg(){
    const W = C.W, H = C.H; bg = document.createElement("canvas"); const dpr = Math.min(2, devicePixelRatio||1); bg.width = Math.round(W*dpr); bg.height = Math.round(H*dpr);
    const b = bg.getContext("2d"); b.setTransform(dpr,0,0,dpr,0,0);
    const wall = b.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, "#160c14"); wall.addColorStop(.55, "#2a1520"); wall.addColorStop(.56, "#1a0d12"); wall.addColorStop(1, "#0b0609");
    b.fillStyle = wall; b.fillRect(0, 0, W, H);
    for (let i=0;i<3;i++){ const wx = W*(.18 + i*.32), ww = W*.17, wy = H*.06, wh = H*.36;
      const mg = b.createLinearGradient(0, wy, 0, wy + wh); mg.addColorStop(0, "rgba(120,140,220,.32)"); mg.addColorStop(1, "rgba(60,60,120,.08)");
      b.fillStyle = mg; b.beginPath(); b.moveTo(wx - ww/2, wy + wh); b.lineTo(wx - ww/2, wy + ww/2); b.arc(wx, wy + ww/2, ww/2, Math.PI, 0); b.lineTo(wx + ww/2, wy + wh); b.fill();
      b.strokeStyle = "rgba(20,10,16,.9)"; b.lineWidth = 2; b.beginPath(); b.moveTo(wx, wy); b.lineTo(wx, wy + wh); b.moveTo(wx - ww/2, wy + wh*.55); b.lineTo(wx + ww/2, wy + wh*.55); b.stroke();
      const lg = b.createLinearGradient(wx, wy + wh, wx + 30, H); lg.addColorStop(0, "rgba(130,150,240,.10)"); lg.addColorStop(1, "rgba(130,150,240,0)");
      b.fillStyle = lg; b.beginPath(); b.moveTo(wx - ww/2, wy + wh); b.lineTo(wx + ww/2, wy + wh); b.lineTo(wx + ww*1.2, H); b.lineTo(wx - ww*.1, H); b.fill(); }
    for (let i=0;i<4;i++){ const px = W*(i + .5)/4 - W/8 + (i ? 0 : 0); b.fillStyle = "rgba(10,5,8,.55)"; b.fillRect(px - 9, 0, 18, H*.56); }
    const fl = b.createLinearGradient(0, H*.56, 0, H); fl.addColorStop(0, "rgba(200,140,90,.10)"); fl.addColorStop(1, "rgba(0,0,0,0)"); b.fillStyle = fl; b.fillRect(0, H*.56, W, H*.44);
  }
  const BOKEH = Array.from({length:14}, (_, i) => ({x: Math.random(), y: Math.random()*.22 + .02, r: 6 + Math.random()*16, f: Math.random()*6}));
  const bokehSpr = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d"), rg = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,200,130,1)"); rg.addColorStop(1, "rgba(255,200,130,0)");
    x.fillStyle = rg; x.fillRect(0, 0, 64, 64); return c;
  })();
  function drawMaskShape(c, x, y, s, cols, glint){
    const gr = c.createLinearGradient(x - 18*s, y - 8*s, x + 18*s, y + 8*s); gr.addColorStop(0, cols[0]); gr.addColorStop(.5, cols[1]); gr.addColorStop(1, cols[0]);
    c.fillStyle = gr; c.beginPath();
    c.moveTo(x - 19*s, y - 3*s); c.bezierCurveTo(x - 16*s, y - 12*s, x - 6*s, y - 11*s, x, y - 6*s); c.bezierCurveTo(x + 6*s, y - 11*s, x + 16*s, y - 12*s, x + 19*s, y - 3*s);
    c.bezierCurveTo(x + 17*s, y + 6*s, x + 7*s, y + 7*s, x, y + 3*s); c.bezierCurveTo(x - 7*s, y + 7*s, x - 17*s, y + 6*s, x - 19*s, y - 3*s); c.fill();
    c.fillStyle = "#0a0508"; [-1, 1].forEach(d => { c.beginPath(); c.ellipse(x + d*8*s, y - 2*s, 4.6*s, 2.6*s, d*.18, 0, 7); c.fill(); });
    c.strokeStyle = cols[0]; c.lineWidth = 1.6*s; c.beginPath(); c.moveTo(x + 18*s, y - 5*s); c.quadraticCurveTo(x + 30*s, y - 26*s, x + 22*s, y - 40*s); c.stroke();
    for (let i=0;i<5;i++){ c.beginPath(); const fy = y - 12*s - i*5.5*s; c.moveTo(x + 24*s - i*.3*s, fy); c.lineTo(x + 31*s - i*.8*s, fy - 4*s); c.stroke(); }
    if (glint > 0){ c.fillStyle = `rgba(255,250,235,${glint*.8})`; c.beginPath(); c.ellipse(x - 9*s, y - 7*s, 7*s, 2*s, -.3, 0, 7); c.fill(); }
  }
  function drawGuest(c, gu){
    const s = gu.s, x = gu.x + Math.sin(t*.6 + gu.seed)*2.2*s, y = gu.y;
    c.save(); if (gu.state === "out") c.globalAlpha = .3;
    if (gu.state === "ok" || gu.sel){ const col = gu.state === "ok" ? (ROUNDS[round] && ROUNDS[round].kind === "pair" ? "255,120,150" : "220,40,60") : "245,200,76";
      const au = c.createRadialGradient(x, y + 30*s, 10, x, y + 30*s, 110*s); au.addColorStop(0, `rgba(${col},.45)`); au.addColorStop(1, `rgba(${col},0)`); c.fillStyle = au; c.fillRect(x - 120*s, y - 90*s, 240*s, 240*s); }
    const top = y + 17*s, bot = y + 190*s, wid = gu.gown ? 66 : 40;
    const gr = c.createLinearGradient(x - 44*s, 0, x + 44*s, 0); gr.addColorStop(0, "#0c070b"); gr.addColorStop(.6, gu.cloth); gr.addColorStop(1, "#0c070b");
    c.fillStyle = gr; c.beginPath(); c.moveTo(x - 12*s, top); c.quadraticCurveTo(x - 30*s, top + 2*s, x - 34*s, top + 30*s);
    c.lineTo(x - wid*s, bot); c.lineTo(x + wid*s, bot); c.lineTo(x + 34*s, top + 30*s); c.quadraticCurveTo(x + 30*s, top + 2*s, x + 12*s, top); c.closePath(); c.fill();
    if (!gu.gown){ c.fillStyle = "rgba(240,230,220,.5)"; c.beginPath(); c.moveTo(x - 6*s, top + 2*s); c.lineTo(x, top + 30*s); c.lineTo(x + 6*s, top + 2*s); c.fill(); }
    else { c.strokeStyle = rgba(gu.mask[0], .35); c.lineWidth = 1.2*s; c.beginPath(); c.moveTo(x - 30*s, top + 20*s); c.quadraticCurveTo(x, top + 34*s, x + 30*s, top + 20*s); c.stroke(); }
    c.fillStyle = "#1c1418"; c.fillRect(x - 6*s, y + 9*s, 12*s, 11*s);
    c.fillStyle = "#211820"; c.beginPath(); c.ellipse(x, y, 15*s, 18*s, 0, 0, 7); c.fill();
    c.fillStyle = "#0e090c";
    if (gu.hair === 0){ c.beginPath(); c.arc(x, y - 20*s, 9*s, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y - 8*s, 16*s, 11*s, 0, Math.PI, 0); c.fill(); }
    if (gu.hair === 1){ c.beginPath(); c.ellipse(x, y - 9*s, 16.5*s, 11*s, 0, Math.PI, 0); c.fill(); }
    if (gu.hair === 2){ c.fillRect(x - 13*s, y - 40*s, 26*s, 24*s); c.fillRect(x - 21*s, y - 18*s, 42*s, 4*s); }
    if (gu.hair === 3){ c.beginPath(); c.ellipse(x, y - 9*s, 17*s, 12*s, 0, Math.PI, 0); c.fill(); c.strokeStyle = rgba(gu.mask[0], .7); c.lineWidth = 1.4*s; c.beginPath(); c.moveTo(x - 10*s, y - 16*s); c.quadraticCurveTo(x - 24*s, y - 44*s, x - 6*s, y - 52*s); c.stroke(); }
    c.strokeStyle = "rgba(160,180,255,.28)"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, 15*s, 18*s, 0, -1.2, .6); c.stroke();
    drawMaskShape(c, x, y - 1*s, s, gu.mask, gu.glint);
    if (gu.known && gu.state !== "out"){ const hy = y - 46*s - (gu.hair === 2 ? 16*s : gu.hair === 0 ? 6*s : 0), sc = (gu.bpm ? 1 + gu.hb*.5 : 1)*s;
      c.save(); c.translate(x, hy); c.scale(sc, sc); c.beginPath(); c.moveTo(0, 5); c.bezierCurveTo(-10, -3, -7, -12, 0, -6.5); c.bezierCurveTo(7, -12, 10, -3, 0, 5); c.closePath();
      if (gu.bpm){ const col = `rgba(255,${80 + Math.round(gu.hb*90)},${110 + Math.round(gu.hb*60)},${(.78 + gu.hb*.22).toFixed(2)})`; if (gu.hb > .05){ c.save(); c.scale(1.22, 1.22); c.fillStyle = `rgba(255,90,120,${(.28*gu.hb).toFixed(2)})`; c.fill(); c.restore(); } c.fillStyle = col; c.fill(); }
      else { c.strokeStyle = "rgba(225,225,235,.75)"; c.lineWidth = 1.7; c.stroke(); }
      c.restore();
      /* ритм цифрой рядом с сердцем: в третьем раунде пара находится сравнением чисел, а не на глаз */
      const lb = String(gu.bpm), fs = Math.max(11.5, 13*s); c.font = `600 ${fs.toFixed(1)}px Unbounded, sans-serif`; c.textAlign = "left"; c.textBaseline = "middle";
      const tw = c.measureText(lb).width, bx = x + 11*s, by = hy - 2*s;
      c.fillStyle = "rgba(20,12,30,.72)"; c.beginPath(); c.roundRect ? c.roundRect(bx - 4, by - fs*.72, tw + 8, fs*1.44, fs*.6) : c.rect(bx - 4, by - fs*.72, tw + 8, fs*1.44); c.fill();
      c.fillStyle = gu.bpm ? "#ffd3dc" : "#e1e1eb"; c.fillText(lb, bx, by + .5); }
    if (gu.state === "ok" && ROUNDS[round] && ROUNDS[round].kind === "vamp"){ [-1, 1].forEach(d => { c.fillStyle = "rgba(255,35,64,.3)"; c.beginPath(); c.arc(x + d*8*s, y - 3*s, 4.5*s, 0, 7); c.fill(); c.fillStyle = "#ff2340"; c.beginPath(); c.arc(x + d*8*s, y - 3*s, 2*s, 0, 7); c.fill(); }); }
    c.restore();
  }
  function drawScene(c){
    const W = C.W, H = C.H;
    if (!bg) drawBg();
    c.drawImage(bg, 0, 0, W, H);
    c.save(); BOKEH.forEach(b => { c.globalAlpha = .20 + .08*Math.sin(t*1.3 + b.f); c.drawImage(bokehSpr, b.x*W - b.r, b.y*H - b.r, b.r*2, b.r*2); }); c.restore();
    guests.forEach(gu => drawGuest(c, gu));
    /* третий раунд: когда прослушаны двое с одинаковым ритмом, между их сердцами натягивается нить, по ней бежит волна в такт. Обоих выбрали: нить золотая */
    if (ROUNDS[round] && ROUNDS[round].kind === "pair"){
      const kn = guests.filter(gu => gu.known && gu.state !== "out" && gu.bpm > 0);
      for (let i = 0; i < kn.length; i++) for (let j = i + 1; j < kn.length; j++){ const p = kn[i], q = kn[j]; if (p.bpm !== q.bpm) continue;
        const hy = gu => gu.y - 46*gu.s - (gu.hair === 2 ? 16*gu.s : gu.hair === 0 ? 6*gu.s : 0);
        const x1 = p.x, y1 = hy(p), x2 = q.x, y2 = hy(q), len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1)/len, ny = (x2 - x1)/len, gold = p.sel && q.sel;
        const ph = (t*p.bpm/60) % 1, N = 36;
        c.save(); c.lineCap = "round"; c.lineJoin = "round";
        c.beginPath();
        for (let k = 0; k <= N; k++){ const u = k/N, d = u - ph, bump = Math.exp(-d*d*90)*Math.sin(d*46)*(gold ? 9 : 6)*Math.sin(Math.PI*u), sag = Math.sin(Math.PI*u)*len*.05;
          const px = x1 + (x2 - x1)*u + nx*bump, py = y1 + (y2 - y1)*u + ny*bump - sag; k ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.strokeStyle = gold ? "rgba(255,222,140,.28)" : "rgba(255,120,150,.25)"; c.lineWidth = gold ? 6.5 : 4.5; c.stroke();
        c.strokeStyle = gold ? "rgba(255,222,140,.95)" : "rgba(255,150,170,.7)"; c.lineWidth = gold ? 2.2 : 1.4; c.stroke(); c.restore(); }
    }
  }
  function drawTrace(){
    const W = C.W, H = C.H, x0 = 16, w = W - 32, h = 58, y0 = H - h - 14, base = y0 + h*.62, pps = w/3.2;
    g.save(); rrect(g, x0, y0, w, h, 18); g.fillStyle = "rgba(255,255,255,.07)"; g.fill(); g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 1; g.stroke();
    g.clip();
    g.font = "600 9px Unbounded, sans-serif"; g.fillStyle = "rgba(255,255,255,.45)"; g.fillText("ПУЛЬС", x0 + 14, y0 + 16);
    const line = (beats, endT, col, lw) => {
      g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = "round"; g.beginPath(); g.moveTo(x0, base);
      beats.filter(b => endT - b < 3.4).sort((p, q) => p - q).forEach(b => { const x = x0 + w - (endT - b)*pps;
        g.lineTo(x - 9, base); g.lineTo(x - 5, base + 3); g.lineTo(x - 2, base - 24); g.lineTo(x + 2, base + 9); g.lineTo(x + 5, base); g.lineTo(x + 12, base); g.quadraticCurveTo(x + 18, base - 7, x + 24, base); });
      g.lineTo(x0 + w, base); g.stroke();
    };
    if (ghost) line(ghost.beats, ghost.end, "rgba(255,255,255,.22)", 1.5);
    if (trace.id !== null) line(trace.beats, t, traceColor, 2.2);
    else { g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, base); g.lineTo(x0 + w, base); g.stroke(); }
    g.restore();
  }
  function drawLens(){
    if (lens.k < .12) return;
    const r = 56*LENSK*lens.k, lx = lens.x, ly = lens.y, M = 1.45, dpr = sc.width/C.W;
    g.save(); g.beginPath(); g.arc(lx, ly, r, 0, 7); g.clip();
    g.drawImage(sc, (lx - r/M)*dpr, (ly - r/M)*dpr, (2*r/M)*dpr, (2*r/M)*dpr, lx - r, ly - r, 2*r, 2*r);
    const ig = g.createRadialGradient(lx, ly, r*.6, lx, ly, r); ig.addColorStop(0, "rgba(255,255,255,0)"); ig.addColorStop(1, "rgba(255,255,255,.16)"); g.fillStyle = ig; g.fillRect(lx - r, ly - r, 2*r, 2*r);
    g.restore();
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.4; g.beginPath(); g.arc(lx, ly, r, 0, 7); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 2.4; g.lineCap = "round"; g.beginPath(); g.arc(lx, ly, Math.max(1, r - 5), Math.PI*1.12, Math.PI*1.42); g.stroke();
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3; g.beginPath(); g.arc(lx, ly, r + 2, .15, Math.PI - .15); g.stroke();
    /* дуга на ободке: сколько осталось слушать этого гостя */
    if (heard && !heard.known && alive){ const kq = Math.max(0, Math.min(1, heard.listen/LISTEN)); g.lineCap = "round";
      g.beginPath(); g.arc(lx, ly, r + 1, -Math.PI/2, -Math.PI/2 + 6.283*kq);
      g.strokeStyle = "rgba(255,217,138,.28)"; g.lineWidth = 7; g.stroke();
      g.strokeStyle = "#ffd98a"; g.lineWidth = 3.4; g.stroke(); }
    if (lens.pulse > 0){ const pr = r + (1 - lens.pulse)*26; g.strokeStyle = `rgba(255,120,140,${lens.pulse*.7})`; g.lineWidth = 2; g.beginPath(); g.arc(lx, ly, pr, 0, 7); g.stroke(); }
  }
  function frame(now){ try { frameBody(now); } catch(err){ console.warn(err); if (!ended) raf = levelTime.frame(frame); } }
  function frameBody(now){
    const dt = Math.min(.05, (now - last)/1000); last = now; t += dt;
    if (alive && !busy){ rTime -= dt; if (rTime <= 0){ rTime = 0; timeout(); } }
    lens.k += ((lens.on ? 1 : 0) - lens.k)*Math.min(1, dt*14);
    lens.x += (lens.tx - lens.x)*Math.min(1, dt*18); lens.y += (lens.ty - lens.y)*Math.min(1, dt*18);
    lens.pulse = Math.max(0, lens.pulse - dt*2.2);
    // кто под лупой
    let best = null, bd = 1e9;
    if (lens.on && alive) guests.forEach(gu => { if (gu.state === "out") return; const d = Math.hypot(gu.x - lens.x, gu.y - lens.y); if (d < 62*LENSK*gu.s && d < bd){ bd = d; best = gu; } });
    if (best !== heard){
      if (trace.id !== null && trace.beats.length) ghost = {beats: trace.beats.slice(), end: t};
      heard = best; trace = {id: best ? best.id : null, beats: []};
    }
    guests.forEach(gu => {
      gu.glint = Math.max(0, gu.glint - dt*2.5); gu.hb = Math.max(0, gu.hb - dt*3.2);
      if (gu === heard && alive){ gu.listen += dt; if (gu.listen > LISTEN && !gu.known){ gu.known = true; if (ensureRunning()) fmBell({f: gu.bpm ? 1318.5 : 659.3, dur:.3, peak:.06, send:.2}); } }
      if (!gu.bpm) return;
      const per = 60/gu.bpm, n = Math.floor((t + gu.phase*per)/per);
      if (n !== gu.lastBeat){ const fresh = gu.lastBeat !== -1; gu.lastBeat = n; if (fresh) gu.hb = 1;
        if (fresh && gu === heard){ trace.beats.push(t); gu.glint = 1; lens.pulse = 1; beatSnd((gu.x/C.W - .5)*1.4, .9); haptic(12); gu.known = true; } }
    });
    if (alive && !busy && !hintShown && rTime < 36 && guests.filter(x => x.known).length < guests.length/2){ hintShown = true; lvBanner(area, "Веди лупу, пока не появится сердце"); }
    if (trace.beats.length > 12) trace.beats.shift();
    if (C.W && sc.width){
      // Сцена непрозрачна. Вспомогательный холст нужен только для увеличения линзой
      // или чтобы сохранить масштаб при дробном округлении физических пикселей.
      if (lens.k < .12 && cv.width === sc.width && cv.height === sc.height){
        g.save();
        g.lineCap = "butt";
        drawScene(g);
        g.restore();
      } else {
        drawScene(sg);
        g.drawImage(sc, 0, 0, C.W, C.H);
      }
      drawTrace();
      drawLens();
    }
    updT -= dt; if (updT <= 0){ upd(); updT = .25; }
    if (!ended) raf = levelTime.frame(frame);
  }
  let updT = 0;
  const loc = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  let pdn = null;
  cv.addEventListener("pointerdown", e => { if (!alive) return; const p = loc(e); pdn = {x:p.x, y:p.y, t:levelTime.now(), moved:0};
    lens.on = true; lens.tx = p.x; lens.ty = p.y - (e.pointerType==="touch"?74:0); if (lens.k < .1){ lens.x = lens.tx; lens.y = lens.ty; } try { cv.setPointerCapture(e.pointerId); } catch(_){} duckMusic(true); });
  cv.addEventListener("pointermove", e => { if (!pdn) return; const p = loc(e); pdn.moved = Math.max(pdn.moved, Math.hypot(p.x - pdn.x, p.y - pdn.y)); lens.tx = p.x; lens.ty = p.y - (e.pointerType==="touch"?74:0); });
  const up = e => { if (!pdn) return; const p = loc(e), dt = levelTime.now() - pdn.t; const tap = pdn.moved < 14 && dt < 340; pdn = null; lens.on = false; duckMusic(false); if (tap) choose(p.x, p.y); };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", () => { pdn = null; lens.on = false; duckMusic(false); });
  function hit(px, py){
    for (let i = guests.length - 1; i >= 0; i--){ const gu = guests[i], s = gu.s; if (gu.state === "out") continue;
      if (Math.hypot(px - gu.x, py - gu.y) < 26*s || (Math.abs(px - gu.x) < 34*s && py > gu.y && py < gu.y + 120*s)) return gu; }
    return null;
  }
  const need = () => ROUNDS[round] && ROUNDS[round].kind === "pair" ? 2 : 1;
  const confirmBtn = document.createElement("button"); confirmBtn.className = "btn mconfirm"; confirmBtn.hidden = true; area.appendChild(confirmBtn);
  function paintConfirm(){ const k = guests.filter(x => x.sel).length, n = need(); confirmBtn.disabled = k !== n || busy;
    confirmBtn.textContent = n === 2 ? (k === 2 ? "Это они" : "Выбери двоих · " + k + "/2") : (k ? "Это он" : "Выбери гостя"); }
  function choose(px, py){
    if (!alive || busy) return; const gu = hit(px, py); if (!gu) return;
    if (gu.sel){ gu.sel = false; snd.back(); }
    else { const on = guests.filter(x => x.sel); if (on.length >= need()) on[0].sel = false; gu.sel = true; snd.tap(); haptic(8); }
    paintConfirm();
  }
  confirmBtn.onclick = () => {
    if (!alive || busy) return; const picked = guests.filter(x => x.sel); if (picked.length !== need()) return;
    area.focus({preventScroll:true});
    if (picked.every(x => x.special)){ picked.forEach(x => x.sel = false); correct(picked); }
    else { picked.forEach(x => { x.sel = false; if (!x.special) x.state = "out"; }); wrong(picked.find(x => !x.special)); }
    paintConfirm();
  };
  function correct(list){
    busy = true; list.forEach(gu => gu.state = "ok"); sel = null; snd.collect(true); haptic(20); paintConfirm();
    const r0 = cv.getBoundingClientRect();
    list.forEach(gu => FX.burst(r0.left + gu.x, r0.top + gu.y, {emojis: ROUNDS[round].kind === "pair" ? ["🌹","✨"] : ROUNDS[round].kind === "vamp" ? ["🦇","✨"] : ["✨"], n:10, size:[14,24], grav:160}));
    levelTime.delay(nextRound, 1500);
  }
  function wrong(gu){
    mistakes++; gu.state = "out"; snd.wrong(); haptic(40); shake(area, 6); upd();
    const r0 = cv.getBoundingClientRect(); popNum(need() === 2 ? "не они" : "не он", r0.left + gu.x, r0.top + gu.y - 30*gu.s);
    if (mistakes >= 3) fail();
  }
  function timeout(){
    mistakes++; upd(); busy = true; guests.forEach(gu => { gu.sel = false; if (gu.special){ gu.state = "ok"; gu.known = true; } }); snd.wrong(); paintConfirm();
    lvBanner(area, "Время вышло. Вот они");
    if (mistakes >= 3) return levelTime.delay(fail, 900);
    levelTime.delay(nextRound, 1800);
  }
  function fail(){ if (ended) return; area.remark="Три ошибки… Снимем маски?"; alive = false; ended = true; levelTime.cancel(raf); levelTime.delay(() => done(0, "Третья ошибка. Бал закончился."), 500); }
  function win(){ if (ended) return; alive = false; ended = true; levelTime.cancel(raf);
    const st = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
    area.remark=mistakes ? "Я всё-таки узнала их по сердцу!" : "Ни одной ошибки на балу!";
    done(st, mistakes ? "Ошибок: " + mistakes + "." : "Ни одной ошибки. Ты слышишь сердца.");
  }
  let keyboardGuest=-1;
  fieldKey(area,key=>{
    if(!alive || busy) return false;
    const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-Math.ceil(guests.length/2),ArrowDown:Math.ceil(guests.length/2)}[key];
    if(d){
      keyboardGuest=keyboardGuest<0?0:(keyboardGuest+guests.length+d)%guests.length;
      const gu=guests[keyboardGuest];
      lens.on=true; lens.tx=gu.x; lens.ty=gu.y;
    } else if((key===" " || key==="Enter") && keyboardGuest>=0){
      const gu=guests[keyboardGuest];
      choose(gu.x,gu.y);
      if(!confirmBtn.disabled) confirmBtn.focus({preventScroll:true});
    } else return false;
  });
  area.__mask = { get guests(){ return guests; }, get round(){ return round; }, get alive(){ return alive; }, get busy(){ return busy; }, get kind(){ return ROUNDS[round] && ROUNDS[round].kind; }, confirmBtn };
  build(ROUNDS[0]); round = -1;
  raf = levelTime.frame(tt => { last = tt; frame(tt); });
  intro(area, LEVELS[7], "Зажми палец и веди лупу по гостям. Сравни, как бьются сердца. Коснись нужного гостя и подтверди выбор. Третья ошибка завершит бал.", () => {
    alive = true; nextRound();
  });
  return () => { alive = false; ended = true; levelTime.cancel(raf); duckMusic(false); };
}

