const {chromium,launchOptions}=require('./local-browser.cjs');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
  const browser=await chromium.launch(launchOptions);
  try {
    const page=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width:1440,height:1050}});
    page.setDefaultTimeout(90000); // Allow software WebGL to compile the full workspace after the offline navigation.
    const errors=[], net=[];
    page.on('pageerror', err=>errors.push(err.message));
    page.on('request',req=>{if (/^https?:/.test(req.url()))net.push(req.url());});
    const role=(role,name)=>page.getByRole(role,{name,exact:true});
    const click=name=>role('button',name).click();
    await page.goto(pathToFileURL(process.argv[2] || '.local-tests/controls-2.4/SunnyUI.html').href);
    await page.locator('.gallery-search [data-glass-ready]').waitFor();
    const input=role('combobox','搜索插画');
    await input.fill('海岸');
    await page.locator('[data-glass-item]').filter({hasText:'潮汐图鉴'}).waitFor();
    await input.press('Enter');
    await page.locator('.gallery-stage strong').filter({hasText:'潮汐图鉴'}).waitFor();
    await click('预览');
    await page.locator('.gallery-modal strong').filter({hasText:'潮汐图鉴'}).waitFor();
    await click('继续编辑');
    await role('link','返回 Sunny UI 工作空间').click();
    await click('外观');
    await role('radio','液态玻璃 2.0').click();
    await click('主按钮微调');
    const light=role('slider','高光');
    await light.press('ArrowRight');
    assert.equal(await light.inputValue(),'18');
    await click('关闭外观');
    await page.locator('.sunny-action-primary[data-glass-ready]').waitFor();
    await role('link','液态玻璃控件').click();
    await input.waitFor();
    assert.deepEqual(net,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS offline HTML, WebGL2, search, preview, workspace, highlight, return, zero HTTP requests');
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e);process.exitCode=1; });
