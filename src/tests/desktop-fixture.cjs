const {chromium}=require("playwright-core");
const {resolve,relative,extname}=require("node:path");
const fs=require("node:fs");
const root=resolve(__dirname,"../../desktop/game");
const config=require("../../src-tauri/tauri.conf.json");
const macConfig=require("../../src-tauri/tauri.macos.conf.json");
const types={".html":"text/html",".css":"text/css",".js":"application/javascript",".png":"image/png",".woff2":"font/woff2",".webmanifest":"application/manifest+json"};
function launch(){
  return chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
}
async function fixture(browser,scale=1,{mac=false,legacy=false}={}){
  const csp={...config.app.security.csp,...(mac?macConfig.app.security.csp:{})};
  const policy=Object.entries(csp).map(([name,value])=>name+" "+value).join("; ");
  const errors=[], external=[];
  const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:scale,reducedMotion:"reduce"});
  p.setDefaultTimeout(18000);
  p.on("pageerror",err=>{errors.push(err.message);console.error(err.message);});
  p.on("console",m=>{ if(m.type()==="error") {errors.push(m.text()); console.error(m.text().slice(0,200));} });
  await p.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!=="https://tauri.localhost"){
      external.push(url.href);
      if(url.href==="https://music.yandex.ru/iframe/album/2963838/track/25184183")
        return route.fulfill({contentType:"text/html",body:"<p>Player fixture</p>"});
      return route.abort();
    }
    const filename=resolve(root,"."+url.pathname+(url.pathname.endsWith("/")?"index.html":""));
    if(relative(root,filename).startsWith("..") || !fs.existsSync(filename)) return route.abort();
    const headers=filename.endsWith(".html")?{"Content-Security-Policy":policy}:{};
    return route.fulfill({path:filename,contentType:types[extname(filename)],headers});
  });
  // Only the OS interface is simulated. Load the exact files and CSP from the bundle.
  if(legacy) await p.exposeFunction("legacyInflate",bytes=>
    require("node:zlib").gunzipSync(Buffer.from(bytes),{maxOutputLength:16*1024*1024}).toString());
  await p.addInitScript(({mac,legacy})=>{
    if(top!==window) return;
    window.isTauri=true;
    window.__ALISA_MACOS__=mac;
    if(legacy){
      Object.defineProperty(window,"DecompressionStream",{value:undefined});
      delete HTMLElement.prototype.inert;
      if(window.HTMLDialogElement) delete HTMLDialogElement.prototype.showModal;
    }
    const calls=window.nativeCalls=[];
    let max=false,full=false;
    window.nativeFullscreen=value=>{full=value;dispatchEvent(new Event("resize"));};
    window.__TAURI_INTERNALS__={metadata:{currentWindow:{label:"main"}},invoke:async(cmd,args)=>{
      calls.push(cmd);
      switch(cmd){
        case "scene_ready":
          window.initialFrame=!!document.querySelector("#duo svg, #menu .catc");
          return true;
        case "plugin:window|is_fullscreen":return full;
        case "plugin:window|is_maximized":return max;
        case "plugin:window|set_fullscreen":full=args.value;return;
        case "plugin:window|toggle_maximize":max=!max;return;
        case "plugin:window|minimize":case "plugin:window|close":case "open_track":return;
        case "titlebar_action":if(mac) return;break;
        case "decode_ad2":if(mac && legacy) return window.legacyInflate(Array.from(args));break;
        case "preview_electron":if(!mac) return window.electronData;break;
        case "save_package":window.savedPackage=args.code;return true;
      }
      throw Error(cmd);
    }};
    const today=new Date();
    if(!localStorage.getItem("alisa-diaries-v3")){
      localStorage.setItem("alisa-diaries-v3",JSON.stringify({
        v4:1,v5:1,v9:1,lastDay:today.toDateString(),lastSeen:+today,giftDay:today.toDateString(),
        teamPicked:1,stars:{1:3,2:2,3:3,4:2,5:2,6:1},drops:128,pets:68,purr:8,songSeen:1,music:false
      }));
    }
    sessionStorage.setItem("alisa-enc",String(+today));
  },{mac,legacy});
  await p.goto("https://tauri.localhost/");
  await p.waitForFunction(()=>nativeCalls.includes("scene_ready"));
  await p.click("#btnStart");
  await p.waitForSelector("#splash",{state:"detached"});
  await p.evaluate(()=>document.fonts.ready);
  return {p,errors,external};
}
module.exports={launch,fixture};
