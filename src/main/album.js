/* ========== АЛЬБОМ (AAA Memory Gallery + Filmstrip) ========== */
const ALB_AMBIENTS = [
  "rgba(235,140,165,.24)",
  "rgba(150,185,245,.22)",
  "rgba(245,195,125,.22)",
  "rgba(210,120,175,.24)",
  "rgba(175,155,245,.22)",
  "rgba(245,115,140,.26)"
];

function polaroid(ph, state, have){
  const f = document.createElement("figure"); f.className = "pola";
  const d = document.createElement("div"); d.className = "ph";
  if (state === "dev"){
    d.classList.add("dev");
    if (ph.src){ const im = document.createElement("img"); im.decoding = "async"; im.loading = "lazy"; im.src = ph.src; im.alt = ""; d.appendChild(im); }
    const milk = document.createElement("span"); milk.className = "milk"; milk.style.setProperty("--milk", (.95 - .4*Math.min(1, have/ph.need)).toFixed(2)); d.appendChild(milk);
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

const drBlur = k => 11 - 8.5*k, drMilk = k => .55 - .4*k;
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
  const r0 = dev.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r0.width) || 140, H = Math.round(r0.height) || W;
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
  f.onclick = () => { if (!done && !reduced()) tag.animate([{transform: "translateX(-50%) scale(1)"}, {transform: "translateX(-50%) scale(1.14)"}, {transform: "translateX(-50%) scale(1)"}], {duration: 360, easing: "ease-out"}); };
  f.onkeydown = e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); finish(); } };
}

let albTab = "photos", wheelRaf = 0, albMeta = [], albCur = -1;
function updateWheel(){
  wheelRaf = 0;
  const box = $("#polas"); if (!box || !box.clientWidth) return;
  const cards = [...box.querySelectorAll(".pola")]; if (!cards.length) return;
  const cx = box.scrollLeft + box.clientWidth/2, step = cards[0].offsetWidth + 14;
  let best = 0, bd = 1e9;
  cards.forEach((c, i) => {
    const cc = c.offsetLeft + c.offsetWidth/2, d = (cc - cx)/step, ad = Math.min(1.6, Math.abs(d));
    if (ad < bd){ bd = ad; best = i; }
    const sc = 1 - Math.min(1, ad)*.16, ry = Math.max(-22, Math.min(22, -d*16)), ty = Math.min(1, ad)*10, op = 1 - Math.min(1, ad)*.42;
    c.style.transform = `translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(3)}) rotateY(${ry.toFixed(1)}deg)`;
    c.style.opacity = op.toFixed(3);
  });
  cards.forEach((c, i) => c.classList.toggle("active", i === best));
  const strip = $("#albStrip"); if (strip) [...strip.children].forEach((b, i) => b.classList.toggle("on", i === best));
  const stage = $("#albStage"); if (stage) stage.style.setProperty("--amb", ALB_AMBIENTS[best % ALB_AMBIENTS.length]);
  const m = albMeta[best];
  if (m && best !== albCur){
    albCur = best;
    const metaEl = $("#albMeta"), k = $("#albKicker"), t = $("#albTitle"), b = $("#albBadge");
    if (k) k.textContent = `КАДР 0${best + 1} / 0${cards.length}`;
    if (t) t.textContent = m.open ? m.ph.caption : "Скрытое воспоминание";
    if (b){
      b.className = "alb-badge" + (m.open ? " open" : "");
      b.textContent = m.open ? (m.count > 1 ? `Открыто · ${m.count} фото` : "Открыто") : `★ ${m.have} / ${m.ph.need}`;
    }
    if (metaEl && !reduced()){ metaEl.classList.remove("swap"); void metaEl.offsetWidth; metaEl.classList.add("swap"); }
  }
}
function queueWheel(){ if (!wheelRaf) wheelRaf = requestAnimationFrame(updateWheel); }
$("#polas")?.addEventListener("scroll", queueWheel, {passive: true});
$("#polas")?.addEventListener("wheel", e => {
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)){ e.preventDefault(); $("#polas").scrollLeft += e.deltaY; }
}, {passive: false});

function setAlbTab(id){
  albTab = id;
  const seg = $("#albSeg"); if (!seg) return;
  const btns = [...seg.querySelectorAll("button[data-alb]")], ind = seg.querySelector(".seg-ind");
  const act = btns.find(b => b.dataset.alb === id) || btns[0];
  btns.forEach(b => b.setAttribute("aria-selected", b === act));
  if (ind && act && act.offsetWidth){ ind.style.width = act.offsetWidth + "px"; ind.style.transform = `translateX(${act.offsetLeft - 4}px)`; }
  document.querySelectorAll("#v-album .alb-pane").forEach(p => p.classList.toggle("on", p.dataset.alb === id));
  if (id === "photos") requestAnimationFrame(updateWheel);
}
$("#albSeg")?.addEventListener("click", e => {
  const b = e.target.closest("button[data-alb]"); if (!b) return;
  snd.tap(); haptic(6); setAlbTab(b.dataset.alb);
});
addEventListener("resize", () => { if ($("#v-album").classList.contains("on")){ setAlbTab(albTab); updateWheel(); } });

function renderAlbum(){
  renderArenaMemory(); renderDiaryCard(); renderSnaps();
  renderPrintShelf($("#albumPrints"));
  setAlbTab(albTab);
  const box = $("#polas"), strip = $("#albStrip");
  box.innerHTML = ""; if (strip) strip.innerHTML = "";
  albMeta = []; albCur = -1;
  const have = totalStars(), unlockedNow = CONFIG.photos.filter(p => have >= p.need).length, fresh = [];
  CONFIG.photos.forEach((ph, idx) => {
    const open = have >= ph.need, isNew = open && idx >= (S.seenPh || 0);
    const count = 1 + (ph.more ? ph.more.length : 0);
    const f = polaroid(ph, open ? (isNew ? "dev" : "open") : "dev", have);
    if (open && !isNew && count > 1) f.classList.add("mstack");
    if (!open && idx === unlockedNow) darkroom(f, ph, idx, have);
    if (open && !isNew && count > 1){
      const mc = document.createElement("span"); mc.className = "mcount"; mc.textContent = "1/" + count;
      f.querySelector(".ph")?.appendChild(mc);
    }
    f.tabIndex = 0; f.setAttribute("role","button"); f.setAttribute("aria-label", open ? ph.caption : "Снимок проявляется: " + have + " из " + ph.need + " звёзд");
    const view = () => {
      if (!f.classList.contains("active")){ f.scrollIntoView({behavior: reduced() ? "auto" : "smooth", inline: "center", block: "nearest"}); snd.tap(); return; }
      if (!open){ shake(f, 5); snd.wrong(); return; }
      openViewer(ph);
    };
    f.onclick = view;
    if (isNew) fresh.push({f, ph, backs: [], idx, view});
    albMeta.push({ph, open, have, count});
    box.appendChild(f);
    if (strip){
      const tb = document.createElement("button"); tb.type = "button";
      tb.className = "alb-thumb" + (open ? "" : " locked");
      tb.setAttribute("aria-label", open ? ph.caption : `Кадр ${idx + 1} закрыт`);
      if (ph.src){ const im = document.createElement("img"); im.src = ph.src; im.alt = ""; im.decoding = "async"; tb.appendChild(im); }
      tb.onclick = () => { f.scrollIntoView({behavior: reduced() ? "auto" : "smooth", inline: "center", block: "nearest"}); snd.tap(); haptic(5); };
      strip.appendChild(tb);
    }
  });
  requestAnimationFrame(() => {
    const target = fresh[0]?.f || box.querySelector(".pola");
    if (target) box.scrollLeft = Math.max(0, target.offsetLeft + target.offsetWidth/2 - box.clientWidth/2);
    updateWheel();
  });
  if (fresh.length){
    const {f, ph, backs, idx, view} = fresh[0];
    fresh.slice(1).forEach(x => { const n = x.f.querySelector(".need"); if (n) n.textContent = "следующий"; x.f.onclick = () => shake(x.f, 4); });
    scratchDevelop(f, ph, backs, () => {
      S.seenPh = Math.max(S.seenPh || 0, idx + 1); save();
      if (!f.isConnected) return;
      const count = 1 + (ph.more ? ph.more.length : 0);
      const nf = polaroid(ph, "open"); nf.tabIndex = 0; nf.setAttribute("role","button"); nf.setAttribute("aria-label", ph.caption); nf.onclick = view;
      if (count > 1){ nf.classList.add("mstack"); const mc = document.createElement("span"); mc.className = "mcount"; mc.textContent = "1/" + count; nf.querySelector(".ph")?.appendChild(mc); }
      f.replaceWith(nf);
      updateWheel();
      if (fresh.length > 1) setTimeout(renderAlbum, 500);
    });
  }
}

function openViewer(ph){
  const origin = document.activeElement;
  const v = $("#viewer"); v.innerHTML = "";
  const list = [ph].concat((ph.more || []).map(src => ({src, caption: "", nocap: true})));
  const deck = document.createElement("div"); deck.className = "deck";
  const cards = list.map((p, i) => { const c = polaroid(p, "open"); c.classList.add("card", i ? "under" : "top"); c.style.zIndex = list.length - i; deck.appendChild(c);
    const phEl = c.querySelector(".ph"); if (phEl) phEl.insertAdjacentHTML("beforeend", '<i class="foil-glare" aria-hidden="true"></i>'); return c; });
  v.appendChild(deck);
  if (!reduced()){
    const tilt = e => { const r = deck.getBoundingClientRect(), nx = Math.max(-1, Math.min(1, ((e.clientX - r.left)/r.width - .5)*2)), ny = Math.max(-1, Math.min(1, ((e.clientY - r.top)/r.height - .5)*2));
      deck.style.setProperty("--vry", (nx*8).toFixed(2) + "deg"); deck.style.setProperty("--vrx", (-ny*8).toFixed(2) + "deg"); deck.style.setProperty("--vsx", (50 + nx*38).toFixed(1) + "%"); deck.style.setProperty("--vsh", "1");
      deck.style.setProperty("--fx", (50 - nx*35).toFixed(1) + "%"); deck.style.setProperty("--fy", (50 - ny*35).toFixed(1) + "%"); deck.style.setProperty("--fbx", (50 + nx*40).toFixed(1) + "%"); deck.style.setProperty("--fby", (50 + ny*40).toFixed(1) + "%"); deck.style.setProperty("--fo", "1"); };
    const flat = () => { deck.style.setProperty("--vry", "0deg"); deck.style.setProperty("--vrx", "0deg"); deck.style.setProperty("--vsh", "0"); deck.style.setProperty("--fo", "0"); };
    v.onpointermove = tilt; v.onpointerdown = tilt; v.onpointerup = flat; v.onpointerleave = flat; v.onpointercancel = flat;
  }
  if (list.length > 1){
    const dots = document.createElement("div"); dots.className = "vdots"; dots.innerHTML = list.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("");
    const hint = document.createElement("div"); hint.className = "vhint"; hint.textContent = gardenLayout.matches ? "Щёлкни по снимку или свайпни" : "коснись или свайпни";
    v.append(dots, hint);
    let cur = 0, busy = false, sx = 0;
    const flip = (dir = 1) => {
      if (busy) return; busy = true;
      const top = cards[cur]; cur = (cur + dir + cards.length) % cards.length; const next = cards[cur];
      hint.classList.add("off"); snd.tap(); haptic(8);
      top.classList.add("fly");
      setTimeout(() => {
        cards.forEach(c => c.style.zIndex = 1); next.style.zIndex = 3; top.style.zIndex = 0;
        top.classList.remove("fly", "top"); top.classList.add("under"); next.classList.remove("under"); next.classList.add("top");
        dots.querySelectorAll("i").forEach((d, i) => d.classList.toggle("on", i === cur));
      }, reduced() ? 0 : 230);
      setTimeout(() => busy = false, reduced() ? 50 : 620);
    };
    deck.addEventListener("pointerdown", e => { sx = e.clientX; });
    deck.addEventListener("pointerup", e => { const dx = e.clientX - sx; if (Math.abs(dx) > 42){ e.stopPropagation(); flip(dx < 0 ? 1 : -1); } });
    deck.onclick = e => { e.stopPropagation(); flip(1); };
  }
  const close = document.createElement("button");
  close.className = "round viewer-close";
  close.setAttribute("aria-label","Закрыть фото");
  close.innerHTML = '✕';
  v.append(close);
  if (list.length > 1){ deck.tabIndex = 0; deck.setAttribute("role","button"); deck.setAttribute("aria-label","Следующий снимок"); }
  v.classList.add("on"); snd.sheet(true); focusInside(v);
  v.onclick = () => { v.classList.remove("on"); snd.sheet(false); origin?.focus({preventScroll:true}); };
}
