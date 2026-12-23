/* ========== АЛЬБОМ (Editorial Bento + Liquid Glass + Constellations + Flip + Slideshow) ========== */
const ALB_NOTES = [
  {who: "Алиса", note: "Осень, тёплый плед и моё любимое плечо. Если перевернёшь кадр — я обязательно замурчу."},
  {who: "Лапуля", note: "Я не моргнула! Просто солнце в глаза светило. Алиса сама просила меня попозировать."},
  {who: "Алиса", note: "Самый уютный вечер под лампой. Тут даже я почти перестала ворчать."},
  {who: "Лапуля", note: "Кисточки, краски и две кошки на столе. Мы старались рисовать ровно — честно."},
  {who: "Алиса", note: "Секретный знак для тебя одной. Нашла ли ты уже все созвездия на небе?"},
  {who: "Алиса и Лапуля", note: "Четыре кадра одного вечера. Листай стопку, чтобы сохранить каждый момент."}
];

function polaroid(ph, state, have){
  const f = document.createElement("figure"); f.className = "pola";
  const d = document.createElement("div"); d.className = "ph";
  if (state === "dev"){
    d.classList.add("dev");
    if (ph.src){ const im = document.createElement("img"); im.decoding = "async"; im.loading = "lazy"; im.src = ph.src; im.alt = ""; d.appendChild(im); }
    const milk = document.createElement("span"); milk.className = "milk"; milk.style.setProperty("--milk", (.88 - .46*Math.min(1, have/Math.max(1, ph.need))).toFixed(2)); d.appendChild(milk);
    const n = document.createElement("span"); n.className = "need num"; n.textContent = "★ " + have + " / " + ph.need; d.appendChild(n);
  } else if (ph.src){
    d.classList.add("has");
    const im = document.createElement("img"); im.decoding = "async"; im.loading = "lazy"; im.src = ph.src; im.alt = ph.caption;
    im.onerror = () => { d.classList.remove("has"); d.textContent = "фото не нашлось"; };
    d.appendChild(im);
  } else d.textContent = "сюда фото";
  const c = document.createElement("figcaption"); c.className = "c"; c.textContent = ph.nocap ? "" : ph.caption;
  f.append(d, c); return f;
}

const drBlur = k => 9.5 - 6.8*k, drMilk = k => .48 - .36*k;
function darkroom(f, ph, idx, have){
  const prev = idx ? CONFIG.photos[idx - 1].need : 0, span = Math.max(1, ph.need - prev), k = Math.max(0, Math.min(1, (have - prev)/span)), left = ph.need - have;
  f.classList.add("darkroom"); f.style.setProperty("--blur", drBlur(k).toFixed(1) + "px"); f.style.setProperty("--milk", drMilk(k).toFixed(2));
  const n = f.querySelector(".need"); if (n) n.textContent = `ещё ${left} ${plural(left, "звезда", "звезды", "звёзд")}`;
  const tag = document.createElement("span"); tag.className = "drtag"; tag.textContent = "проявляется"; f.appendChild(tag);
  const seen = S.darkSeen && S.darkSeen.i === idx ? S.darkSeen.have : have;
  if (seen < have && !reduced()){
    const k0 = Math.max(0, Math.min(1, (seen - prev)/span)), im = f.querySelector(".ph img"), mk = f.querySelector(".milk");
    setTimeout(() => { if (!f.isConnected) return; shutterSnd(true); haptic(10);
      if (im) im.animate([{filter: `blur(${drBlur(k0).toFixed(1)}px) saturate(.6) brightness(1.05)`}, {filter: `blur(${drBlur(k).toFixed(1)}px) saturate(.6) brightness(1.05)`}], {duration: 2200, easing: "cubic-bezier(.3,.6,.2,1)"});
      if (mk) mk.animate([{opacity: drMilk(k0)}, {opacity: drMilk(k)}], {duration: 2200, easing: "ease-out"}); }, 600);
  }
  S.darkSeen = {i: idx, have}; save();
}

function scratchDevelop(f, ph, backs, onDone){
  const dev = f.querySelector(".ph.dev"); if (!dev) return onDone();
  f.classList.add("scratch"); const im = dev.querySelector("img"); if (im) im.alt = "";
  const tag = document.createElement("span"); tag.className = "drtag"; tag.textContent = "потри снимок"; f.appendChild(tag);
  f.setAttribute("aria-label", "Снимок готов. Потри его пальцем или нажми Enter, чтобы проявить");
  const c = document.createElement("canvas"); c.className = "scratch-layer"; dev.appendChild(c);
  const r0 = dev.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r0.width) || 160, H = Math.round(r0.height) || 200;
  c.width = W*dpr; c.height = H*dpr; const g = c.getContext("2d"); g.scale(dpr, dpr);
  g.fillStyle = "#e3c7c5"; g.fillRect(0, 0, W, H);
  const rg = g.createRadialGradient(W/2, H*.3, 6, W/2, H/2, W*.8); rg.addColorStop(0, "rgba(255,120,120,.5)"); rg.addColorStop(1, "rgba(150,14,34,.78)"); g.fillStyle = rg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++){ const x = Math.random()*W, y = Math.random()*H, r = 10 + Math.random()*26, b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, "rgba(255,210,205,.16)"); b.addColorStop(1, "rgba(255,210,205,0)"); g.fillStyle = b; g.fillRect(x - r, y - r, r*2, r*2); }
  const N = 10, grid = new Uint8Array(N*N), BR = Math.max(16, W*.15); let cleared = 0, lastP = null, rubs = 0, done = false, down = false;
  const rub = (x, y) => {
    g.globalCompositeOperation = "destination-out";
    const br = g.createRadialGradient(x, y, BR*.25, x, y, BR); br.addColorStop(0, "rgba(0,0,0,1)"); br.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = br; g.beginPath(); g.arc(x, y, BR, 0, 6.2832); g.fill();
    const cx0 = Math.max(0, Math.floor((x - BR*.7)/W*N)), cx1 = Math.min(N - 1, Math.floor((x + BR*.7)/W*N)), cy0 = Math.max(0, Math.floor((y - BR*.7)/H*N)), cy1 = Math.min(N - 1, Math.floor((y + BR*.7)/H*N));
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) if (!grid[cy*N + cx]){ grid[cy*N + cx] = 1; cleared++; }
  };
  const finish = () => { if (done) return; done = true;
    c.style.pointerEvents = "none"; c.animate([{opacity: 1}, {opacity: 0}], {duration: reduced() ? 1 : 520, easing: "ease-out", fill: "forwards"}).onfinish = () => c.remove();
    tag.remove(); f.style.setProperty("--sep", 0); f.classList.remove("scratch"); shutterSnd(true); snd.collect(true); haptic([12, 40, 18]);
    if (!reduced()){ f.classList.add("devflash"); setTimeout(() => f.classList.remove("devflash"), 800); }
    const [x, y] = centerOf(f); FX.burst(x, y, {emojis: ["✨"], n: 12, size: [12, 20], grav: 120});
    setTimeout(onDone, 560); };
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left)/r.width*W, (e.clientY - r.top)/r.height*H]; };
  const stroke = e => { const [x, y] = at(e);
    if (lastP){ const d = Math.hypot(x - lastP[0], y - lastP[1]), n = Math.max(1, Math.ceil(d/(BR*.45))); for (let i = 1; i <= n; i++) rub(lastP[0] + (x - lastP[0])*i/n, lastP[1] + (y - lastP[1])*i/n); } else rub(x, y);
    lastP = [x, y]; const k = cleared/(N*N);
    f.style.setProperty("--sep", Math.max(0, 1 - k/.55).toFixed(3));
    if (++rubs % 5 === 0){ snd.tick(Math.min(.97, k/.55)); snd.splash(); haptic(4); }
    if (k >= .55) finish(); };
  c.addEventListener("pointerdown", e => { e.stopPropagation(); down = true; lastP = null; try { c.setPointerCapture(e.pointerId); } catch(_){} stroke(e); });
  c.addEventListener("pointermove", e => { if (down && !done) stroke(e); });
  ["pointerup", "pointercancel"].forEach(t => c.addEventListener(t, () => { down = false; lastP = null; }));
  c.addEventListener("click", e => e.stopPropagation());
  f.onclick = () => { if (!done && !reduced()) tag.animate([{transform: "translateX(-50%) scale(1)"}, {transform: "translateX(-50%) scale(1.12)"}, {transform: "translateX(-50%) scale(1)"}], {duration: 340, easing: "ease-out"}); };
  f.onkeydown = e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); finish(); } };
}

let albTab = "photos";
function setAlbTab(id){
  albTab = id;
  const seg = $("#albSeg"); if (!seg) return;
  const btns = [...seg.querySelectorAll("button[data-alb]")], ind = seg.querySelector(".seg-ind");
  const act = btns.find(b => b.dataset.alb === id) || btns[0];
  btns.forEach(b => b.setAttribute("aria-selected", b === act));
  if (ind && act && act.offsetWidth){ ind.style.width = act.offsetWidth + "px"; ind.style.transform = `translateX(${act.offsetLeft - 4}px)`; }
  document.querySelectorAll("#v-album .alb-pane").forEach(p => p.classList.toggle("on", p.dataset.alb === id));
}
$("#albSeg")?.addEventListener("click", e => {
  const b = e.target.closest("button[data-alb]"); if (!b) return;
  snd.tap(); haptic(6); setAlbTab(b.dataset.alb);
});
addEventListener("resize", () => { if ($("#v-album").classList.contains("on")) setAlbTab(albTab); });

function goToMapLevel(epNum){
  snd.tap(); haptic(6); showView("v-map");
  if (!epNum) return;
  requestAnimationFrame(() => {
    const node = $(`#map .node[data-n="${epNum}"]`);
    if (node){ node.scrollIntoView({block: "center", behavior: reduced() ? "auto" : "smooth"}); node.focus({preventScroll: true}); }
  });
}

function savePhotoMemory(src, name){
  if (!src || typeof downloadPhoto !== "function") return;
  const im = new Image();
  im.onload = () => {
    const cv = document.createElement("canvas");
    cv.width = im.naturalWidth || 720; cv.height = im.naturalHeight || 900;
    cv.getContext("2d").drawImage(im, 0, 0);
    cv.toBlob(blob => {
      if (!blob) return;
      const file = new File([blob], (name || "alisa-memory") + ".jpg", {type: "image/jpeg"});
      try { if (navigator.canShare && navigator.canShare({files: [file]})){ navigator.share({files: [file]}).catch(() => {}); return; } } catch(_){}
      downloadPhoto(file);
    }, "image/jpeg", .92);
  };
  im.src = src;
}

function startMemoryShow(photos){
  if (!photos.length) return;
  const origin = document.activeElement, v = $("#viewer"); v.innerHTML = "";
  const items = [];
  photos.forEach((ph, i) => {
    const meta = ALB_NOTES[CONFIG.photos.indexOf(ph)] || {who: "Дневники Алисы", note: ""};
    [ph.src].concat(ph.more || []).filter(Boolean).forEach(src => items.push({src, title: ph.caption || meta.who, sub: meta.note}));
  });
  if (!items.length) return;
  let idx = 0, timer = 0;
  const box = document.createElement("div"); box.className = "show-box";
  const prog = document.createElement("div"); prog.className = "show-prog";
  prog.innerHTML = items.map(() => "<i></i>").join("");
  const frame = document.createElement("div"); frame.className = "show-frame";
  const img = new Image();
  const copy = document.createElement("div"); copy.className = "show-copy";
  copy.innerHTML = "<b></b><small></small>";
  frame.append(img, copy);
  const close = document.createElement("button");
  close.className = "round viewer-close"; close.setAttribute("aria-label", "Закрыть показ"); close.innerHTML = "✕";
  const bar = document.createElement("div"); bar.className = "viewer-bar";
  const pill = document.createElement("span"); pill.className = "viewer-pill num";
  bar.appendChild(pill);
  box.append(prog, frame); v.append(bar, box, close);
  const showSlide = i => {
    clearTimeout(timer); idx = (i + items.length) % items.length;
    const it = items[idx];
    pill.textContent = `ВОСПОМИНАНИЯ · ${idx + 1} / ${items.length}`;
    [...prog.children].forEach((b, j) => { b.className = j < idx ? "done" : j === idx ? "on" : ""; });
    img.src = it.src; img.alt = it.title;
    if (!reduced()){ img.style.animation = "none"; void img.offsetWidth; img.style.animation = ""; }
    copy.querySelector("b").textContent = it.title;
    copy.querySelector("small").textContent = it.sub;
    timer = setTimeout(() => showSlide(idx + 1), 3400);
  };
  frame.onclick = e => { e.stopPropagation(); snd.tap(); showSlide(idx + 1); };
  const onKey = e => { if (e.key === "Escape"){ e.preventDefault(); dismiss(); } else if (e.key === "ArrowRight" || e.key === " "){ e.preventDefault(); showSlide(idx + 1); } else if (e.key === "ArrowLeft"){ e.preventDefault(); showSlide(idx - 1); } };
  const dismiss = () => { clearTimeout(timer); removeEventListener("keydown", onKey); v.classList.remove("on"); snd.sheet(false); origin?.focus({preventScroll: true}); };
  addEventListener("keydown", onKey);
  close.onclick = e => { e.stopPropagation(); dismiss(); };
  v.onclick = dismiss;
  v.classList.add("on"); snd.sheet(true); focusInside(v);
  showSlide(0);
}

function updateBentoHead(unlocked, total, have, openList){
  const head = $("#albBentoHead"), cnt = $("#albBentoCount"), acts = $("#albBentoActions");
  const hint = $("#albBentoHint"), fill = $("#albBentoFill"), showBtn = $("#albShowBtn");
  const next = CONFIG.photos.find(p => have < p.need);
  if (cnt) cnt.textContent = `${unlocked} / ${total}`;
  if (hint){
    hint.textContent = next ? `ещё ${next.need - have} ★ →` : "все открыты ✦";
    hint.onclick = next ? () => goToMapLevel() : null;
  }
  if (showBtn){
    showBtn.hidden = !openList.length;
    showBtn.onclick = () => { snd.tap(); haptic(8); startMemoryShow(openList); };
  }
  if (acts) acts.hidden = !openList.length && !next;
  if (fill) fill.style.width = Math.round(unlocked/Math.max(1, total)*100) + "%";
  if (head) head.classList.toggle("done", !next);
}

function decorateBentoTile(f, ph, idx, total, open, isNew){
  f.style.setProperty("--bi", idx);
  if (idx === 0) f.classList.add("hero");
  else if (idx === total - 1) f.classList.add("finale");
  f.classList.add(open && !isNew ? "open" : "locked");
  const ret = document.createElement("span"); ret.className = "bento-reticle"; ret.setAttribute("aria-hidden", "true");
  const num = document.createElement("span"); num.className = "bento-num num";
  num.textContent = `№ 0${idx + 1}`;
  f.append(ret, num);
  const count = 1 + (ph.more ? ph.more.length : 0);
  if (open && !isNew){
    if (count > 1){
      f.classList.add("mstack");
      const mc = document.createElement("span"); mc.className = "mcount"; mc.textContent = `1 / ${count}`;
      f.appendChild(mc);
    } else {
      const sp = document.createElement("span"); sp.className = "bento-spark"; sp.setAttribute("aria-hidden", "true"); sp.textContent = "✦";
      f.appendChild(sp);
    }
    const cap = document.createElement("span"); cap.className = "bento-cap";
    cap.textContent = ph.caption || "";
    f.appendChild(cap);
  } else if (count > 1){
    const mc = document.createElement("span"); mc.className = "mcount"; mc.textContent = `${count} кадра`;
    f.appendChild(mc);
  }
}

function renderPrintsArchive(){
  const wrap = $("#printsArchive"); if (!wrap) return;
  wrap.innerHTML = "";
  if (typeof PRINTS === "undefined" || typeof printSign !== "function") return;
  const gotCount = PRINTS.filter(k => findPrint(k.id)).length;
  const head = document.createElement("div"); head.className = "alb-meter lg";
  head.innerHTML = `<i class="rim" aria-hidden="true"></i><div class="alb-meter-top"><span class="alb-bento-kicker">Созвездия · <b class="num">${gotCount} / ${PRINTS.length}</b></span><span class="alb-bento-hint num">${gotCount === PRINTS.length ? "небо собрано ✦" : "эпизоды 7, 9 и 10"}</span></div><div class="alb-meter-bar"><b style="width:${Math.round(gotCount/PRINTS.length*100)}%"></b></div>`;
  const clue = document.createElement("div"); clue.className = "prints-clue";
  const clueText = document.createElement("span");
  clueText.textContent = gotCount ? "Коснись созвездия, чтобы собрать открытку или закрепить её в небе" : "Выбери любое созвездие ниже, чтобы узнать, где его поймать";
  const jump = document.createElement("button"); jump.type = "button"; jump.className = "prints-jump"; jump.hidden = true;
  clue.append(clueText, jump);
  const grid = document.createElement("div"); grid.className = "prints-grid";
  PRINTS.forEach((kind, i) => {
    const got = findPrint(kind.id);
    const tile = document.createElement("button"); tile.type = "button";
    tile.className = "print-tile " + (got ? "got" : "locked");
    tile.style.setProperty("--bi", i);
    const pinned = got && S.gardenPrint === kind.id;
    tile.innerHTML = printSign(kind, !!got) + `<strong>${kind.title}</strong><small class="num">${got ? (pinned ? "✓ в небе" : `★ ${got.stars}/3 · эп. ${kind.level}`) : `эпизод ${kind.level}`}</small>`;
    tile.onclick = () => {
      if (got){ snd.tap(); haptic(8); openPrint(kind.id, tile); return; }
      snd.tap(); haptic(5);
      grid.querySelectorAll(".selected").forEach(x => x.classList.remove("selected"));
      tile.classList.add("selected");
      clueText.textContent = `«${kind.title}»: ${kind.clue}`;
      jump.hidden = false;
      jump.textContent = unlocked(kind.level) ? `Открыть эпизод ${kind.level} →` : `К уровням (эп. ${kind.level}) →`;
      jump.onclick = () => goToMapLevel(kind.level);
      clue.classList.remove("pop"); void clue.offsetWidth; clue.classList.add("pop");
    };
    grid.appendChild(tile);
  });
  wrap.append(head, clue, grid);
}

function renderDiaryExtras(){
  const ms = $("#memSummary"), empty = $("#snapsEmpty");
  if (ms){
    const notes = Object.keys(S.diary || {}).length, k = typeof giftKinds === "function" ? giftKinds() : 0;
    ms.textContent = `${notes} зап. · шкатулка ${k}/7`;
  }
  if (empty){
    const has = typeof loadSnaps === "function" && loadSnaps().length > 0;
    empty.hidden = has;
    if (!has){
      const wdOpen = $("#tabWardrobe") && !$("#tabWardrobe").hidden;
      empty.innerHTML = '<button type="button" class="snaps-empty"><span class="se-ic" aria-hidden="true">📸</span><span><strong>Фотобудка</strong><small>' + (wdOpen ? "Наряди котиков в Гардеробе и сделай снимок на память" : "Откроется вместе с Гардеробом") + "</small></span></button>";
      empty.firstElementChild.onclick = () => {
        snd.tap(); haptic(6);
        if (wdOpen) showView("v-wardrobe"); else shake(empty, 4);
      };
    }
  }
}

function renderAlbum(){
  renderArenaMemory(); renderDiaryCard(); renderSnaps();
  renderPrintShelf($("#albumPrints"));
  renderPrintsArchive();
  renderDiaryExtras();
  setAlbTab(albTab);
  const box = $("#polas");
  box.innerHTML = "";
  const have = totalStars(), total = CONFIG.photos.length;
  const openList = CONFIG.photos.filter(p => have >= p.need), unlockedNow = openList.length, fresh = [];
  updateBentoHead(unlockedNow, total, have, openList);
  CONFIG.photos.forEach((ph, idx) => {
    const open = have >= ph.need, isNew = open && idx >= (S.seenPh || 0);
    const f = polaroid(ph, open ? (isNew ? "dev" : "open") : "dev", have);
    decorateBentoTile(f, ph, idx, total, open, isNew);
    if (!open && idx === unlockedNow) darkroom(f, ph, idx, have);
    f.tabIndex = 0; f.setAttribute("role","button"); f.setAttribute("aria-label", open ? ph.caption : "Снимок проявляется: " + have + " из " + ph.need + " звёзд");
    const view = () => {
      if (!open){
        shake(f, 5); snd.wrong();
        const need = f.querySelector(".need"), hint = $("#albBentoHint");
        if (need && !reduced()){ need.classList.remove("bump"); void need.offsetWidth; need.classList.add("bump"); }
        if (hint && !reduced()){ hint.classList.remove("bump"); void hint.offsetWidth; hint.classList.add("bump"); }
        return;
      }
      if (!reduced()){ const [x, y] = centerOf(f); FX.burst(x, y, {emojis: ["✦", "✨"], n: 4, size: [9, 14], grav: 60}); }
      openViewer(ph, idx);
    };
    f.onclick = view;
    if (isNew) fresh.push({f, ph, backs: [], idx, view});
    box.appendChild(f);
  });
  if (fresh.length){
    const {f, ph, backs, idx, view} = fresh[0];
    fresh.slice(1).forEach(x => { const n = x.f.querySelector(".need"); if (n) n.textContent = "следующий"; x.f.onclick = () => shake(x.f, 4); });
    scratchDevelop(f, ph, backs, () => {
      S.seenPh = Math.max(S.seenPh || 0, idx + 1); save();
      if (!f.isConnected) return;
      const nf = polaroid(ph, "open");
      decorateBentoTile(nf, ph, idx, total, true, false);
      nf.tabIndex = 0; nf.setAttribute("role","button"); nf.setAttribute("aria-label", ph.caption); nf.onclick = view;
      f.replaceWith(nf);
      if (fresh.length > 1) setTimeout(renderAlbum, 500);
    });
  }
}

function openViewer(ph, idx){
  const origin = document.activeElement;
  const v = $("#viewer"); v.innerHTML = "";
  const list = [ph].concat((ph.more || []).map(src => ({src, caption: "", nocap: true})));
  const foundIdx = typeof idx === "number" ? idx : CONFIG.photos.indexOf(ph);
  const numIdx = foundIdx >= 0 ? foundIdx + 1 : 0;
  const noteMeta = foundIdx >= 0 ? ALB_NOTES[foundIdx] : {who: "Ночной сад", note: "Память о тихой победе под луной."};

  const bar = document.createElement("div"); bar.className = "viewer-bar";
  const pill = document.createElement("span"); pill.className = "viewer-pill num";
  const setPill = cur => {
    if (!numIdx) pill.textContent = "ПОСЛЕ БОЯ";
    else pill.textContent = list.length > 1 ? `№ 0${numIdx} · ${cur + 1}/${list.length}` : `№ 0${numIdx} / 0${CONFIG.photos.length}`;
  };
  setPill(0);

  const tools = document.createElement("div"); tools.className = "viewer-tools";
  const flipBtn = document.createElement("button"); flipBtn.type = "button"; flipBtn.className = "viewer-btn";
  flipBtn.setAttribute("aria-pressed", "false"); flipBtn.textContent = "↻ Оборот";
  const saveBtn = document.createElement("button"); saveBtn.type = "button"; saveBtn.className = "viewer-btn";
  saveBtn.textContent = "📥 Сохранить";
  tools.append(flipBtn, saveBtn);
  bar.append(pill, tools);

  const deck = document.createElement("div"); deck.className = "deck";
  const cards = list.map((p, i) => {
    const c = polaroid(p, "open"); c.classList.add("card", i ? "under" : "top"); c.style.zIndex = list.length - i;
    const phEl = c.querySelector(".ph"); if (phEl) phEl.insertAdjacentHTML("beforeend", '<i class="foil-glare" aria-hidden="true"></i>');
    const back = document.createElement("div"); back.className = "pola-back";
    back.innerHTML = `<span class="pb-tag">ЗАПИСКА НА ОБОРОТЕ</span><p class="pb-quote"></p><div class="pb-foot"><span>— ${noteMeta.who}</span><span class="num">${ph.need ? "★ " + ph.need + " звёзд" : "с первой встречи"}</span></div>`;
    back.querySelector(".pb-quote").textContent = "«" + noteMeta.note + "»";
    c.appendChild(back);
    deck.appendChild(c); return c;
  });
  v.append(bar, deck);

  if (!reduced()){
    const tilt = e => { if (deck.classList.contains("flipped")) return;
      const r = deck.getBoundingClientRect(), nx = Math.max(-1, Math.min(1, ((e.clientX - r.left)/r.width - .5)*2)), ny = Math.max(-1, Math.min(1, ((e.clientY - r.top)/r.height - .5)*2));
      deck.style.setProperty("--vry", (nx*8).toFixed(2) + "deg"); deck.style.setProperty("--vrx", (-ny*8).toFixed(2) + "deg"); deck.style.setProperty("--vsx", (50 + nx*38).toFixed(1) + "%"); deck.style.setProperty("--vsh", "1");
      deck.style.setProperty("--fx", (50 - nx*35).toFixed(1) + "%"); deck.style.setProperty("--fy", (50 - ny*35).toFixed(1) + "%"); deck.style.setProperty("--fbx", (50 + nx*40).toFixed(1) + "%"); deck.style.setProperty("--fby", (50 + ny*40).toFixed(1) + "%"); deck.style.setProperty("--fo", "1"); };
    const flat = () => { deck.style.setProperty("--vry", "0deg"); deck.style.setProperty("--vrx", "0deg"); deck.style.setProperty("--vsh", "0"); deck.style.setProperty("--fo", "0"); };
    v.onpointermove = tilt; v.onpointerdown = tilt; v.onpointerup = flat; v.onpointerleave = flat; v.onpointercancel = flat;
  }

  let cur = 0, flipCard = null;
  const toggleBack = e => {
    if (e) e.stopPropagation();
    const on = deck.classList.toggle("flipped");
    flipBtn.setAttribute("aria-pressed", String(on));
    flipBtn.textContent = on ? "↺ Лицо" : "↻ Оборот";
    snd.page ? snd.page() : snd.tap(); haptic(8);
  };
  flipBtn.onclick = toggleBack;
  saveBtn.onclick = e => {
    e.stopPropagation(); snd.tap(); haptic(8);
    const src = cards[cur]?.querySelector("img")?.src || ph.src;
    savePhotoMemory(src, "alisa-frame-" + (numIdx || "arena"));
  };

  if (list.length > 1){
    const dots = document.createElement("div"); dots.className = "vdots"; dots.innerHTML = list.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("");
    const hint = document.createElement("div"); hint.className = "vhint"; hint.textContent = gardenLayout.matches ? "Щёлкни по снимку или свайпни" : "коснись или свайпни";
    v.append(dots, hint);
    let busy = false, sx = 0;
    flipCard = (dir = 1) => {
      if (busy) return;
      if (deck.classList.contains("flipped")){ toggleBack(); return; }
      busy = true;
      const top = cards[cur]; cur = (cur + dir + cards.length) % cards.length; const next = cards[cur];
      hint.classList.add("off"); snd.tap(); haptic(8); setPill(cur);
      top.classList.add("fly");
      setTimeout(() => {
        cards.forEach(c => c.style.zIndex = 1); next.style.zIndex = 3; top.style.zIndex = 0;
        top.classList.remove("fly", "top"); top.classList.add("under"); next.classList.remove("under"); next.classList.add("top");
        dots.querySelectorAll("i").forEach((d, i) => d.classList.toggle("on", i === cur));
      }, reduced() ? 0 : 230);
      setTimeout(() => busy = false, reduced() ? 50 : 620);
    };
    deck.addEventListener("pointerdown", e => { sx = e.clientX; });
    deck.addEventListener("pointerup", e => { const dx = e.clientX - sx; if (Math.abs(dx) > 42){ e.stopPropagation(); flipCard(dx < 0 ? 1 : -1); } });
    deck.onclick = e => { e.stopPropagation(); flipCard(1); };
  } else {
    deck.onclick = toggleBack;
  }

  const close = document.createElement("button");
  close.className = "round viewer-close"; close.setAttribute("aria-label","Закрыть фото"); close.innerHTML = '✕';
  v.append(close);
  deck.tabIndex = 0; deck.setAttribute("role","button"); deck.setAttribute("aria-label", list.length > 1 ? "Следующий снимок" : "Перевернуть карточку");
  const onKey = e => {
    if (e.key === "Escape"){ e.preventDefault(); dismiss(); }
    else if (flipCard && (e.key === "ArrowRight" || e.key === " ")){ e.preventDefault(); flipCard(1); }
    else if (flipCard && e.key === "ArrowLeft"){ e.preventDefault(); flipCard(-1); }
    else if (e.key === "Enter"){ e.preventDefault(); toggleBack(); }
  };
  const dismiss = () => { removeEventListener("keydown", onKey); v.classList.remove("on"); snd.sheet(false); origin?.focus({preventScroll:true}); };
  addEventListener("keydown", onKey);
  close.onclick = e => { e.stopPropagation(); dismiss(); };
  v.classList.add("on"); snd.sheet(true); focusInside(v);
  v.onclick = dismiss;
}
