const {chromium,launchOptions}=require('./local-browser.cjs');
const assert=require('node:assert/strict');
const path=require('node:path'), fs=require('node:fs');
const out=process.env.SUNNY_UI_TEST_OUT || '.local-tests/v2.3.0';
const base=process.env.SUNNY_UI_TEST_URL || 'http://127.0.0.1:5198/';
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch(launchOptions);
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    const button=name=>page.getByRole('button',{name,exact:true});
    const search=page.getByRole('searchbox');
    const entries=page.locator('.studio-demo-entry');
    async function resize(width,height=850) {
      await page.setViewportSize({width,height});
      await page.locator(width<=960?'.sunny-studio > .sunny-dock-face':'.sunny-studio-top nav').waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const rects=await page.evaluate(()=>({
        width:document.documentElement.scrollWidth,
        top:document.querySelectorAll('.sunny-studio-top nav').length,
        bottom:document.querySelectorAll('.sunny-studio > .sunny-dock-face').length,
        clipped:[...document.querySelectorAll('.sunny-main button, .sunny-collection, .sunny-actions, .sunny-page-heading, .sunny-sections, .sunny-metric b')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className),
      }));
      assert.deepEqual(rects,{width,top:+(width>960),bottom:+(width<=960),clipped:[]},width+' layout '+JSON.stringify(rects));
    }
    await search.waitFor();
    assert.equal(await entries.count(),12);
    for(const w of [1440,1200,1199,1024,961,960,768,620,475,390,360,320]) {
      await resize(w);
      if([1440,960,390,320].includes(w))await page.screenshot({path:path.join(out,'collection-'+w+'.png')});
    }
    await search.fill('海岸');
    assert.equal(await entries.count(),3);
    await button('列表视图').click();
    await resize(1280);
    assert.equal(await search.inputValue(),'海岸');
    assert.equal(await page.locator('.sunny-collection-list article').count(),3);
    await button('收藏潮汐图鉴').click();
    assert.equal(await button('收藏潮汐图鉴').getAttribute('aria-pressed'),'false');
    await search.fill('无匹配');
    await button('查看全部').click();
    assert.equal(await entries.count(),12);
    await button('网格视图').click();
    await button('编辑潮汐图鉴').click();
    await page.getByLabel('项目名称').fill('从宽屏切到窄屏仍要保留编辑草稿');
    await resize(390,645);
    await button('保存').click();
    await page.getByRole('status').waitFor();
    await resize(1440);
    assert.match(await page.getByRole('status').innerText(),/仍要保留编辑草稿/);
    assert.deepEqual(errors,[]);
    console.log('PASS 12 responsive widths, selection, empty state, search, favorite, view and draft continuity');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
