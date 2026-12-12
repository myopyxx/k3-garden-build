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
function handleWheel(node,step){
  let sum=0;
  node.addEventListener("wheel",e=>{
    if (!gardenLayout.matches || e.ctrlKey || !e.deltaY) return;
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
  if (gardenLayout.matches && (e.metaKey||e.ctrlKey) && e.shiftKey && e.code==="KeyM" && !root){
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
