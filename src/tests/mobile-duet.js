// Проверки первого входа, выбора маршрута, отмены и повторения следа. Нужна собранная веб-версия.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, webkit, devices } = require('playwright');
const { open } = require('./helper');
const { installClock } = require('./episode-clock');
const engine = process.argv.includes('--webkit') ? webkit : chromium;
const file = path.resolve(__dirname, '../../index.html');
const capture = async (p,name) => {
  if (!process.env.DUET_SHOTS) return;
  if (/^(path|fork|heart|echo)/.test(name)) await p.waitForTimeout(1400);
  await p.screenshot({path:path.join(process.env.DUET_SHOTS,name+'.png'),scale:'css'});
};
async function fresh(model, full, run){
  const device = devices[model], viewport = full ? device.screen : device.viewport;
  const {p,b,errs} = await open(file, {engine, mobile:{...device,viewport,reducedMotion:full?'reduce':'no-preference'}});
  try {
    p.setDefaultTimeout(45000);
    if (full) await p.evaluate(()=>{
      for(const s of document.querySelectorAll('style')) if(s.textContent.includes('env(safe-area-inset-'))
        s.textContent=s.textContent.replaceAll('env(safe-area-inset-top)','59px').replaceAll('env(safe-area-inset-bottom)','34px');
    });
    await p.evaluate(()=>document.fonts.ready);
    await p.waitForSelector('#splash.meeting');
    await p.evaluate(installClock);
    assert.ok(await p.evaluate(()=>{
      const tr=duetTrail();
      tr.sample(.1,0,0,true); tr.sample(.2,1,1,true); tr.sample(.25,0,0,false); tr.sample(.8,0,1,true);
      const ok=Math.abs(tr.at(.15).y-.5)<.001 && !tr.at(.5) && tr.at(.8).stroke!==tr.at(.1).stroke;
      tr.sample(3,1,1,true);
      return ok && !tr.at(.2);
    }));
    const dots=p.locator('.meet-dot');
    const [left,right]=await Promise.all([dots.nth(0).boundingBox(),dots.nth(1).boundingBox()]);
    for (const r of [left,right,await p.locator('#btnStart').boundingBox()]){
      assert.ok(r.width>=44 && r.height>=44 && r.y>(full?59:0) && r.y+r.height<=viewport.height-(full?34:0), JSON.stringify(r));
    }
    await capture(p, 'start-'+viewport.height);
    if (full) {
      // Настоящие раздельные касания. Повтор первого не должен сработать за второе.
      await dots.nth(0).tap({force:true});
      await dots.nth(0).tap({force:true});
      assert.equal(await p.locator('#catchWish').isVisible(),false);
      await dots.nth(1).tap({force:true});
    } else {
      await p.mouse.move(right.x+30,right.y+30);
      await p.mouse.down();
      await p.mouse.move(viewport.width/2,left.y+60,{steps:5});
      await p.mouse.move(left.x+30,left.y+30,{steps:6});
      await p.mouse.up();
    }
    await p.waitForSelector('#catchWish');
    assert.ok(await p.locator('.meet-path').evaluate(x=>x.getTotalLength()>=158));
    assert.ok(await p.locator('#stayWish').isVisible());
    assert.equal(await p.locator('.qpop,.island.on,#sheet.on').count(),0);
    await p.waitForTimeout(600);
    await capture(p,'fish-'+viewport.height);
    await run(p);
    assert.deepEqual(errs,[]);
    console.log(model,viewport,'OK');
  } finally { await b.close(); }
}

async function stay(p) {
  await p.locator('#stayWish').tap({force:true});
  await p.waitForSelector('#splash',{state:'detached'});
  assert.equal(await p.locator('#game.on').count(),0);
  assert.equal(await p.evaluate(()=>homeLive() && !document.getElementById('stage').inert),true);
  assert.equal(await p.evaluate(()=>S.stars[1]||0),0);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForSelector('#btnStart');
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('.meet-pair').count(),0);
  await p.locator('.meet-replay').tap();
  await p.waitForSelector('.meet-pair');
  await p.locator('#btnStart').tap();
  await p.waitForSelector('#splash',{state:'detached'});
  assert.ok(await p.evaluate(()=>S.metDuo && !S.stars[1] && homeLive()));
}

async function hunt(p) {
  await p.locator('#catchWish').tap({force:true});
  await p.waitForSelector('#garea canvas');
  await p.waitForSelector('#splash',{state:'detached'});
  assert.equal(await p.locator('#garea .go').count(),0);
  // Траектория игрока — касание, повтор с выбором другого маршрута.
  const rect = await p.locator('#garea canvas').boundingBox();
  await p.touchscreen.tap(Math.round(rect.x+rect.width*.65),Math.round(rect.y+rect.height*.69));
  const advance = ms => p.evaluate(ms=>{for(let i=0;i<ms;i+=40)window.tick(40);},ms);
  await p.evaluate(()=>{Math.random=()=>.51;});
  await advance(1400);
  await capture(p,'hunt');
  await advance(1480);
  assert.ok(await p.evaluate(()=>document.querySelector('#garea').__hunt.firstCatch));
  for (const route of ['echo','streak']){
    if (route==='streak'){
      await p.locator('#rAgain').tap();
      await p.locator('#garea .go').tap();
    }
    await advance(route==='echo'?7000:9700);
    const button=p.locator('[data-route="'+route+'"]');
    await button.waitFor();
    const buttons=await p.locator('.duet-choice button').evaluateAll(bs=>bs.map(b=>{
      const {x,right,width,height}=b.getBoundingClientRect();
      return {x,right,width,height,fits:b.scrollWidth<=b.clientWidth};
    }));
    assert.ok(buttons.length===2 && buttons[0].right<buttons[1].x &&
      buttons.every(b=>b.height>=44 && b.width>=140 && b.fits),JSON.stringify(buttons));
    await capture(p,'fork-'+route);
    await button.tap();
    assert.equal(await p.locator('.duet-choice').count(),0);
    await advance(6000);
    const atFork=await p.evaluate(()=>{
      const h=document.querySelector('#garea').__hunt;
      return [h.route,h.lap.on];
    });
    assert.deepEqual(atFork,[route,true]);
    await capture(p,'path-'+route);
    const assist=await p.evaluate(()=>{
      const h=document.querySelector('#garea').__hunt, echo=h.route==='echo';
      const before=h.shared;
      const item={x:echo?h.lap.x:h.px,y:h.cy-(echo?50:108),vy:180,v:echo?2:0,e:echo?'🦐':'🪻',age:0};
      h.items.push(item);
      window.tick(40);
      return [h.shared-before,h.helped,h.items.includes(item)];
    });
    assert.deepEqual(assist,route==='echo'?[2,0,false]:[0,1,false]);
    await advance(19400);
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('alisa-diaries-v3')));
    assert.ok(saved.stars[1]>0 && saved.duet.route===route && saved.duet[route]>0,JSON.stringify(saved.duet));
    assert.ok(saved.duet.echo>0);
    await p.waitForSelector('#result.on');
    console.log(route, saved.duet);
  }
  await p.evaluate(()=>exitLevel());
  if (process.env.DUET_SHOTS) await p.waitForTimeout(3500);
  await laser(p);
}

async function laser(p){
  await p.evaluate(()=>startLevel(LEVELS[9]));
  await p.locator('#garea .go').tap();
  const playTo = async seconds => p.evaluate(seconds=>{
    const area=document.querySelector('#garea'), laser=area.__laser, cv=laser.C.cv;
    const r=cv.getBoundingClientRect();
    for(let i=0;i<1100 && laser.t<seconds && !document.querySelector('#result.on');i++){
      const t=laser.t, a=t<30 ? t*2.7 : (t-30)*Math.PI*2/.8;
      const x=r.left+r.width*(.5+.23*Math.cos(a)),y=r.top+r.height*(.52+.16*Math.sin(a))+56;
      cv.dispatchEvent(new PointerEvent(t?'pointermove':'pointerdown',{clientX:x,clientY:y,pointerType:'touch',pointerId:72,bubbles:true}));
      window.tick(40);
    }
    return {t:laser.t,...laser.duet};
  },seconds);
  const first=await playTo(18);
  assert.equal(first.echo,null);
  assert.equal(await p.locator('#garea .ghint').count(),0);
  const second=await playTo(25);
  assert.ok(second.echo && second.passes>=1,JSON.stringify(second));
  await capture(p,'echo');
  await p.setViewportSize({width:393,height:751});
  await p.waitForFunction(()=>document.querySelector('#garea').__laser.C.H>600);
  const next=await playTo(27);
  assert.ok(next.echo && next.echo.x>=0 && next.echo.x<393 && next.echo.y<751);
  const heart=await playTo(31.5);
  assert.ok(heart.heart && heart.directions===3,JSON.stringify(heart));
  await capture(p,'heart');
  await playTo(41);
  await p.waitForSelector('#result.on');
  const result=await p.evaluate(()=>[S.stars[10],S.duet.passes,S.event,S.duet.heart]);
  assert.ok(result[0]===3 && result[1]>=3 && result[2]==='quarrel' && result[3]===true,JSON.stringify(result));
  assert.ok(await p.evaluate(()=>findPrint("heart")?.light.length===24 && !!findPrint("loop")));
  assert.ok(await p.locator('#rPrint').isVisible());
  assert.ok(await p.evaluate(async()=>{
    const records=await progress.parse(await progress.encode());
    const profile=records[KEY];
    if (JSON.stringify(profile.duet)!==JSON.stringify(S.duet) || !profile.metDuo) return false;
    delete profile.duet;
    delete profile.metDuo;
    const legacy=await progress.parse(await progress.encode(records));
    if (legacy[KEY].stars[10]!==3) return false;
    profile.duet={route:"echo",echo:-5};
    try { await progress.encode(records); return false; } catch { return true; }
  }));
  console.log('laser',result);
  await p.evaluate(()=>{exitLevel();startLevel(LEVELS[10]);});
  await p.waitForSelector('#garea .go');
  assert.match(await p.locator('#garea .panel').innerText(),/сердце из двух огоньков/);
}

(async()=>{
  await fresh('iPhone 16',true,stay);
  await fresh('iPhone 15 Pro',false,hunt);
})().catch(err=>{console.error(err);process.exitCode=1;});
