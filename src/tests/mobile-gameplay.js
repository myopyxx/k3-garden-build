// Проверки мобильной веб-версии. Геометрия на 3x, игровой сценарий с управляемыми часами.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, webkit, devices } = require('playwright');
const { open } = require('./helper');
const file = path.resolve(__dirname, '../../index.html');
const engine = process.argv.includes('--webkit') ? webkit : chromium;

async function session(mobile, check) {
  const today = new Date().toDateString();
  const state = JSON.stringify({v4:1, v5:1, v9:1, lastDay:today, lastSeen:Date.now(), giftDay:today,
    teamPicked:1, stars:{1:1}, drops:100, pets:68, purr:8, songSeen:1, music:false});
  const { b, p, errs } = await open(file, {engine, mobile:{...mobile, reducedMotion:'reduce'}, state});
  try {
    p.setDefaultTimeout(45000);
    await p.locator('#btnStart').tap({force:true});
    await p.waitForSelector('#splash', {state:'detached'});
    await p.evaluate(() => document.fonts.ready);
    await check(p);
    assert.deepEqual(errs, []);
  } finally { await b.close(); }
}

async function start(p, n) {
  await p.evaluate(n => startLevel(LEVELS[n-1]), n);
  await p.waitForSelector('#garea .go');
}

async function layout(model, standalone) {
  const device = devices[model], viewport = standalone ? device.screen : device.viewport;
  await session({...device, viewport}, async p => {
    // Playwright не рисует Dynamic Island и индикатор «Домой». Подставляем их отступы только в тесте.
    if (standalone) await p.evaluate(() => {
      S.splitWear = 1;
      applyEvent();
      for (const style of document.querySelectorAll('style')) {
        if (style.textContent.includes('env(safe-area-inset-')) style.textContent = style.textContent
          .replaceAll('env(safe-area-inset-top)', '59px').replaceAll('env(safe-area-inset-bottom)', '34px');
      }
    });
    const home = await p.evaluate(() => [...document.querySelectorAll('#v-home .dk, .tab:not([hidden])')]
      .filter(el => el.clientWidth).map(el => [el.textContent, el.scrollWidth-el.clientWidth, el.offsetHeight]));
    assert.ok(home.length === (standalone ? 8 : 7) && home.every(([,overflow,height]) => overflow <= 1 && height >= 44), JSON.stringify(home));
    for (let n=1; n<=11; n++) {
      await start(p, n);
      const data = await p.evaluate(async () => {
        await document.fonts.ready;
        const panel = document.querySelector('#garea .panel'), title = document.querySelector('#gTitle');
        for (const anim of panel.getAnimations({subtree:true})) {
          if (Number.isFinite(anim.effect.getTiming().iterations)) anim.finish();
        }
        const go = panel.querySelector('.go').getBoundingClientRect();
        return {
          full:panel.querySelector('h4').textContent, expected:current.t,
          overflow:Math.max(title.scrollWidth-title.clientWidth, panel.scrollWidth-panel.clientWidth, panel.scrollHeight-panel.clientHeight),
          label:parseFloat(getComputedStyle(panel.querySelector('.ptag')).fontSize),
          target:go.height, bottom:innerHeight-go.bottom, close:document.querySelector('#gClose').getBoundingClientRect().top
        };
      });
      const msg = model+' #'+n+' '+JSON.stringify(data);
      assert.equal(data.full, data.expected, msg);
      assert.ok(data.overflow <= 1 && data.label >= 12 && data.target >= 44, msg);
      assert.ok(data.bottom >= (standalone ? 34 : 0) && data.close >= (standalone ? 59 : 0), msg);
    }
    console.log(model, viewport, '11 карточек и кнопки сада OK');
  });
}

const {installClock} = require('./episode-clock');

async function play({n, mode}) {
  const area = document.querySelector('#garea'), canvas = area.querySelector('canvas');
  const before = S.drops, best = S.stars[n] || 0;
  const touch = (type, x=110, y=420) => canvas.dispatchEvent(new PointerEvent('pointer'+type,
    {clientX:x, clientY:y, pointerType:'touch', pointerId:45, bubbles:true}));
  area.querySelector('.go').click();
  let hold = false, prev = 0, dualFrames = 0;
  for (let t=0; t<=111000 && !document.querySelector('#result.on'); t+=40) {
    if (n === 2) {
      const s = area.__shell;
      if (s.state === 'pick') {
        const cup=s.gobs.find(i=>i.ring===(s.round<mode));
        cup.el.click();cup.el.click();
      } else if (s.state==='review') area.querySelector('.sh-controls button:last-child').click();
      else if (s.state==='early') {
        if(mode===7){
          const empty=s.gobs.find(g=>!g.ring);
          empty.el.click();empty.el.click(); // риск без потери обычной попытки
        }else area.querySelector('.sh-controls button').click();
      }
    }
    if (n === 4) {
      area.querySelector('.overlay .btn.ghost')?.click();
      const s=area.__sort;
      if (s.phase==='choose') area.querySelector(mode===24?'.so-seal:last-child':'.so-decision button').click();
      if (s.phase==='play' && (s.pair<0 || s.right<mode) && t-prev>=680) {
        area.querySelector(s.selected.accept ? '.so-chest.yes' : '.so-chest.no').click();
        prev=t;
      }
    }
    if (n === 7) {
      const s = area.__sun, x = s.START + s.SPEED*s.t;
      if (mode==='guide' && s.crossing.active){
        if(s.crossing.first<0) area.querySelector('.crossing button:last-of-type').click();
        else if(!s.crossing.both) area.querySelector('.crossing button:first-of-type').click();
        prev=0;
        window.tick(40);
        continue;
      }
      const target = mode === 'guide' ? (x<590 || (x>1255 && x<2140) ? 24 : 367) : mode;
      if (t >= 200 && prev !== target) { touch('down',target); touch('up',target); prev=target; }
    }
    if (n === 9) {
      const s = area.__shot, on = s.phase === 'run' && (mode === 'hold' || s.on);
      if (on !== hold) { hold=on; touch(on ? 'down' : 'up'); }
      // Панель Safari меняет высоту поля прямо во время экспозиции с двумя огоньками.
      if (mode === 'timed' && s.shot === 2 && on && ++dualFrames === 12) {
        // Считываем размеры синхронно, без промежуточного кадра CSS-перехода.
        area.style.setProperty('transition', 'none', 'important');
        for (const margin of ['60px', '']) {
          const oldHeight = canvas.height;
          area.style.marginBottom = margin;
          dispatchEvent(new Event('resize'));
          if (canvas.height === oldHeight || !canvas.getContext('2d').getImageData(0,0,1,1).data[3])
            throw Error('Поле не перерисовалось при изменении высоты');
        }
      }
    }
    if (n === 10 && mode !== 'idle') {
      const active = mode === 'chase' || (t>30000 && area.__laser.score[0]<4);
      if (active && t%480 === 0) {
        touch(hold ? 'move' : 'down',196+120*Math.cos(t/900),360+140*Math.sin(t/900));
        hold = true;
      }
      if (!active && hold) { touch('up'); hold = false; }
    }
    window.tick(40);
    if (t && t%12000 === 0) await new Promise(resolve => setTimeout(resolve, 0));
  }
  if (!document.querySelector('#result.on')) throw Error('Нет результата для '+n+' '+mode);
  if (mode === 'timed' && dualFrames < 12) throw Error('Нет проверки третьего снимка');
  const goal = document.querySelector('#rGoal');
  return {stars:document.querySelectorAll('#rStars .on').length, delta:S.drops-before, best,
    saved:JSON.parse(localStorage.getItem('alisa-diaries-v3')).stars[n] || 0,
    shown:Number(document.querySelector('#rDrops').textContent), next:unlocked(n+1), goal:!goal.hidden && !!goal.textContent, event:S.event,
    text:document.querySelector('#rText').textContent, shots:area.__shot?.scores, score:area.__laser?.score};
}

async function gameplay(p) {
  await p.evaluate(installClock);
  await p.evaluate(()=>{ S.dailyRequest={day:dayKey(),kind:'level',level:2,target:1,count:0,done:false,text:'Кольцо'}; });
  await start(p, 10);
  await p.evaluate(() => exitLevel());
  assert.equal(await p.evaluate(() => Boolean(S.event || unlocked(11))), false);
  for (const [n, mode, stars] of [
    [2,0,0], [2,2,0], [2,3,1], [2,5,2], [2,6,3], [2,7,3], [2,0,0],
    [4,0,0], [4,11,0], [4,12,1], [4,17,1], [4,18,2], [4,21,2], [4,22,3], [4,24,3],
    [7,24,0], [7,196,0], [7,367,0], [7,'guide',3],
    [9,'hold',0], [9,'timed',3], [10,'idle',0], [10,'double',0], [10,'chase',3]
  ]) {
    await start(p,n);
    const r = await p.evaluate(play, {n,mode});
    const msg = '#'+n+' '+mode+' '+JSON.stringify(r);
    assert.equal(r.stars, stars, msg);
    assert.equal(r.saved, Math.max(stars,r.best), msg);
    assert.equal(r.next, r.saved>0, msg);
    assert.equal(r.goal, stars<3, msg);
    assert.equal(r.shown, r.delta, msg);
    if (n===2 && stars===1) assert.equal(r.delta, 24, msg);
    if (n===2 && stars===2) assert.equal(r.delta, 12, msg);
    if(n===2){
      assert.equal(await p.evaluate(()=>document.querySelector('#garea').__shell.found),mode,msg);
      assert.ok(await p.locator('#rSeal').isHidden(),msg);
    }
    if(n===4){
      const sorted=await p.evaluate(()=>{
        const s=document.querySelector('#garea').__sort;
        return [s.right,s.skips,s.errs,s.seal];
      });
      assert.deepEqual(sorted,[mode,24-mode,0,mode===24?'heart':mode?'paw':''],msg);
      assert.equal(await p.locator('#rSeal').isVisible(),stars>0,msg);
    }
    if (stars) assert.ok(r.delta>0, msg);
    else assert.equal(r.delta, 0, msg);
    if (n===9) assert.deepEqual(r.shots.map(v=>Math.round(v*100)), stars ? [100,100,100] : [0,0,0], msg);
    if ([7,9,10].includes(n)){
      const expected={7:"sun",9:"cat",10:"loop"}[n];
      assert.equal(await p.locator('#rPrint').isVisible(),stars>0,msg);
      assert.equal(await p.evaluate(id=>!!findPrint(id),expected),stars>0,msg);
      if (n===9 && stars) assert.equal(await p.evaluate(()=>findPrint('film').light.length),24);
    }
    if (mode==='double') assert.ok(r.score[0]>=4, msg);
    if (n===10) assert.equal(r.event || null, stars ? 'quarrel' : null, msg);
    console.log(n, mode, r.stars, r.text);
    await p.evaluate(() => exitLevel());
  }
}

(async () => {
  await layout('iPhone 15 Pro', false);
  await layout('iPhone 16', true);
  if (engine === chromium) await session({...devices['iPhone 15 Pro'],deviceScaleFactor:1}, gameplay);
})().catch(err => { console.error(err); process.exitCode = 1; });
