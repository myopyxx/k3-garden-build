/* ---------- 3: астрал (тёмный дом) ---------- */
/* Комната в два экрана шириной, светишь пальцем, у края экрана комната едет. Алиса выглядывает из-за мебели: ближе к ней луч теплеет и мурчание громче.
   Если держать на ней свет больше секунды и не тапнуть, она перебегает. Лапуля прячется тоже, глаза у неё янтарные. После второй находки свет мигает и фонарик садится */
const ASTRAL_OBJ = [
  ["🪟", .07, .2, 88], ["🛋️", .14, .62, 96], ["🪴", .27, .58, 62], ["🖼️", .3, .2, 54], ["🕯️", .38, .44, 40], ["🧸", .06, .88, 52],
  ["🛏️", .56, .8, 104], ["🗄️", .66, .54, 78], ["🪞", .76, .26, 60], ["📦", .8, .86, 64], ["📚", .9, .56, 54], ["🎹", .94, .84, 84], ["🕰️", .48, .18, 52]
];
/* укрытие: за каким предметом, со сдвигом по x в долях его размера; Алиса выглядывает над краем */
const ASTRAL_SPOTS = [[1, -.25], [1, .3], [2, 0], [5, .1], [6, -.3], [6, .3], [7, 0], [9, 0], [10, 0], [11, -.2], [0, 0], [8, 0]];
function peekSVG(c){
  const svg = catSVG(c,{fangs:c === CONFIG.alisa});
  return svg.replace('viewBox="0 0 200 240"', 'viewBox="43 42 114 79" aria-hidden="true"');
}
function lvlAstral(area, done){
  const view = document.createElement("div"); view.className = "astral"; area.appendChild(view);
  const room = document.createElement("div"); room.className = "aroom"; view.appendChild(room);
  room.innerHTML = '<div class="awall"></div><div class="afloor"></div><div class="amoon"></div>';
  const objs = ASTRAL_OBJ.map(([e, x, y, s]) => { const d = document.createElement("div"); d.className = "aobj"; d.textContent = e; d.style.fontSize = s + "px"; room.appendChild(d); return {el: d, x, y, s}; });
  const mkCat = (who, cls) => { const b = document.createElement("button"); b.className = "apeek " + cls; b.setAttribute("aria-label", who === "alisa" ? "Алиса" : "Лапуля"); b.innerHTML = peekSVG(CONFIG[who]); room.appendChild(b); return {el: b, spot: -1, x: 0, y: 0}; };
  const ali = mkCat("alisa", "ali"), lap = mkCat("lapula", "lap");
  const prints = document.createElement("div"); prints.className = "aprints"; room.appendChild(prints);
  const dark = document.createElement("div"); dark.className = "adark"; view.appendChild(dark);
  const edgeL = document.createElement("i"), edgeR = document.createElement("i"); edgeL.className = "aedge l"; edgeR.className = "aedge r"; view.append(edgeL, edgeR);
  let W = 0, H = 0, RW = 0, pan = 0, fx = 0, fy = 0, down = false, found = 0, time = 60, alive = false, raf = 0, last = 0, litT = 0, flee = 0, dim = 0, purr = null, surge = false, lapCool = 0;
  const bonus = extraRound(area, done, "Луч фонарика уже. За каждую находку — 3 капли.");
  const NEED = 4, BEAMK = perk("mask", 3) ? 1.2 : 1, R0 = () => Math.min(W, H)*.3*BEAMK*(bonus.active ? .65 : 1);
  const upd = () => bonus.hud(time, "🐱", found + "/" + NEED); upd();
  function layout(){
    if(W && H){
      const sx=view.clientWidth/W, sy=view.clientHeight/H;
      fx*=sx; fy*=sy; pan*=sx;
      for(const mark of prints.children){
        mark.style.left=parseFloat(mark.style.left)*sx+"px";
        mark.style.top=parseFloat(mark.style.top)*sy+"px";
      }
    }
    W = view.clientWidth; H = view.clientHeight; RW = W*2.1; room.style.width = RW + "px";
    objs.forEach(o => { o.el.style.left = (o.x*RW - o.s/2) + "px"; o.el.style.top = (o.y*H - o.s/2) + "px"; });
    [ali, lap].forEach(c => c.spot >= 0 && setSpot(c, c.spot, true));
    pan = Math.max(0, Math.min(RW - W, pan)); room.style.transform = `translateX(${-pan}px)`;
  }
  /* место у предмета: кошка выглядывает из-за верхнего края, её низ закрыт предметом */
  function spotXY(i){ const [oi, dx] = ASTRAL_SPOTS[i], o = objs[oi]; return [o.x*RW + dx*o.s, o.y*H - o.s*.36]; }
  function setSpot(c, i, quiet){
    c.spot = i; const [x, y] = spotXY(i), o = objs[ASTRAL_SPOTS[i][0]]; c.x = x; c.y = y;
    c.el.style.left = (x - 26) + "px"; c.el.style.top = (y - 20) + "px"; c.el.style.zIndex = 1; o.el.style.zIndex = 2;
    if (!quiet){ restartClass(c.el, "pop"); }
  }
  function freeSpot(avoid){ let i, k = 0; do { i = Math.floor(Math.random()*ASTRAL_SPOTS.length); k++; } while (k < 50 && (avoid.includes(i) || Math.abs(spotXY(i)[0] - (pan + fx)) < W*.35)); return i; }
  /* светящиеся следы ведут от места, где Алиса была, к новому месту */
  function trail(fromX, fromY, toX, toY){
    prints.innerHTML = ""; const n = Math.max(3, Math.min(14, Math.round(Math.hypot(toX - fromX, toY - fromY)/34)));
    for (let k = 1; k < n; k++){ const t = k/n, p = document.createElement("i"); p.className = "apr" + (k % 2 ? " o" : "");
      p.style.left = (fromX + (toX - fromX)*t) + "px"; p.style.top = (fromY + (toY - fromY)*t + 30 + Math.sin(t*9)*6) + "px";
      p.style.setProperty("--a", (Math.atan2(toY - fromY, toX - fromX)*57.3 + 90).toFixed(0) + "deg"); prints.appendChild(p); }
  }
  function hide(c, other, first){
    const [ox, oy] = c.spot >= 0 ? [c.x, c.y] : [pan + W/2, H*.8];
    const i = freeSpot([c.spot, other.spot]); setSpot(c, i, first);
    if (c === ali) trail(ox, oy, c.x, c.y);
  }
  const light = e => { const r = view.getBoundingClientRect(); fx = e.clientX - r.left; fy = e.clientY - r.top; };
  view.addEventListener("pointerdown", e => { down = true; light(e); }); view.addEventListener("pointermove", light);
  const up = () => { down = false; }; addEventListener("pointerup", up); addEventListener("pointercancel", up);
  fieldKey(area,key=>{
    const d=Math.min(W,H)*.07;
    if(key==="ArrowLeft") fx=Math.max(0,fx-d);
    else if(key==="ArrowRight") fx=Math.min(W,fx+d);
    else if(key==="ArrowUp") fy=Math.max(0,fy-d);
    else if(key==="ArrowDown") fy=Math.min(H,fy+d);
    else if(key==="Enter"||key===" "){
      const r=view.getBoundingClientRect(), near=[ali,lap].sort((a,b)=>Math.hypot(a.x-pan-fx,a.y-fy)-Math.hypot(b.x-pan-fx,b.y-fy))[0];
      if(lit(near)) near.el.dispatchEvent(new PointerEvent("pointerdown",{clientX:r.left+fx,clientY:r.top+fy}));
    } else return false;
  });
  const lit = c => Math.hypot(c.x - pan - fx, c.y + 6 - fy) < R0()*(dim > 0 ? .55 : .72);
  ali.el.addEventListener("pointerdown", e => { e.stopPropagation(); light(e); if (!alive || !lit(ali)) return;
    found++; upd(); snd.collect(true); haptic(20); const [x, y] = centerOf(ali.el); FX.burst(x, y, {emojis: ["✨", "💛"], n: 12, size: [12, 22], grav: 200});
    if (bonus.active){ bonus.gain(3); hide(ali, lap); litT = 0; return; }
    if (found >= NEED) return end(true);
    flashBanner(area, ["Нашлась. Прячется снова", "Ещё раз. Она уже убежала", "Почти всё"][Math.min(2, found - 1)], 1500);
    if (found === 2){ surge = true; levelTime.delay(powerSurge, 700); } else hide(ali, lap);
    litT = 0; });
  lap.el.addEventListener("pointerdown", e => { e.stopPropagation(); light(e); if (!alive || !lit(lap) || lapCool > 0) return;
    if (bonus.active){ bonus.failed = true; end(false); return; }
    lapCool = 1.2; time = Math.max(0, time - 3); upd(); snd.hmph(); haptic(14); shake(lap.el, 4); flashBanner(area, "Это Лапуля. У неё глаза янтарные. −3 с", 1700); levelTime.delay(() => alive && hide(lap, ali), 600); });
  /* скачок напряжения: всё видно полсекунды, потом темнее, луч меньше, и Алиса в другой половине дома */
  function powerSurge(){
    if (!alive) return; surge = true; snd.thunder(); haptic([20, 40, 20]); view.classList.add("surge");
    flashBanner(area, "Свет мигнул. Фонарик садится", 2200);
    levelTime.delay(() => { view.classList.remove("surge"); surge = false; dim = 9;
      const far = ASTRAL_SPOTS.map((_, i) => i).filter(i => Math.abs(spotXY(i)[0] - (pan + W/2)) > RW*.35 && i !== lap.spot);
      const [ox, oy] = [ali.x, ali.y]; setSpot(ali, far.length ? far[Math.floor(Math.random()*far.length)] : freeSpot([ali.spot, lap.spot])); trail(ox, oy, ali.x, ali.y); }, 520);
  }
  function end(ok){
    if (!alive) return; alive = false; levelTime.cancel(raf); purr && purr.stop(); purr = null;
    if (bonus.active) return bonus.end();
    const st = !ok ? 0 : time >= 26 ? 3 : time >= 12 ? 2 : 1;
    area.remark=ok ? "И как ты меня "+NEED+" раза нашла?" : "А я всё ещё прячусь…";
    bonus.offer(st, ok ? `Алиса нашлась ${NEED} раза. В запасе ${Math.floor(time)} с.` : "Алиса спряталась слишком хорошо. Попробуй ещё.", () => {
      alive = true; time = 10; dim = lapCool = litT = 0;
      hide(ali, lap); hide(lap, ali); purr = startPurr(.02); upd();
      raf = levelTime.frame(now => { last = now; frame(now); });
    });
  }
  function frame(now){
    if (!alive) return;
    const dt = Math.min(.05, (now - last)/1000); last = now; time -= dt; dim = Math.max(0, dim - dt); lapCool = Math.max(0, lapCool - dt);
    /* у края экрана комната едет туда же, куда светишь */
    const edge = W*.17; let v = 0; if (fx < edge) v = -(1 - fx/edge); else if (fx > W - edge) v = 1 - (W - fx)/edge;
    if (v){ pan = Math.max(0, Math.min(RW - W, pan + v*W*.95*dt)); room.style.transform = `translateX(${(-pan).toFixed(1)}px)`; }
    edgeL.classList.toggle("on", pan > 4); edgeR.classList.toggle("on", pan < RW - W - 4);
    /* тепло-холодно: расстояние от луча до Алисы */
    const d = Math.hypot(ali.x - pan - fx, ali.y - fy), warm = Math.max(0, 1 - d/(W*.9));
    const r = R0()*(dim > 0 ? .72 : 1) + Math.sin(now/90)*(dim > 0 ? 2 : 0);
    /* луч теплеет рядом с Алисой: без звука это главная подсказка */
    dark.style.background = `radial-gradient(circle ${r.toFixed(1)}px at ${fx.toFixed(1)}px ${fy.toFixed(1)}px,rgba(255,${(232 - warm*50)|0},${(205 - warm*120)|0},${(.03 + warm*.2).toFixed(3)}) 0,rgba(10,6,16,.3) 62%,rgba(4,2,7,.97) 100%)`;
    view.style.setProperty("--warm", warm.toFixed(3));
    if (purr) purr.swell(.02 + warm*warm*.3, 260 + warm*420, .25);
    /* долго светишь на неё и не трогаешь: перебегает */
    if (lit(ali) && !surge){ litT += dt; ali.el.classList.add("seen"); if (litT > 1.15){ litT = 0; snd.jump(); flee++; hide(ali, lap); } }
    else { litT = Math.max(0, litT - dt*2); ali.el.classList.remove("seen"); }
    /* в темноте иногда блестят глаза: у Алисы жёлто-зелёные, у Лапули янтарные */
    if (Math.random() < dt*.42){ const c = Math.random() < .65 ? ali : lap, gx = c.x - pan; if (gx > 10 && gx < W - 10){ const gl = document.createElement("i"); gl.className = "aglint"; gl.style.setProperty("--ge", CONFIG[c === ali ? "alisa" : "lapula"].eyes);
      gl.style.left = gx + "px"; gl.style.top = (c.y + 4) + "px"; gl.innerHTML = "<b></b><b></b>"; view.appendChild(gl); levelTime.delay(() => gl.remove(), 1300); } }
    if (Math.floor(time*4) % 2 === 0) upd();
    if (time <= 0){ time = 0; upd(); return end(false); }
    raf = levelTime.frame(frame);
  }
  area.__astral = {ali, lap, get pan(){ return pan; }, get W(){ return W; }, get H(){ return H; }, get alive(){ return alive; }, get found(){ return found; }, aim(x, y){ fx = x; fy = y; }, view};
  watchField(area,layout); layout();
  pan = 0; fx = W/2; fy = H*.55; hide(ali, lap, true); hide(lap, ali, true); prints.innerHTML = "";
  intro(area, LEVELS[2], "Веди луч к тёплому свету. Увидишь Алису — сразу коснись её, пока не убежала. Найди её четыре раза. У Лапули янтарные глаза.", () => {
    alive = true; purr = startPurr(.02); raf = levelTime.frame(t => { last = t; frame(t); });
  });
  return () => { alive = false; levelTime.cancel(raf); purr && purr.stop();  removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
}

