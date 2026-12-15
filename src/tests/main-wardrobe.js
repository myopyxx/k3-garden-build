// Run after npm run build:web. Exercise both wardrobe modes and the real animation timelines.
const assert = require('node:assert/strict');
const path = require('node:path');
const {open} = require('./helper');

(async () => {
  const today = new Date().toDateString();
  const ids = ['cape','bow','ring','tiara','wreath','shades','mask'];
  const state = JSON.stringify({
    v4:1,v5:1,v9:1,lastDay:today,lastSeen:Date.now(),songSeen:1,salvJoke:1,giftDay:today,
    teamPicked:1,seenFirstPet:true,pets:64,splitWear:true,music:false,sound:false,
    owned:Object.fromEntries(ids.map(id => [id,1]))
  });
  const {b,p,errs} = await open(path.resolve(__dirname,'../../index.html'),{state});
  try {
    await p.click('#btnStart');
    await p.waitForTimeout(1400);
    await p.evaluate(() => {
      if (busyAct) endBusy();
      specialBusy = true;
      S.wearL = {}; S.wearA = {};
      S.setAt = Object.fromEntries(OUTFIT_SETS.map(s => [s.id,Date.now()]));
      applyLook();
    });
    await p.click('#btnWardrobe');
    await p.click('#wSeg [data-w="both"]');
    const cards = '#wItems .wit .icv';
    const items = await p.locator(cards).evaluateAll(icons => icons.map(el => {
      const key = el.dataset.item;
      const symbol = document.getElementById('w-'+key);
      if (symbol.getAttribute('viewBox') !== '0 0 48 48' || el.getAttribute('viewBox') !== wardrobeArt[key].box)
        throw Error('Wrong icon bounds for '+key);
      if (el.getBBox().width <= 0 || !symbol.querySelector('path')) throw Error('Empty icon '+key);
      return key;
    }));
    assert.deepEqual(items.sort(),ids.slice().sort());
    assert.equal(await p.locator('#wItems .oset .icv').count(),8);
    for (const id of ids){
      await p.locator('#wItems .wit:has([data-item="'+id+'"])').click();
      assert.equal(await p.locator('#wStage .cat.wear-'+id).count(),2);
      assert.equal(await p.locator('#duo .cat.wear-'+id).count(),2);
    }
    assert.equal(await p.locator('#duo .wear-mask.wear-shades').count(),0);
    await p.click('#wLooks .look.add');
    assert.deepEqual(await p.locator('#wLooks .mc').evaluateAll(nodes =>
      nodes.map(n => [n.classList.contains('wear-mask'),!!n.querySelector('.plush-fangs')])),
      [[true,false],[true,true]]);
    const problems = await p.evaluate(() => {
      const bad = [], seen = new Set();
      for (const svg of document.querySelectorAll('.cat .breathe > svg, .mc > svg')){
        for (const el of svg.querySelectorAll('[id]')){
          if (seen.has(el.id)) bad.push('duplicate '+el.id);
          seen.add(el.id);
        }
        for (const el of svg.querySelectorAll('.acc [fill]')){
          const url = el.getAttribute('fill').match(/^url\(#(.+)\)$/);
          if (url && !svg.querySelector('#'+url[1])) bad.push('nonlocal '+url[1]);
        }
        const ring = sel => svg.querySelector(sel+' .acc-ring').innerHTML;
        if (ring('.pr') !== ring('.wpaw')) bad.push('different ring');
      }
      for (const el of document.querySelectorAll('.acc, .acc *, symbol[id^="w-"] *')){
        if (el.hasAttribute('stroke') || getComputedStyle(el).stroke !== 'none' || el.matches('filter,feGaussianBlur'))
          bad.push(el.outerHTML.slice(0,100));
      }
      return bad;
    });
    assert.deepEqual(problems,[]);
    await p.evaluate(() => { showView('v-home'); S.splitWear = false; openWardrobe(); });
    await p.waitForSelector('#sheet .wit');
    assert.equal(await p.locator('#sheet .wit .icv').count(),7);
    await p.click('#sheetDone');
    await p.waitForTimeout(700);

    // Check both eye openings against the actual rotated socket, including off-centre gaze.
    for (const id of ['mask','shades']){
      await p.evaluate(id => {
        for (const k of ['l','a']) putOn(k,id,true);
        applyLook();
        setGaze(catOf('lapula'),-3.6,-2.8);
        setGaze(catOf('alisa'),3.6,2.8);
      },id);
      await p.waitForTimeout(1000);
      assert.deepEqual(await p.evaluate(async id => {
        const bad = [];
        for (const cat of document.querySelectorAll('#duo .cat')){
          const piece = cat.querySelector('.acc-'+id);
          const frame = piece.querySelector('[fill-rule="evenodd"]');
          const shape = cat.querySelector('clipPath[id^="socket-"] path');
          if (getComputedStyle(piece).display === 'none') bad.push('hidden '+id);
          for (const eye of cat.querySelectorAll('.eye circle:first-child')){
            const matrix = frame.getScreenCTM().inverse().multiply(eye.getScreenCTM());
            for (let i=0; i<96; i++){
              const pt = shape.getPointAtLength(shape.getTotalLength()*i/96).matrixTransform(matrix);
              if (frame.isPointInFill(pt)) { bad.push([cat.dataset.k,id,pt.x,pt.y]); break; }
            }
          }
          const src = snapCatSVG(cat.dataset.k);
          const svg = new DOMParser().parseFromString(decodeURIComponent(src.split(',')[1]),'image/svg+xml');
          if (!svg.querySelector('.acc-'+id) || svg.querySelector('.wpaw,[stroke]')) bad.push('photo '+id);
          const photo = await loadImg(src);
          if (photo.naturalWidth !== 400) bad.push('unreadable photo');
        }
        return bad;
      },id),[]);
    }

    // Sample the raised ring against teeth and the near eye through a whole wash cycle.
    for (const who of ['lapula','alisa']){
      await p.evaluate(who => {
        lookHome(); busyAct = {kind:'wash',who}; BUSY.wash.start(who);
      },who);
      await p.waitForTimeout(650);
      const hits = await p.evaluate(who => {
        const cat = catOf(who), paw = cat.querySelector('.wpaw');
        const wash = paw.getAnimations().find(a => a.animationName === 'wash');
        const targets = [cat.querySelector('.plush-fangs'),cat.querySelectorAll('.eye circle:first-child')[1]].filter(Boolean);
        const outlines = [...paw.querySelectorAll('.acc-ring path')].map(path => {
          const length = path.getTotalLength();
          return [path,Array.from({length:64},(_,i) => path.getPointAtLength(length*i/64))];
        });
        if (!outlines.length || getComputedStyle(paw).opacity !== '1') throw Error('Missing washing paw');
        const {duration,delay} = wash.effect.getTiming();
        wash.pause();
        const hits = [];
        for (let i=0; i<=100; i++){
          wash.currentTime = delay + duration*i/100;
          for (const face of targets){
            const inverse = face.getScreenCTM().inverse();
            for (const [part,points] of outlines){
              const transform = inverse.multiply(part.getScreenCTM());
              if (points.some(pt => face.isPointInFill(pt.matrixTransform(transform)))) hits.push([i,face.tagName]);
            }
          }
        }
        endBusy();
        return hits;
      },who);
      assert.deepEqual(hits,[]);
      await p.waitForFunction(who => !catOf(who).matches('.washing,.washend'),who);
      await p.waitForTimeout(400);
    }
    await p.evaluate(() => SPECIALS.find(s => s.id === 'si').run());
    await p.waitForSelector('#duo .windcape.on canvas');
    assert.equal(await p.locator('#duo .windcape canvas').count(),2);
    await p.waitForTimeout(1300);
    const frames = () => p.locator('#duo .windcape canvas').evaluateAll(cs => cs.map(c => c.toDataURL()));
    const a = await frames();
    await p.waitForTimeout(320);
    const z = await frames();
    assert(a.every((src,i) => src.length > 1000 && src !== z[i]));
    await p.waitForSelector('.windcape',{state:'detached',timeout:17000});
    assert(await p.evaluate(() => !app.classList.contains('capefx') &&
      [...document.querySelectorAll('#duo .acc-cape')].every(el => getComputedStyle(el).opacity === '1')));
    assert.deepEqual(errs,[]);
    console.log('Wardrobe icons, both cats, saved looks, apertures, export, washing and secret capes OK.');
  } finally { await b.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
