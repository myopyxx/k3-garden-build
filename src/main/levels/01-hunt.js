/* ---------- 1: ночная охота ---------- */
/* баннер, который сам гаснет */
function flashBanner(area, text, ms = 2300){
  const old = area.querySelector(".lvbanner"); if (old && old._h){ old._h.cancel(); old._h = null; }
  const b = lvBanner(area, text); levelTime.cancel(b._t);
  b._t = levelTime.delay(() => { if (b.isConnected) b._h = b.animate([{opacity:1}, {opacity:0}], {duration:450, fill:"forwards"}); }, ms);
  return b;
}
let goldFishSprite = null;
function goldFish(){
  if (goldFishSprite) return goldFishSprite;
  const base = emojiSprite("🐟", 40), c = document.createElement("canvas"); c.width = base.width; c.height = base.height;
  const x = c.getContext("2d"); x.drawImage(base, 0, 0);
  /* перекрашиваем: оттенок золота, яркость от исходной рыбки, потом возвращаем её силуэт */
  x.globalCompositeOperation = "color"; x.fillStyle = "#f2b93a"; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = "soft-light"; const gr = x.createLinearGradient(0, 0, c.width, c.height);
  gr.addColorStop(0, "#fff6c8"); gr.addColorStop(.55, "#e8a420"); gr.addColorStop(1, "#fff0b0"); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = "destination-in"; x.drawImage(base, 0, 0);
  return goldFishSprite = c;
}
let HUNT2 = 65, HUNT3 = 125; /* пороги звёзд: стартовые значения, подобраны ботом (аккуратный бот 107–180, идеальный 146–200) */
function lvlHunt(area, done, {fromGarden=false} = {}){
  const C = setupCanvas(area), {cv, g} = C;
  const TREATS = [{e:"🐟",v:1,p:.55},{e:"🦐",v:2,p:.25},{e:"🍣",v:3,p:.12}];
  const bonus = extraRound(area, done, "Вербены вдвое больше. За лакомство — 1 капля.", {resultFirst:true});
  const DUR = 34, COMBO_T = 2.2, LAP_IN = 14, LAP_OUT = 23, FINALE = 4;
  let px = C.W/2, tx = C.W/2, items = [], score = 0, lives = 3, time = DUR, spawn = 0, last = 0, raf, keys = {}, freeze = 0, tilt = 0, squash = 0;
  let hurt = 0, ringFlash = 0, combo = 0, comboT = 0, bestCombo = 0, mint = 0, slow = 0, goldOk = false, finale = false, clock = 0;
  /* мини-твист на последних 12 секундах: очки ×2 и ритм быстрее (падение ×1,25, интервал ×0,6) */
  let blood = false;
  const choice = huntChoice(area), trace = duetTrail(), wish = wishSprite(), skyline = huntSky(C);
  let shared = 0, helped = 0, protectedByCape = false, firstCatch = false;
  const duoActive = () => lap.on && !lap.out && !bonus.active;
  const echoActive = () => duoActive() && choice.route === "echo";
  const comboWindow = () => duoActive() && choice.route === "streak" ? COMBO_T + 1.6 : COMBO_T;
  let capeUp = perk("cape", 1);
  const mintAt = [9.5 + Math.random()*2, 18 + Math.random()*2.5], goldAt = 24.5 + Math.random()*2.5; let mintN = 0, goldN = 0;
  const lap = {x: C.W + 50, tx: C.W + 50, on: false, gone: false, out: false, squash: 0, run: 0};
  C.layout = old => {
    const sx=C.W/old.W, sy=(C.H-20)/(old.H-20);
    px*=sx; tx*=sx; lap.x*=sx; lap.tx*=sx;
    for(const it of items){
      it.x*=sx;
      if (it.x0!=null) it.x0*=sx;
      it.y=(it.y+20)*sy-20;
    }
    draw();
  };
  const fallScale = () => gardenLayout.matches ? (C.H-20)/620 : 1;
  const move = e => { const r = C.getRect(); tx = Math.max(30, Math.min(C.W-30, e.clientX - r.left)); };
  cv.addEventListener("pointermove", move); cv.addEventListener("pointerdown", move);
  const kd = e => { keys[e.key] = true; }, ku = e => { keys[e.key] = false; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const mult = () => combo >= 10 ? 3 : combo >= 5 ? 2 : 1;
  const upd = () => bonus.hud(time, "🍽️", score, "❤️", Math.max(0,lives));
  upd();
  area.__hunt = { get items(){ return items; }, get px(){ return px; }, get cy(){ return C.H - 40; }, get W(){ return C.W; }, lap, get route(){return choice.route;}, get shared(){return shared;}, get helped(){return helped;}, get firstCatch(){return firstCatch;}, get e(){ return DUR - time; }, get slow(){ return slow; }, set tx(v){ tx = Math.max(30, Math.min(C.W-30, v)); } };
  const arp = (fs, step = .06, type = "triangle", peak = .06) => { if (!ensureRunning()) return; const t = ctx.currentTime; fs.forEach((f, i) => voice({type, f, t: t + i*step, lp: 4200, send: .18, envOpts: {a:.004, d:.16, peak}})); };
  let floorGrd = null, floorH = 0;
  function draw(){
    g.clearRect(0,0,C.W,C.H);
    if (!gardenLayout.matches){
      g.drawImage(skyline(),0,0,C.W,C.H);
      g.save();
      for (let i=1;i<=38;i++){
        const x=(i*.618%1)*C.W, y=(i*i*.317%1)*(C.H-100);
        g.fillStyle="rgba(255,235,192,"+(.23+.09*Math.sin(i+(reduced()?0:clock*1.6)))+")";
        g.beginPath();g.arc(x,y,.6+i%3*.38,0,Math.PI*2);g.fill();
      }
      g.restore();
    }
    if (!floorGrd || floorH !== C.H){ floorH = C.H; floorGrd = g.createLinearGradient(0,C.H-80,0,C.H); floorGrd.addColorStop(0,"rgba(255,255,255,0)"); floorGrd.addColorStop(1,"rgba(255,255,255,.06)"); }
    g.fillStyle = floorGrd; g.fillRect(0, C.H-80, C.W, 80);
    if (slow > 0){ /* золотое замедление */
      const a = Math.min(1, slow / .4) * .22, vg = g.createRadialGradient(C.W/2, C.H/2, Math.min(C.W, C.H)*.3, C.W/2, C.H/2, Math.max(C.W, C.H)*.75);
      vg.addColorStop(0, "rgba(243,210,122,0)"); vg.addColorStop(1, `rgba(243,200,100,${a.toFixed(3)})`); g.fillStyle = vg; g.fillRect(0, 0, C.W, C.H);
    }
    items.forEach(it => {
      if (it.kind === "wish"){
        g.save();g.translate(it.x,it.y);g.rotate(reduced()?0:.19*Math.sin(it.age*4));
        g.drawImage(wish,-38,-29,76,58);g.restore();
      } else if (it.kind === "gold"){
        const sp = goldFish(), w = 34*1.35; g.save(); g.translate(it.x, it.y); g.rotate(Math.sin(it.age*3.2)*.35);
        g.fillStyle = "rgba(255,214,110,.26)"; g.beginPath(); g.arc(0, 0, w*.55, 0, 6.283); g.fill();
        g.drawImage(sp, -w/2, -w/2, w, w); g.restore();
        if (Math.random() < .07){
          const rect = C.getRect();
          FX.burst(rect.left + it.x + (Math.random()-.5)*20, rect.top + it.y, {emojis:["✨"], n:1, size:[8,12], grav:60});
        }
      } else drawEmoji(g, it.e, it.x, it.y, it.kind === "mint" ? 30 : 34, Math.sin(it.y/40)*.25);
    });
    const cy = C.H - 40;
    if (duoActive()){
      g.save();g.beginPath();g.moveTo(lap.x,cy-40);
      g.quadraticCurveTo((lap.x+px)*.5,cy-112,px,cy-40);
      g.strokeStyle=echoActive()?"#ffdb85b0":"#e6b4ffb0";g.lineWidth=2;g.setLineDash([3,5]);g.stroke();
      g.restore();
    }
    if (lap.on){ /* Лапуля сзади */
      const bob = Math.abs(Math.sin(lap.run)) * 4 * Math.min(1, Math.abs(lap.tx - lap.x)/20), s = lap.squash;
      drawCatCanvas(g, lap.x, cy + 4 - bob, CONFIG.lapula, .9, 1 + s*.16, 1 - s*.16);
    }
    if (mint > 0){
      const a = Math.min(1, mint/.5), pulse = .5 + .5*Math.sin(clock*6);
      const rg = g.createRadialGradient(px, cy - 12, 10, px, cy - 12, 70); rg.addColorStop(0, `rgba(120,230,150,${(.22*a + .06*pulse*a).toFixed(3)})`); rg.addColorStop(1, "rgba(120,230,150,0)");
      g.fillStyle = rg; g.beginPath(); g.arc(px, cy - 12, 70, 0, 6.2832); g.fill();
      for (let i = 0; i < 3; i++){ const an = clock*2.4 + i*2.094; drawEmoji(g, "🌿", px + Math.cos(an)*46, cy - 14 + Math.sin(an)*20, 14, an, a*.9); }
    }
    if (combo >= 2 && comboT > 0){ /* кольцо серии: сколько осталось до обрыва */
      const m = mult(), col = m === 3 ? "255,122,154" : m === 2 ? "243,210,122" : "255,255,255", r = 40;
      g.save(); g.lineCap = "round";
      g.strokeStyle = `rgba(${col},.16)`; g.lineWidth = 3; g.beginPath(); g.arc(px, cy - 12, r, 0, 6.2832); g.stroke();
      if (ringFlash > 0){ g.strokeStyle = `rgba(${col},${(ringFlash*.5).toFixed(3)})`; g.lineWidth = 2; g.beginPath(); g.arc(px, cy - 12, r + (1 - ringFlash)*26, 0, 6.2832); g.stroke(); }
      g.strokeStyle = `rgba(${col},${m > 1 ? .95 : .6})`; g.lineWidth = m > 1 ? 3.6 : 2.6; g.beginPath(); g.arc(px, cy - 12, r, -1.5708, -1.5708 + 6.2832 * (Math.min(1,comboT / comboWindow()))); g.stroke();
      g.font = "600 12px Unbounded, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = `rgba(${col},${m > 1 ? 1 : .7})`;
      g.fillText(m > 1 ? "×" + m : String(combo), px + 34, cy - 50);
      g.restore();
    }
    const s = squash;
    g.save(); if (hurt > 0) g.globalAlpha = .45 + .55 * (Math.floor(hurt*10) % 2); g.translate(px, cy); g.rotate(tilt); g.translate(-px, -cy);
    drawCatCanvas(g, px, cy, CONFIG.alisa, 1, 1 + s*.18, 1 - s*.18);
    g.restore();
  }
  function lapThink(dt, ts, cy){
    const e = DUR - time;
    if (!lap.on && !lap.gone && e >= LAP_IN){ lap.on = true; lap.x = C.W + 40; lap.tx = C.W * .72; flashBanner(area, echoActive() ? "Лапуля идёт по следу Алисы. Ловите вместе!" : "Серия длится дольше. Лапуля прикроет от вербены", 2600); arp([392, 330, 262], .09, "sine", .07); }
    if (!lap.on) return;
    if (!lap.out && e >= LAP_OUT){ lap.out = true; lap.tx = C.W + 60;
      comboT=Math.min(comboT,COMBO_T);
      if (!blood) flashBanner(area,"Снова одна",1400); }
    if (echoActive()){
      const point=trace.at(e-.8);
      if (point) lap.tx=point.x*C.W;
    } else if (!lap.out && !helped){
      let best = null, bt = 1e9;
      for (const it of items){ if (it.v || it.kind) continue;
        const tl = (cy - 30 - it.y) / (it.vy * ts * fallScale()); if (tl < -.05) continue;
        if (Math.abs(it.x - lap.x) / 175 > tl + .12) continue;
        if (Math.abs(it.x - px) > 85) continue;
        if (tl < bt){ bt = tl; best = it; } }
      if (best) lap.tx = Math.max(26, Math.min(C.W - 26, best.x));
    }
    if (!lap.out && Math.abs(lap.tx-px)<62){
      let side=Math.sign(lap.x-px)||1;
      if (px+side*62<26 || px+side*62>C.W-26) side=-side;
      lap.tx=px+side*62;
    }
    const d = lap.tx - lap.x, stp = Math.max(echoActive() ? 380 : 230,C.W*.42) * dt * (lap.out ? 1.5 : 1);
    lap.x += Math.abs(d) < stp ? d : Math.sign(d) * stp; if (Math.abs(d) > 2) lap.run += dt * 16;
    /* две кошки не стоят друг в друге: Алиса отодвигает Лапулю, у стены та перебегает на другую сторону */
    if (!lap.out && Math.abs(lap.x - px) < 62){ let side = Math.sign(lap.x - px) || 1, nx = px + side*62;
      if (nx < 26 || nx > C.W - 26){ side = -side; nx = px + side*62; }
      if (nx >= 26 && nx <= C.W - 26){ lap.x += (nx - lap.x) * Math.min(1, dt*12); lap.run += dt*10; } }
    if (lap.squash > 0) lap.squash = Math.max(0, lap.squash - dt*4);
    if (lap.out && lap.x >= C.W + 55){ lap.on = false; lap.gone = true; }
  }
  function frame(now){
    const dt = Math.min(.05, (now - last)/1000); last = now;
    if (freeze > 0){ freeze -= dt; raf = levelTime.frame(frame); return; }
    clock += dt;
    if (keys.ArrowLeft) tx = Math.max(30, tx - Math.max(420,C.W*1.1)*dt);
    if (keys.ArrowRight) tx = Math.min(C.W-30, tx + Math.max(420,C.W*1.1)*dt);
    const prev = px; px += (tx - px) * Math.min(1, dt*14);
    tilt += (((px - prev)/Math.max(dt,.001))*.0004 - tilt) * Math.min(1, dt*10); tilt = Math.max(-.25, Math.min(.25, tilt));
    if (squash > 0) squash = Math.max(0, squash - dt*4);
    if (ringFlash > 0) ringFlash = Math.max(0, ringFlash - dt*2.2);
    if (hurt > 0) hurt = Math.max(0, hurt - dt);
    time -= dt; const e = DUR - time, k = Math.min(1, e/DUR);
    if (!bonus.active && e<LAP_OUT){
      trace.sample(e,px/C.W,0,true);
      choice.update(e,LAP_IN);
    }
    if (comboT > 0){ comboT -= dt; if (comboT <= 0){ combo = 0; snd.resetCombo(); } }
    if (mint > 0) mint = Math.max(0, mint - dt);
    if (slow > 0) slow = Math.max(0, slow - dt);
    const ts = slow > 0 ? .45 : 1;
    if (!bonus.active && !blood && time <= 12 && time > FINALE){ blood = true; area.classList.add("bloodmoon"); flashBanner(area, "Кровавая луна: очки ×2, ритм быстрее", 2200); arp([392, 523.25, 622.25], .07); haptic(12); }
    if (!bonus.active && !finale && time <= FINALE){ finale = true; flashBanner(area, "Финал: вербены больше нет", 2000); arp([523.25, 659.25, 783.99, 1046.5], .05); }
    spawn -= dt * ts;
    if (spawn <= 0){
      spawn = (finale ? .24 : .62 - .24*k) * (blood && !finale ? .6 : 1);
      let e2 = "🪻", v = 0;
      const verb = bonus.active ? .44 : finale || (fromGarden && e < 5) ? 0 : e < 8 ? .12 : .22;
      if (Math.random() >= verb){ const r = Math.random(), tot = TREATS.reduce((a,b)=>a+b.p,0); let acc = 0; for (const t of TREATS){ acc += t.p/tot; if (r <= acc){ e2 = t.e; v = t.v; break; } } }
      // В дуэте лакомства чередуют стороны, на серии идут короткими дорожками.
      let lane = Math.random();
      if (v && duoActive()){
        if (echoActive()) lane = (Math.floor(e*2)%2 ? .6 : 0) + .4*lane;
        else lane = .5 + .32*Math.sin((e-LAP_IN)*1.5) + .2*(lane-.5);
      }
      items.push({x: 24 + lane*(C.W-48), y: -20, vy: (150 + 130*k + Math.random()*40) * (blood ? 1.25 : 1), e: e2, v, age: 0});
    }
    if (mintN < mintAt.length && e >= mintAt[mintN]){ mintN++; items.push({x: 40 + Math.random()*(C.W-80), y: -20, vy: 140, e: "🌿", v: 0, kind: "mint", age: 0}); }
    if (!goldN && e >= goldAt){ goldN = 1; const x0 = 60 + Math.random()*(C.W - 120); items.push({x: x0, x0, y: -20, vy: 165, e: "🐟", v: 5, kind: "gold", age: 0}); }
    const cy = C.H - 40;
    lapThink(dt, ts, cy);
    items = items.filter(it => {
      it.age += dt * ts; it.y += it.vy*dt*ts*fallScale();
      if (it.kind === "wish") it.x = C.W*(.5+.155*Math.sin(Math.min(1,it.age/2.35)*Math.PI/2));
      else if (it.kind === "gold") it.x = Math.max(24, Math.min(C.W - 24, it.x0 + Math.sin(it.age*3.2) * Math.min(70, C.W*.18)));
      else if (mint > 0 && it.v > 0 && it.y > 40) it.x += (px - it.x) * Math.min(1, dt*2.6);
      // Одна защита на серию. Убираем угрозу до столкновения с Алисой, не тратим плащ и жизнь.
      if (duoActive() && !echoActive() && !helped && !it.v && !it.kind &&
          it.y > cy-110 && it.y <= cy-50 && Math.abs(it.x-px)<38 && Math.abs(it.x-lap.x)<94){
        helped++; lap.squash=1;
        const r0=C.getRect();
        popNum("Спасла!",r0.left+lap.x,r0.top+cy-64);
        snd.collect(true); haptic(10);
        return false;
      }
      if (it.y > cy - 50 && it.y < cy + 6 && Math.abs(it.x - px) < 38){
        const r0 = C.getRect();
        if (it.kind === "mint"){
          mint = 5; haptic(12); squash = 1; FX.burst(r0.left+it.x, r0.top+it.y, {emojis:["🌿"], n:6, size:[12,18], grav:120});
          popNum("мята", r0.left+it.x, r0.top+it.y-20); arp([659.25, 783.99, 987.77, 1318.5], .05, "sine", .07);
        } else if (!it.v){ if (hurt > 0) return it.y < C.H + 30; /* секунда неуязвимости после удара */
          if (bonus.active){ bonus.failed = true; return false; }
          if (capeUp){ capeUp = false; protectedByCape = true; hurt = 1.1; snd.back(); haptic(14); flashBanner(area, "Плащ прикрыл от вербены", 1300); FX.burst(r0.left+it.x, r0.top+it.y, {emojis:["🧛"],n:3}); }
          else { hurt = 1.1; lives--; combo = 0; comboT = 0; snd.bonk(); snd.resetCombo(); haptic(40); freeze = .07; shake(area, 9); FX.burst(r0.left+it.x, r0.top+it.y, {emojis:["💢"],n:3}); } }
        else {
          if (bonus.failed) return false;
          if (bonus.active) bonus.gain(1);
          if (it.kind==="wish"){ firstCatch=true; arp([523,659,784],.08); flashBanner(area,"Первая рыбка у Алисы!",1400); }
          combo++; comboT = comboWindow(); bestCombo = Math.max(bestCombo, combo);
          const m = mult(), got = it.v * m * (blood ? 2 : 1); score += got; snd.combo(); haptic(6); squash = 1;
          if (it.kind === "gold"){ goldOk = true; slow = 2.6; haptic(20); FX.burst(r0.left+it.x, r0.top+it.y, {emojis:["✨","⭐"], n:12, size:[12,20], grav:120}); arp([1046.5, 783.99, 659.25, 523.25, 392], .08, "sine", .08); }
          else FX.burst(r0.left+it.x, r0.top+it.y, {emojis:["✨"],n:4,size:[10,16],grav:200});
          popNum("+" + got, r0.left+it.x, r0.top+it.y-20);
          if (combo === 5 || combo === 10){ ringFlash = 1; arp(m === 3 ? [783.99, 987.77, 1174.66, 1567.98] : [659.25, 783.99, 987.77], .045); }
        }
        upd(); return false;
      }
      if (echoActive() && it.v > 0 && it.y > cy - 46 && it.y < cy + 8 && Math.abs(it.x - lap.x) < 30){
        const r0 = C.getRect();
        lap.squash = 1;
        const points = it.v * (blood ? 2 : 1);
        score += points; shared += points; upd();
        popNum("+"+points,r0.left+lap.x,r0.top+cy-64,"gold");
        if (ensureRunning()) voice({type:"sine", f:300, f2:180, glide:.08, t:ctx.currentTime, envOpts:{a:.004, d:.1, peak:.12}});
        return false;
      }
      return it.y < C.H + 30;
    });
    draw();
    if (Math.floor(time*10) % 5 === 0) upd();
    if (bonus.active && (bonus.failed || time <= 0)) return bonus.end();
    if (lives <= 0 || time <= 0){
      const st = lives <= 0 ? 0 : score >= HUNT3 ? 3 : score >= HUNT2 ? 2 : 1;
      if (st && choice.route) keepDuet(choice.route,score);
      const tail = choice.route==="echo" ? " Из них у Лапули — " + shared + "." :
        " Лучшая серия — " + bestCombo + "." + (helped ? " Лапуля спасла Алису от вербены!" : "");
      area.remark=lives<=0 ? "Вербена щекочет нос!" : helped ? "Лапуля, ты меня спасла!" : protectedByCape ? "Спасибо плащу!" : lives===3 ? "Ни одной вербены!" : bestCombo>1 ? "А серия была — "+bestCombo+"!" : "Вербена всё-таки колется…";
      bonus.offer(st, lives <= 0 ? "Вербена победила. Набрано " + score + "." : "Набрано " + score + "." + tail, () => {
        items = []; lap.on=false; lap.gone=true; time = 10; spawn = 0; finale = blood = false; mint = slow = hurt = 0;
        area.classList.remove("bloodmoon");
        upd(); raf = levelTime.frame(now => { last = now; frame(now); });
      });
      return;
    }
    raf = levelTime.frame(frame);
  }
  draw();
  const begin = () => { raf = levelTime.frame(t => { last = t; frame(t); }); };
  if (fromGarden){
    area.tabIndex=0;
    area.focus({preventScroll:true});
    items.push({kind:"wish",x:C.W*.5,y:C.H*.23,vy:(C.H*.77-78)/2.35,v:3,age:0});
    spawn=.9;
    flashBanner(area,"Веди Алису пальцем под рыбку",3600);
    levelTime.delay(()=>flashBanner(area,"Обходи вербену 🪻 — она отнимает сердце",3000),4300);
    draw(); begin();
  } else {
    intro(area, LEVELS[0], "Веди Алису за лакомствами. Лови подряд, чтобы умножать очки. Мята притягивает еду, вербена отнимает сердце. Когда придёт Лапуля, выбери, с кем поделиться рыбкой.", begin);
  }
  return () => { levelTime.cancel(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); };
}

