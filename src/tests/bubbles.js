// node src/tests/bubbles.js [--webkit] [--contrast]
const {open} = require("./helper");
const {chromium,webkit} = require("playwright");
const path = require("node:path");
const assert = require("node:assert/strict");
const engine = process.argv.includes("--webkit") ? webkit : chromium;
const sample = "«Ёжик, пойдём?» — «Ой!»";
const root = path.resolve(__dirname,"../..");

async function show(p,type,who,text=sample){
  const shown=await p.evaluate(({type,who,text})=>{
    idle.last=performance.now();
    idle.asked=1;
    setBubble(text,who,null,type);
    return $(".bline").textContent;
  },{type,who,text});
  assert.equal(shown,text,who+" "+type+" in reduced motion");
  await p.evaluate(()=>document.fonts.ready);
}
async function inspect(p){
  return p.evaluate(()=>{
    const b=$("#bubble"), text=$(".bline");
    const style=getComputedStyle(b), r=b.getBoundingClientRect();
    const line=getComputedStyle(text);
    const rect=sel=>$(sel).getBoundingClientRect();
    const cat='#duo [data-cat="'+b.dataset.side+'"]';
    const face=rect(cat+" .head"), m=rect("#moon");
    const tip=r.left+parseFloat(style.getPropertyValue("--tip-x"));
    return {
      type:b.dataset.type, font:line.fontFamily, size:parseFloat(line.fontSize),
      handwritten:line.fontFamily.startsWith("Irch") && line.fontWeight==="400",
      lines:Math.round(text.offsetHeight/parseFloat(style.lineHeight)),
      fits:r.left>=0 && r.right<=innerWidth && text.scrollWidth<=text.clientWidth+1 &&
        r.top>=rect(".hud").bottom && r.bottom<face.top && (innerWidth>=760 || r.width<=innerWidth*.6+.1),
      clear:r.right<=m.left || r.left>=m.right || r.top>=m.bottom || r.bottom<=m.top,
      aimed:b.dataset.side==="lapula" ? tip>face.left && tip<=face.right+18 : tip>=face.left-18 && tip<face.right,
      name:$(cat+" .nm").getClientRects().length,
      dots:[...b.querySelectorAll(".btrail i")].map(el=>el.offsetWidth),
      glass:getComputedStyle($(".bglass")).display!=="none",
      outline:getComputedStyle($(".bglass")).clipPath.startsWith("path("),
      filters:[...b.querySelectorAll("*")].filter(el=>{
        const s=getComputedStyle(el);return (s.backdropFilter||s.webkitBackdropFilter||"none")!=="none";
      }).length,
      animations:b.getAnimations({subtree:true}).length
    };
  });
}

// Measure the background through a glyph mask on white, brighter than the sun or house.
// Keep the whisper's shadow in the background. Sample projected solid ink, not antialiasing.
async function contrast(p){
  // Keep the frame still across the two captures on software WebKit.
  await p.evaluate(()=>{clearTimeout(bubHide);idle.last=performance.now()+60000;});
  const line=p.locator(".bline");
  const color=await line.evaluate(el=>getComputedStyle(el).color.match(/[\d.]+/g).map(Number));
  const white=await p.addStyleTag({content:
    '#bslot::before{content:"";position:absolute;inset:-240px -20px -20px;background:white}'+
    '#bubble .bline{-webkit-text-fill-color:transparent;-webkit-text-stroke-color:transparent}'+
    '#bubble:not([data-type=whisper]) .bline{text-shadow:none}'});
  const clip=await line.boundingBox();
  const bg=await p.screenshot({clip});
  const mask=await p.addStyleTag({content:
    '#bslot::before{background:black!important}#bubble .bglass,#bubble .brim{visibility:hidden}'+
    '#bubble .bline{background:#000;-webkit-text-fill-color:white;-webkit-text-stroke-color:white;text-shadow:none}'});
  const ink=await p.screenshot({clip});
  await mask.evaluate(s=>s.remove());
  await white.evaluate(s=>s.remove());
  return p.evaluate(async ({color,bg,ink})=>{
    async function pixels(data){
      const img=new Image();
      img.src="data:image/png;base64,"+data;
      await img.decode();
      const c=document.createElement("canvas");
      c.width=img.width;c.height=img.height;
      const ctx=c.getContext("2d");
      ctx.drawImage(img,0,0);
      return ctx.getImageData(0,0,c.width,c.height).data;
    }
    function lum(rgb){
      const [r,g,b]=rgb.map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
      return .2126*r+.7152*g+.0722*b;
    }
    const a=await pixels(bg), m=await pixels(ink);
    if(a.length!==m.length) throw Error("Layout changed during measurement");
    const alpha=color[3]??1;
    let min=Infinity;
    for(let i=0;i<m.length;i+=4){
      if(m[i]<128) continue;
      const base=[a[i],a[i+1],a[i+2]];
      const fill=base.map((v,j)=>v+(color[j]-v)*alpha);
      min=Math.min(min,(lum(fill)+.05)/(lum(base)+.05));
    }
    return min;
  },{color,bg:bg.toString("base64"),ink:ink.toString("base64")});
}

(async()=>{
  const today=new Date().toDateString();
  const state=JSON.stringify({pets:65,v4:1,v5:1,v9:1,seenFirstPet:true,stars:{1:3,2:2},
    lastSeen:Date.now(),lastDay:today,giftDay:today,teamPicked:1,songSeen:1,sound:false,music:false});
  const {p,b,errs}=await open(path.join(root,"index.html"),{engine,state,
    mobile:{viewport:{width:393,height:659},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:"reduce"}});
  try {
    await p.locator("#btnStart").tap({force:true});
    await p.waitForSelector("#splash",{state:"detached"});
    await p.waitForTimeout(1400);
    await p.evaluate(()=>{app.classList.remove("asking");sessionStorage.setItem(ENC_KEY,String(Date.now()));});
    const loaded=await p.evaluate(async text=>(await document.fonts.load("400 24px Irch",text)).length,sample);
    assert.ok(loaded>0,"Irch Regular");
    for(const low of [false,true]){
      await p.evaluate(low=>{S.glass=!low;applyGlass();},low);
      for(const [type,who] of [["speech","lapula"],["speech","alisa"],["thought","lapula"],["whisper","alisa"],["exclamation","lapula"]]){
        await show(p,type,who);
        const info=await inspect(p);
        const msg=JSON.stringify(info);
        assert.equal(info.type,type,msg);
        assert.ok(info.size>=19 && info.size<=24 && info.lines<=2 && info.name===0,msg);
        assert.ok(info.handwritten,msg);
        assert.ok(info.fits && info.clear && info.aimed,msg);
        assert.equal(info.glass,type!=="whisper",msg);
        assert.ok(!info.glass || info.outline,msg);
        assert.deepEqual(info.dots,["speech","exclamation"].includes(type)?[0,0,0]:[10,7,4]);
        assert.equal(info.filters,low||!info.glass ? 0 : 1,msg);
        assert.equal(info.animations,0,msg);
        if(process.argv.includes("--contrast")){
          const ratio=await contrast(p);
          console.log(type,who,low?"simple":"glass",ratio.toFixed(2));
          assert.ok(Number.isFinite(ratio) && ratio>=4.5);
        }
      }
    }
    await p.evaluate(()=>sleepCats(false));
    assert.equal(await p.evaluate(()=>currentMood()),"sleepy");
    assert.equal(await p.locator(".bline").textContent(),"z-z-z");
    await p.evaluate(()=>wakeCats("alisa",true));
    await show(p,"thought","both","Вместе");
    assert.ok(await p.evaluate(()=>Math.abs($("#bubble").getBoundingClientRect().left+$("#bubble").offsetWidth/2-innerWidth/2)<1));
    await show(p,"whisper","lapula","раз два три четыре пять");
    assert.equal((await inspect(p)).type,"speech");
    const long="не удалось сохранить снимок. старые снимки на месте";
    await p.evaluate(text=>setBubble(text,"alisa"),long);
    const first=await p.locator(".bline").textContent();
    assert.ok((await inspect(p)).lines<=2 && first.length<long.length);
    await p.waitForFunction(t=>$(".bline").textContent!==t,first);
    assert.equal(first+" "+await p.locator(".bline").textContent(),long);
    console.log("Faces, fonts, reduced motion, pagination OK");

    for(const [width,height] of [[393,852],[768,1024],[800,600],[320,568]]){
      await p.setViewportSize({width,height});
      await show(p,"thought","lapula","А луна из сыра?");
      await p.waitForTimeout(650);
      const info=await inspect(p);
      assert.ok(info.fits && info.clear && info.aimed,width+" "+JSON.stringify(info));
    }
    await p.evaluate(()=>{S.qd={d:dayKey(),id:"pet",n:0,at:0};bubbleAt=0;});
    await p.waitForFunction(()=>app.classList.contains("asking") || askNow());
    assert.equal((await inspect(p)).type,"speech");
    assert.equal(await p.locator(".bline").textContent(),"гладить или чесать за ушком?");
    assert.ok(await p.locator("#bubble .qchip").evaluateAll(buttons=>buttons.length===2 &&
      buttons.every(c=>c.offsetWidth>=44 && c.offsetHeight>=44 && c.scrollWidth<=c.clientWidth)));
    await p.locator("#bubble .qchip").last().tap();
    await p.waitForFunction(()=>S.answers.pet?.v==="b");
    await p.waitForTimeout(900);
    console.log("Resize and daily question OK");

    await p.setViewportSize({width:393,height:852});
    await p.emulateMedia({reducedMotion:"no-preference"});
    await p.waitForFunction(()=>!reduced());
    const pair=await p.evaluate(()=>{
      idle.last=performance.now();
      hideBubble();S.glass=true;applyGlass();
      const line=IDLE.lapula.find(line=>line.reply);
      setBubble(line,"lapula");
      return {type:bubState.type, text:bubState.txt, chars:$("#bubble").querySelectorAll(".w").length,
        delays:[...document.querySelectorAll(".btrail i")].map(i=>getComputedStyle(i).animationDelay)};
    });
    assert.deepEqual(pair,{type:"thought",text:"А луна из сыра?",chars:12,delays:["0s","0.07s","0.14s"]});
    await p.waitForFunction(()=>bubState.txt==="Лапуль, нет.");
    assert.deepEqual(await p.evaluate(()=>[bubState.side,bubState.type,$("#bubble").querySelectorAll(".w").length]),
      ["alisa","speech",2]);
    await p.evaluate(()=>{
      hideBubble();setBubble(IDLE.lapula.find(line=>line.reply),"lapula");
      setBubble("Ой!","lapula");
    });
    await p.waitForTimeout(2600);
    assert.equal(await p.locator(".bline").textContent(),"Ой!");
    await p.evaluate(()=>{
      setBubble(IDLE.lapula.find(line=>line.reply),"lapula");
      cancelBubbleReply();
    });
    await p.waitForTimeout(250);
    assert.equal(await p.locator(".bline").textContent(),"Ой!");
    await p.evaluate(()=>{homeSettings().querySelector('[aria-label="Имена котят"]').click();hideBubble();});
    assert.ok(await p.locator("#duo .nm").first().isVisible());
    const moods=await p.evaluate(()=>[0,1,2,3].map(stars=>{
      showRoundReaction({remark:"Нить не порвалась!"},stars);
      greetAfterRound();
      return [$("#duo").dataset.mood,Music.base,bubState.txt];
    }));
    assert.deepEqual(moods,[["offended",72],["sleepy",68],["bright",80],["loving",88]]
      .map(pair=>[...pair,"Нить не порвалась!"]));
    await p.evaluate(()=>hideBubble());
    await p.waitForFunction(()=>[...document.querySelectorAll("#duo .nm")].every(e=>getComputedStyle(e).opacity==="1"));
    assert.deepEqual(errs,[]);
    console.log("Thought, reply, interruption and name restoration OK");
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
