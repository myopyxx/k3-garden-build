/* ---------- 5: лес Форкса ---------- */
/* лес Форкса: слои рисуются один раз в плитки и потом только сдвигаются */
function forestArt(W, H, G){
  const dpr = Math.min(2, devicePixelRatio || 1);
  const mk = (w, h, d = dpr) => { const c = document.createElement("canvas"); c.width = Math.ceil(w*d); c.height = Math.ceil(h*d); const x = c.getContext("2d"); x.scale(d, d); return [c, x]; };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function fir(x, cx0, base, h, w, col, tip){
    const top = base - h, n = Math.max(7, Math.round(h / 11)), step = (h * .9) / n;
    x.fillStyle = col; x.beginPath(); x.moveTo(cx0, top);
    const L = [], R = [];
    for (let i = 1; i <= n; i++){
      const k = i / n, y = top + h*.06 + i*step, hw = w * (.12 + .88 * Math.pow(k, .85)) * (.85 + rnd()*.3);
      R.push([cx0 + hw, y + step*.35], [cx0 + hw*.42, y - step*.25]);
      L.push([cx0 - hw, y + step*.35 + (rnd()-.5)*2], [cx0 - hw*.42, y - step*.25]);
    }
    R.forEach(p => x.lineTo(p[0], p[1])); x.lineTo(cx0 + w*.08, base); x.lineTo(cx0 - w*.08, base);
    L.reverse().forEach(p => x.lineTo(p[0], p[1])); x.closePath(); x.fill();
    if (tip){ x.fillStyle = tip; x.beginPath(); x.moveTo(cx0, top); for (let i = 1; i <= n; i += 2){ const k = i/n, y = top + h*.06 + i*step, hw = w*(.12 + .88*Math.pow(k, .85)); x.lineTo(cx0 - hw*.95, y + step*.3); x.lineTo(cx0 - hw*.4, y - step*.1); } x.lineTo(cx0, top + h*.5); x.closePath(); x.fill(); }
  }
  /* туман одной полосой во всю ширину: его можно запечь в слой, сдвиг по x его не меняет */
  const band = (x, w, y0, y1, a, rgb = "120,152,150") => { const f = x.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, `rgba(${rgb},0)`); f.addColorStop(1, `rgba(${rgb},${a})`); x.fillStyle = f; x.fillRect(0, y0, w, y1 - y0); };
  /* ряд елей, бесшовный по ширине tw; холст обрезан по верхушкам, чтобы не гонять пустые пиксели */
  function row(tw, base, hMin, hMax, wk, col, gap, fogs){
    const top = Math.floor(Math.min(base - hMax*1.03 - 4, ...fogs.map(f => f[0]))), h = Math.ceil(G + 12 - top);
    const [c, x] = mk(tw, h); x.translate(0, -top); let px = rnd()*gap;
    while (px < tw){ const hh = hMin + rnd()*(hMax - hMin), w = hh*wk; [px - tw, px, px + tw].forEach(cx0 => { if (cx0 > -w && cx0 < tw + w) fir(x, cx0, base, hh, w, col, null); }); px += gap*(.55 + rnd()*.7); }
    fogs.forEach(f => band(x, tw, ...f));
    return {c, top, h};
  }
  const TW = Math.ceil(Math.max(W, 360) * 1.3);
  const far  = row(TW, G - 26, G*.26, G*.4,  .18, "#40605f", 24,  [[G*.5, G, .28]]);
  const mid  = row(TW, G - 8,  G*.4,  G*.58, .19, "#2a4645", 40,  [[G*.72, G + 4, .14]]);
  const near = row(TW, G + 6,  G*.66, G*.95, .16, "#122525", 125, [[G - 34, G, .78, "12,24,20"], [G - 44, G + 6, .1]]);
  /* дальний хребет с первым слоем тумана */
  const rTop = Math.floor(G*.42), [rc, rx] = mk(TW, G + 2 - rTop, 1); rx.translate(0, -rTop); rx.fillStyle = "#283f43"; rx.beginPath(); rx.moveTo(0, G + 2);
  for (let i = 0; i <= 24; i++){ const t = i/24; rx.lineTo(t*TW, G*.56 + Math.sin(t*6.2832*2) * G*.05 + Math.sin(t*6.2832*5 + 1) * G*.025); }
  rx.lineTo(TW, G + 2); rx.closePath(); rx.fill(); band(rx, TW, G*.45, G + 2, .36);
  const ridge = {c: rc, top: rTop, h: G + 2 - rTop};
  /* облака у луны */
  const [cc, cx] = mk(TW, G*.5, 1);
  for (let i = 0; i < 14; i++){ const x0 = rnd()*TW, y0 = G*(.08 + rnd()*.3), rw = 60 + rnd()*120, rh = 10 + rnd()*16;
    [x0 - TW, x0, x0 + TW].forEach(xx => { const gr = cx.createRadialGradient(xx, y0, 0, xx, y0, rw); gr.addColorStop(0, "rgba(150,175,180,.16)"); gr.addColorStop(1, "rgba(150,175,180,0)");
      cx.save(); cx.translate(xx, y0); cx.scale(1, rh/rw); cx.translate(-xx, -y0); cx.fillStyle = gr; cx.beginPath(); cx.arc(xx, y0, rw, 0, 6.2832); cx.fill(); cx.restore(); }); }
  const clouds = {c: cc, top: 0, h: G*.5};
  /* земля: мох, тропа, трава, лужи, папоротники */
  const GT = 480, HR = 22, gh = H - G + HR, [ground, gx] = mk(GT, gh);
  /* подлесок над линией земли */
  for (let i = 0; i < 26; i++){ const x0 = rnd()*GT, rw = 14 + rnd()*26, rh = 6 + rnd()*12;
    [x0 - GT, x0, x0 + GT].forEach(xx => { gx.fillStyle = i % 3 ? "#0f1f1a" : "#16291f"; gx.beginPath(); gx.ellipse(xx, HR + 2, rw, rh, 0, 3.1416, 6.2832); gx.fill(); }); }
  gx.translate(0, HR);
  const gg = gx.createLinearGradient(0, 0, 0, gh - HR); gg.addColorStop(0, "#22392d"); gg.addColorStop(.25, "#172a21"); gg.addColorStop(1, "#0a130f");
  gx.fillStyle = gg; gx.fillRect(0, 0, GT, gh - HR);
  gx.fillStyle = "rgba(140,125,100,.12)"; gx.fillRect(0, 2, GT, 9);
  for (let i = 0; i < 9; i++){ const x0 = rnd()*GT, y0 = 22 + rnd()*(gh*.5), rw = 18 + rnd()*30;
    [x0 - GT, x0, x0 + GT].forEach(xx => { gx.fillStyle = "rgba(150,185,200,.045)"; gx.beginPath(); gx.ellipse(xx, y0, rw, rw*.16, 0, 0, 6.2832); gx.fill(); gx.fillStyle = "rgba(220,235,240,.07)"; gx.fillRect(xx - rw*.35, y0 - .5, rw*.5, 1); }); }
  gx.lineCap = "round";
  for (let i = 0; i < 150; i++){ const x0 = rnd()*GT, hh = 3 + rnd()*7, lean = (rnd()-.5)*4;
    [x0 - GT, x0, x0 + GT].forEach(xx => { gx.strokeStyle = rnd() < .3 ? "#3f6247" : "#24402f"; gx.lineWidth = 1.3; gx.beginPath(); gx.moveTo(xx, 4); gx.lineTo(xx + lean, 4 - hh); gx.stroke(); }); }
  for (let i = 0; i < 7; i++){ const x0 = rnd()*GT, y0 = gh*(.55 + rnd()*.4), s = 26 + rnd()*26;
    [x0 - GT, x0, x0 + GT].forEach(xx => { gx.strokeStyle = "#08110d"; gx.lineWidth = 2.2;
      for (let f = -3; f <= 3; f++){ const a = -1.5708 + f*.32; gx.beginPath(); gx.moveTo(xx, y0); gx.quadraticCurveTo(xx + Math.cos(a)*s*.6, y0 + Math.sin(a)*s*.7, xx + Math.cos(a)*s, y0 + Math.sin(a)*s*.55 + s*.2); gx.stroke(); } }); }
  return {TW, GT, HR, far, mid, near, ridge, clouds, ground, dpr};
}
function drawLog(g, x, G, w, h){
  const r = h/2, cx0 = x + r, cy0 = G - r, dx = w - h + 6, dy = -7;
  g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(x + w/2 + 2, G + 1, w*.62, 4, 0, 0, 6.2832); g.fill();
  /* ствол уходит вглубь */
  const bark = g.createLinearGradient(0, cy0 - r + dy, 0, cy0 + r); bark.addColorStop(0, "#6a4d36"); bark.addColorStop(.5, "#4a3424"); bark.addColorStop(1, "#2c1f16");
  g.fillStyle = bark; g.beginPath(); g.moveTo(cx0, cy0 - r); g.lineTo(cx0 + dx, cy0 - r + dy); g.arc(cx0 + dx, cy0 + dy, r, -1.5708, 1.5708); g.lineTo(cx0, cy0 + r); g.closePath(); g.fill();
  g.strokeStyle = "rgba(25,16,10,.55)"; g.lineWidth = 1.2;
  for (let i = 1; i < 4; i++){ const yy = cy0 - r + i*h/4; g.beginPath(); g.moveTo(cx0 + 2, yy); g.lineTo(cx0 + dx*.9, yy + dy*.9); g.stroke(); }
  /* мох сверху */
  g.fillStyle = "#3e6a3c"; g.beginPath(); g.moveTo(cx0 - 2, cy0 - r + 1); g.quadraticCurveTo(cx0 + dx*.5, cy0 - r + dy*.5 - 6, cx0 + dx + 4, cy0 - r + dy + 2); g.lineTo(cx0 + dx, cy0 - r + dy + 4); g.quadraticCurveTo(cx0 + dx*.5, cy0 - r + dy*.5, cx0, cy0 - r + 4); g.fill();
  /* спил с кольцами */
  g.fillStyle = "#3b2a1e"; g.beginPath(); g.arc(cx0, cy0, r, 0, 6.2832); g.fill();
  const cut = g.createRadialGradient(cx0 - 2, cy0 - 2, 1, cx0, cy0, r - 2); cut.addColorStop(0, "#e2b67c"); cut.addColorStop(1, "#b48452");
  g.fillStyle = cut; g.beginPath(); g.arc(cx0, cy0, r - 2.4, 0, 6.2832); g.fill();
  g.strokeStyle = "rgba(120,78,40,.55)"; g.lineWidth = 1;
  [.72, .48, .25].forEach(k => { g.beginPath(); g.arc(cx0 + .5, cy0 + .5, (r - 2.4)*k, 0, 6.2832); g.stroke(); });
}
function lvlForks(area, done){
  const TIARA = perk("tiara", 5);
  const C = setupCanvas(area), {cv, g} = C;
  const fishGlow = levelGlow(g,2,26,"rgba(190,235,255,.34)");
  // У всех брёвен одна геометрия, тень и спил. Их размер для коллизий не меняется.
  const log = document.createElement("canvas"), logW = 44, logH = 30;
  log.width = 2*64; log.height = 2*50;
  const bark = log.getContext("2d"); bark.scale(2,2);
  drawLog(bark,8,42,logW,logH);
  const hint = document.createElement("div"); hint.className = "ghint"; hint.textContent = gardenLayout.matches ? "Прыжок · пробел или щелчок" : "тап = прыжок"; area.appendChild(hint);
  let CX = Math.max(80,C.W*.17);
  const GRAV = 2000, JUMP = -720, DUR = 30;
  const bonus = extraRound(area, done, "Брёвна идут чаще. За рыбку — 1 капля.");
  let G = Math.round(C.H*.74), y = 0, vy = 0, onGround = true, logs = [], fish = [], drops = [], got = 0, lives = 3, time = DUR, inv = 0, sq = 0;
  let nextLog = 1.4, nextFish = .8, dist = 0, last = 0, raf, running = false, freeze = 0, clock = 0, runPh = 0, art = null, artKey = "";
  /* Тэн: с 12-й по 20-ю секунду тучи расходятся. Рыбки идут вдвое чаще и стоят две, пока Лапуля не задела бревно; в воздухе можно прыгнуть второй раз */
  /* «Сумеречный просвет» с 10-й по 20-ю секунду: сквозь ели падают лучи, на высоте второго прыжка пролетают три золотые рыбки по +2.
     Второй прыжок в воздухе доступен весь забег. Сет «Полночь в Форксе» расширяет зону ловли на 30 % */
  const GUST0 = 10, GUST1 = 20, GOLD_AT = [11.5, 14.5, 17.5], RK = setOn("forks") ? 1.3 : 1; let gust = 0, airJump = 0, goldN = 0;
  for (let i=0;i<80;i++) drops.push({x: Math.random()*C.W*1.2, y: Math.random()*C.H, z: Math.random() < .35 ? 1 : 0});
  const upd = () => bonus.hud(time, "🐟", got, "❤️", Math.max(0,lives));
  upd();
  function jump(){ if (!running) return;
    if (!onGround){ if (airJump < 1) return; airJump = 0; vy = JUMP*.82; snd.jump(); haptic(8); sq = -1;
      const r0 = cv.getBoundingClientRect(); FX.burst(r0.left + CX, r0.top + G + y - 10, {emojis:["✨"], n:5, size:[10,16], grav:240}); return; }
    vy = JUMP; onGround = false; airJump = 1; snd.jump(); haptic(8); sq = -1; }
  const pd = e => { if (e.target.closest && e.target.closest(".overlay")) return; jump(); };
  area.addEventListener("pointerdown", pd);
  const kd = e => { if (running && !e.repeat && !e.target.closest?.("button") && (e.code === "Space" || e.key === "Enter" || e.key === "ArrowUp")){ e.preventDefault(); jump(); } };
  addEventListener("keydown", kd);
  /* небо, луна и виньетка неподвижны: их рисует CSS под холстом и над ним, холст их не перерисовывает */
  const sky = document.createElement("div"); sky.className = "fsky"; sky.innerHTML = "<i></i>"; area.insertBefore(sky, cv); cv.style.position = "relative";
  const vig = document.createElement("div"); vig.className = "fvig"; cv.after(vig);
  const gl = document.createElement("div"); gl.className = "fgust"; sky.after(gl);
  /* слои леса живут в DOM и двигаются transform: это делает композитор, холст рисует только бревна, рыбок, Лапулю и дождь */
  let par = null, layers = [];
  function buildLayers(){
    if (par) par.remove();
    par = document.createElement("div"); par.className = "fpar"; sky.after(par);
    layers = [[art.clouds, .03, art.TW, 5], [art.ridge, .06, art.TW, 0], [art.far, .14, art.TW, 0], [art.mid, .32, art.TW, 0], [art.near, .58, art.TW, 0],
      [{c: art.ground, top: G - art.HR, h: C.H - G + art.HR}, 1, art.GT, 0]].map(([o, k, w, drift]) => {
      // Cover the viewport even just before the translation wraps to zero.
      const copies = Math.ceil(C.W/w)+1;
      const c = document.createElement("canvas"); c.width = o.c.width*copies; c.height = o.c.height;
      const x = c.getContext("2d"); for(let i=0;i<copies;i++) x.drawImage(o.c, i*o.c.width, 0);
      c.style.cssText = `position:absolute;left:0;top:${o.top.toFixed(1)}px;width:${w*copies}px;height:${o.h.toFixed(1)}px;will-change:transform`;
      par.appendChild(c); return {el: c, k, w, drift};
    });
  }
  function paintSky(){
    const mx = C.W*.74, my = G*.16, R = G*.45;
    sky.style.background = `radial-gradient(circle ${R.toFixed(0)}px at ${mx.toFixed(0)}px ${my.toFixed(0)}px, rgba(230,240,235,.32), rgba(200,220,215,.13) ${(R*.14).toFixed(0)}px, rgba(200,220,215,0)),` +
      `linear-gradient(180deg, #101d25 0, #21363c ${(G*.55).toFixed(0)}px, #5b7773 ${G}px, #0a120f ${G}px)`;
    const m = sky.querySelector("i"); m.style.left = (mx - 15).toFixed(0) + "px"; m.style.top = (my - 15).toFixed(0) + "px";
  }
  function draw(){
    G = Math.round(C.H*.74);
    const key = C.W + "x" + C.H; if (key !== artKey){ art = forestArt(C.W, C.H, G); artKey = key; paintSky(); buildLayers(); }
    g.clearRect(0,0,C.W,C.H);
    layers.forEach(L => { const o = ((dist*L.k + clock*L.drift) % L.w + L.w) % L.w; L.el.style.transform = `translate3d(${(-o).toFixed(1)}px,0,0)`; });
    logs.forEach(l => g.drawImage(log,l.x-8,G-42,64,50));
    fish.forEach(f => { const fy = f.y + Math.sin(f.x/30)*4;
      fishGlow(f.x,fy);
      if (f.gold){ const sp = goldFish(), w = 44; g.save(); g.translate(f.x, fy); g.rotate(Math.sin(clock*3.2 + f.x*.01)*.18); g.shadowColor = "rgba(255,214,110,.9)"; g.shadowBlur = 16; g.drawImage(sp, -w/2, -w/2, w, w); g.restore(); }
      else drawEmoji(g, "🐟", f.x, fy, 28); });
    /* Лапуля: тень, лапы, тело */
    const air = !onGround, sh = Math.max(.3, 1 - (-y)/220);
    g.fillStyle = `rgba(0,0,0,${(.34*sh).toFixed(3)})`; g.beginPath(); g.ellipse(CX - 2, G + 2, 32*sh, 4.5*sh, 0, 0, 6.2832); g.fill();
    const sx = sq > 0 ? 1 + sq*.2 : sq < 0 ? 1 + sq*.1 : 1, sy = sq > 0 ? 1 - sq*.2 : sq < 0 ? 1 - sq*.14 : 1;
    g.save(); if (inv > 0 && Math.floor(inv*10) % 2) g.globalAlpha = .35;
    g.translate(CX, G + y); g.scale(sx, sy);
    drawStride(g,0,0,runPh,air,false);
    g.restore();
    if (gust === 1 && !reduced()){ g.fillStyle = "#fff"; for (let i = 0; i < 5; i++){ const a = clock*3 + i*1.26, r = 1.2 + 1.4*Math.abs(Math.sin(clock*5 + i*2.1)); g.globalAlpha = .35 + .55*Math.abs(Math.sin(clock*4 + i)); g.beginPath(); g.arc(CX - 4 + Math.cos(a)*34, G - 22 + y + Math.sin(a*1.3)*20, r, 0, 6.2832); g.fill(); } g.globalAlpha = 1; }
    /* дождь в два слоя: дальний тоньше и медленнее */
    g.lineCap = "round";
    [[0, "rgba(185,205,220,.16)", 1, 9], [1, "rgba(205,222,238,.3)", 1.3, 16]].forEach(([z, col, lw, len]) => {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      drops.forEach(d => { if (d.z !== z) return; g.moveTo(d.x, d.y); g.lineTo(d.x - len*.3, d.y + len); }); g.stroke(); });
  }
  function frame(now){
    const dt = Math.min(.04, (now - last)/1000); last = now;
    if (freeze > 0){ freeze -= dt; raf = levelTime.frame(frame); return; }
    time -= dt; const k = 1 - time/DUR, speed = 230 + 120*k; dist += speed*dt;
    const el = DUR - time;
    if (gust === 0 && el >= GUST0){ gust = 1; gl.classList.add("on"); snd.collect(true); haptic([10, 40, 10]); flashBanner(area, "Сумеречный просвет: золотые рыбки высоко, лови вторым прыжком", 2800); }
    if (gust === 1 && goldN < GOLD_AT.length && el >= GOLD_AT[goldN]){ goldN++; fish.push({x: C.W + 10, y: G - 235, gold: true}); }
    else if (gust === 1 && el >= GUST1){ gust = 2; gl.classList.remove("on"); }
    const gm = gust === 1 ? .4 : 1;          /* в просвет дождь стихает */
    const wasAir = !onGround;
    vy += GRAV*dt; y += vy*dt;
    if (y >= 0){ y = 0; vy = 0; if (wasAir){ snd.land(.5); sq = 1; } onGround = true; }
    if (sq > 0) sq = Math.max(0, sq - dt*5); if (sq < 0) sq = Math.min(0, sq + dt*3);
    if (inv > 0) inv -= dt;
    clock += dt; if (onGround) runPh += dt*speed/13;
    drops.forEach(d => { d.y += (d.z ? 640 : 400)*dt*gm; d.x -= (d.z ? 190 : 100)*dt*gm*1.3; if (d.y > C.H || d.x < -20){ d.y = -16 - Math.random()*40; d.x = Math.random()*C.W*1.3; } });
    nextLog -= dt; nextFish -= dt;
    if (nextLog <= 0){ logs.push({x: C.W + 10, w: logW, h: logH}); nextLog = bonus.active ? .94 + Math.random()*.2 : 1.25 + Math.random()*.9 - .3*k; }
    if (nextFish <= 0){ fish.push({x: C.W + 10, y: G - 74 - Math.random()*70}); nextFish = .9 + Math.random()*.9; }
    logs.forEach(l => l.x -= speed*dt); fish.forEach(f => f.x -= speed*dt);
    const top = G - 38 + y, bottom = G + y, left = CX - 30, right = CX + 36;
    logs = logs.filter(l => {
      if (inv <= 0 && right > l.x + 8 && left < l.x + l.w - 8 && bottom > G - l.h + 6){ if (bonus.active){ bonus.failed = true; return false; } const r0 = cv.getBoundingClientRect(); lives--; inv = 1.2; snd.bonk(); haptic(40); freeze = .07; shake(area, 10); upd(); FX.burst(r0.left+CX, r0.top+G-30, {emojis:["💫"],n:3}); }
      return l.x > -80;
    });
    fish = fish.filter(f => {
      if (TIARA && !onGround && Math.abs(f.x - (CX + 8)) < 110) f.y += ((top + bottom)/2 - 14 - f.y)*Math.min(1, dt*5);
      if (Math.abs(f.x - (CX + 8)) < (TIARA ? 64 : 36)*RK && f.y > top - (TIARA ? 60 : 42)*RK && f.y < bottom + (TIARA ? 10 : 0) + (RK - 1)*30){ if (bonus.failed) return false; const r0 = cv.getBoundingClientRect(); if (bonus.active) bonus.gain(1); const v = f.gold ? 2 : 1; got += v; if (f.gold) snd.collect(true); else snd.combo(); haptic(f.gold ? 12 : 6); upd(); FX.burst(r0.left+f.x, r0.top+f.y, {emojis:f.gold ? ["✨","⭐"] : ["✨"],n:f.gold ? 9 : 4,size:[10,16],grav:200}); popNum("+" + v, r0.left+f.x, r0.top+f.y-20); return false; }
      return f.x > -30;
    });
    draw();
    if (Math.floor(time*10) % 5 === 0) upd();
    if (bonus.active && (bonus.failed || time <= 0)) return bonus.end();
    if (lives <= 0 || time <= 0){
      running = false;
      const st = lives <= 0 ? 0 : got >= 10 ? 3 : got >= 6 ? 2 : 1;
      area.remark=lives<=0 ? "Вот это бревно…" : got ? "А рыбок-то у нас — "+got+"!" : "Добежала, а где рыбки?";
      bonus.offer(st, lives <= 0 ? "Брёвна оказались сильнее. Попробуй ещё." : "Лапуля добежала и поймала рыбок: " + got + ".", () => {
        logs = []; fish = []; time = 10; running = true; inv = 0; nextLog = .25; nextFish = 0;
        upd(); raf = levelTime.frame(now => { last = now; frame(now); });
      });
      return;
    }
    raf = levelTime.frame(frame);
  }
  draw();
  C.layout = old=>{
    const nextX=Math.max(80,C.W*.17), nextG=Math.round(C.H*.74);
    const sx=(C.W-nextX)/(old.W-CX);
    for(const it of [...logs,...fish]) it.x=nextX+(it.x-CX)*sx;
    for(const it of fish) it.y+=nextG-G;
    for(const d of drops){d.x*=C.W/old.W; d.y*=C.H/old.H;}
    CX=nextX; G=nextG; artKey=""; draw();
  };
  area.__run = () => ({logs, fish, y, CX, G, speed: 230 + 120*(1 - time/DUR), onGround, running, gust, got, lives, time});
  intro(area, LEVELS[4], "Коснись экрана, чтобы перепрыгнуть бревно. Второе касание в воздухе поднимет Лапулю к рыбкам. Золотая стоит двух. Продержись 30 секунд и сохрани хотя бы одно сердце.", () => {
    running = true; snd.resetCombo(); raf = levelTime.frame(t => { last = t; frame(t); });
  });
  return () => { running = false; levelTime.cancel(raf); removeEventListener("keydown", kd); };
}

