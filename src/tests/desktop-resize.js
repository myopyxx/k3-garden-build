const {openGarden}=require("./garden-checkpoint");
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const {p,errors}=await openGarden(b,1280,720,false);
    p.setDefaultTimeout(7500);
    p.on("pageerror",e=>console.error(e.message));
    p.on("console",m=>{if(m.type()==="warning" && /Error:/.test(m.text())) errors.push(m.text());});
    const shot=n=>p.screenshot({path:process.argv[2]+"/episode-"+n+".png"});
    const resize=async(width,height)=>{
      await p.evaluate(([w,h])=>{
        window.resized=w===innerWidth && h===innerHeight;
        if(!resized) addEventListener("resize",()=>{window.resized=true;},{once:true});
      },[width,height]);
      await p.setViewportSize({width,height});
      await p.waitForFunction(()=>window.resized && document.querySelector("#app").offsetHeight===innerHeight);
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    };
    for(const n of (process.argv[3]||"5,8,11,10,9,1,2,3,4,6,7").split(",").map(Number)){
      console.log("Start",n);
      await resize(1280,720);
      await p.evaluate(n=>startLevel(LEVELS[n-1]),n);
      await p.waitForSelector("#garea .go");
      await p.click("#garea .go");
      await p.waitForTimeout(600);
      const original=await p.evaluate(()=>{window.originalArea=document.getElementById("garea");return window.originalArea.__mask?.guests.map(g=>g.bpm);});
      if(n===8){
        const point=await p.evaluate(()=>{const a=originalArea,g=a.__mask.guests[0];return [g.x,g.y+a.getBoundingClientRect().top];});
        await p.mouse.click(...point);
      }
      if(n===11){
        await p.keyboard.press("Space");
        for(let i=0;i<18;i++) await p.keyboard.press("ArrowRight");
      }
      if(n===5) await p.waitForFunction(()=>originalArea.__run().logs.length);
      if(n===9) {await p.waitForFunction(()=>originalArea.__shot.phase==="run");await p.keyboard.down("Space");}
      for(const [w,h] of [[1440,900],[800,600],[1920,1080],[390,844],[1280,720],[1440,900]]){
        await resize(w,h);
        const info=await p.evaluate(n=>{
          const a=document.querySelector("#garea"), W=a.clientWidth,H=a.clientHeight;
          const ok=(v,msg)=>{if(!v) throw Error(n+" @ "+innerWidth+" "+msg);};
          ok(a===originalArea && current.n===n,"level restarted");
          const cv=a.querySelector("canvas.c");
          if(cv)ok(cv.width===W && cv.height===H,"canvas "+cv.width+"x"+cv.height+" vs "+W+"x"+H);
          if(n===1)ok(a.__hunt.W===W && a.__hunt.px<=W,"hunt");
          if(n===2)ok(a.__shell.gobs.every(o=>o.x>0&&o.x<W),"goblets "+[W,H,a.querySelector(".shell").clientWidth,a.__shell.gobs.map(o=>o.x)]);
          if(n===3)ok(a.__astral.W===W && a.__astral.pan<=W*1.1+.5,"pan");
          if(n===4)ok(a.__sort.items.every(o=>o.gone || o.x<=a.querySelector(".sorter").clientWidth),"sort");
          if(n===5){
            const r=a.querySelector(".fpar canvas:last-child").getBoundingClientRect();
            const t=a.getBoundingClientRect();
            ok(r.right>=t.right-.5 && r.left<=t.left+.5 && r.bottom>=t.bottom-.5,"ground");
            ok(Math.abs(r.top+22-t.top-a.__run().G)<1,"feet");
          }
          if(n===6)ok(a.__garden.bushes.every(b=>b.el.getBoundingClientRect().right<=innerWidth+.5),"roses");
          if(n===7)ok(a.__sun.alive,"sun");
          if(n===8){
            const guests=a.__mask.guests;
            ok(guests[0].sel && guests.every(g=>g.x>22*g.s && g.x<W-22*g.s && g.y>0 && g.y<H),"guest selection");
            return guests.map(g=>g.bpm);
          }
          if(n===9)ok(a.__shot.phase==="run","shutter");
          if(n===10)ok(Object.values(a.__laser.cats).every(c=>c.x>0&&c.x<W&&c.y>0&&c.y<H),"laser");
          if(n===11){
            const s=a.__storm;
            ok(s.thread && s.thread.fx>s.L.x && s.thread.fx<s.R.x && !s.snaps,"thread");
            ok(s.L.x>0 && s.R.x<W && s.L.tx<s.R.tx && s.seatY===Math.round(H*.6),"seats");
          }
        },n);
        if(n===8)assert.deepEqual(info,original);
      }
      if(n===9) await p.keyboard.up("Space");
      if(n===10){
        const top=await p.locator("#garea").evaluate(a=>a.getBoundingClientRect().top);
        await p.mouse.move(640,top+350);await p.mouse.down();
        const y=await p.evaluate(()=>originalArea.__laser.dot.y);
        assert(Math.abs(y-350)<1);await p.mouse.up();
        const touch=await p.evaluate(top=>{
          const cv=originalArea.querySelector("canvas.c");
          cv.dispatchEvent(new PointerEvent("pointerdown",{pointerType:"touch",clientX:640,clientY:top+350}));
          const y=originalArea.__laser.dot.y;
          cv.dispatchEvent(new PointerEvent("pointerup",{pointerType:"touch"}));
          return y;
        },top);
        assert(Math.abs(touch-294)<1);
      }
      if(n===8){
        const point=await p.evaluate(()=>{const a=originalArea,g=a.__mask.guests[1];return [g.x,g.y+a.getBoundingClientRect().top];});
        await p.mouse.move(...point); await p.mouse.down(); await p.waitForTimeout(1100);
      }
      await shot(n);
      if(n===8)await p.mouse.up();
      assert.deepEqual(errors,[]);
      console.log("PASS",n);
      await p.evaluate(()=>exitLevel());
      await p.waitForSelector("#game",{state:"hidden"});
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
