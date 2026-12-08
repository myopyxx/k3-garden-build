const { chromium, devices, expect } = require('playwright/test');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

const url = process.env.ALISA_TEST_URL || pathToFileURL(resolve(__dirname, '../../index.html')).href;
const launch = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};

async function run() {
  const browser = await chromium.launch(launch);
  const errors = [];
  async function open(device, stars) {
    const { defaultBrowserType, ...viewport } = devices[device];
    const context = await browser.newContext(viewport);
    await context.route('https://music.yandex.ru/**', route => route.abort());
    if (stars) await context.addInitScript(value => {
      localStorage.setItem('alisa-diaries-v3', JSON.stringify({ v4: 1, v5: 1, v9: 1, stars: value }));
    }, stars);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.locator('#btnStart').tap();
    await expect(page.locator('#splash')).toHaveCount(0);
    return { context, page };
  }

  try {
    for (const device of ['iPhone 13', 'iPhone SE']) {
      const { context, page } = await open(device);
      const mapTab = page.getByRole('tab', { name: 'Уровни' });
      const homeTab = page.getByRole('tab', { name: 'Котики' });
      const first = page.getByRole('button', { name: 'Уровень 1: Ночная охота' });
      const board = page.locator('#game');
      const intro = board.getByRole('button', { name: 'Поехали' });

      await page.locator('#btnPlay').tap();
      await expect(board.getByRole('heading', { name: 'Ночная охота' })).toBeVisible();
      await expect(intro).toBeFocused();
      await expect(page.locator('#sheet.on')).toHaveCount(0);
      await intro.tap();
      await expect(page.locator('#garea canvas')).toBeVisible();
      await expect(intro).toHaveCount(0);

      await page.getByRole('button', { name: 'Выйти из уровня' }).tap();
      await expect(page.locator('#game.on')).toHaveCount(0);
      await homeTab.tap();
      await mapTab.tap();
      await expect(first).toBeInViewport({ ratio: 1 });
      const boxes = await page.evaluate(() => {
        const r = id => document.querySelector(id).getBoundingClientRect();
        return { first: r('.node[data-n="1"]').bottom, word: r('#wordCard').top, arena: r('#arenaGate').top, tabs: r('#tabs').top };
      });
      expect(boxes.first).toBeLessThan(boxes.word);
      expect(boxes.first).toBeLessThan(boxes.arena);
      expect(boxes.first).toBeLessThan(boxes.tabs);
      await first.tap();
      await expect(page.locator('#sheetTitle')).toHaveText('Эпизод 1');
      await page.locator('#sheetDone').tap();
      await page.locator('#arenaGate').tap();
      await expect(page.locator('#sheetTitle')).toHaveText('Ночная арена');
      await context.close();
      console.log(device + ': start, exit, first episode above extras, arena still opens');
    }

    const { context, page } = await open('iPhone 13', { 1: 1 });
    await page.locator('#btnPlay').tap();
    await expect(page.locator('#v-map.on')).toBeVisible();
    await expect(page.locator('#map .current')).toHaveAttribute('data-n', '2');
    await expect(page.locator('#game.on')).toHaveCount(0);
    await expect(page.locator('#v-map > #mapExtras')).toHaveCount(1);
    await context.close();
    expect(errors).toEqual([]);
    console.log('Returning player: existing path to episode 2 preserved');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
