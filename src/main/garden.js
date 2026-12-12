function camTo(view, sheet){
  if (view) camTo.view = view;
  if (sheet !== undefined) camTo.sheet = sheet;
  $("#world").dataset.cam = camTo.sheet || camTo.view || "v-home";
}

// Both layouts share the same live nodes, including smoke, window state and roof guests.
const gardenLayout = matchMedia(window.alisaWindows ? "(min-width: 760px)" : "(min-width: 760px) and (orientation: landscape)");
function frameGarden(){
  const wide = gardenLayout.matches;
  app.classList.toggle("panoramic", wide);
  const dock = $("#dock"), tabs = $("#tabs");
  if (wide) {
    tabs.removeAttribute("role");
    tabs.setAttribute("aria-label", "Сад и эпизоды");
    tabs.querySelector('[data-v="v-album"]').before(dock);
  } else {
    tabs.setAttribute("role", "tablist");
    tabs.removeAttribute("aria-label");
    $("#dailyRequest").before(dock);
  }
  updateGardenNav();
  moveInd();
  for (const ridge of document.querySelectorAll("#world .ridge")){
    const near = ridge.classList.contains("near");
    const span = wide ? "-740 0 1920 " : "0 0 440 ";
    ridge.setAttribute("viewBox", span + (near ? 130 : 200));
    ridge.setAttribute("preserveAspectRatio", wide ? "xMidYMax slice" : near ? "xMidYMax meet" : "none");
  }
}
function updateGardenNav(){
  const wide = gardenLayout.matches;
  for (const tab of $("#tabs").querySelectorAll(".tab")){
    if (wide) tab.removeAttribute("role");
    else tab.setAttribute("role", "tab");
    const selected = document.getElementById(tab.dataset.v).classList.contains("on");
    if (wide) tab.removeAttribute("aria-selected");
    else tab.setAttribute("aria-selected", String(selected));
    if (wide && selected && tab.id !== "tabWardrobe") tab.setAttribute("aria-current","page");
    else tab.removeAttribute("aria-current");
  }
  if (wide && $("#v-wardrobe").classList.contains("on")) $("#btnWardrobe").setAttribute("aria-current","page");
  else $("#btnWardrobe").removeAttribute("aria-current");
}
gardenLayout.addEventListener("change", frameGarden);
frameGarden();

// The pointer adds a small displacement to the same rig as drag and tilt.
// Settle in real time, then stop requesting frames until the next movement.
const gardenPan = {x:0, y:0};
(function pointerCamera(){
  const stage = $("#stage");
  let tx = 0, ty = 0, last = 0, frame = 0;
  const enabled = () => gardenLayout.matches && !reduced() && !app.classList.contains("lowfx");
  function advance(now){
    const weight = last ? 1 - Math.exp(-(now-last)/105) : .14;
    last = now;
    gardenPan.x += (tx - gardenPan.x)*weight;
    gardenPan.y += (ty - gardenPan.y)*weight;
    if (Math.hypot(tx - gardenPan.x, ty - gardenPan.y) < .05){
      gardenPan.x = tx;
      gardenPan.y = ty;
      last = frame = 0;
    } else frame = requestAnimationFrame(advance);
    PAR.apply();
  }
  function aim(x, y){
    tx = x;
    ty = y;
    if (!frame) frame = requestAnimationFrame(advance);
  }
  function center(){
    if (!frame && !gardenPan.x && !gardenPan.y) return;
    if (enabled()){
      if (tx || ty) aim(0,0);
    } else {
      cancelAnimationFrame(frame);
      frame = last = tx = ty = gardenPan.x = gardenPan.y = 0;
      PAR.apply();
    }
  }
  stage.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || e.buttons || !enabled() || !homeLive()) return;
    aim(16*(1 - 2*e.clientX/innerWidth), 9*(1 - 2*e.clientY/innerHeight));
  }, {passive:true});
  stage.addEventListener("pointerleave", center);
  window.addEventListener("blur", center);
  gardenLayout.addEventListener("change", center);
  motionPreference.addEventListener("change", center);
  const stateChanges = new MutationObserver(() => {
    if (!enabled() || !stage.classList.contains("home-on") || app.matches(".game-on,.sheet-on")) center();
  });
  for (const root of [app,stage]) stateChanges.observe(root, {attributes:true, attributeFilter:["class"]});
})();

// Keep the highlight local to the glass under the mouse.
for (const glass of document.querySelectorAll("#tabs, .hudcap, .hgroup")){
  glass.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || !gardenLayout.matches || reduced() || app.classList.contains("lowfx")) return;
    const rect = glass.getBoundingClientRect();
    glass.style.setProperty("--px", (e.clientX - rect.left) + "px");
    glass.style.setProperty("--py", (e.clientY - rect.top) + "px");
  }, {passive:true});
}
