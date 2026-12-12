const {openGarden} = require("./garden-checkpoint");
const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const {p,errors}=await openGarden(b,1280,720,false);
    p.setDefaultTimeout(7000);
    const shot=async n=>p.screenshot({path:process.argv[2]+"/"+n+".png"});
    await p.evaluate(()=>{S.seenPh=10; S.owned.bow=1; S.owned.cape=1; putOn('a','bow',true); applyLook();});
    for(const [w,h] of [[1280,720],[800,600],[1440,900],[1920,1080]]){
      await p.setViewportSize({width:w,height:h});
      await p.waitForFunction(()=>document.querySelector("#app").offsetHeight===innerHeight);
      for(const [button,id] of [["#btnWardrobe","sheet"],["#miniPlayer","songSheet"]]){
        await p.click(button);
        await p.waitForTimeout(900);
        const info=await p.evaluate(id=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const sh=rect("#"+id),duo=rect("#duo");
          return [sh.width,innerWidth-sh.right,sh.top,duo.top,sh.left-duo.right,rect("#stage").width,
            document.getElementById(id).scrollWidth-sh.width];
        },id);
        console.log(id,w,info);
        if(w===1280 || w===800) await shot(id+w);
        assert(info[0]>=380 && info[0]<=420 && Math.abs(info[1]-20)<1 && info[2]===20 && info[3]>0 && info[4]>0 && info[5]===w && info[6]<2);
        await p.click("#"+id+" .shead button:last-child");
      }
      if(w===1440){
        await p.evaluate(()=>{S.stars={1:3,2:2}; hud();});
        await p.click('#tabs [data-v="v-album"]');
        await p.waitForTimeout(1250);
        await shot('album');
        await p.click('#tabs [data-v="v-home"]');
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
