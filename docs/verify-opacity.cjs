const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
 const context=await browser.newContext();const page=await context.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.SUNNY_UI_TEST_URL||'http://127.0.0.1:5198');
 await page.getByRole('button',{name:'外观',exact:true}).click();
 const slider=page.getByRole('slider',{name:'玻璃不透明度'});
 await slider.waitFor();assert.equal(await slider.inputValue(),'11');
 await page.getByRole('radio',{name:'iOS 玻璃',exact:true}).click();
 await slider.focus();await slider.press('Home');assert.equal(await slider.inputValue(),'0');
 const lens=page.locator('.sunny-glass-opacity-preview [data-sunny-glass]');
 const read=()=>lens.evaluate(el=>({fill:getComputedStyle(el).backgroundColor,opacity:getComputedStyle(el).opacity,tint:getComputedStyle(el).getPropertyValue('--sunny-glass-opacity').trim()}));
 assert.equal((await read()).tint,'0%');assert.equal((await read()).opacity,'1');
 await slider.press('End');assert.equal(await slider.inputValue(),'100');assert.equal((await read()).tint,'100%');
 const opaque=(await read()).fill;await slider.press('ArrowLeft');assert.equal(await slider.inputValue(),'99');
 const second=await context.newPage();await second.goto('http://127.0.0.1:5198');await second.getByRole('button',{name:'外观',exact:true}).click();
 assert.equal(await second.getByRole('slider',{name:'玻璃不透明度'}).inputValue(),'99');
 await page.getByRole('button',{name:'恢复默认 · 11%'}).click();
 await second.waitForFunction(()=>document.documentElement.style.getPropertyValue('--sunny-glass-user-opacity')==='11%');
 await page.reload();await page.getByRole('button',{name:'外观',exact:true}).click();assert.equal(await slider.inputValue(),'11');
 for(const theme of ['浅色','深色']){
 await page.getByRole('button',{name:theme,exact:true}).click();
 for(const name of ['iOS 玻璃','雾面玻璃','极光玻璃']){
 await page.getByRole('radio',{name,exact:true}).click();await slider.focus();await slider.press('End');assert.equal((await read()).tint,'100%');
 await slider.press('Home');assert.equal((await read()).tint,'0%');assert.notEqual((await read()).fill,opaque);
 }
 }
 for(const [raw,expected] of [['oops','11'],['-2','0'],['120','100'],['','11']]){
 await page.evaluate(v=>{const k=Object.keys(localStorage).find(k=>k.endsWith('-glass-opacity'));localStorage.setItem(k,v)},raw);
 await page.reload();await page.getByRole('button',{name:'外观',exact:true}).click();assert.equal(await slider.inputValue(),expected);
 }
 await page.getByRole('button',{name:'恢复默认 · 11%'}).click();
 for(const width of [320,390,700,1440]){
 await page.setViewportSize({width,height:900});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow ${width}`);
 const box=await slider.boundingBox();assert(box.width>0 && box.x>=0 && box.x+box.width<=width);
 }
 await page.emulateMedia({forcedColors:'active'});
 assert.equal(await lens.evaluate(el=>getComputedStyle(el).backdropFilter),'none');
 await page.emulateMedia({forcedColors:'none'});await page.setViewportSize({width:390,height:900});
 await page.locator('.sunny-glass-opacity-control').screenshot({path:'.local-tests/opacity-control.png'});
 assert.deepEqual(errors,[]);console.log('PASS: default, endpoints, keyboard, persistence, cross-tab, invalid inputs, 3 materials × 2 themes, 4 widths, forced colors; no browser errors');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
