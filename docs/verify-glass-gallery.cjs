// Exercise the postcard editor on the existing Sunny UI dev or preview server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./local-browser.cjs');

const url = new URL(process.env.SUNNY_UI_TEST_URL || 'http://127.0.0.1:5198/');
url.search = '?glass';
const out = path.resolve(process.env.SUNNY_UI_TEST_OUT || '.local-tests', 'glass-gallery');
const errors = [];
const checked = [];

async function run(browser, fallback) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 950 }, locale: 'zh-CN',
    reducedMotion: fallback ? 'reduce' : 'no-preference',
  });
  page.setDefaultTimeout(fallback ? 5000 : 18000);
  page.on('pageerror', error => errors.push(error.stack));
  const role = (role, name) => page.getByRole(role, { name, exact: true });
  const click = name => role('button', name).click();
  const shot = name => page.screenshot({ path: path.join(out, name + '.png'), fullPage: true });
  const title = page.getByLabel('标题', { exact: true });
  const stage = page.locator('.gallery-stage .gallery-print:visible');
  const caption = text => stage.locator('strong').filter({ hasText: text });
  const date = () => stage.locator('time').getAttribute('datetime');
  const mark = (...names) => { checked.push(...names); console.log(fallback ? 'CSS' : 'WebGL2', names.join(', ')); };
  async function layout(width, name) {
    await page.setViewportSize({ width, height: width > 900 ? 950 : 844 });
    await page.evaluate(() => { window.scrollTo(0, 0); });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await shot(name);
    const bounds = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      spill: [...document.querySelectorAll('.gallery-page section, .gallery-search, .gallery-bar, .gallery-page button')]
        .filter(node => {
          const r = node.getBoundingClientRect();
          return r.width && (r.left < -1 || r.right > innerWidth + 1);
        }).map(node => node.className),
    }));
    assert.deepEqual(bounds, { width, spill: [] }, name + ' ' + JSON.stringify(bounds));
  }
  try {
    if (fallback) await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type === 'webgl2' ? null : get.call(this, type, ...args);
      };
    });
    await page.goto(url.href);
    page.on('framenavigated', frame => {
      if (frame === page.mainFrame()) errors.push('The gallery reloaded during testing');
    });
    await page.locator('.gallery-stage').waitFor({ timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    if (fallback) {
      assert.equal(await page.evaluate(() => document.createElement('canvas').getContext('webgl2')), null);
      await layout(390, 'no-webgl2');
      assert.equal(await page.locator('[data-glass-ready]').count(), 0);
    } else {
      await page.locator('.gallery-search [data-glass-ready]').waitFor({ timeout: 16000 });
      await layout(1440, 'desktop');
      await layout(390, 'mobile');
      await layout(320, 'narrow');
      await page.setViewportSize({ width: 1440, height: 950 });
    }
    assert.match(await page.locator('.gallery-badge').innerText(), /液态玻璃/);
    await page.locator('.gallery-empty').filter({ hasText: '尚未保存' }).waitFor();
    mark('Badge', 'Card');

    const search = role('combobox', '搜索插画');
    await search.fill('无此插画');
    await page.getByText('没有匹配的插画').waitFor();
    await search.fill('海岸');
    await page.locator('[data-glass-item]').filter({ hasText: '潮汐图鉴' }).waitFor();
    await search.press('Enter');
    await caption('潮汐图鉴').waitFor();
    await role('tab', '城市').click();
    await caption('晚霞归途').waitFor();
    mark('Search', 'Tab Bar');

    await click('清空标题');
    assert.equal(await title.inputValue(), '');
    await title.fill('雨后归途');
    await caption('雨后归途').waitFor();
    await role('radio', '居中').click();
    assert.equal(await stage.getAttribute('data-align'), 'center');
    const hue = role('slider', '色相（度）');
    await hue.press('ArrowRight');
    assert.equal(await hue.inputValue(), '1');
    assert.match(await stage.locator('svg').getAttribute('style'), /hue-rotate\(1deg\)/);
    await click('恢复原色');
    await page.waitForFunction(() => document.querySelector('.gallery-editor input[type=range]').value === '0');
    await role('switch', '水平翻转').press('Space');
    await stage.locator('[data-mirror=true]').waitFor();
    await role('checkbox', '印上日期').press('Space');
    await stage.locator('time').waitFor({ state: 'detached' });
    await role('checkbox', '印上日期').press('Space');
    mark('Input', 'Tabs', 'Slider', 'Button Group', 'Switch', 'Checkbox');

    await role('combobox', '标题字体').click();
    await role('option', '楷体').click();
    assert.equal(await stage.getAttribute('data-font'), 'kai');
    await click('更多画面操作');
    await role('menuitem', '恢复原题').click();
    await caption('晚霞归途').waitFor();
    await click('操作提示');
    await role('heading', '切换插画').waitFor();
    await click('知道了');
    await role('heading', '切换插画').waitFor({ state: 'hidden' });
    mark('Select', 'Menu', 'Popover');

    const initialDate = await date();
    await click('快捷日期');
    await role('menuitem', '明天').click();
    const tomorrow = await date();
    assert.notEqual(tomorrow, initialDate);
    await role('spinbutton', '年').press('ArrowUp');
    await page.waitForFunction(prev => document.querySelector('.gallery-stage time').dateTime !== prev, tomorrow);
    await click('按分类搜索');
    await page.getByText(/在空白搜索框停留片刻/).waitFor();
    await click('按分类搜索');
    mark('Dropdown Menu', 'Date Reel', 'Accordion');

    await click('预览');
    await role('heading', '明信片预览').waitFor();
    assert.equal(await page.locator('.gallery-modal strong').innerText(), await title.inputValue());
    await click('继续编辑');
    await page.locator('.gallery-modal').waitFor({ state: 'hidden' });
    await title.fill('留存的晚霞');
    await click('保存快照');
    await page.locator('.gallery-snapshot strong').filter({ hasText: '留存的晚霞' }).waitFor();
    await page.getByText('已保存快照', { exact: true }).first().waitFor();
    await title.fill('新版本');
    await caption('新版本').waitFor();
    await role('slider', '滑动还原快照').press('End');
    await caption('留存的晚霞').waitFor();
    mark('Dialog', 'Action Button', 'Toast', 'Slide to Confirm');

    await page.mouse.move(2, 2);
    await page.locator('[data-slot=toast-title]').first().waitFor({ state: 'hidden', timeout: 14000 });
    await click('切换深色');
    await page.locator('html[data-theme=dark]').waitFor();
    await role('button', '切换浅色').waitFor();
    await page.waitForFunction(() => !document.querySelector('.gallery-top [inert]'));
    await layout(390, fallback ? 'no-webgl2-dark' : 'mobile-dark');
    await caption('留存的晚霞').waitFor();
    await role('tab', '山间').click();
    await caption('山间手记').waitFor();
    await layout(320, fallback ? 'no-webgl2-dark-small' : 'narrow-dark');
    await role('tab', '城市').click();
    await caption('留存的晚霞').waitFor();
    mark('Button', 'Sweep');
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(fallback ? 'No WebGL2' : 'WebGL2', 'last checks', checked.slice(-4), errors);
    await shot('failure').catch(() => {});
    throw error;
  } finally {
    await page.close();
  }
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(launchOptions);
  try {
    await run(browser, true);
    assert.equal(new Set(checked).size, 22);
    checked.length = 0;
    await run(browser, false);
    assert.equal(new Set(checked).size, 22);
    console.log('PASS 22 controls in WebGL2 and CSS fallback, 1440/390/320px, light/dark. Screenshots:', out);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
