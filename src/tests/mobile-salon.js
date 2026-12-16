// node src/tests/mobile-salon.js [--webkit]. Часы двигаем отдельно от касаний.
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium,webkit,devices}=require("playwright");
const {open}=require("./helper");
const {installClock}=require("./episode-clock");
const engine=process.argv.includes("--webkit")?webkit:chromium;
const shots=process.env.SALON_SHOTS;

async function tap(p,selector){
  const el=typeof selector==="string"?p.locator(selector):selector;
  await el.waitFor({state:"visible"});
  const rect=await el.evaluate(b=>{
    const {x,y,width,height}=b.getBoundingClientRect();
    const cx=x+width/2,cy=y+height/2,top=document.elementFromPoint(cx,cy);
    return {cx,cy,width,height,ok:!b.disabled&&b.contains(top),top:top?.outerHTML.slice(0,100)};
  });
  assert.ok(rect.ok && rect.width>=44 && rect.height>=44,el+" "+JSON.stringify(rect));
  await p.touchscreen.tap(rect.cx,rect.cy);
}
async function capture(p,name){
  if(!shots) return;
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  await p.waitForTimeout(engine===webkit?730:330);
  await p.screenshot({path:path.join(shots,name+".png"),scale:"css"});
}
async function settledPanel(p,sel){
  await p.waitForFunction(sel=>{
    const panel=document.querySelector(sel);
    return panel && !panel.getAnimations().some(a=>a.playState==="running") &&
      getComputedStyle(panel).transform==="none";
  },sel);
}
function clock(){
  window.advance=ms=>{for(let i=0;i<ms;i+=40) tick(Math.min(ms-i,40));};
  window.field=()=>document.querySelector("#garea");
  window.ringGame=()=>field().__shell;
  window.mail=()=>field().__sort;
  window.until=fn=>{
    for(let i=0;i<450;i++){
      if(fn()) return;
      tick(40);
    }
    throw Error("Нет перехода "+fn+" "+(ringGame()?.state||mail()?.phase));
  };
}
async function episode(p,n){
  await p.evaluate(n=>startLevel(LEVELS[n-1]),n);
  await p.waitForSelector("#garea .go");
  await settledPanel(p,"#garea .overlay .panel");
  await tap(p,"#garea .go");
  await p.waitForSelector("#garea .go",{state:"detached"});
}
async function cups(p,model){
  await episode(p,2);
  const reach=async state=>{
    await p.evaluate(state=>until(()=>ringGame().state===state),state);
    // Ускоренные часы могут проиграть всю перестановку между двумя кадрами WebKit.
    // Касание проверяем после отрисовки, когда каждый бокал занял своё место.
    if(state==="early" || state==="pick") await p.waitForFunction(()=>{
      const x0=document.querySelector(".sh-board").getBoundingClientRect().left;
      return ringGame().gobs.every(g=>{
        const r=g.el.getBoundingClientRect(),cx=r.x+r.width/2;
        return Math.abs(cx-x0-g.x)<1 && g.el.contains(document.elementFromPoint(cx,r.y+r.height/2));
      });
    },null,{timeout:3500});
  };
  const cup=async ok=>p.locator(".gob").nth(await p.evaluate(ok=>ringGame().gobs.findIndex(g=>g.ring===ok),ok));
  const confirm=".sh-controls button:last-child";
  const alt=".sh-controls button:first-child";
  await capture(p,model+"-start");
  for(let i=0;i<7;i++){
    if(i===4){
      await reach("shuffle");
      await p.evaluate(()=>advance(240));
      const size=p.viewportSize();
      await p.setViewportSize({width:393,height:model==="16"?784:751});
      await p.waitForFunction(h=>innerHeight===h && Math.abs(field().getBoundingClientRect().bottom-h)<1,p.viewportSize().height);
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
      await p.evaluate(()=>advance(80));
      const mirrors=await p.evaluate(()=>{
        const edge=document.querySelector(".sh-rail").getBoundingClientRect().top;
        const ring=document.querySelector(".sh-gleam").getBoundingClientRect();
        return {closed:!document.querySelector(".sh-cloth").hidden,edge,ringY:ring.top,cups:ringGame().gobs.map(g=>{
          const rect=g.ref.getBoundingClientRect(),gl=g.el.getBoundingClientRect();
          return {y:rect.y,dx:gl.x-rect.x,offset:g.ring?rect.x+rect.width/2-ring.x-ring.width/2:0};
        })};
      });
      assert.ok(mirrors.closed && mirrors.ringY>mirrors.edge &&
        mirrors.cups.every(c=>c.y>=mirrors.edge && Math.abs(c.dx)<1 && Math.abs(c.offset)<1),
        "Отражения под столешницей при ресайзе "+JSON.stringify(mirrors));
      await p.evaluate(()=>advance(1050));
      await capture(p,model+"-mirror");
      await p.setViewportSize(size);
      await p.waitForTimeout(350);
    }
    await reach(i===6?"early":"pick");
    assert.equal(await p.evaluate(()=>ringGame().round),i);
    if(i===0){
      const empty=await cup(false);
      await tap(p,empty);await tap(p,empty);
      assert.equal(await p.evaluate(()=>ringGame().state),"pick");
    }
    if(i===1){
      const positions=()=>p.evaluate(()=>ringGame().gobs.map(g=>g.slot));
      const before=await positions();
      await tap(p,await cup(false));await tap(p,confirm);
      await reach("review");
      await tap(p,alt);
      await reach("pick");
      assert.deepEqual(await positions(),before);
      assert.ok(await p.evaluate(()=>ringGame().practice));
      await tap(p,await cup(true));await tap(p,confirm);
      await reach("show");
      assert.equal(await p.evaluate(()=>ringGame().found),1);
      continue;
    }
    if(i===2){
      await tap(p,alt);
      assert.ok(await p.evaluate(()=>ringGame().gobs.find(g=>g.ring).el.classList.contains("ringhint")));
      assert.ok(await p.isDisabled(alt));
      await p.evaluate(()=>advance(1600));
      await tap(p,await cup(false));
    }
    await tap(p,await cup(true));
    assert.equal(await p.locator('.gob[aria-pressed=true]').count(),1);
    if(i===2||i===6)await capture(p,model+(i===2?"-mark":"-early"));
    if(i===0) await tap(p,await cup(true));
    else await tap(p,confirm);
  }
  await p.evaluate(()=>advance(1600));
  await p.waitForSelector("#result.on");
  await settledPanel(p,"#result .panel");
  await p.waitForTimeout(2000);
  assert.deepEqual(await p.evaluate(()=>[S.stars[2],ringGame().found,ringGame().mirrors,S.seals,S.owned.ring]),[3,6,2,["mirror"],1]);
  await capture(p,model+"-ring");
  console.log(model,"6/7, смена выбора, тренировка без очка, блик, 2 отражения, Зеркало OK");
  await tap(p,"#rHome");await p.waitForSelector("#game.on",{state:"detached"});
}
async function swipe(p,card,ok,cancel=false){
  const c=await p.context().newCDPSession(p);
  const rect=await card.boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height*.5;
  const input=(type,dx)=>c.send("Input.dispatchTouchEvent",{type,touchPoints:dx==null?[]:[{x:x+dx,y,id:1}]});
  await input("touchStart",0);await input("touchMove",ok?44:-44);
  await input(cancel?"touchCancel":"touchEnd");
  await c.detach();
}
async function letters(p,model){
  await episode(p,4);
  const settle=()=>p.evaluate(()=>until(()=>mail().phase!=="feedback"));
  const answer=ok=>tap(p,ok?".so-chest.yes":".so-chest.no");
  await answer(true);await settle();
  assert.equal(await p.evaluate(()=>mail().right),0);
  for(let i=0;i<12;i++){
    if(i===10){
      assert.equal(await p.evaluate(()=>mail().phase),"choose");
      await capture(p,model+"-decision");
      await tap(p,".so-decision button:last-child");
    }
    const owner=await p.evaluate(()=>mail().owner);
    const first=owner<0?1:i===7?1-owner:owner;
    const card=p.locator(".so-card").nth(first);
    const ok=await p.evaluate(k=>mail().items[k].accept,first);
    if(i===0 && engine===chromium){
      await swipe(p,card,ok,true);
      assert.equal(await p.evaluate(()=>mail().right),0);
      await swipe(p,card,ok);
    }else{
      await tap(p,card);
      if(i===1 || i===6) await capture(p,model+(i===1?"-letters":"-moon"));
      await answer(ok);
    }
    await settle();
    const state=await p.evaluate(()=>[mail().pair,mail().right,mail().selected.side,mail().owner,mail().passes]);
    assert.deepEqual(state.slice(0,3),[i,2*i+1,1-first]);
    if(i===6 || i===7)assert.deepEqual(state.slice(3),[1-first,1]);
    if(i===6){
      await capture(p,model+"-pass");
      await p.setViewportSize({width:393,height:model==="16"?751:715});
      await p.waitForFunction(({height,gap})=>{
        const bottom=document.querySelector(".so-chest.yes").getBoundingClientRect().bottom;
        return innerHeight===height && bottom<=height-gap && Math.abs(field().getBoundingClientRect().bottom-height)<1;
      },{height:p.viewportSize().height,gap:model==="16"?34:0});
    }
    await answer(await p.evaluate(()=>mail().selected.accept));
    await settle();
    const count=await p.evaluate(()=>mail().right);
    assert.equal(count,2*i+2,"Второе письмо пары "+(i+1));
  }
  await settledPanel(p,"#garea .overlay .panel");
  await tap(p,"#garea .overlay .btn.ghost");
  await p.waitForSelector("#result.on");
  await settledPanel(p,"#result .panel");
  await p.waitForTimeout(1800);
  assert.deepEqual(await p.evaluate(()=>[S.stars[4],mail().right,mail().lit,mail().passes,S.seals]),[3,24,8,3,["mirror","heart"]]);
  await capture(p,model+"-win");
  console.log(model,"24/24, порядок писем, передача и отказ, 8 лунных, Сердце OK");
}
async function checkSave(p){
  const consistent=await p.evaluate(async()=>{
    const pack=await progress.parse(await progress.encode());
    const profile=pack[KEY], day=profile.diary[dayKey()];
    if(day.seals.join("/")!=="mirror/heart") return false;
    for(const bad of [["mirror","mirror"],["glitter"],[1],{}]){
      profile.seals=bad;
      try{await progress.encode(pack);return false;}catch{}
    }
    delete profile.seals;
    // Новый сезон очищает альбом, но не удаляет страницы дневника.
    await progress.parse(await progress.encode(pack));
    day.seals=["bad"];
    try{await progress.encode(pack);return false;}catch{}
    delete day.seals;
    const old=await progress.parse(await progress.encode(pack));
    return old[KEY].stars[4]===3;
  });
  assert.ok(consistent);
}
async function run(model){
  const tall=model==="16",dev=devices[tall?"iPhone 16":"iPhone 15 Pro"];
  const {p,b,errs}=await open(path.resolve(__dirname,"../../index.html"),{engine,mobile:{...dev,viewport:tall?dev.screen:dev.viewport,reducedMotion:tall?"reduce":"no-preference"}});
  try{
    p.setDefaultTimeout(40000);
    if(tall)await p.evaluate(()=>{
      for(const s of document.querySelectorAll("style")) if(s.textContent.includes("env(safe-area-inset-"))
        s.textContent=s.textContent.replaceAll("env(safe-area-inset-top)","59px").replaceAll("env(safe-area-inset-bottom)","34px");
    });
    await p.locator("#btnStart").tap({force:true});
    await p.waitForSelector("#splash",{state:"detached"});
    await p.evaluate(()=>{S.stars[1]=S.stars[3]=2;S.sound=false;S.music=false;save();});
    await p.evaluate(installClock);
    await p.evaluate(clock);
    await cups(p,model);
    await letters(p,model);
    await checkSave(p);
    await p.setViewportSize(tall?dev.screen:dev.viewport);
    await p.reload({waitUntil:"domcontentloaded"});
    await p.evaluate(()=>document.fonts.ready);
    await p.locator("#btnStart").tap({force:true});
    await p.waitForSelector("#splash",{state:"detached"});
    await p.evaluate(()=>showView("v-album"));await p.waitForTimeout(850);
    await tap(p,"#albumSeals button:not(.sealed)");
    assert.match(await p.locator("#albumSeals p").innerText(),/четырёх/);
    await capture(p,model+"-album");
    assert.deepEqual(errs,[]);
    console.log(model,"Печати после перезагрузки, альбом, AD3 OK");
  }finally{await b.close();}
}
(async()=>{for(const m of ["15pro","16"])await run(m);})().catch(err=>{console.error(err);process.exitCode=1;});
