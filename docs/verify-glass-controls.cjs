// Use pnpm dev or pnpm preview. Browser selection is optional for local cross-engine smoke checks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { dependency, launchOptions } = require('./local-browser.cjs');
const base = process.env.SUNNY_UI_TEST_URL || 'http://127.0.0.1:5198/';
const out = process.env.SUNNY_UI_TEST_OUT || '.local-tests/controls-2.4';
const engine = process.env.SUNNY_UI_ENGINE || 'chromium';
const driver = (process.env.SUNNY_UI_PLAYWRIGHT ? require(process.env.SUNNY_UI_PLAYWRIGHT) : dependency('playwright'))[engine];

async function exercise(browser, fallback) {
  const page = await browser.newPage({ viewport:{width:390,height:844}, reducedMotion:fallback?'reduce':'no-preference' });
  page.setDefaultTimeout(65000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const role = (role, name) => page.getByRole(role, {name,exact:true});
  const click = name => role('button',name).click();
  const search = role('searchbox','搜索项目');
  const shot = name => page.screenshot({path:path.join(out,engine+'-'+name+(fallback?'-css':'')+'.png')});
  const ready = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const select = async name => { await click('外观'); await role('radio',name).click(); await click('关闭外观'); };
  try {
    if (fallback) await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(kind,...args) {
        return kind === 'webgl2' ? null : get.call(this,kind,...args);
      };
    });
    await page.goto(base);
    await search.waitFor();
    await page.locator('.sunny-search-glass').waitFor();
    assert.equal(await page.locator('html').getAttribute('data-material'),'glass2');
    await select('清晰默认');
    assert.equal(await page.locator('.sunny-main .sui-lg').count(),0);
    await search.fill('海岸');
    await select('液态玻璃 2.0');
    await page.locator('.sunny-search-glass').waitFor();
    assert.equal(await search.inputValue(),'海岸');
    const cards = page.locator('.studio-demo-entry');
    assert.equal(await cards.count(),3);
    await click('清空搜索');
    assert.equal(await cards.count(),12);
    await click('列表视图');
    await page.locator('.sunny-collection-list').waitFor();
    if (!fallback && engine === 'chromium') {
      await page.locator('.sunny-action-primary[data-glass-ready]').waitFor();
      await page.locator('.sunny-search-glass[data-glass-ready]').waitFor();
    }
    await click('网格视图');
    await click('新建项目');
    const title = role('textbox','项目名称');
    await title.fill('秋夜海岸');
    await click('清空项目名称');
    assert.equal(await title.inputValue(),'');
    assert(await role('button','保存').isDisabled());
    await title.fill('秋夜海岸');
    await role('radio','已完成').click();
    await role('checkbox','收藏项目').press('Space');
    const track = page.locator('.sunny-editor [data-slot=slider-track]');
    await track.scrollIntoViewIfNeeded();
    await ready();
    const rect = await track.boundingBox();
    const x = rect.x + rect.width * .35, y = rect.y + rect.height / 2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width * .75,y,{steps:6});
    await page.mouse.up();
    await ready();
    const hue = role('slider','色相');
    assert(Math.abs(Number(await hue.inputValue())-270)<4, 'dragged to 75%');
    await hue.press('Home');
    await hue.press('ArrowRight');
    assert.equal(await hue.getAttribute('aria-valuetext'),'1°');
    await ready();
    assert(await page.locator('.sunny-editor-body').evaluate(el => el.scrollWidth <= el.clientWidth), 'no sideways scroll in editor');
    await shot('editor');
    await click('保存');
    await role('button','编辑秋夜海岸').waitFor();
    assert.equal(await role('button','收藏秋夜海岸').getAttribute('aria-pressed'),'true');
    await click('外观');
    await click('主按钮微调');
    const light = role('slider','高光');
    await light.press('Home');
    assert.equal(await light.inputValue(),'0');
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.sunny-metrics')).getPropertyValue('--sunny-lens-light')==='0');
    await light.press('End');
    await click('返回外观');
    await click('深色');
    await click('关闭外观');
    await page.reload();
    await click('外观'); await click('主按钮微调');
    assert.equal(await light.inputValue(),'100');
    if (fallback) {
      assert.equal(await page.locator('[data-glass-ready]').count(),0);
      await page.locator('.sunny-range canvas').first().waitFor({state:'hidden'});
    }
    await click('恢复默认');
    await ready();
    assert.equal(await light.inputValue(),'17');
    await click('关闭外观');
    for (const width of [320,390,835,960,961,1199,1200,1440]) {
      await page.setViewportSize({width,height:844});
      await ready();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'width '+width);
      const box = await search.boundingBox();
      assert(box.width>70 && box.x>0 && box.x+box.width<=width,'usable search at '+width);
      if ([320,1440].includes(width)) await shot('workspace-'+width);
    }
    await search.fill('海岸');
    await select('纸页档案');
    assert.equal(await search.inputValue(),'海岸');
    assert.equal(await page.locator('.sunny-main .sui-lg').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,browser.version(),fallback?'no WebGL2':'default renderer','filter, editor, drag, keyboard, storage, material switching, 8 widths');
  } finally { await page.close(); }
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const options = engine==='chromium' ? launchOptions : { headless:true, executablePath:process.env.SUNNY_UI_BROWSER };
  const browser = await driver.launch(options);
  try { await exercise(browser,true); await exercise(browser,false); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
