const {openGarden}=require("./garden-checkpoint");
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const path=require("node:path");
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const {p,errors}=await openGarden(b,1280,720,false);
    p.setDefaultTimeout(5000);
    const key=k=>p.keyboard.press(k);
    await p.emulateMedia({reducedMotion:"reduce"});
    for(const [button,panel] of [["#miniPlayer","#songSheet"],["#btnWardrobe","#sheet"],["#btnSettings","#sheet"],["#btnShop","#sheet"]]){
      await p.click(button);
      await p.waitForSelector(panel+".on");
      assert(await p.evaluate(s=>document.querySelector(s).contains(document.activeElement),panel),"initial focus "+button);
      if(button==="#miniPlayer"){
        await p.hover(".mb-crank");
        await p.mouse.wheel(0,100);
        await p.waitForFunction(()=>+document.querySelector(".mb-crank").getAttribute("aria-valuenow")>80);
      }
      for(const k of ["Shift+Tab","Tab","Tab","Shift+Tab"]){
        await key(k);
        assert(await p.evaluate(s=>document.querySelector(s).contains(document.activeElement),panel));
      }
      await key("Escape");
      assert(await p.evaluate(s=>document.querySelector(s)===document.activeElement,button),button);
    }
    await key("4");
    await p.waitForSelector("#v-album.on");
    await p.click(".desk-book");
    await p.hover(".vdisc");
    await p.mouse.wheel(0,100);
    await p.waitForSelector('.vdisc[aria-valuenow="1"]');
    await key("Shift+Tab"); await key("Tab");
    assert(await p.evaluate(()=>document.querySelector("#sheet").contains(document.activeElement)));
    await key("Escape");
    assert(await p.evaluate(()=>document.activeElement.matches(".desk-book")));
    await p.evaluate(()=>openViewer(CONFIG.photos[0]));
    await key("Tab"); await key("Escape");
    assert.equal(await p.locator("#viewer.on").count(),0);
    await key("1");
    await p.evaluate(()=>startLevel(LEVELS[4]));
    await p.waitForSelector(".go");
    await key("Enter"); await p.waitForFunction(()=>document.querySelector("#garea").__run().running);
    await key("Escape"); await p.waitForSelector("#levelPause.on");
    const time=()=>p.evaluate(()=>document.querySelector("#garea").__run().time);
    const t=await time(); await p.waitForTimeout(500); assert.equal(await time(),t);
    await key("Escape"); await p.waitForTimeout(450); assert(await time()<t);
    assert.deepEqual(errors,[]);
    const a=await b.newPage();
    await a.route("**/*",route=>route.request().url()==="http://localhost:8899/arena/" ? route.fulfill({path:path.resolve(__dirname,"../../arena/index.html"),contentType:"text/html"}) : route.abort());
    a.on("pageerror",e=>errors.push(e.message));
    await a.goto("http://localhost:8899/arena/");
    await a.evaluate(()=>startMatch("gems"));
    await a.waitForTimeout(700);
    await a.keyboard.press("Escape");
    const paused=await a.evaluate(()=>[G.t,frameId,G.paused]);
    assert.deepEqual(paused.slice(1),[0,true]);
    await a.waitForTimeout(500);
    assert.deepEqual(await a.evaluate(()=>[G.t,frameId,G.paused]),paused);
    await a.keyboard.press("Escape"); await a.waitForTimeout(500);
    assert(await a.evaluate(t=>G.t>t && !!frameId,paused[0]));
    assert.deepEqual(errors,[]);
    console.log("PASS focus, shortcuts, level clock and idle arena");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
