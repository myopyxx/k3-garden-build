// Проверка на собранном сайте с настоящими касаниями. Управляем только игровым временем.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const { chromium,webkit,devices }=require("playwright");
const { open }=require("./helper");
const { installClock }=require("./episode-clock");
const engine=process.argv.includes("--webkit")?webkit:chromium;
const file=path.resolve(__dirname,"../../index.html");
const shots=process.env.PRINT_SHOTS;
async function capture(p,name){
  if (!shots) return;
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  await p.waitForTimeout(350);
  await p.screenshot({path:path.join(shots,name+".png"),scale:"css"});
}
async function tap(p,selector){
  const btn=typeof selector==="string"?p.locator(selector):selector;
  await btn.waitFor({state:"visible"});
  const rect=await btn.evaluate(b=>{
    const {x,y,width,height}=b.getBoundingClientRect();
    const cx=x+width/2,cy=y+height/2;
    const top=document.elementFromPoint(cx,cy);
    return {cx,cy,width,height,reachable:b.contains(top),top:top?.outerHTML.slice(0,100)};
  });
  assert.ok(rect.reachable && rect.width>=44 && rect.height>=44,btn+" "+JSON.stringify(rect));
  if (engine===chromium) await btn.tap();
  else await p.touchscreen.tap(rect.cx,rect.cy);
}
async function cross(p,mode,model){
  await p.evaluate(()=>startLevel(LEVELS[6]));
  await tap(p,"#garea .go");
  await p.waitForSelector("#garea .go",{state:"detached"});
  if(mode==="moon"){
    const wins=await p.evaluate(()=>{
      const s=document.querySelector("#garea").__sun;
      const positions=[...Array.from({length:21},(_,i)=>i/20),.005,.01,.99,.995];
      return positions.filter(k=>{
        let a=Math.PI/2,heat=0;
        const target=s.AMAX-k*(s.AMAX-s.AMIN);
        for(let i=1;i<=925;i++){
          const t=i*.04,x=s.START+s.SPEED*t;
          a+=Math.sign(target-a)*Math.min(Math.abs(target-a),s.OMEGA*.04);
          const storm=x>=1255 && x<1255+8*s.SPEED;
          const covered=storm||s.shadedAt(x,a)||s.cloudCover(t,a);
          heat=Math.max(0,heat+(covered?(storm?-.2:-.1):.42)*.04);
          if(heat>=1)return false;
          if(x>=s.END)return true;
        }
        return false;
      });
    });
    assert.deepEqual(wins,[],"Постоянный угол не должен вести к победе");
  }
  const until=t=>p.evaluate(limit=>{
    const sun=document.querySelector("#garea").__sun;
    for(let i=0;i<1000 && sun.t<limit && sun.alive;i++)window.tick(40);
    return [sun.crossing.count,sun.crossing.active,sun.t];
  },t);
  const move=async x=>{
    const target=await p.evaluate(x=>document.elementFromPoint(x,390).tagName,x);
    assert.equal(target,"CANVAS");
    await p.touchscreen.tap(x,390);
  };
  await move(24);
  await until(9.2);
  await move(367);
  const before=await until(19);
  assert.deepEqual(before.slice(0,2),[2,true],JSON.stringify(before));
  const pads=p.locator(".crossing button");
  if(mode==="moon") await capture(p,model+"-choice");
  if(mode!=="none"){
    const side=mode==="moon"?0:1;
    await tap(p,pads.nth(side));
    assert.equal((await until(20.3))[0],3);
    await until(21);
    assert.equal((await until(21.3))[0],3);
    if(mode!=="one"){
      if(mode==="moon"){
        const {height}=p.viewportSize();
        await p.setViewportSize({width:393,height:height===659?751:784});
        await p.waitForFunction(h=>{
          const field=document.querySelector("#garea");
          return Math.abs(field.__sun.t-21.3)<.05 &&
            Math.abs(field.querySelector("canvas").clientHeight+field.getBoundingClientRect().top+
              parseFloat(getComputedStyle(field).marginBottom)-h)<1;
        },p.viewportSize().height);
      }
      await tap(p,pads.nth(1-side));
      const after=await until(22.7);
      assert.equal(after[0],4);
      if(mode==="moon") await capture(p,model+"-second");
    }
  }
  assert.equal((await until(24.8))[1],false);
  await move(24);
  await until(30.65);
  await move(367);
  await until(38);
  await p.evaluate(()=>window.tick(800));
  await p.waitForSelector("#result.on");
  // Игровые часы не ускоряют CSS. Измеряем кнопки после появления панели.
  await p.locator("#result .panel").evaluate(panel=>Promise.all(
    panel.getAnimations().filter(a=>a.animationName==="popIn").map(a=>a.finished)
  ));
  const actual=await p.evaluate(()=>{
    const s=document.querySelector("#garea").__sun;
    return [s.crossing.count,document.querySelectorAll("#rStars .on").length,latestPrint()?.id,latestPrint()?.light.length,S.stars[7]];
  });
  const stars=mode==="none"?1:mode==="one"?2:3;
  assert.deepEqual(actual,[3+stars,stars,mode==="moon"?"moon":"sun",24,3]);
  await capture(p,model+"-result-"+mode);
  console.log(model,mode,actual);
}

async function checkSaving(p){
  const valid=await p.evaluate(async()=>{
    const full=await progress.parse(await progress.encode());
    const profile=full[KEY];
    if(!profile.keepsakes?.length || profile.keepsakes[0].id!=="moon") return false;
    const clean=JSON.stringify(full);
    let rejected=0;
    for(const bad of [
      q=>q.keepsakes[0].light.push(1),q=>q.keepsakes[0].light[2]=16,
      q=>q.keepsakes[0].id="other",q=>q.keepsakes.push(q.keepsakes[0]),
      q=>q.keepsakes[0].score=7,q=>q.gardenPrint="fake",
      q=>q.diary[dayKey()].prints=["bad"]
    ]){
      const o=JSON.parse(clean);
      bad(o[KEY]);
      try{await progress.encode(o);}catch{rejected++;}
    }
    delete profile.keepsakes;delete profile.gardenPrint;
    for(const e of Object.values(profile.diary))delete e.prints;
    const old=(await progress.parse(await progress.encode(full)))[KEY];
    return rejected===7 && !old.keepsakes && old.stars[7]===3;
  });
  assert.equal(valid,true);
}

async function checkPrint(p,model){
  await tap(p,"#rPrint");
  const ready=()=>p.waitForSelector(".print-share:enabled");
  await ready();
  const morning=p.locator(".print-phase button").first(), evening=p.locator(".print-phase button").last();
  await tap(p,morning);await ready();
  await capture(p,model+"-dawn");
  const pixels=()=>p.evaluate(()=>document.querySelector(".print-paper canvas").getContext("2d").getImageData(120,201,1,1).data.join());
  const dawn=await pixels();
  await tap(p,evening);await ready();
  assert.notEqual(await pixels(),dawn);
  await capture(p,model+"-dusk");
  assert.ok(await p.evaluate(()=>{
    const v=document.querySelector("#viewer"), c=v.querySelector("canvas");
    return getComputedStyle(v).opacity==="1" && v.contains(document.elementFromPoint(innerWidth/2,innerHeight/2)) &&
      v.clientWidth>=v.scrollWidth && v.clientHeight>=v.scrollHeight &&
      c.width===1080 && c.height===1920 && v.contains(document.activeElement) &&
      [...v.querySelectorAll("button")].every(b=>{
        const r=b.getBoundingClientRect();
        return r.width>=44 && r.height>=44 && r.top>=0 && r.bottom<=innerHeight+1;
      });
  }));
  await tap(p,".print-pin");
  await tap(p,p.locator(".print-shelf .locked").first());
  assert.match(await p.locator(".print-hint").innerText(),/солнце/);
  assert.equal(await p.evaluate(()=>S.gardenPrint),"moon");
  // Не открываем реальное системное меню и ничего не отправляем. Вызов только из явного нажатия.
  await p.evaluate(()=>{
    window.sent=[];
    Object.defineProperty(navigator,"canShare",{configurable:true,value:()=>true});
    Object.defineProperty(navigator,"share",{configurable:true,value:async({files})=>{
      const f=files[0];
      window.sent.push([files.length,f.name,f.type,f.size]);
      throw new DOMException("unavailable","NotAllowedError");
    }});
  });
  await tap(p,morning);await ready();
  assert.deepEqual(await p.evaluate(()=>window.sent),[]);
  assert.equal(await p.locator(".print-share").innerText(),"Поделиться");
  await tap(p,".print-share");
  await p.waitForFunction(()=>window.sent.length===1);
  const sent=await p.evaluate(()=>window.sent[0]);
  assert.deepEqual(sent.slice(0,3),[1,"alisa-moon-dawn.jpg","image/jpeg"]);
  assert.ok(sent[3]>16000);
  assert.equal(await p.locator(".print-share").innerText(),"Сохранить");
  if(engine===chromium){
    const [download]=await Promise.all([p.waitForEvent("download"),tap(p,".print-share")]);
    const data=fs.readFileSync(await download.path());
    assert.equal(data.length,sent[3]);
    assert.equal(data.readUInt16BE(0),0xffd8);
    assert.ok(!data.includes("alisa-diaries") && !data.includes("AD3:"));
    if(shots)fs.writeFileSync(path.join(shots,"postcard.jpg"),data);
  }
  await tap(p,".print-close");
  assert.ok(await p.evaluate(()=>!document.querySelector("#game").inert && document.activeElement.id==="rPrint"));
  await checkSaving(p);
  await tap(p,"#rHome");
  await p.waitForSelector("#game.on",{state:"detached"});
  await p.setViewportSize({width:393,height:model==="15pro"?659:852});
}

async function run(model){
  const tall=model==="16", dev=devices[tall?"iPhone 16":"iPhone 15 Pro"];
  const {p,b,errs}=await open(file,{engine,mobile:{...dev,viewport:tall?dev.screen:dev.viewport,reducedMotion:"reduce"}});
  try {
    p.setDefaultTimeout(50000);
    if(tall)await p.evaluate(()=>{
      for(const s of document.querySelectorAll("style")) if(s.textContent.includes("env(safe-area-inset-"))
        s.textContent=s.textContent.replaceAll("env(safe-area-inset-top)","59px").replaceAll("env(safe-area-inset-bottom)","34px");
    });
    await tap(p,"#btnStart");
    await p.waitForSelector("#splash",{state:"detached"});
    await p.evaluate(()=>{
      S.stars[6]=1;S.music=false;S.sound=false;
      S.dailyRequest={day:dayKey(),kind:"level",level:1,target:1,count:0,done:false,text:"Охота"};
      save();
    });
    assert.ok(await p.locator("#skyPrint").isHidden());
    await p.evaluate(installClock);
    await cross(p,"moon",model);
    await checkPrint(p,model);
    if(engine===chromium){
      for(const mode of (tall?["sun"]:["none","one"])){
        await cross(p,mode,model);
        await tap(p,"#rHome");
        await p.waitForSelector("#game.on",{state:"detached"});
      }
    }
    await p.reload({waitUntil:"domcontentloaded"});
    await p.evaluate(()=>document.fonts.ready);
    await tap(p,"#btnStart");
    await p.waitForSelector("#splash",{state:"detached"});
    await p.waitForSelector("#skyPrint");
    assert.equal(await p.locator("#skyPrint").getAttribute("data-id"),"moon");
    assert.equal(await p.locator("#skyPrint circle").count(),24);
    await capture(p,model+"-garden");
    await tap(p,"#skyPrint");
    await p.waitForSelector(".print-share:enabled");
    await tap(p,".print-close");
    await p.evaluate(()=>showView("v-album"));
    await tap(p,"#albumPrints button");
    await p.waitForSelector(".print-share:enabled");
    await tap(p,".print-close");
    await tap(p,".desk-book");
    await p.waitForSelector("#sheet.on");
    const link=p.locator(".diary-content .print-link");
    await tap(p,link);
    await p.waitForSelector(".print-share:enabled");
    await tap(p,".print-close");
    assert.equal(await p.locator("#sheet.on").count(),1);
    assert.equal(await p.locator(".diary-print").count(),engine===chromium?2:1);
    assert.deepEqual(errs,[]);
    console.log(model,"gallery, diary, sharing, AD3 OK");
  } finally {await b.close();}
}
(async()=>{for(const m of ["15pro","16"])await run(m);})().catch(err=>{console.error(err);process.exitCode=1;});
