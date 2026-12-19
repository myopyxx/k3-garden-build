// ALISA_TEST_URL can point at the old page for --before, or at the current build.
const assert = require("node:assert/strict");
const path = require("node:path");
const {open} = require("./helper");
const root = path.resolve(__dirname, "../..");
const before = process.argv.includes("--before");
const out = process.env.BUBBLE_SHOTS || path.join(root,"docs/bubbles",before ? "before" : "after");
const sizes = [[390,844],[768,1024],[1280,720],[1920,1080],[2560,1440]];
const examples = [
  ["speech","alisa","Лапуль, нет."],
  ["thought","lapula","А луна из сыра?"],
  ["whisper","alisa","Тише, она спит…"]
];

(async()=>{
  // Use the original comparison date so the moon phase and daily request match.
  const at = new Date("2026-12-18T15:19:00Z");
  const today = at.toDateString();
  const state = JSON.stringify({v4:1,v5:1,v9:1,pets:64,seenFirstPet:true,stars:{1:3,2:2},
    lastSeen:at.getTime(),lastDay:today,giftDay:today,teamPicked:1,seenPh:9,
    songSeen:1,music:false,sound:false,drops:42,owned:{ring:1},purr:7});
  const {p,b,errs} = await open(path.join(root,"index.html"),{state,
    mobile:{viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:"reduce"}});
  try {
    await p.clock.setFixedTime(at);
    // Keep the star field and incidental decorations consistent between builds.
    await p.addInitScript(()=>{
      let seed=659;
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    });
    await p.reload();
    await p.evaluate(()=>document.fonts.ready);
    await p.locator("#btnStart").click({force:true});
    await p.waitForSelector("#splash",{state:"detached"});
    await p.evaluate(()=>{sessionStorage.setItem(ENC_KEY,String(Date.now()));});
    await p.waitForTimeout(1400);
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      await p.waitForTimeout(350);
      for(const day of [false,true]){
        await p.evaluate(day=>{S.day=day;applyLook();},day);
        await p.waitForTimeout(800);
        for(const low of [false,true]){
          await p.evaluate(low=>{S.glass=!low;applyGlass();},low);
          for(const [type,who,text] of examples){
            const name=[width+"x"+height,day?"day":"night",low?"simple":"glass",type].join("-");
            // Reset the existing inactivity fade without interacting with a cat.
            await p.keyboard.press("Shift");
            await p.evaluate(({who,text,type,before})=>{
              idle.last=performance.now();
              app.classList.remove("asking");
              if(before) setBubble(text,who);
              else setBubble(text,who,null,type);
            },{who,text,type,before});
            await p.evaluate(()=>document.fonts.ready);
            await p.waitForTimeout(230);
            const info=await p.evaluate(()=>{
              const el=$("#bubble"), r=el.getBoundingClientRect(), m=$("#moon").getBoundingClientRect();
              const s=getComputedStyle(el), glass=getComputedStyle($(".bglass") || el);
              return {shown:$("#bubbleT").textContent.trim(),type:el.dataset.type,
                plain:app.classList.contains("lowfx"),day:document.body.classList.contains("day"),
                blur:(glass.backdropFilter||glass.webkitBackdropFilter||"none")!=="none",
                visible:s.opacity==="1",clear:r.top>=$(".hud").getBoundingClientRect().bottom &&
                  (r.right<=m.left || r.left>=m.right || r.top>=m.bottom || r.bottom<=m.top),
                inside:r.left>=0 && r.right<=innerWidth && r.width<=innerWidth*(innerWidth<760?.6:1)+1};
            });
            assert.equal(info.shown,text,name);
            assert.equal(info.day,day,name);
            assert.equal(info.plain,low,name);
            if(!before){
              assert.equal(info.blur,!low && type!=="whisper",name);
              assert.ok(info.type===type && info.visible && info.clear && info.inside,name+JSON.stringify(info));
            }
            await p.screenshot({path:path.join(out,name+".jpg"),quality:90,scale:"css"});
          }
        }
      }
      console.log(width,height,"12 frames OK");
    }
    assert.deepEqual(errs,[]);
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
