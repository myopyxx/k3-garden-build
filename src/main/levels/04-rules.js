/* ---------- 4: можно или нельзя (сортировка) ---------- */
/* Карточки падают сверху, смахни нижнюю влево в «Нельзя» или вправо в «Можно» (или тапни сундук).
   Ки: по одной и медленно. Сё: быстрее, по две. Тэн: Лапуля меняет сундуки местами на 10 секунд. Кэцу: последний залп */
const RULES = [
  ["🌿", "Вербена", false, "Жжётся. Вампирам нельзя."], ["☀️", "Солнце без кольца", false, "Без кольца дневного света больно."],
  ["💍", "Кольцо дневного света", true, "Можно и нужно."], ["🪵", "Деревянный кол", false, "Без комментариев."],
  ["🚪", "Войти без приглашения", false, "Сначала пусть позовут."], ["🧹", "Пылесос", false, "Абсолютное зло."],
  ["📦", "Коробка от доставки", true, "Лучший дом в Мистик Фоллс."], ["🛁", "Ванна", false, "Ни за что."],
  ["🛏️", "Спать на твоей подушке", true, "Это её подушка, ты там просто лежишь."], ["✨", "Блестеть на солнце", true, "Если ты из «Сумерек». Лапуля может."],
  ["🪞", "Смотреться в зеркало", true, "В «Дневниках» вампиры отражаются."], ["⏰", "Будить в пять утра", true, "Кошкам можно. Вампирам тем более."],
  ["🐟", "Рыбка со стола", true, "Охота есть охота."], ["🧄", "Чеснок", false, "Даже Лапуля ушла из кухни."],
  ["🩸", "Кровь из пакета", true, "Как у Сальваторе в холодильнике."], ["🥒", "Огурец за спиной", false, "Такое кошки не прощают."],
  ["💦", "Опрыскиватель", false, "Это не воспитание, это подлость."], ["📱", "Смахнуть телефон со стола", true, "Гравитацию надо проверять."],
  ["🧶", "Клубок", true, "Это не игрушка, это тренировка."], ["🐶", "Собака в доме", false, "Здесь территория котиков."],
  ["💤", "Спать 16 часов", true, "Это минимум."], ["🍋", "Лимон", false, "Кислое нельзя никому."],
  ["🌙", "Гулять ночью", true, "Самое вампирское время."], ["🏹", "Охотник на вампиров", false, "Аларик, мы тебя видим."],
  ["📖", "Читать дневник Алисы", false, "Лапуля уже пыталась."], ["🎧", "Лана Дель Рей на повторе", true, "Особенно «Salvatore»."],
  ["☕", "Кофе с вербеной", false, "Классическая подстава из «Дневников»."], ["🥛", "Молоко", false, "Вкусно, но кошкам вредно."]
];
const SORT_DUR = 56, SORT_MIN = 12;
function lvlRules(area, done){
  const wrap = document.createElement("div"); wrap.className = "sorter"; area.appendChild(wrap);
  wrap.innerHTML = '<div class="so-lane"></div><div class="so-why" aria-live="polite"></div>'
    + '<button class="so-chest no" type="button"><span class="so-lid"></span><span class="so-ico">✕</span><b>Нельзя</b></button>'
    + '<button class="so-chest yes" type="button"><span class="so-lid"></span><span class="so-ico">♥</span><b>Можно</b></button>';
  const why = wrap.querySelector(".so-why"), chNo = wrap.querySelector(".so-chest.no"), chYes = wrap.querySelector(".so-chest.yes");
  const bonus = extraRound(area, done, "Карточки падают быстрее. За верный ответ — 1 капля.");
  let forgive = setOn("ball");          /* сет «Бал у Сальваторе» прощает первую ошибку */
  const miss = () => { if (bonus.active){ bonus.failed = true; return; } if (forgive){ forgive = false; lvBanner(area, "Бал у Сальваторе: первая ошибка не считается"); return; } errs++; };
  let items = [], deck = [], right = 0, errs = 0, time = SORT_DUR, alive = false, raf = 0, last = 0, spawnT = 0, swapped = false, swapDone = false, W = 0, H = 0, combo = 0, whyT = 0;
  const upd = () => bonus.hud(time, "✅", right, "❌", errs); upd();
  const phase = () => { const e = SORT_DUR - time; return e < 14 ? 0 : e < 30 ? 1 : e < 44 ? 2 : 3; };
  const fallMs = () => bonus.active ? 2.3 : [6.4, 4.8, 4.4, 3.4][phase()], maxFly = () => [1, 2, 2, 3][phase()], gapS = () => bonus.active ? .78 : [1.6, 1.25, 1.35, 1][phase()];
  function layout(){
    const oldW=W,oldH=H;
    W = wrap.clientWidth; H = wrap.clientHeight;
    if (oldW && oldH && (oldW!==W || oldH!==H)){
      const sy=(H-125)/Math.max(1,oldH-125);
      for(const it of items){
        if(it.gone) continue;
        it.x+= (W-oldW)/2; it.v*=sy; it.y=(it.y+80)*sy-80; draw(it);
      }
    }
    const cw = Math.min(150, (W - 48)/2);
    wrap.style.setProperty("--cw", cw + "px");
    const yes = swapped ? 16 : W - 16 - cw, no = swapped ? W - 16 - cw : 16;
    chYes.style.transform = `translateX(${yes}px)`; chNo.style.transform = `translateX(${no}px)`;
  }
  const floorY = () => H - 205;
  function next(){ if (!deck.length) deck = RULES.map(x => ({x, r: Math.random()})).sort((a, b) => a.r - b.r).map(o => o.x); return deck.pop(); }
  function spawn(){
    const d = next(), el = document.createElement("div"); el.className = "so-card"; el.innerHTML = '<span class="e"></span><b></b>';
    el.querySelector(".e").textContent = d[0]; el.querySelector("b").textContent = d[1]; wrap.appendChild(el);
    const it = {el, d, y: -80, v: (floorY() + 80)/fallMs(), x: W/2 + (Math.random() - .5)*Math.min(60, W*.12), rot: (Math.random() - .5)*8};
    items.push(it); draw(it);
  }
  const draw = it => { it.el.style.transform = `translate(${(it.x - 75).toFixed(1)}px,${it.y.toFixed(1)}px) rotate(${it.rot.toFixed(1)}deg)`; };
  const target = () => items.filter(i => !i.gone).sort((a, b) => b.y - a.y)[0];
  function say(t){ why.textContent = t; restartClass(why, "on"); levelTime.cancel(whyT); whyT = levelTime.delay(() => why.classList.remove("on"), 1700); }
  /* бросок: карточка летит в сундук по дуге */
  function toss(yes){
    if (!alive) return; const it = target(); if (!it) return;
    it.gone = true; const ok = it.d[2] === yes, ch = yes ? chYes : chNo, cr = ch.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    const tx = cr.left - wr.left + cr.width/2 - 75, ty = cr.top - wr.top - 10;
    if (bonus.active){
      if (!ok){ miss(); return; }
      bonus.gain(1); right++; snd.combo(); upd();
    }
    const a = it.el.animate([{transform: it.el.style.transform, opacity: 1}, {transform: `translate(${((it.x - 75 + tx)/2).toFixed(1)}px,${(Math.min(it.y, ty) - 60).toFixed(1)}px) rotate(${yes ? 14 : -14}deg) scale(.8)`, opacity: 1, offset: .45},
      {transform: `translate(${tx.toFixed(1)}px,${(ty + 20).toFixed(1)}px) rotate(${yes ? 24 : -24}deg) scale(.3)`, opacity: .2}], {duration: reduced() ? 1 : 380, easing: "cubic-bezier(.3,.6,.4,1)", fill: "forwards"});
    a.onfinish = () => { it.el.remove(); items = items.filter(i => i !== it);
      ch.classList.remove("ok", "bad"); void ch.offsetWidth; ch.classList.add(ok ? "ok" : "bad");
      const [x, y] = centerOf(ch);
      if (!alive || bonus.active) return;
      if (ok){ right++; combo++; snd.combo(); haptic(6); FX.burst(x, y - 20, {emojis: ["✨"], n: 5 + Math.min(6, combo), size: [10, 18], grav: 220}); if (combo % 5 === 0) popNum("×" + combo, x, y - 40); }
      else { miss(); combo = 0; snd.wrong(); snd.resetCombo(); haptic(28); shake(ch, 5); say("Мимо. " + it.d[3]); }
      upd(); };
  }
  function drop(it){
    it.gone = true; miss(); combo = 0; snd.resetCombo(); snd.thump(); haptic(18); say("Не успела. " + it.d[3]); upd();
    it.el.animate([{transform: it.el.style.transform, opacity: 1}, {transform: it.el.style.transform + " translateY(40px) scale(.7)", opacity: 0}], {duration: 360, fill: "forwards"}).onfinish = () => { it.el.remove(); items = items.filter(i => i !== it); };
  }
  /* Лапуля меняет сундуки: они переезжают крест-накрест, надписи и цвета едут вместе с сундуками */
  function lapSwap(on){
    swapped = on; snd.meow("lapula"); haptic(12);
    flashBanner(area, on ? "Лапуля поменяла сундуки местами" : "Сундуки вернулись", 2000);
    [chYes, chNo].forEach(c => { restartClass(c, "hop"); }); layout();
  }
  chNo.onclick = () => toss(false); chYes.onclick = () => toss(true);
  let sx = null, sy = 0;
  wrap.addEventListener("pointerdown", e => { if (e.target.closest(".so-chest")) return; sx = e.clientX; sy = e.clientY; });
  wrap.addEventListener("pointerup", e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 36){ const right = dx > 0; toss(swapped ? !right : right); } });
  const kd = e => { if (e.key === "ArrowLeft") toss(swapped); if (e.key === "ArrowRight") toss(!swapped); };
  addEventListener("keydown", kd); watchField(area,layout);
  function end(){
    if (!alive) return; alive = false; levelTime.cancel(raf);
    if (bonus.active) return bonus.end();
    const st = right < SORT_MIN ? 0 : errs === 0 ? 3 : errs <= 3 ? 2 : 1;
    area.remark=!errs && right ? "Всё разложили по местам!" : right ? "Правильных ответов — "+right+"!" : "Кажется, всё перепутали…";
    bonus.offer(st, `Верно ${right} из ${right + errs} · ${errs} ${plural(errs, "ошибка", "ошибки", "ошибок")}.`, () => {
      items.forEach(it => it.el.remove()); items = [];
      alive = true; time = 10; spawnT = 0; upd();
      raf = levelTime.frame(now => { last = now; frame(now); });
    });
  }
  function frame(now){
    if (!alive) return;
    const dt = Math.min(.05, (now - last)/1000); last = now; time -= dt;
    const e = SORT_DUR - time;
    if (!swapped && !swapDone && e >= 31){ swapDone = true; lapSwap(true); }
    if (swapped && e >= 42) lapSwap(false);
    if (e >= 44 && !wrap.classList.contains("fin")){ wrap.classList.add("fin"); flashBanner(area, "Последний залп", 1500); }
    spawnT -= dt; const fly = items.filter(i => !i.gone).length;
    if (time > (bonus.active ? 0 : 2.5) && spawnT <= 0 && fly < maxFly()){ spawn(); spawnT = gapS(); }
    items.forEach(it => { if (it.gone) return; it.y += it.v*dt; draw(it); if (it.y >= floorY()) drop(it); });
    const t = target(); items.forEach(i => i.el.classList.toggle("cur", i === t));
    if (Math.floor(time*4) % 2 === 0) upd();
    if (bonus.active && (bonus.failed || time <= 0)) return end();
    if (time <= 0 && items.length === 0){ time = 0; upd(); return end(); }
    if (time <= -6){ return end(); }
    raf = levelTime.frame(frame);
  }
  area.__sort = {get items(){ return items; }, get swapped(){ return swapped; }, get alive(){ return alive; }, toss, get right(){ return right; }, get errs(){ return errs; }};
  layout();
  intro(area, LEVELS[3], `Смахни нижнюю карточку к нужному сундуку или коснись его. Дай ${SORT_MIN} верных ответов. Осторожно, Лапуля меняет сундуки местами!`, () => {
    alive = true; spawnT = .3; raf = levelTime.frame(t => { last = t; frame(t); });
  });
  return () => { alive = false; levelTime.cancel(raf); levelTime.cancel(whyT); removeEventListener("keydown", kd);  };
}

