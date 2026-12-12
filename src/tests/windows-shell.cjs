const {launch,fixture}=require("./windows-fixture.cjs");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const out=process.argv[2];
if(out) fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await launch();
  try{
    for(const scale of [1,1.25,1.5,2]){
      const {p,errors,external}=await fixture(browser,scale);
      const key=k=>p.keyboard.press(k);
      const shot=async n=>{if(scale===1 && out) await p.screenshot({path:out+"/"+n+".png"});};
      assert(await p.evaluate(()=>initialFrame));
      assert.deepEqual(external,[]);
      for(const [width,height] of [[1280,720],[800,600],[1440,900],[1920,1080]]){
        await p.setViewportSize({width,height});
        await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h &&
          document.querySelector("#app").clientWidth===w && !document.querySelector(".toasting"),[width,height]);
        // Chromium can acknowledge setViewportSize before the next layout frame.
        await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
        const info=await p.evaluate(()=>{
          const r=s=>document.querySelector(s).getBoundingClientRect();
          const hit=s=>{const b=r(s);return !!document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest(s);};
          return [r(".hgroup").right<r("#windowControls").left,
            Math.abs(r(".hgroup").top-r("#windowControls").top)<1,
            ...["#winMin","#winMax","#winClose","[data-tauri-drag-region]","#btnSettings","#miniPlayer","#chipStars"].map(hit)];
        });
        assert(info.every(Boolean),JSON.stringify({scale,width,info}));
        if(width===1280||width===800) await shot("home-"+width);
      }
      await p.setViewportSize({width:800,height:600});
      await p.click("#miniPlayer");
      assert.deepEqual(external,[]);
      await p.waitForSelector("#songSheet.on");
      assert((await p.locator("#songSheet").boundingBox()).y>=64);
      await shot("music-800");
      await p.click("#openTrack");
      assert(await p.evaluate(()=>nativeCalls.includes("open_track")));
      await p.click(".song-load");
      await p.waitForFunction(()=>document.querySelector(".song-sheet iframe"));
      await p.waitForLoadState("load");
      assert.equal(external[0],"https://music.yandex.ru/iframe/album/2963838/track/25184183");
      await key("Escape");
      await p.click("#winMax");
      await p.waitForSelector('#winMax[title="Восстановить"]');
      await p.click("#winMax");
      await key("F11");await p.waitForSelector("#windowControls",{state:"hidden"});
      await key("F11");await p.waitForSelector("#windowControls");
      await key("Control+,");
      await p.waitForSelector("#sheet.on #findElectron");
      const sound=await p.evaluate(()=>S.sound);
      await key("Control+Shift+M");
      assert.equal(await p.evaluate(()=>S.sound),!sound);
      await p.locator("#findElectron").scrollIntoViewIfNeeded();
      await shot("transfer");
      await key("Escape");
      assert(await p.evaluate(()=>["contextmenu","dragstart"].every(t=>!document.body.dispatchEvent(new Event(t,{cancelable:true,bubbles:true}))) &&
        ["F5","KeyR","KeyI","Equal"].every(code=>!window.dispatchEvent(new KeyboardEvent("keydown",{code,ctrlKey:true,cancelable:true})))));
      await p.evaluate(()=>startLevel(LEVELS[4]));
      await p.click("#garea .go");
      await p.setViewportSize({width:1440,height:900});
      await p.waitForFunction(()=>{
        const a=document.querySelector("#garea"),c=a.querySelector("canvas.c");
        return a.clientWidth===1440 && c.width===1440*devicePixelRatio && c.height===Math.round(a.clientHeight*devicePixelRatio);
      });
      await key("Escape"); await p.waitForSelector("#levelPause.on");
      await key("Escape"); await p.waitForSelector("#levelPause",{state:"hidden"});
      await p.evaluate(()=>exitLevel());
      await p.waitForSelector("#game",{state:"hidden"});
      await p.evaluate(()=>showView("v-map"));
      await p.click("#arenaGate");
      await p.waitForSelector("#menu .catc");
      await p.waitForFunction(()=>window.initialFrame);
      await key("Control+,");await p.waitForSelector("dialog[open]");
      await key("Escape");await p.waitForSelector("dialog",{state:"hidden"});
      await p.click("#arenaBack");
      await p.waitForSelector("#v-map.on");
      assert.deepEqual(errors,[]);
      await p.close();
      console.log("PASS Windows bundle, CSP, input and DPI",scale);
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
