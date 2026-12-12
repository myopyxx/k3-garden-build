// node src/tests/garden-checkpoint.js OUTPUT [HTML] [mobile|wide]
// Pass the HTML from 71a5d2d with "mobile" to capture the pre-port reference.
const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const [out, file = path.resolve(__dirname, "../../index.html"), only] = process.argv.slice(2);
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
async function capture(browser, width, height, day) {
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
  const boxes = await p.evaluate(() => Object.fromEntries(
    ["#duo","#dock","#tabs",".house","#moon","#purr"].map(s => {
      const r = document.querySelector(s).getBoundingClientRect();
      return [s,[r.x,r.y,r.width,r.height].map(Math.round)];
    })));
  const name = width + "x" + height + (day ? "-day" : "-night");
  console.log(name, JSON.stringify(boxes));
  assert.equal(await p.locator("body.day").count(), Number(day));
  if (mobile) {
    assert.deepEqual(boxes[".house"],[272,666,100,85]);
    assert.deepEqual(boxes["#duo"],[16,280,358,215]);
    assert.deepEqual(boxes["#tabs"],[16,768,358,66]);
  }
  await p.screenshot({path:path.join(out,name + ".png")});
  assert.deepEqual(errors, []);
  await p.close();
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    for (const [w,h] of [[390,844],[1280,720],[1920,1080]]) {
      if (only && only !== (w === 390 ? "mobile" : "wide")) continue;
      for (const day of [false,true]) await capture(browser,w,h,day);
    }
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
