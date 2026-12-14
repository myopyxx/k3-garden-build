// Only episode callbacks use this clock. Garden, dialogs and audio teardown run in real time.
const levelTime = (() => {
  const jobs = new Map();
  let next = 0, pausedAt = null, offset = 0, animations = [];
  const now = () => (pausedAt ?? performance.now()) - offset;
  function cancel(id){
    const job = jobs.get(id);
    if (!job) return;
    if (job.frame) cancelAnimationFrame(job.handle);
    else clearTimeout(job.handle);
    jobs.delete(id);
  }
  function arm(id,job){
    if (pausedAt !== null) return;
    const fire = stamp => {
      if (!jobs.has(id) || pausedAt !== null) return;
      jobs.delete(id);
      if (job.frame) job.fn(stamp-offset);
      else job.fn();
    };
    job.handle = job.frame ? requestAnimationFrame(fire) : setTimeout(fire,Math.max(0,job.due-now()));
  }
  function schedule(fn,ms){
    const id = ++next, job = {fn,frame:ms===undefined,due:now()+(ms||0)};
    jobs.set(id,job);
    arm(id,job);
    return id;
  }
  function pause(){
    pausedAt = performance.now();
    for (const job of jobs.values()){
      if (job.frame) cancelAnimationFrame(job.handle);
      else clearTimeout(job.handle);
    }
    animations = $("#garea").getAnimations({subtree:true}).filter(a=>a.playState==="running");
    animations.forEach(a=>a.pause());
  }
  function resume(){
    offset += performance.now()-pausedAt;
    pausedAt = null;
    animations.forEach(a=>{if(a.playState==="paused") a.play();});
    animations = [];
    for (const [id,job] of jobs) arm(id,job);
  }
  function reset(){
    for (const id of jobs.keys()) cancel(id);
    animations = [];
    pausedAt = null;
    offset = 0;
    $("#levelPause").classList.remove("on");
    $("#garea").inert = false;
    $("#game .gbar").inert = false;
  }
  return {now,frame:fn=>schedule(fn),delay:schedule,cancel,pause,resume,reset,
    get paused(){return pausedAt!==null;}};
})();

function pauseLevel(on){
  if (on === levelTime.paused || !$("#game").classList.contains("on") || $("#result").classList.contains("on")) return;
  if (on) levelTime.pause();
  else levelTime.resume();
  $("#levelPause").classList.toggle("on",on);
  $("#garea").inert = on;
  $("#game .gbar").inert = on;
  (on ? $("#levelResume") : $("#garea")).focus({preventScroll:true});
}
$("#levelResume").onclick = () => pauseLevel(false);
$("#levelExit").onclick = exitLevel;
$("#gPause").onclick = () => pauseLevel(true);

function topDialog(){
  return document.querySelector("#comic.on,#epi:not(.out),.qpop.on:not([inert])") ||
    document.querySelector("#viewer.on") || openSh ||
    document.querySelector("#levelPause.on") || document.querySelector("#game.on #result.on") ||
    document.querySelector("#game.on #garea .overlay.on:not([inert])") ||
    document.querySelector("#game.on,#splash:not(.off)");
}
function focusables(root){
  return [...root.querySelectorAll('button:not(:disabled),a[href],input,select,textarea,iframe,[tabindex]')]
    .filter(e=>e.tabIndex>=0 && !e.disabled && !e.closest('[inert],[hidden]') && e.getClientRects().length && getComputedStyle(e).visibility==="visible");
}
function focusInside(root,back=false){
  const list=focusables(root);
  if (!list.length) root.tabIndex=-1;
  (list[back?list.length-1:0]||root).focus({preventScroll:true});
}
document.addEventListener("focusin",e=>{
  const root=topDialog();
  if (root && !root.contains(e.target)) focusInside(root);
});
function handleWheel(node,step,settle){
  let sum=0, timer;
  const mac=window.alisaDesktop?.platform==="macos";
  node.addEventListener("wheel",e=>{
    if (!gardenLayout.matches || e.ctrlKey) return;
    if (mac && e.deltaMode===WheelEvent.DOM_DELTA_PIXEL) {
      // Preserve signed subpixel motion, including the OS momentum tail.
      // Use only the dominant axis to avoid doubling a diagonal gesture.
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      if (!delta) return;
      e.preventDefault();
      step(Math.max(-2,Math.min(2,delta/64)),true);
      if (settle) {
        clearTimeout(timer);
        timer=setTimeout(()=>{if(node.isConnected) settle();},140);
      }
      return;
    }
    if (!e.deltaY) return;
    e.preventDefault();
    sum+=e.deltaY*(e.deltaMode?24:1);
    if (Math.abs(sum)>=32){step(Math.sign(sum));sum=0;}
  },{passive:false});
}
function changeSound(v){
  S.sound=v; save();
  if (!v) Music.stop();
  else if (S.music) Music.start(0);
}
addEventListener("keydown", e=>{
  const root=topDialog(), key=e.key;
  if (key==="Tab" && root){
    const nodes=focusables(root), i=nodes.indexOf(document.activeElement);
    if(i<0 || (e.shiftKey?i===0:i===nodes.length-1)){
      e.preventDefault();
      focusInside(root,e.shiftKey);
    }
    return;
  }
  if(key==="Escape" && root){
    e.preventDefault(); e.stopImmediatePropagation();
    if(e.repeat) return;
    if(root.matches("#viewer,#comic")) root.click();
    else if(root.matches("#epi")) root.querySelector(".eclose").click();
    else if(root.matches(".qpop")) root.dismiss();
    else if(root===openSh) closeSheet();
    else if(root.id==="result") exitLevel();
    else if(root.closest("#game")) pauseLevel(!levelTime.paused);
    return;
  }
  if (e.target.closest("input,textarea,select,[contenteditable=true]")) return;
  if (!window.alisaDesktop && gardenLayout.matches && (e.metaKey||e.ctrlKey) && e.shiftKey && e.code==="KeyM" && !root){
    e.preventDefault();
    if(!e.repeat) changeSound(!S.sound);
    return;
  }
  if(e.ctrlKey||e.altKey||e.metaKey) return;
  if(root && root!==$("#game")){
    if (root.id==="viewer" && ["ArrowRight","Enter"," "].includes(key) && !e.target.closest("button")){
      e.preventDefault(); root.querySelector(".deck")?.click();
    }
    // Do not leak controls or gameplay shortcuts through an overlay.
    if(root.closest("#game") && key!=="Tab") e.stopPropagation();
  }
  if(!root && gardenLayout.matches && /^[1-5]$/.test(key)){
    e.preventDefault();
    const id=["v-home","v-wardrobe","v-map","v-album","v-awards"][Number(key)-1];
    if(id==="v-wardrobe") openWardrobe(); else showView(id);
  }
},true);
document.addEventListener("keydown",e=>{
  if(e.defaultPrevented || !["Enter"," "].includes(e.key)) return;
  const item=e.target.closest('[role="button"],.pola[tabindex]');
  if(item && !e.target.closest("button,input,textarea,a")){e.preventDefault();item.click();}
});

// A change to the HUD, font loading or a window resize can all change the playfield.
function watchField(area,layout){
  const dimensions=()=>[area.clientWidth,area.clientHeight,devicePixelRatio,gardenLayout.matches].join("/");
  let previous=dimensions();
  function update(){
    if (!area.isConnected || !area.clientWidth || !area.clientHeight) return;
    const next=dimensions();
    if (next===previous) return;
    previous=next;
    layout();
  }
  const observer = new ResizeObserver(update);
  observer.observe(area);
  addEventListener("resize",update);
  area.releaseLayout = () => {
    observer.disconnect();
    removeEventListener("resize",update);
    delete area.releaseLayout;
  };
}
function fieldKey(area,fn){
  area.addEventListener("keydown",e=>{
    if (e.target!==area || e.ctrlKey || e.metaKey || e.altKey || levelTime.paused) return;
    if (fn(e.key,e)!==false) e.preventDefault();
  });
}

const desktopRules = [
  "Веди Алису мышью или стрелками. Рыбка даёт одно очко, креветка два, суши три. Вербена отнимает сердце, мята притягивает еду. С пятого лакомства подряд очки удваиваются, с десятого утраиваются.",
  "Деймон прячет кольцо под бокалом. Следи за ним и щёлкни по нужному бокалу или выбери его клавишей Tab и нажми Enter. С каждым из семи раундов темп растёт.",
  "Веди фонарик мышью или стрелками. У края экрана комната сдвигается. Когда луч потеплеет и мурчание станет громче, щёлкни по Алисе или нажми Enter. Поторапливайся, пока она не убежала. У Лапули янтарные глаза.",
  "Отправляй нижнюю карточку в сундук щелчком мыши или стрелками. Слева «Нельзя», справа «Можно». Следи за Лапулей, она любит менять правила.",
  "Перепрыгивай брёвна щелчком мыши или пробелом. Нажми ещё раз в воздухе для двойного прыжка. Лови рыбок, золотые стоят двух обычных. Продержись 30 секунд и не потеряй все три сердца.",
  "Собирай розы мышью или клавишами 1–9 по рядам. Колючую розу нужно удержать, золотая стоит трёх. Берегись спящих мышей. Щёлкни по воришке или нажми пробел, чтобы вернуть розу. У тебя 40 секунд.",
  "Веди солнце мышью или стрелками. Чем оно ниже, тем длиннее тени. Помоги Лапуле дойти до дома Сальваторе в тени склепов, деревьев и надгробий.",
  "Удерживай кнопку мыши и води лупой по гостям или переходи между ними стрелками. Прислушайся к сердцебиению. Выбери гостя щелчком или пробелом и подтверди ответ кнопкой внизу. За три раунда можно ошибиться дважды.",
  "Удерживай кнопку мыши или пробел, пока огонёк идёт по пунктиру. Отпускай, когда он отклоняется. Сделай три снимка. В последнем кадре будет два огонька.",
  "Удерживай кнопку мыши и веди лазер по полу. На клавиатуре управляй стрелками, пробел включает и гасит точку. Уводи точку от Лапули, чтобы Алиса поймала её в погоне.",
  "Начни со светящейся кошки и медленно протяни нить к другой, удерживая кнопку мыши. Можно нажать пробел и вести нить стрелками. В конце соедини половинки снимка."
];

if (window.alisaDesktop) {
  $("#btnSettings").title="Настройки ("+window.alisaDesktop.keys.settings+")";
  $("#btnSettings").setAttribute("aria-keyshortcuts",window.alisaDesktop.platform==="macos"?"Meta+,":"Control+,");
  addEventListener("alisa:mute",()=>{
    changeSound(!S.sound);
    const toggle=openSh?.querySelector('[role=switch][aria-label="Звуки"]');
    toggle?.setAttribute("aria-checked",String(S.sound));
  });
  addEventListener("alisa:settings",()=>{
    const root=topDialog();
    if (root===openSh && openSh) {
      const wasSettings=!!openSh.querySelector("#exportProgress");
      closeSheet();
      if(!wasSettings) openSettings();
      return;
    }
    if (root?.closest("#game")) {
      if(root.id==="result") return;
      pauseLevel(true);
    } else if(root && root.id!=="splash") return;
    openSettings();
  });
}
