// Local browser checks against the Sunny UI 2.4 demo (default route).
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium, launchOptions } = require('./local-browser.cjs');
const base = process.env.SUNNY_UI_TEST_URL || 'http://127.0.0.1:5198/';
const out = path.resolve(process.env.SUNNY_UI_TEST_OUT || '.local-tests/studio-2.4');
const defaults = ['0','0','17','59','66','100'];
const slides = ['底栏不透明度','磨砂度','高光','阴影','边缘折射','底栏圆角'];
const more = '.sunny-more:popover-open';
const face = '.sunny-dock-face';
const card = '.sunny-metrics.sunny-card-face';
const picker = '.sunny-studio-picker:popover-open';
const checks = [], errors = [];
function check(name, ok, actual) {
  checks.push({ name, ok:!!ok });
  assert(ok, name + (actual === undefined ? '' : ' ' + JSON.stringify(actual)));
}
async function paint(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
}
async function optics(page, selector) {
  return page.locator(selector).evaluate(node => {
    const style = getComputedStyle(node);
    const lens = node.classList.contains('sunny-dock-face') ? getComputedStyle(node, '::before') : style;
    return { filter:lens.backdropFilter, shadow:style.boxShadow, opacity:style.getPropertyValue('--sunny-glass-opacity'),
      radius:style.borderTopLeftRadius, shine:getComputedStyle(node,'::after').opacity, alpha:style.opacity, mode:node.dataset.glassRenderer };
  });
}
(async () => {
  fs.mkdirSync(out,{recursive:true});
  const browser = await chromium.launch(launchOptions);
  try {
    const context = await browser.newContext({ viewport:{width:1440,height:920}, reducedMotion:'reduce' });
    context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    const page = await context.newPage();
    page.setDefaultTimeout(30000); // Allow the first WebGL shader compile in software-rendered Chromium.
    const btn = name => page.getByRole('button',{name,exact:true});
    const slide = name => page.getByRole('slider',{name,exact:true});
    const set = async (name,value) => {
      const slider = slide(name);
      await slider.press("Home");
      for (let i=0;i<Math.floor(value/10);i++) await slider.press("PageUp");
      for (let i=0;i<value%10;i++) await slider.press("ArrowRight");
      await paint(page);
      check(name+' keyboard '+value, await slider.inputValue() === String(value));
    };
    const values = async () => Promise.all(slides.map(name => slide(name).inputValue()));
    const shot = name => page.screenshot({path:path.join(out,name+'.png')});
    const tune = async () => { await btn('主按钮微调').click(); await slide(slides[0]).waitFor(); await paint(page); };
    const dimmed = '.sunny-main [data-under-glass]';
    const checkForeground = async (selector,width) => {
      await page.locator(selector+'[data-glass-renderer="refracted"]').waitFor();
      await page.waitForFunction(css=>document.querySelector(css),dimmed);
      await paint(page);
      const bounds = await page.locator(selector).evaluate(panel=>{
        const popup=panel.getBoundingClientRect();
        const top=document.querySelector('.sunny-studio-top').getBoundingClientRect().bottom;
        const bottom=document.querySelector('.sunny-studio > .sunny-dock-face')?.getBoundingClientRect().top ?? innerHeight;
        const covered=[...document.querySelectorAll('.sunny-main [data-under-glass]')];
        return { top, bottom, y:popup.top, end:popup.bottom, count:covered.length,
          intersect:covered.every(node=>{
            const box=node.getBoundingClientRect();
            return box.left <= popup.right+1 && box.right >= popup.left-1 && box.top <= popup.bottom+1 && box.bottom >= popup.top-1;
          }),
          quiet:covered.some(n=>getComputedStyle(n).webkitTextFillColor.includes('0.19')),
          clear:!panel.querySelector('[data-under-glass]') && getComputedStyle(panel).textShadow==='none' };
      });
      check(width+' '+selector+' avoids navigation', bounds.y>=bounds.top && bounds.end<=bounds.bottom, bounds);
      check(width+' '+selector+' only dims covered content', bounds.count>0 && bounds.intersect && bounds.quiet && bounds.clear, bounds);
    };
    const show = async () => { await btn('外观').click(); await page.locator(picker).waitFor(); };
    const escape = async () => { await page.keyboard.press('Escape'); await page.locator(picker).waitFor({state:'hidden'}); };
    await page.goto(base);
    await btn('外观').waitFor();
    await shot('desktop');
    const badges = await page.locator('.sunny-toolbar-badge').evaluateAll(nodes => nodes.map(n => {
      const s = getComputedStyle(n); return [s.height,s.minWidth,s.borderRadius,s.backgroundColor,s.boxShadow,s.fontSize,s.paddingInline];
    }));
    check('same toolbar badges',badges.length===2 && badges[0].join()===badges[1].join() && badges[0][0]==='16px' && badges[0][4].includes('1.5px'),badges);
    await show();
    check('catalog remains complete',await page.getByRole('radio').count()===42);
    await page.getByRole('radio',{name:'液态玻璃',exact:true}).click();
    await page.locator(card).waitFor();
    await paint(page);
    check('material alias and stable id',await page.locator(picker+' .pop-head small').innerText().then(t=>t.startsWith('液态玻璃 · ')) &&
      await page.evaluate(()=>document.documentElement.dataset.material==='glass' && localStorage.getItem('sunny-ui-studio-material')==='glass'));
    check('floating label has no stroke, glow or shadow',await page.locator(picker).evaluate(node =>
      [node,...node.querySelectorAll('label,output,strong,small,button,b,span')].every(el=>{
        const s = getComputedStyle(el);
        return s.textShadow==='none' && parseFloat(s.webkitTextStrokeWidth)===0 && !s.filter.includes('drop-shadow');
      })));
    await checkForeground(picker,1440);
    await shot('picker');
    check('single card surface', await page.locator(card+' [data-sunny-glass]').count()===0);
    check('independent zero tint', await slide('卡片不透明度').inputValue()==='0');
    async function transparency() {
      const result = await page.locator(picker).evaluate(node => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        const layers = [node, ...node.querySelectorAll('.pop-head,.sunny-studio-scroll,.pop-group,.mat-grid,.col-row,.seg,.sunny-slider,.sunny-range,.sunny-glass-switch,.sunny-glass-caption')];
        const transparent = layers.every(el => {
          const style = getComputedStyle(el);
          ctx.clearRect(0,0,1,1);
          ctx.fillStyle = style.backgroundColor; ctx.fillRect(0,0,1,1);
          return ctx.getImageData(0,0,1,1).data[3]===0 && style.backgroundImage==='none' &&
            (el===node || style.backdropFilter==='none');
        });
        const filter = getComputedStyle(node).backdropFilter;
        const lens = document.getElementById(filter.match(/#([a-z0-9-]+)/)?.[1] || '');
        return { transparent, filter, source:lens?.querySelector('feDisplacementMap')?.getAttribute('in'),
          gaussian:!!lens?.querySelector('feGaussianBlur'), layers:layers.length };
      });
      check('zero picker optical tint and no inner blur', result.transparent && result.layers > 5 &&
        result.source==='SourceGraphic' && !result.gaussian && !/(blur|contrast|brightness|saturate)\(/.test(result.filter), result);
    }
    await transparency();
    check('glass sliders keep the formatted reading', await slide('圆角').getAttribute("aria-valuetext") === '舒展' &&
      await slide('卡片不透明度').getAttribute("aria-valuetext") === '0%');
    await set('卡片不透明度',30);
    await set('圆角',4);
    await tune();
    assert.deepEqual(await values(),defaults);
    await shot('desktop-tuner');
    check('tuning has the same entry and title',await page.getByRole('dialog',{name:'主按钮微调',exact:true}).count()===1);
    for (const target of [card,face,picker]) {
      const shape = await page.locator(target).evaluate(el=>{
        const s=getComputedStyle(el), rim=getComputedStyle(el,'::after');
        return { outer:s.cornerShape, rim:rim.cornerShape, hasCorners:CSS.supports('corner-shape','round'),
          equal:s.borderTopLeftRadius===rim.borderTopLeftRadius, outline:s.outlineStyle, border:s.borderTopWidth,
          mask:rim.maskImage!=='none', inset:s.boxShadow.includes('inset'), rimBorder:rim.borderTopWidth };
      });
      check(target+' one circular rim',(!shape.hasCorners || (shape.outer==='round' && shape.rim==='round')) && shape.equal &&
        shape.outline==='none' && shape.border==='0px' && shape.rimBorder==='0px' && shape.mask && !shape.inset, shape);
    }
    check('one inert desktop example', await page.locator('.sunny-dock-scenery '+face+'[inert]').count()===1);
    for (const target of [card,face,picker]) {
      const lens = await optics(page,target);
      check(target+' zero diffusion with displacement', lens.mode==='refracted' && !lens.filter.includes('blur(') && lens.filter.includes('url(') && lens.alpha==='1' && lens.shine==='0.17', lens);
    }
    check('dock lens stays behind icons and follows the edge', await page.locator(face).evaluate(node=>{
      const frame=getComputedStyle(node), surface=getComputedStyle(node,'::before');
      return frame.backdropFilter==='none' && frame.borderTopLeftRadius===surface.borderTopLeftRadius &&
        surface.backdropFilter.includes('url(') && surface.pointerEvents==='none';
    }));
    const dynamic = page.getByRole('switch',{name:'图标随背景变色'});
    check('desktop ink starts off',await dynamic.getAttribute('aria-checked')==='false' && await page.locator('[data-sunny-ink]').count()===0);
    await dynamic.press('Space');
    await page.waitForFunction(selector=>document.querySelector(selector)?.querySelectorAll('[data-sunny-ink]').length===8, face);
    check('desktop sample and selected label use live ink', await page.locator(face).evaluate(node=>
      [...node.querySelectorAll('button > svg, [aria-current] > span')].every(e=>getComputedStyle(e).backdropFilter.includes('sunny-ink-'))));
    await btn('柔雾').click();
    await paint(page);
    check('preset keeps ink preference',await dynamic.getAttribute('aria-checked')==='true');
    const panel = await optics(page,card), dock = await optics(page,face);
    check('shared frost, shine and shadow',panel.filter.includes('blur(4.62px)') && dock.filter.includes('blur(4.62px)') && panel.shine===dock.shine && panel.shadow===dock.shadow,panel);
    check('independent radius and opacity',panel.opacity==='30%' && dock.opacity==='26%' && panel.radius==='22px' && dock.radius==='25px',[panel,dock]);
    const popup = await optics(page,picker);
    check('picker shares card optics, radius and opacity',popup.radius===panel.radius && popup.opacity===panel.opacity && popup.shine===panel.shine && popup.shadow===panel.shadow && popup.filter.includes('blur(4.62px)'),popup);
    await set('边缘折射',0);
    for(const target of [card,face]) check(target+' zero refraction',!(await optics(page,target)).filter.includes('url('));
    await set('阴影',0);
    check('no shadow at zero',(await optics(page,card)).shadow==='none' && (await optics(page,face)).shadow==='none');
    await btn('恢复默认').click(); await paint(page);
    assert.deepEqual(await values(),defaults);
    check('dock reset disables ink and removes filters',await dynamic.getAttribute('aria-checked')==='false' &&
      await page.locator('[data-sunny-ink], filter[id^="sunny-ink-"]').count()===0);
    check('dock reset respects card',(await optics(page,card)).opacity==='30%');
    await btn('轻盈').click();
    await escape();
    check('Escape restores trigger focus',await btn('外观').evaluate(el=>el===document.activeElement));
    await page.reload(); await show();
    check('card restores on reload',await slide('卡片不透明度').inputValue()==='30' && await slide('圆角').inputValue()==='4', await page.evaluate(()=>({sliders:[...document.querySelectorAll('input[type=range]')].map(e=>e.value),storage:{...localStorage}})));
    await tune();
    assert.deepEqual(await values(),['11','15','34','31','66','100']);
    await btn('清透').click();
    await btn('返回外观').click();
    check('return in same popover', await page.locator(':popover-open').count()===1);
    await btn('深色').click(); await paint(page);
    await btn('恢复 0%').click(); await paint(page);
    check('dark card reset',(await optics(page,card)).opacity==='0%' && await page.locator('html').getAttribute('data-theme')==='dark');
    await tune(); await transparency();
    for (const [width,height] of [[961,720],[960,810],[720,600],[390,844],[320,568]]) {
      await page.setViewportSize({width,height}); await paint(page);
      await page.locator(face).waitFor();
      const pop = await page.locator(picker).boundingBox(), lens = await page.locator(face).boundingBox();
      check(width+' no overflow', await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth) && pop.x>=0 && pop.x+pop.width<=width && pop.y>=0 && pop.y+pop.height<=height,[pop,lens]);
      check(width+' one lens', await page.locator(face).count()===1 && await page.locator('filter[id^=sunny-dock-lens-]').count()===1);
      if(width<=960) check(width+' live dock visible', pop.y+pop.height < lens.y && lens.y+lens.height<=height,[pop,lens]);
      await checkForeground(picker,width);
      if(width===390 || width===320) await shot('tuner-'+width);
    }
    await escape(); await paint(page);
    await page.waitForFunction(css=>!document.querySelector(css),dimmed);
    await show();
    await checkForeground(picker,320);
    await shot('picker-320');
    await page.evaluate(()=>window.scrollBy(0,255));
    await paint(page);
    await checkForeground(picker,'scrolled');
    await escape();
    await page.waitForFunction(css=>!document.querySelector(css),dimmed);
    await page.evaluate(()=>window.scrollTo(0,0));
    await paint(page);
    await shot('mobile');
    const active = page.locator(face+' [aria-current=page]');
    const rest = page.locator(face+' button').nth(1);
    await rest.hover();
    const bg = node=>node.evaluate(n=>[getComputedStyle(n).backgroundColor,getComputedStyle(n).backgroundImage]);
    check('same selected and hover fill, no glow',(await bg(active)).join()===(await bg(rest)).join() && (await bg(active))[1]==='none',[await bg(active),await bg(rest)]);
    await btn('更多').click(); await page.locator(more).waitFor();
    await checkForeground(more,320);
    const menuLens=await optics(page,more);
    const sharedLens=await optics(page,card);
    check('more uses user card opacity and optics',menuLens.opacity==='0%' && menuLens.radius===sharedLens.radius && menuLens.shine===sharedLens.shine && menuLens.shadow===sharedLens.shadow && !menuLens.filter.includes('blur('),menuLens);
    await shot('more-320');
    await page.locator(more).getByRole('button',{name:'待确认',exact:true}).click();
    await page.waitForFunction(css=>!document.querySelector(css),dimmed);
    check('more tracks selection',await btn('更多').getAttribute('aria-current')==='page');
    await btn('新建项目').click(); await page.locator('dialog[open]').waitFor();
    await page.getByRole('textbox',{name:'项目名称',exact:true}).fill('本地示例');
    await btn('保存').click();
    check('editor committed draft',(await page.locator('.sunny-main [role=status]').innerText()).includes('本地示例'));
    await show();
    await page.getByRole('radio',{name:'雾面玻璃',exact:true}).click(); await paint(page);
    check('frosted mode uses its own lens', await page.locator(picker).getAttribute('data-sunny-glass')==='frosted' && await page.locator('filter[id^=sunny-card-lens-]').count()===0);
    await page.getByRole('radio',{name:'液态玻璃',exact:true}).click();
    await page.locator(card).waitFor(); await paint(page); await transparency();
    await page.emulateMedia({forcedColors:'active'}); await paint(page);
    check('high contrast fallback',(await optics(page,face)).filter==='none' && (await optics(page,card)).filter==='none');
    await page.waitForFunction(css=>!document.querySelector(css),dimmed);
    check('picker high contrast fallback',(await optics(page,picker)).filter==='none');
    await page.emulateMedia({forcedColors:'none'}); await paint(page); await escape();
    await show(); await page.getByRole('radio',{name:'清晰默认',exact:true}).click(); await paint(page);
    check('material exit releases all cards', await page.locator('.sunny-card-face,filter[id^=sunny-card-lens-]').count()===0);
    await page.evaluate(()=>{ localStorage.removeItem('sunny-ui-studio-card-opacity'); localStorage.setItem('sunny-ui-studio-glass-opacity','37'); });
    await page.reload(); await show();
    check('legacy opacity carried forward', await slide('卡片不透明度').inputValue()==='37');
    await tune(); await btn('清透').click(); await page.reload(); await show();
    check('legacy opacity retained after dock write',await slide('卡片不透明度').inputValue()==='37');
    const other = await context.newPage(); await other.goto(base);
    await other.getByRole('button',{name:'外观',exact:true}).click();
    await set('卡片不透明度',40);
    await other.waitForFunction(()=>document.documentElement.style.getPropertyValue('--sunny-glass-user-opacity')==='40%');
    check('cross tab sync',await other.getByRole('slider',{name:'卡片不透明度'}).inputValue()==='40');
    check('no runtime errors',!errors.length,errors);
    console.log('PASS',checks.length,'Studio assertions including desktop, mobile, shared optics, storage and keyboard.');
  } finally {
    fs.writeFileSync(path.join(out,'studio.json'), JSON.stringify({checks,errors},null,2));
    await browser.close();
  }
})().catch(error=>{ console.error(error); process.exitCode=1; });
