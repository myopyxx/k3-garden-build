// Run on a fresh build. The photo exporter also needs self-contained SVGs outside the document.
const assert = require('node:assert/strict');
const path = require('node:path');
const {open} = require('./helper');

(async () => {
  const {b,p,errs} = await open(path.resolve(__dirname, '../../index.html'));
  try {
    const rigs = await p.evaluate(() => [...document.querySelectorAll('#splashDuo .cat, #duo .cat')].map(cat => {
      const svg = cat.querySelector('.turn > .breathe > svg');
      const art = [...svg.querySelectorAll('*')].filter(el => !el.closest('.acc'));
      const ids = [...svg.querySelectorAll('[id]')].map(el => el.id);
      const urls = art.flatMap(el => [...el.attributes].map(a => a.value.match(/^url\(#(.+)\)$/)?.[1]).filter(Boolean));
      return {
        ids, local: urls.every(id => ids.includes(id)),
        box: svg.getAttribute('viewBox'), key: cat.dataset.k,
        lines: art.filter(el => el.hasAttribute('stroke') || getComputedStyle(el).stroke !== 'none').length,
        blur: svg.querySelectorAll('filter, feGaussianBlur').length,
        eyes: svg.querySelectorAll('.hl-eyes .eye > g > circle:first-child').length,
        teeth: svg.querySelectorAll('.head .hl-muz .plush-fangs').length,
        slots: [...svg.querySelectorAll('.acc')].map(el => el.classList[1].slice(4))
      };
    }));
    assert.deepEqual(rigs.map(r => r.key), ['l','a','l','a']);
    const allIds = rigs.flatMap(r => r.ids);
    assert.equal(new Set(allIds).size, allIds.length);
    for (const r of rigs) {
      assert(r.local);
      assert.equal(r.box,'0 0 200 240');
      assert.equal(r.lines,0);
      assert.equal(r.blur,0);
      assert.equal(r.eyes,2);
      assert.equal(r.teeth,r.key === 'a' ? 1 : 0);
      assert.deepEqual(r.slots,['cape','cape','ring','wreath','tiara','bow','shades','mask','ring']);
    }
    await p.click('#btnStart');
    await p.waitForTimeout(1400);
    await p.evaluate(() => { if (busyAct) endBusy(); });
    const moon = await p.locator('#moon').boundingBox();
    for (let i=0; i<3; i++) await p.mouse.click(moon.x+moon.width/2,moon.y+moon.height/2);
    await p.waitForSelector('.app.blood',{timeout:3000});
    const eyes = who => p.locator('#duo [data-cat="'+who+'"] .eye circle:first-child')
      .evaluateAll(els => els.map(el => getComputedStyle(el).fill));
    assert.deepEqual(await eyes('alisa'),['rgb(227, 32, 60)','rgb(227, 32, 60)']);
    assert((await eyes('lapula')).every(c => c !== 'rgb(227, 32, 60)'));
    for (const x of [-3.6,3.6]){
      await p.evaluate(dx => setGaze(catOf('alisa'),dx,dx/2),x);
      await p.waitForTimeout(430);
      const aligned = await p.evaluate(() => {
        const fangs = catOf('alisa').querySelector('.plush-fangs');
        const smile = fangs.parentNode.querySelector('path');
        const a = new DOMPoint(100,128).matrixTransform(fangs.getScreenCTM());
        const b = new DOMPoint(100,128).matrixTransform(smile.getScreenCTM());
        return fangs !== smile && Math.hypot(a.x-b.x,a.y-b.y) < .1;
      });
      assert(aligned);
    }
    for (const who of ['lapula','alisa']){
      await p.evaluate(w => {
        putOn(w === 'alisa' ? 'a' : 'l','ring',true);
        applyLook();
        busyAct = {kind:'wash',who:w};
        BUSY.wash.start(w);
      },who);
      const cat = p.locator('#duo [data-cat="'+who+'"] .cat');
      assert(await cat.evaluate(el => {
        const opacity = s => getComputedStyle(el.querySelector(s)).opacity;
        const paw = el.querySelector('.wpaw');
        return opacity('.pr') === '0' && opacity('.wpaw') === '1' &&
          getComputedStyle(paw.querySelector('.acc-ring')).display !== 'none' &&
          paw.getAnimations().some(a => a.animationName === 'wash') &&
          el.querySelector('.tongue').getAnimations().some(a => a.animationName === 'lick');
      }));
      await p.evaluate(() => endBusy());
      await p.waitForFunction(w => !catOf(w).matches('.washing,.washend'),who);
      assert(await cat.evaluate(el => getComputedStyle(el.querySelector('.pr')).opacity === '1' &&
        getComputedStyle(el.querySelector('.wpaw')).opacity === '0'));
    }
    await p.evaluate(async () => {
      for (const k of ['l','a']){
        const img = await loadImg(snapCatSVG(k));
        if (img.naturalWidth !== 400 || img.naturalHeight !== 480) throw Error('Bad photo size');
      }
    });
    assert.deepEqual(errs,[]);
    console.log('Plush rig, local SVG IDs, slots, blood moon, fang motion, washing and photo export OK.');
  } finally { await b.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
