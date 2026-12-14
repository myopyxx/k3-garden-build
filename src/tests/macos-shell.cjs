const {webkit}=require("playwright-core");
const {launch,fixture}=require("./desktop-fixture.cjs");
const {gzipSync}=require("node:zlib");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const out=process.argv[2];
if(out) fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=process.env.MAC_TEST_CHROMIUM ? await launch() : await webkit.launch();
  try{
    for(const scale of [1,2]){
      const {p,errors,external}=await fixture(browser,scale,{mac:true,legacy:scale===1});
      const command=name=>p.evaluate(name=>dispatchEvent(new Event("alisa:"+name)),name);
      const close=()=>p.keyboard.press("Escape");
      const shot=async n=>{if(out) await p.screenshot({path:out+"/"+n+"-"+scale+"x.png"});};
      const mode=async full=>{
        await p.evaluate(full=>nativeFullscreen(full),full);
        await p.waitForFunction(f=>document.documentElement.classList.contains("mac-full")===f,full);
      };
      assert(await p.evaluate(()=>initialFrame && !window.alisaDesktop.previewElectron && !document.querySelector("#windowControls")));
      await p.waitForFunction(()=>ctx?.state==="running" && audioPrimed);
      for(const [width,height] of [[800,600],[1440,900],[1280,720]]){
        await p.setViewportSize({width,height});
        await p.waitForFunction(w=>document.querySelector("#app").clientWidth===w,width);
        const metrics=await p.evaluate(()=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const hit=s=>{const b=rect(s); return !!document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest(s);};
          return [devicePixelRatio,rect(".hudcap").left,rect(".hudcap").right<rect("#windowDrag").left,
            rect("#windowDrag").right<rect(".hgroup").left,...["#chipStars","#btnSettings","#miniPlayer","[data-tauri-drag-region]"].map(hit)];
        });
        assert(metrics[0]===scale && metrics[1]>=82 && metrics.slice(2).every(Boolean),JSON.stringify(metrics));
        if (width!==1440) await shot("garden-"+width);
      }
      await p.dblclick("#windowDrag");
      assert(await p.evaluate(()=>nativeCalls.filter(c=>c==="titlebar_action").length===1));
      await mode(true);
      assert((await p.locator(".hudcap").boundingBox()).x<82);
      await shot("full");
      await mode(false);
      assert(await p.evaluate(()=>["KeyC","KeyV","KeyM","KeyW","KeyZ","KeyA","Comma"].every(code=>
        document.body.dispatchEvent(new KeyboardEvent("keydown",{code,metaKey:true,bubbles:true,cancelable:true})))));
      await command("settings");
      await p.waitForSelector("#exportProgress");
      const info=await p.innerText("#sheet");
      for(const k of ["⌘,","⇧⌘M","⌃⌘F"]) assert(info.includes(k),k);
      assert(!/Ctrl|Windows|APPDATA|Electron/.test(info));
      const sound=await p.evaluate(()=>S.sound);
      await command("mute");assert.equal(await p.evaluate(()=>S.sound),!sound);
      await p.click("#exportProgress");
      await p.waitForFunction(()=>document.querySelector("#sheet .codein")?.value.startsWith("AD3:"));
      const code=await p.inputValue(".codein");
      await p.click("#saveFile");
      assert.equal(await p.evaluate(()=>window.savedPackage),code);
      await close();
      await command("settings");
      await p.click("#importProgress");
      await p.fill(".codein",code);
      await p.click("#checkCode");
      await p.waitForSelector("#confirmProgress");
      await close();
      const raw=Buffer.from(JSON.stringify({drops:42,stars:{1:3}}));
      for(const value of ["AD1:"+raw.toString("base64"),"AD2:"+gzipSync(raw).toString("base64")]){
        assert.equal(await p.evaluate(async v=>(await progress.parse(v))[KEY].drops,value),42);
      }
      if(scale===1) assert(await p.evaluate(()=>nativeCalls.includes("decode_ad2")));
      await p.click("#miniPlayer");
      await p.waitForSelector(".mb-crank");
      const crank=()=>p.locator(".mb-crank").evaluate(el=>getComputedStyle(el).getPropertyValue("--ang"));
      const original=await crank();
      const scroll=(selector,dx,dy)=>p.locator(selector).evaluate((el,[deltaX,deltaY])=>
        !el.dispatchEvent(new WheelEvent("wheel",{deltaX,deltaY,bubbles:true,cancelable:true})),[dx,dy]);
      assert(await scroll(".mb-crank",1.25,0));
      await p.waitForFunction(v=>getComputedStyle(document.querySelector(".mb-crank")).getPropertyValue("--ang")!==v,original);
      assert.deepEqual(external,[]);
      await p.click("#openTrack");
      assert(await p.evaluate(()=>nativeCalls.includes("open_track")));
      await close();
      await p.keyboard.press("4");
      await p.click(".desk-book");
      const moon=()=>p.locator(".vrot").evaluate(el=>el.style.transform);
      const initial=await moon();
      assert(await scroll(".vdisc",0,3.5));
      assert.notEqual(await moon(),initial);
      await scroll(".vdisc",45,0);
      await p.waitForSelector('.vdisc[aria-valuenow="1"]');
      await close();
      await p.evaluate(()=>startLevel(LEVELS[4]));
      await p.click("#garea .go");
      await close();
      await p.waitForSelector("#levelPause.on");
      assert((await p.locator(".gbar .round").first().boundingBox()).x>=82);
      await p.evaluate(()=>exitLevel());
      await p.waitForSelector("#game",{state:"hidden"});
      await p.evaluate(()=>showView("v-map"));
      await p.click("#arenaGate");
      await p.waitForFunction(()=>window.initialFrame && !!document.querySelector("#menu .catc"));
      await command("settings"); await p.waitForSelector("dialog[open]");
      await close(); await p.waitForSelector("dialog",{state:"hidden"});
      await p.click("#arenaBack");
      await p.waitForSelector("#v-map.on");
      assert.deepEqual(errors,[]);
      console.log("PASS macOS",scale+"x",browser.browserType().name(),"safe area, keys, audio, AD1–3, gestures, Episode 5, Arena");
      await p.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
