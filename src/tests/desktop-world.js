const {openGarden} = require("./garden-checkpoint");
const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const {p,errors} = await openGarden(b,800,600,false);
    await p.evaluate(() => { weatherNow=()=>"snow"; applyWeather(); });
    await p.waitForFunction(()=>+getComputedStyle(document.querySelector(".wings .snowcap")).opacity>.84);
    for(const [width,height] of [[800,600],[1280,720],[2560,1440]]){
      await p.setViewportSize({width,height});
      await p.waitForFunction(()=>document.querySelector("#app").offsetHeight===innerHeight);
      const data=await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        const covers=s=>rect(s).left<=0 && rect(s).right>=innerWidth;
        const flakes=Array.from(document.querySelectorAll(".wx.snow i"),e=>e.getBoundingClientRect().x/innerWidth);
        const label=document.querySelector("#tabs .tab");
        return {snow:covers(".wings .snowcap"),fog:covers(".fog"),
          flakes:[flakes.filter(x=>x<.3&&x>=0).length,flakes.filter(x=>x>.7&&x<1).length],
          cats:[...document.querySelectorAll("#duo .pet :is(.nm,.cat)")].every(e=>e.getBoundingClientRect().top>rect(".hudcap").bottom),
          font:parseFloat(getComputedStyle(label).fontSize),
          clipped:[...document.querySelectorAll("#tabs button")].some(e=>e.clientWidth && e.scrollWidth>e.clientWidth+1 && e.id!=="btnPlay")};
      });
      console.log(width,data);
      await p.screenshot({path:process.argv[2]+"/winter-"+width+".png"});
      assert(data.snow && data.fog && data.flakes.every(Boolean) && data.cats && !data.clipped);
      if(width===2560) assert(data.font>=15);
      for(const view of ["v-album","v-map","v-awards","v-home"]){
        await p.evaluate(v=>camTo(v),view);
        await p.waitForTimeout(960);
        for(const side of [-1,1]){
          const gaps=await p.evaluate(k=>{
            const stage=document.querySelector("#stage");
            stage.style.setProperty("--dx",62*k);
            stage.style.setProperty("--dy",35*k);
            document.querySelector("#world").style.setProperty("--sc",140);
            return Array.from(document.querySelectorAll(".ridge"),r=>{
              const svg=r.getBoundingClientRect(), shape=r.querySelector("path").getBoundingClientRect();
              const left=r.matches(".near")?r.querySelector(".wings").getBoundingClientRect().left:Math.max(svg.left,shape.left);
              const right=r.matches(".near")?r.querySelector(".wings").getBoundingClientRect().right:Math.min(svg.right,shape.right);
              return Math.max(left,innerWidth-right);
            });
          },side);
          assert(gaps.every(x=>x<=0),JSON.stringify({view,width,side,gaps}));
        }
      }
      await p.evaluate(()=>{PAR.apply();document.querySelector("#world").style.setProperty("--sc",0);});
    }
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
