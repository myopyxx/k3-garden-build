const {openGarden}=require("./garden-checkpoint");
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const {p,errors}=await openGarden(b,1440,900,false);
    await p.evaluate(()=>playEpilogue());
    await p.waitForSelector("#epi .eline.on");
    await p.waitForTimeout(4300);
    for (const cat of await p.locator(".ecat").all()){
      const [r,t]=await Promise.all([cat.boundingBox(),cat.locator(".etail").boundingBox()]);
      assert(t.x<r.x+r.width && t.x+t.width>r.x,"tail separated from body");
    }
    await p.screenshot({path:process.argv[2]+"/roof.png"});
    await p.keyboard.press("Space");
    for (const [width,height] of [[1440,900],[800,600],[1280,720],[1920,1080],[390,844],[1440,900]]){
      await p.setViewportSize({width,height});
      await p.waitForFunction(()=>document.querySelector("#app").classList.contains("panoramic")===(innerWidth>=760));
      const data=await p.evaluate(()=>{
        const svg=document.querySelector(".ehills"), {a,d}=svg.getScreenCTM();
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        const r=rect(".ehills");
        return [a,d,svg.viewBox.baseVal.width,r.width,r.bottom,rect(".eline:not(.gone)").bottom,rect(".ecats").top];
      });
      console.log(width,...data);
      if(width===390) assert.equal(data[2],440);
      else {
        assert(Math.abs(data[0]-data[1])<.001);
        assert(data[2]===1920 && data[3]===width && data[4]>=height*.795 && data[5]<data[6]);
      }
    }
    await p.keyboard.press("Escape");
    await p.waitForSelector("#epi",{state:"detached"});
    assert.deepEqual(errors,[]);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
