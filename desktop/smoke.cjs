const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const {_electron} = require('playwright-core');

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'alisa-smoke-'));
  const executablePath = process.env.DESKTOP_EXECUTABLE
    ? path.resolve(process.env.DESKTOP_EXECUTABLE) : require('electron');
  const args = process.env.DESKTOP_EXECUTABLE ? [] : ['.'];
  if (process.platform === 'linux') args.unshift('--no-sandbox');
  args.push('--user-data-dir=' + profile);
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const launch = () => _electron.launch({executablePath, args, env, timeout: 60000});
  let desktop = await launch();
  try {
    let page = await desktop.firstWindow();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.waitForSelector('#btnStart');
    await page.evaluate(() => {
      S.drops = 321; S.lastSeen = Date.now(); S.teamPicked = 1;
      save();
    });
    await page.reload();
    await page.click('#btnStart');
    await desktop.evaluate(({BrowserWindow}) => {
      global.testInputs = [];
      BrowserWindow.getAllWindows()[0].webContents.on('before-input-event', (_e, input) => global.testInputs.push(input));
    });
    await page.keyboard.press('F11');
    await page.waitForTimeout(600);
    console.log('Fullscreen input', await desktop.evaluate(() => global.testInputs));
    assert(await desktop.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].isFullScreen()));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    assert.equal(await desktop.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].isFullScreen()), false);
    for (const [width, height] of [[1920,1080], [2560,1440]]) {
      await desktop.evaluate(({BrowserWindow}, size) => {
        const win = BrowserWindow.getAllWindows()[0];
        win.unmaximize(); win.setContentSize(...size);
      }, [width, height]);
      await page.waitForTimeout(1000);
      const layout = await page.evaluate(() => {
        const app = document.querySelector('.app').getBoundingClientRect();
        const play = document.querySelector('#btnPlay').getBoundingClientRect();
        const cats = [...document.querySelectorAll('#duo .pet')].map(e => e.getBoundingClientRect().toJSON());
        return {width: innerWidth, height: innerHeight, app: app.toJSON(), play: play.toJSON(), cats};
      });
      assert(Math.abs(layout.app.width - layout.width) < 2, 'game fills window');
      assert(layout.play.bottom < layout.height, 'play button visible');
      assert(layout.cats.every(c => c.width > 150 && c.top >= 0), 'cats large and visible');
      console.log(width + '×' + height, JSON.stringify(layout));
      await page.click('#btnWardrobe');
      await page.waitForTimeout(400);
      assert(await page.locator('#sheetDone').isVisible());
      await page.click('#sheetDone');
      await page.waitForTimeout(600);
    }
    await page.evaluate(() => {
      for (let id = 1; id <= 6; id++) S.stars[id] = 1;
      save(); renderAll(); showView('v-map');
    });
    await page.click('#arenaGate');
    await page.waitForSelector('#menu.on');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('alisa-diaries-v3')).drops), 321);
    await page.locator('#arenaBack').click();
    await page.waitForSelector('#v-map.on');
    await page.evaluate(() => startLevel(LEVELS[9]));
    await page.click('.overlay .go');
    await page.waitForTimeout(500);
    assert(await page.locator('#garea canvas').isVisible(), 'laser level opens');
    assert.deepEqual(errors, []);
    await desktop.close();
    desktop = await launch();
    page = await desktop.firstWindow();
    await page.waitForSelector('#btnStart');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('alisa-diaries-v3')).drops), 321);
    console.log('Full HD/QHD, wardrobe, laser, arena return and persistent save passed.');
  } finally { await desktop.close(); fs.rmSync(profile, {recursive: true, force: true}); }
})().catch(error => { console.error(error); process.exitCode = 1; });
