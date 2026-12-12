import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

if (isTauri() && window === window.top) {
  const win = getCurrentWindow();
  const root = document.documentElement;
  const arena = !!document.querySelector("#menu #arenaBack");
  root.classList.add("windows");
  root.classList.toggle("arena-host", arena);
  // Tauri handles both start_dragging and double-click internal_toggle_maximize.
  const drag = document.createElement("div");
  drag.id = "windowDrag";
  drag.setAttribute("data-tauri-drag-region", "");
  drag.setAttribute("aria-hidden", "true");
  const controls = document.createElement("div");
  controls.id = "windowControls";
  controls.role = "group";
  controls.setAttribute("aria-label", "Окно игры");
  document.body.append(drag, controls);

  const report = error => {
    const status = document.createElement("div");
    status.className = "window-error";
    status.role = "alert";
    status.textContent = "Не удалось выполнить действие. Повторите попытку.";
    document.body.append(status);
    setTimeout(() => status.remove(), 4200);
    console.warn(error);
  };
  function button(id, title, path, action) {
    const el = document.createElement("button");
    el.id = id;
    el.type = "button";
    el.title = title;
    el.setAttribute("aria-label", title);
    el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 16 16"><path d="' + path + '"/></svg>';
    el.onmousedown = e => e.preventDefault();
    el.onclick = () => action().catch(report);
    controls.append(el);
    return el;
  }
  const square = "M2.5 2.5H13.5V13.5H2.5Z";
  const restore = "M2.5 5.5H10.5V13.5H2.5Z M5.5 5.5V2.5H13.5V10.5H10.5";
  button("winMin", "Свернуть", "M2 8.5H14", () => win.minimize());
  const max = button("winMax", "Развернуть", square, async () => {
    await win.toggleMaximize();
    await sync();
  });
  button("winClose", "Закрыть", "M2.5 2.5L13.5 13.5M13.5 2.5L2.5 13.5", () => win.close());
  let revision = 0;
  async function sync() {
    const current = ++revision;
    const [maximized, full] = await Promise.all([win.isMaximized(), win.isFullscreen()]);
    if (revision !== current) return;
    root.classList.toggle("win-full", full);
    max.title = maximized ? "Восстановить" : "Развернуть";
    max.setAttribute("aria-label", max.title);
    max.querySelector("path").setAttribute("d", maximized ? restore : square);
  }
  let scheduled = 0;
  addEventListener("resize", () => {
    if (!scheduled) scheduled = requestAnimationFrame(() => { scheduled=0; sync().catch(report); });
  });
  let toggling = false;
  async function fullscreen() {
    if (toggling) return;
    toggling = true;
    try {
      await win.setFullscreen(!await win.isFullscreen());
      await sync();
    } finally { toggling = false; }
  }

  for (const type of ["contextmenu","dragstart","dragover","drop"]) {
    document.addEventListener(type, event => event.preventDefault(), true);
  }
  addEventListener("wheel", e => {
    if (e.ctrlKey) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, {capture:true, passive:false});
  addEventListener("keydown", e => {
    const ctrl = e.ctrlKey && !e.altKey;
    const blocked = ["F5","F12"].includes(e.code) || (ctrl &&
      ["KeyR","KeyI","KeyP","KeyU","Equal","Minus","Digit0","NumpadAdd","NumpadSubtract","Numpad0"].includes(e.code));
    const sound = ctrl && e.shiftKey && e.code==="KeyM";
    const preferences = ctrl && e.code==="Comma";
    if (!blocked && !sound && !preferences && e.code!=="F11") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat || blocked) return;
    if (e.code==="F11") fullscreen().catch(report);
    else dispatchEvent(new Event(sound ? "alisa:mute" : "alisa:settings"));
  }, true);

  window.alisaWindows = Object.freeze({
    previewElectron: () => invoke("preview_electron"),
    savePackage: code => invoke("save_package", {code}),
    openTrack: () => invoke("open_track").catch(report),
    // Called at the end of the actual game entrypoint, after renderAll / showMenu.
    async firstFrame() {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      try {
        const mica = await invoke("scene_ready");
        root.classList.toggle("win-mica", mica);
        await sync();
      } catch (error) { report(error); }
    }
  });
}
