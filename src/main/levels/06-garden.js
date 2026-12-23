/* ---------- 6: поляна ---------- */
/* Ки (0–10 с): розы и редкие спящие мыши. Сё (10–20): колючие розы, их держат, и золотая роза за три. Тэн (20–30): ночь, видно только под лунным лучом, мыши-воришки утаскивают розы.
   Кэцу (30–40): рассвет и розопад */
const GARDEN_DUR = 40;
let GARDEN2 = 30, GARDEN3 = 48; /* пороги звёзд: стартовые, подобраны ботом */
function lvlGarden(area, done){
  const bonus = extraRound(area, done, "Воришки прилетают чаще. Каждые три розы — 1 капля.");
  let bonusRoses = 0;
  let capeUp = perk("cape", 6); const HOLD_MS = perk("wreath", 6) ? 400 : 600, WIDE = setOn("forks");          /* сет «Полночь в Форксе»: по розам попасть легче на 30 % */
  const wrap = document.createElement("div"); wrap.className = "garden"; area.appendChild(wrap);
  const bushes = [];
  for (let i = 0; i < 9; i++){ const b = document.createElement("div"); b.className = "bush"; b.innerHTML = '<span class="leaf e">🌿</span>'; wrap.appendChild(b); bushes.push({el: b, item: null, i}); }
  watchField(area,()=>thieves.forEach(th=>{if(!th.done) th.layout();}));
  const night = document.createElement("div"); night.className = "gnight"; wrap.appendChild(night);
  let picked = 0, lives = 3, time = GARDEN_DUR, alive = false, spawnT = 0, raf, last = 0, goldN = 0, thiefT = 0, thieves = [], moonA = 0, saidHold = false, saidThief = false, holding = null;
  const upd = () => bonus.hud(time, "🌹", picked, "❤️", Math.max(0, lives));
  upd();
  const el = () => GARDEN_DUR - time, isNight = () => bonus.active || (el() >= 20 && el() < 30);
  const gain = (n, x, y, emo = "🌹") => {
    if (bonus.active){
      const before = Math.floor(bonusRoses/3);
      bonusRoses += n;
      const reward = Math.floor(bonusRoses/3) - before;
      if (reward) bonus.gain(reward);
    }
    picked += n; S.roses = (S.roses || 0) + n; snd.combo(); haptic(6); FX.burst(x, y, {emojis: [emo, "✨"], n: 4 + n*2, size: [12, 20], grav: 350}); popNum("+" + n, x, y - 24); upd(); };
  function spawn(kind){
    const free = bushes.filter(b => !b.item); if (!free.length) return null;
    const b = free[Math.floor(Math.random()*free.length)], e = el();
    const it = document.createElement("button"); it.className = "item e " + kind + (WIDE && kind !== "bat" ? " wide" : ""); it.setAttribute("aria-label", {rose: "Роза", bat: "Спящая мышь", gold: "Золотая роза", hold: "Колючая роза"}[kind]);
    it.textContent = kind === "bat" ? "🦇" : "🌹";
    if (kind === "hold") it.insertAdjacentHTML("beforeend", '<svg class="hring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle class="v" cx="20" cy="20" r="17"/></svg><span class="hl">держи</span>');
    const life = {rose: (e >= 30 ? .95 : 1.45 - Math.min(.35, e*.012)), bat: 1.25, gold: .95, hold: 2.3}[kind]*1000;
    const obj = {el: it, kind, b};
    obj.t = levelTime.delay(() => { if (b.item !== obj) return; b.item = null; if (kind !== "bat") snd.resetCombo(); it.classList.add(kind === "bat" ? "gone" : "wilt"); levelTime.delay(() => it.remove(), 380); }, life);
    it.addEventListener("keydown",ev=>{
      if(!ev.repeat && ["Enter"," "].includes(ev.key)){ ev.preventDefault(); it.dispatchEvent(new PointerEvent("pointerdown")); }
    });
    it.addEventListener("keyup",release);
    it.addEventListener("pointerdown", ev => {
      ev.preventDefault(); ev.stopPropagation(); if (!alive || b.item !== obj) return;
      const [x, y] = centerOf(it);
      if (kind === "hold"){ startHold(obj, x, y); return; }
      b.item = null; levelTime.cancel(obj.t);
      if (kind === "bat"){
        if (bonus.active){ it.remove(); end(); return; }
        if (capeUp){ capeUp = false; snd.back(); haptic(14); flashBanner(area, "Плащ прикрыл от мыши", 1300); FX.burst(x, y, {emojis: ["🧛"], n: 3}); }
        else { lives--; snd.wrong(); snd.resetCombo(); haptic(40); shake(area, 9); FX.burst(x, y, {emojis: ["💢"], n: 3}); upd(); if (lives <= 0) end(); } }
      else if (kind === "gold"){ gain(3, x, y, "⭐"); snd.collect(true); }
      else gain(1, x, y);
      it.classList.add("gone"); levelTime.delay(() => it.remove(), 260);
    });
    b.item = obj; b.el.appendChild(it); return obj;
  }
  /* колючую розу держат, пока не заполнится кольцо; отпустила раньше — роза остаётся, можно ещё раз */
  function startHold(obj, x, y){
    if (holding) return; const ring = obj.el.querySelector(".v"), t0 = levelTime.now(), NEED = HOLD_MS; holding = obj; obj.el.classList.add("held"); haptic(4);
    const step = now => { if (holding !== obj) return; const k = Math.min(1, (now - t0)/NEED); ring.style.strokeDashoffset = (106.8*(1 - k)).toFixed(1);
      if (k >= 1){ holding = null; if (obj.b.item !== obj) return; obj.b.item = null; levelTime.cancel(obj.t); gain(2, x, y); obj.el.classList.add("gone"); levelTime.delay(() => obj.el.remove(), 260); return; }
      levelTime.frame(step); };
    levelTime.frame(step);
  }
  const release = () => { if (!holding) return; const o = holding; holding = null; o.el.classList.remove("held"); const v = o.el.querySelector(".v"); if (v) v.style.strokeDashoffset = 106.8; };
  addEventListener("pointerup", release); addEventListener("pointercancel", release);
  /* воришка прилетает с края к распустившейся розе и уносит её; тапни по нему, и он отдаст розу */
  function thief(){
    const roses = bushes.filter(b => b.item && (b.item.kind === "rose" || b.item.kind === "gold")); if (!roses.length) return;
    const b = roses[Math.floor(Math.random()*roses.length)], ar = area.getBoundingClientRect(), br = b.item.el.getBoundingClientRect();
    const fromL = Math.random() < .5, sy = 40 + Math.random()*60;
    let width=ar.width,sx=fromL?-50:width+50,tx=br.left-ar.left+br.width/2,ty=br.top-ar.top+br.height/2;
    const t = document.createElement("button"); t.className = "thief e"; t.setAttribute("aria-label", "Мышь-воришка"); t.innerHTML = '🦇<span class="loot e">🌹</span>'; area.appendChild(t);
    const th = {el:t,done:false,layout(){
      const field=area.getBoundingClientRect(), bush=b.el.getBoundingClientRect();
      width=field.width; sx=fromL?-50:width+50;
      tx=bush.left-field.left+bush.width/2; ty=bush.top-field.top+bush.height*.7-39;
    }}; thieves.push(th);
    const pos = (x, y) => { t.style.transform = `translate(${(x - 30).toFixed(1)}px,${(y - 30).toFixed(1)}px)`; };
    pos(sx, sy); if (!saidThief){ saidThief = true; flashBanner(area, "Мышь-воришка! Тапни, и роза твоя", 2000); }
    const t0 = levelTime.now(), T1 = 1000, T2 = 1300; let grabbed = false;
    const fly = now => { if (th.done || !alive) return; const k = (now - t0)/T1;
      if (k < 1){ const e = k*k*(3 - 2*k); pos(sx + (tx - sx)*e, sy + (ty - sy)*e + Math.sin(k*12)*8); }
      else { if (!grabbed){ grabbed = true; if (b.item && (b.item.kind === "rose" || b.item.kind === "gold")){ const o = b.item; b.item = null; levelTime.cancel(o.t); o.el.remove(); t.classList.add("has"); snd.chatter(); } }
        const k2 = (now - t0 - T1)/T2; if (k2 >= 1){ th.done = true; t.remove(); if (t.classList.contains("has")) snd.resetCombo(); return; }
        pos(tx + ((fromL ? width + 60 : -60) - tx)*k2, ty - k2*160 + Math.sin(k2*14)*6); }
      levelTime.frame(fly); };
    levelTime.frame(fly);
    t.addEventListener("click", ev => {
      if (!ev.detail) t.dispatchEvent(new PointerEvent("pointerdown"));
    });
    t.addEventListener("pointerdown", ev => { ev.preventDefault(); ev.stopPropagation(); if (th.done || !alive) return; th.done = true;
      const [x, y] = centerOf(t); gain(t.classList.contains("has") ? 2 : 1, x, y); snd.jump();
      t.animate([{opacity: 1, transform: t.style.transform}, {opacity: 0, transform: t.style.transform + " translateY(-60px) scale(.5)"}], {duration: 360, fill: "forwards"}).onfinish = () => t.remove(); });
  }
  function end(){
    if (!alive) return; alive = false; levelTime.cancel(raf); save(); release();
    bushes.forEach(b => { if (b.item){ levelTime.cancel(b.item.t); b.item.el.remove(); b.item = null; } }); thieves.forEach(t => { t.done = true; t.el.remove(); });
    wrap.classList.remove("night"); night.classList.remove("on");
    if (bonus.active) return bonus.end();
    const st = lives <= 0 ? 0 : picked >= GARDEN3 ? 3 : picked >= GARDEN2 ? 2 : 1;
    area.remark=!lives ? "Мыши унесли букет…" : picked ? "В нашем букете роз — "+picked+"!" : "Куда подевались розы?";
    bonus.offer(st, lives <= 0 ? "Летучие мыши победили. Роз собрано: " + picked + "." : `Лапуля собрала ${picked} ${plural(picked, "розу", "розы", "роз")}.`, () => {
      alive = true; time = 10; spawnT = 0; thiefT = 1; thieves = [];
      upd(); raf = levelTime.frame(now => { last = now; frame(now); });
    });
  }
  function frame(now){
    if (!alive) return;
    const dt = Math.min(.05, (now - last)/1000); last = now; time -= dt; const e = el();
    /* ночь: лунный луч ходит по поляне, вне его видно только свечение роз и глаза мышей */
    const nt = isNight(); if (nt !== wrap.classList.contains("night")){ wrap.classList.toggle("night", nt); night.classList.toggle("on", nt); if (nt){ snd.wind(); flashBanner(area, "Ночь. Розы видно под луной", 2000); } else flashBanner(area, "Рассвет. Розопад!", 1600); }
    if (nt){
      moonA += dt*1.15;
      const ar = area.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      const mx = ar.width*(.5 + .32*Math.sin(moonA)), my = ar.height*(.5 + .22*Math.sin(moonA*1.7 + 1));
      const R = Math.min(ar.width, ar.height)*.3, cx = mx + ar.left - wr.left, cy = my + ar.top - wr.top;
      const lit = bushes.map(b => {
        if (!b.item) return false;
        const r = b.item.el.getBoundingClientRect();
        return Math.hypot(r.left + r.width/2 - ar.left - mx, r.top + r.height/2 - ar.top - my) < R*.8;
      });
      night.style.background = `radial-gradient(circle ${R.toFixed(0)}px at ${cx.toFixed(0)}px ${cy.toFixed(0)}px,rgba(200,215,255,.06) 0,rgba(8,6,20,.55) 60%,rgba(6,4,14,.92) 100%)`;
      /* Под лучом предмет виден целиком, вне его — только свечение розы или глаза мыши. */
      bushes.forEach((b, i) => b.item?.el.classList.toggle("lit", lit[i]));
    }
    if (e >= 10 && !saidHold){ saidHold = true; flashBanner(area, "Колючие розы: держи палец, пока не замкнётся круг", 2400); }
    spawnT -= dt;
    if (spawnT <= 0){
      const r = Math.random(), batP = e < 10 ? .14 : e < 30 ? .22 : .16;
      let kind = r < batP ? "bat" : "rose";
      if (kind === "rose" && e >= 10 && e < 30 && Math.random() < .2) kind = "hold";
      if ((goldN === 0 && e >= 15) || (goldN === 1 && e >= 34)){ kind = "gold"; goldN++; }
      spawn(kind); spawnT = e >= 30 ? .34 : e >= 20 ? .55 : .62 - e*.012;
    }
    if (nt){ thiefT -= dt; if (thiefT <= 0){ thief(); thiefT = bonus.active ? 1.1 : 2.6 + Math.random()*1.2; } }
    if (Math.floor(time*10) % 5 === 0) upd();
    if (time <= 0){ time = 0; upd(); end(); return; }
    raf = levelTime.frame(frame);
  }
  fieldKey(area,(key,e)=>{
    if (e.repeat) return false;
    if (key===" " || key==="Enter"){
      thieves.find(th=>!th.done)?.el.click();
      return;
    }
    if(!/^[1-9]$/.test(key)) return false;
    bushes[Number(key)-1].item?.el.dispatchEvent(new PointerEvent("pointerdown"));
  });
  area.addEventListener("keyup",release);
  area.__garden = {bushes, get thieves(){ return thieves; }, get alive(){ return alive; }, get picked(){ return picked; }, get lives(){ return lives; }};
  intro(area, LEVELS[5], "Собирай розы касанием, колючие придержи пальцем. Золотая стоит трёх. Не буди летучих мышей. Коснись воришки, чтобы вернуть розу.", () => {
    alive = true; snd.resetCombo(); thiefT = 1; raf = levelTime.frame(t => { last = t; frame(t); });
  });
  return () => { alive = false; levelTime.cancel(raf); release(); bushes.forEach(b => b.item && levelTime.cancel(b.item.t)); thieves.forEach(t => { t.done = true; }); removeEventListener("pointerup", release); removeEventListener("pointercancel", release); };
}

