const { chromium, devices, expect } = require('playwright/test');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const url = process.env.ALISA_TEST_URL || pathToFileURL(resolve(__dirname, '../../index.html')).href;
const launch = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};

async function run() {
  const browser = await chromium.launch(launch);
  async function scenario(mode) {
    const { defaultBrowserType, ...mobile } = devices[mode === 'direct' ? 'iPhone 13' : 'iPhone SE'];
    const context = await browser.newContext(mobile);
    const errors = [];
    try {
      await context.route('https://music.yandex.ru/**', route => route.abort());
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      await page.clock.install();
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.locator('#btnStart').tap();
      await expect(page.locator('#splash')).toHaveCount(0);
      await page.locator('#btnPlay').tap();
      const go = page.getByRole('button', { name: 'Поехали' });
      await expect(go).toBeVisible();
      // Предсказуемые предметы: слева падает вербена, по центру — еда.
      await page.evaluate(value => { Math.random = () => value; }, mode === 'loss' ? .03 : .5);
      await go.tap();
      const canvas = page.locator('#garea canvas');
      await go.waitFor({ state: 'detached' });
      const box = await canvas.boundingBox();
      await page.touchscreen.tap(Math.round(box.x + 32), Math.round(box.y + box.height * .85));
      await page.clock.runFor(mode === 'loss' ? 12000 : 35400);
      const panel = page.locator('#result.on');
      const next = page.locator('#rNext');
      const bonus = page.locator('#rBonus');
      const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('alisa-diaries-v3')));
      if (mode === 'loss') {
        await expect(panel.getByRole('heading', { name: 'Почти' })).toBeVisible();
        await expect(panel).toContainText('Чтобы получить первую звезду, доживи до конца раунда.');
        await expect(bonus).toBeHidden();
        expect((await state()).stars[1] || 0).toBe(0);
        await next.tap();
        await expect(go).toBeVisible();
        await expect(page.locator('#gTitle')).toHaveText('Ночная охота');
      } else {
        await expect(panel.getByRole('heading', { name: 'Пройдено' })).toBeVisible();
        await expect(next).toHaveText('Эпизод 2: Кольцо');
        await expect(bonus).toBeVisible();
        await expect(bonus).toBeInViewport({ ratio: 1 });
        await expect(page.getByRole('heading', { name: 'Остаться ещё?' })).toHaveCount(0);
        const saved = await state();
        expect(saved.stars[1]).toBe(1);
        await expect(page.locator('#rStars span.on')).toHaveCount(1);
        await expect(page.locator('#rDrops')).toHaveText(/^[+]([1-9][0-9]*)$/);
        if (mode === 'bonus') {
          await bonus.tap();
          await expect(panel).toHaveCount(0);
          await expect(page.locator('#gStat')).toContainText('10');
          await page.touchscreen.tap(Math.round(box.x + box.width / 2), Math.round(box.y + box.height * .85));
          await page.clock.runFor(11100);
          await expect(panel).toBeVisible();
          await expect(bonus).toBeHidden();
          await expect(panel).toContainText('За дополнительные секунды: +');
          const gained = Number((await panel.innerText()).match(/За дополнительные секунды: \+(\d+)/)?.[1]);
          expect(gained).toBeGreaterThan(0);
          const after = await state();
          expect(after.stars[1]).toBe(saved.stars[1]);
          expect(after.drops - saved.drops).toBe(gained);
        }
        await next.tap();
        await expect(go).toBeVisible();
        await expect(page.locator('#gTitle')).toHaveText('Кольцо');
        await expect(panel).toHaveCount(0);
      }
      expect(errors).toEqual([]);
      console.log(mode + ': OK');
    } finally { await context.close(); }
  }
  try {
    await Promise.all(['loss', 'direct', 'bonus'].map(scenario));
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
