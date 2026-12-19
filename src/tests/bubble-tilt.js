// node src/tests/bubble-tilt.js [--webkit]
const {open}=require("./helper");
const {chromium,webkit}=require("playwright");
const path=require("node:path");
const assert=require("node:assert/strict");

async function tilt(p,sign){
  await p.evaluate(s=>window.dispatchEvent(Object.assign(new Event("deviceorientation"),
    {gamma:s*30,beta:40+s*22})),sign);
  if(sign) await p.waitForFunction(s=>s*PAR.x>15.5 && s*PAR.y>9.5,sign,{timeout:15000});
}

async function sample(p){
  return p.evaluate(()=>{
    const rect=sel=>$(sel).getBoundingClientRect();
    const cats=rect("#duo"), b=rect("#bubble"), moon=rect("#moon");
    const tip=rect(bubState.type==="speech" ? "#bubble .brim" : "#bubble .btrail i:last-child");
    return {
      x:cats.x,y:cats.y,offset:[b.x-cats.x,b.y-cats.y,tip.x-cats.x,tip.y-cats.y],
      fits:b.left>=0 && b.right<=innerWidth && b.top>=rect(".hud").bottom &&
        (b.right<=moon.left || b.left>=moon.right || b.top>=moon.bottom || b.bottom<=moon.top),
      width:b.width,height:b.height
    };
  });
}

(async()=>{
  const today=new Date().toDateString();
  const state=JSON.stringify({pets:65,v4:1,v5:1,v9:1,stars:{1:3,2:2},lastSeen:Date.now(),lastDay:today,
    giftDay:today,teamPicked:1,songSeen:1,seenFirstPet:true,sound:false,music:false});
  const engine=process.argv.includes("--webkit") ? webkit : chromium;
  const {p,b,errs}=await open(path.resolve(__dirname,"../../index.html"),{state,engine,
    mobile:{viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:"no-preference"}});
  try{
    await p.locator("#btnStart").tap({force:true});
    await p.waitForSelector("#splash",{state:"detached"});
    await p.waitForTimeout(1500);
    assert.ok(await p.evaluate(async()=>{
      sessionStorage.setItem(ENC_KEY,String(Date.now()));
      idle.last=performance.now()+60000;
      hideBubble();
      S.glass=true;applyGlass();
      if(!window.DeviceOrientationEvent) window.DeviceOrientationEvent=class {};
      Object.defineProperty(DeviceOrientationEvent,"requestPermission",{value:async()=>"granted"});
      S.tilt=await tiltOn(true);
      return tiltLive();
    }));
    await tilt(p,0);
    let sign=1;
    for(const [type,who,text] of [["speech","alisa","Лапуль, нет."],["thought","lapula","А луна из сыра?"],
        ["whisper","alisa","Тише, она спит…"],["question"]]){
      if(type==="question"){
        await p.setViewportSize({width:320,height:568});
        await p.waitForTimeout(650);
      }
      await p.evaluate(({type,who,text})=>{
        hideBubble();
        if(type==="question"){
          S.qd={d:dayKey(),id:"pet",n:0,at:0};
          bubbleAt=0;askNow();
          if(!bubbleEl.classList.contains("question")) throw Error("Missing question");
        }else setBubble(text,who,type);
        // Keep the line on screen even on software WebKit while the sensor settles.
        clearTimeout(bubHide);
        // Isolate the sensor movement from the independent spring and 1px breathing.
        for(const a of bubbleEl.getAnimations({subtree:true})){
          if(Number.isFinite(a.effect.getTiming().iterations)) a.finish();
          else {a.pause();a.currentTime=0;}
        }
      },{type,who,text});
      const start=await sample(p);
      await tilt(p,sign);
      const end=await sample(p);
      const msg=JSON.stringify({type,start,end});
      assert.ok(sign*(end.x-start.x)>9 && sign*(end.y-start.y)>3,msg);
      assert.ok(start.offset.every((v,i)=>Math.abs(v-end.offset[i])<.15),msg);
      assert.ok(start.fits && end.fits,msg);
      if(type==="speech") assert.ok(end.width<=145 && end.height<=32,msg);
      if(type==="thought") assert.ok(end.width<=195 && end.height<=48,msg);
      console.log(type,end.width,end.height,"tracks both axes");
      sign*=-1;
    }
    const stationary=()=>p.evaluate(()=>["#duo","#bslot"].every(s=>getComputedStyle($(s)).translate==="none"));
    await p.evaluate(()=>{S.glass=false;applyGlass();});
    assert.ok(await stationary(),"simplified effects");
    await p.emulateMedia({reducedMotion:"reduce"});
    await p.evaluate(()=>{S.glass=true;applyGlass();});
    assert.ok(await stationary(),"reduced motion");
    await p.evaluate(()=>{S.tilt=false;tiltOff();});
    await p.emulateMedia({reducedMotion:"no-preference"});
    await p.waitForFunction(()=>!PAR.raf);
    assert.ok(await p.evaluate(()=>!PAR.on && Math.abs(PAR.x)+Math.abs(PAR.y)<.05));
    assert.deepEqual(errs,[]);
    console.log("Simplified effects, reduced motion and tilt off OK");
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
