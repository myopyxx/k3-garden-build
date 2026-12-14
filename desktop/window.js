import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

if (isTauri() && window === window.top) {
  const win = getCurrentWindow();
  const root = document.documentElement;
  const arena = !!document.querySelector("#menu #arenaBack");
  const mac = window.__ALISA_MACOS__ === true;
  root.classList.add(mac ? "macos" : "windows");
  root.classList.toggle("arena-host", arena);
  // Native Tauri owns single-click dragging on both platforms.
  const drag = document.createElement("div");
  drag.id = "windowDrag";
  drag.setAttribute("data-tauri-drag-region", "");
  drag.setAttribute("aria-hidden", "true");
  document.body.append(drag);
  const report = error => {
    const status = document.createElement("div");
    status.className = "window-error";
    status.role = "alert";
    status.textContent = "Не удалось выполнить действие. Повторите попытку.";
    document.body.append(status);
    setTimeout(() => status.remove(), 4200);
    console.warn(error);
  };
  let max;
  if (mac) {
    // Tauri's default second mouseup always maximizes. Keep its movement
    // cancellation but ask AppKit for the user's double-click preference.
    let down;
    drag.addEventListener("mousedown", e => {
      down = e.button===0 && e.detail===2 ? [e.clientX,e.clientY] : null;
    });
    drag.addEventListener("mouseup", e => {
      if (e.button!==0 || e.detail!==2) return;
      e.stopPropagation();
      if (down && down[0]===e.clientX && down[1]===e.clientY)
        invoke("titlebar_action").catch(report);
      down=null;
    });
    // Safari 15.0-15.4 lacks inert. The game's focus trap also excludes
    // [inert] ancestors, so reflect the property even in this WebKit.
    if (!("inert" in HTMLElement.prototype)) {
      Object.defineProperty(HTMLElement.prototype,"inert",{
        get(){ return this.hasAttribute("inert"); },
        set(value){ this.toggleAttribute("inert", Boolean(value)); }
      });
    }
  } else {
    const controls = document.createElement("div");
    controls.id = "windowControls";
    controls.role = "group";
    controls.setAttribute("aria-label", "Окно игры");
    document.body.append(controls);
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
    max = button("winMax", "Развернуть", square, async () => {
      await win.toggleMaximize();
      await sync();
    });
    button("winClose", "Закрыть", "M2.5 2.5L13.5 13.5M13.5 2.5L2.5 13.5", () => win.close());
  }
  let revision = 0;
  async function sync() {
    const current = ++revision;
    const [maximized, full] = await Promise.all([mac ? false : win.isMaximized(), win.isFullscreen()]);
    if (revision !== current) return;
    root.classList.toggle(mac ? "mac-full" : "win-full", full);
    if (mac) return;
    max.title = maximized ? "Восстановить" : "Развернуть";
    max.setAttribute("aria-label", max.title);
    max.querySelector("path").setAttribute("d", maximized ? restore : square);
  }
  let scheduled = 0, settled;
  addEventListener("resize", () => {
    // During the native Spaces transition isFullscreen can lag resize.
    if (mac) {
      clearTimeout(settled);
      settled = setTimeout(() => sync().catch(report), 480);
    }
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
    const ctrl = (mac ? e.metaKey : e.ctrlKey) && !e.altKey;
    const blocked = ["F5","F12"].includes(e.code) || (ctrl &&
      ["KeyR","KeyI","KeyP","KeyU","Equal","Minus","Digit0","NumpadAdd","NumpadSubtract","Numpad0"].includes(e.code));
    // AppKit dispatches its own key equivalents once, via the menu.
    if (mac && !blocked) return;
    const sound = ctrl && e.shiftKey && e.code==="KeyM";
    const preferences = ctrl && e.code==="Comma";
    if (!blocked && !sound && !preferences && e.code!=="F11") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat || blocked) return;
    if (e.code==="F11") fullscreen().catch(report);
    else dispatchEvent(new Event(sound ? "alisa:mute" : "alisa:settings"));
  }, true);

  window.alisaDesktop = Object.freeze({
    platform: mac ? "macos" : "windows",
    keys: mac ? { fullscreen:"⌃⌘F", sound:"⇧⌘M", settings:"⌘," } :
                { fullscreen:"F11", sound:"Ctrl + Shift + M", settings:"Ctrl + ," },
    ...(mac ? { decodeAD2: bytes => invoke("decode_ad2", bytes) }
            : { previewElectron: () => invoke("preview_electron") }),
    savePackage: code => invoke("save_package", {code}),
    openTrack: () => invoke("open_track").catch(report),
    // Called at the end of the actual game entrypoint, after renderAll / showMenu.
    async firstFrame() {
      void document.body.offsetHeight;
      await document.fonts.ready;
      // A hidden WKWebView can suspend rAF. Its native scene_ready instead
      // waits for a WebKit snapshot after font metrics and style are flushed.
      if (mac) void document.body.offsetHeight;
      else await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      try {
        const backdrop = await invoke("scene_ready");
        root.classList.toggle(mac ? "mac-vibrancy" : "win-mica", backdrop);
        await sync();
      } catch (error) { report(error); }
    }
  });
}
