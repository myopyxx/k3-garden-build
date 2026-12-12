// node src/tests/garden-checkpoint.js OUTPUT [HTML] [mobile|wide]
// Pass the HTML from 71a5d2d with "mobile" to capture the pre-port reference.
const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const [out, only] = [process.argv[2],process.argv[4]];
const file = require.main === module && process.argv[3] || path.resolve(__dirname,"../../index.html");
assert(out, "Supply the screenshot directory");
fs.mkdirSync(out, {recursive:true});
const fonts = new Map();
let css = "";
for (const [family, styles] of Object.entries({
  "great-vibes":["400"], unbounded:["400","600"], "cormorant-garamond":["500-italic","600-italic"]
})) {
  for (const style of styles) {
    const source = require.resolve(`@fontsource/${family}/${style}.css`);
    css += fs.readFileSync(source, "utf8").replace(/url\(\.\/files\/([^)]+)\)/g, (_, name) => {
      fonts.set(name, path.join(path.dirname(source), "files", name));
      return "url(https://fonts.gstatic.com/" + name + ")";
    });
  }
}
async function checkWide(p, width, height) {
  const view = await p.evaluate(() => {
    const rect = s => document.querySelector(s).getBoundingClientRect();
    const ui = [...document.querySelectorAll(
      "#tabs,#btnPlay .ear,.hudcap,.hgroup,#ctitle:not(:empty),#bubble,#duo .nm,#purr,#dailyRequest .request-pill,#dailyRequestDone"
    )].map(e => e.getBoundingClientRect());
    const controls = rect("#homeControls"), duo = rect("#duo"), tabs = rect("#tabs");
    return {
      area:ui.reduce((sum,r) => sum + r.width*r.height, 0),
      width:rect("#app").width, height:rect("#app").height,
      moon:rect("#moon").width,
      clear:duo.bottom < controls.y && controls.bottom < tabs.y && duo.right < rect(".house").x,
      inside:tabs.x >= 0 && tabs.right <= innerWidth && tabs.bottom <= innerHeight && duo.y > 0,
      ridges:[...document.querySelectorAll("#world .ridge")].map(r => [
        r.getAttribute("viewBox"),r.getAttribute("preserveAspectRatio")
      ]),
      row:[...document.querySelectorAll("#tabs button")].filter(b => b.offsetWidth)
        .map(b => Math.round(b.getBoundingClientRect().top))
    };
  });
  assert.equal(view.width,width);
  assert.equal(view.height,height);
  const free = 1 - view.area/(width*height);
  console.log("Free scene",width,height,(free*100).toFixed(1)+"%");
  assert(free >= .85);
  assert(view.clear && view.inside, JSON.stringify(view));
  assert.equal(view.row.length,7);
  assert.equal(new Set(view.row).size,1);
  assert.deepEqual(view.ridges,[200,200,130].map(h => ["-740 0 1920 "+h,"xMidYMax slice"]));
  assert.equal(await p.getByRole("button",{name:"Гардероб",exact:true}).count(),1);
  assert(view.moon >= Math.min(width*.08,height*.14,184));
}

async function exerciseGarden(p){
  p.setDefaultTimeout(8000);
  await p.mouse.move(80,240);
  await p.waitForFunction(() => gardenPan.x > 8);
  await p.mouse.move(1200,240);
  await p.waitForFunction(() => gardenPan.x < -8);
  await p.emulateMedia({reducedMotion:"reduce"});
  await p.waitForFunction(() => gardenPan.x === 0);
  const before = await p.evaluate(() => S.pets);
  await p.click('#duo .pet[data-cat="alisa"] .cat');
  await p.waitForFunction(count => S.pets > count, before);
  const house = await p.locator(".house").boundingBox();
  await p.mouse.click(house.x + house.width/2, house.y + house.height/2);
  await p.waitForSelector("#wins .win.off");
  await p.click("#miniPlayer");
  await p.waitForSelector("#songSheet.on");
  const song = await p.locator("#songSheet").boundingBox();
  assert(song.x >= 0 && song.x + song.width <= 1280, JSON.stringify(song));
  await p.click("#songSheet .shead button");
  await p.click("#btnWardrobe");
  await p.waitForSelector("#sheet.on");
  assert((await p.locator("#duo").boundingBox()).y > 0);
  await p.click("#sheetDone");
  await p.evaluate(() => { S.splitWear=1; applyEvent(); });
  await p.click("#btnWardrobe");
  await p.waitForSelector("#sheet.on #wSeg");
  await p.click("#sheetDone");
  assert.equal(await p.locator("#tabs [aria-current=page]").count(),1);
  await p.click('#tabs [data-v="v-home"]');
  for (const [width,height] of [[390,844],[800,600],[854,480],[960,540],[1024,576],[1440,900],[2560,1440]]) {
    await p.setViewportSize({width,height});
    await p.waitForFunction(() => document.getElementById("app").offsetHeight === innerHeight);
    if (width === 390) {
      await p.waitForSelector("#homeControls #dock");
      assert.equal(await p.locator(".ridge.near").getAttribute("viewBox"),"0 0 440 130");
      assert.equal(await p.getByRole("tab",{name:"Гардероб"}).count(),1);
    } else {
      await p.waitForSelector("#tabs #btnPlay");
      await checkWide(p,width,height);
    }
  }
}

async function openGarden(browser, width, height, day) {
  const mobile = width === 390;
  const p = await browser.newPage({viewport:{width,height}, isMobile:mobile, hasTouch:mobile, timezoneId:"UTC"});
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.route("**/*", route => {
    const u = new URL(route.request().url());
    if (u.hostname === "fonts.googleapis.com") return route.fulfill({contentType:"text/css", body:css});
    if (u.hostname === "fonts.gstatic.com" && fonts.has(u.pathname.slice(1)))
      return route.fulfill({path:fonts.get(u.pathname.slice(1))});
    if (u.href === "http://localhost:8899/") return route.fulfill({path:file,contentType:"text/html"});
    return route.abort();
  });
  const date = new Date("2026-09-22T" + (day ? "12" : "21") + ":30:00Z");
  await p.clock.setFixedTime(date);
  await p.addInitScript(({day,ms}) => {
    if (window !== window.top) return;
    let seed = 193;
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const today = new Date(ms).toDateString();
    sessionStorage.setItem("alisa-enc", String(ms));
    localStorage.setItem("alisa-diaries-v3", JSON.stringify({
      v4:1,v5:1,v9:1,lastDay:today,lastSeen:ms,giftDay:today,teamPicked:1,day,
      stars:{1:3,2:2,3:3,4:2,5:2},drops:128,pets:68,purr:8,songSeen:1,music:false
    }));
  },{day,ms:+date});
  await p.goto("http://localhost:8899/");
  await p.evaluate(() => document.fonts.ready);
  await p.click("#btnStart");
  await p.waitForSelector("#splash",{state:"detached"});
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1550);
  return {p, errors};
}
module.exports = {openGarden};
async function capture(browser, width, height, day) {
  const mobile = width === 390;
  const {p,errors} = await openGarden(browser,width,height,day);
  const boxes = await p.evaluate(() => Object.fromEntries(
    ["#duo","#dock","#tabs",".house","#moon","#purr"].map(s => {
      const r = document.querySelector(s).getBoundingClientRect();
      return [s,[r.x,r.y,r.width,r.height].map(Math.round)];
    })));
  const name = width + "x" + height + (day ? "-day" : "-night");
  console.log(name, JSON.stringify(boxes));
  assert.equal(await p.locator("body.day").count(), Number(day));
  if (mobile) {
    assert.deepEqual(boxes["#moon"],[301,60,62,62]);
    assert.deepEqual(boxes["#purr"],[71,519,248,49]);
    assert.deepEqual(boxes["#dock"],[30,592,330,60]);
    assert.deepEqual(boxes[".house"],[272,666,100,85]);
    assert.deepEqual(boxes["#duo"],[16,280,358,215]);
    assert.deepEqual(boxes["#tabs"],[16,768,358,66]);
  } else await checkWide(p,width,height);
  await p.screenshot({path:path.join(out,name + ".png")});
  if (width === 1280 && !day) await exerciseGarden(p);
  assert.deepEqual(errors, []);
  await p.close();
}
if (require.main === module) (async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    for (const [w,h] of [[390,844],[1280,720],[1920,1080]]) {
      if (only && only !== (w === 390 ? "mobile" : "wide")) continue;
      for (const day of [false,true]) await capture(browser,w,h,day);
    }
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
