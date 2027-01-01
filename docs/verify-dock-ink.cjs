// Local compositor test for the Studio demo. All test images are generated in memory.
const assert = require('node:assert/strict');
const {chromium,launchOptions,dependency} = require('./local-browser.cjs');
const {PNG} = dependency('pngjs');
const base = process.env.SUNNY_UI_TEST_URL || 'http://127.0.0.1:5198/';
const face = '.sunny-studio > .sunny-dock-face';
const median = values => values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
const luminance = rgb => rgb.map(v => v/255).map(v => v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4)
  .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
async function paint(page) {
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}

// Subtract a frame with the symbols hidden. Check the core of each stroke against the
// same point on the actual glass, including the active button fill and lens distortion.
async function checkPixels(page, expected) {
  const dock = page.locator(face);
  const boxes = await dock.evaluate(node=>{
    const surface = node.getBoundingClientRect();
    return [...node.querySelectorAll(':scope > button')].flatMap((button,index)=>
      [...button.querySelectorAll(':scope > :is(svg,span)')].filter(e=>e.getClientRects().length).map(e=>{
        const {x,y,width,height} = e.getBoundingClientRect();
        return {index,active:button.hasAttribute("aria-current"),x:x-surface.x,y:y-surface.y,width,height,part:e.localName};
      }));
  });
  assert.equal(boxes.length,5);
  const foreground = PNG.sync.read(await dock.screenshot());
  const backdrop = PNG.sync.read(await dock.screenshot({style:face+' > button > :is(svg,span) { visibility:hidden !important }'}));
  const scale = foreground.width/(await dock.boundingBox()).width;
  return boxes.map(box=>{
    const changed = [];
    for(let y=Math.ceil(box.y*scale); y<(box.y+box.height)*scale; y++) {
      for(let x=Math.ceil(box.x*scale); x<(box.x+box.width)*scale; x++) {
        const i = (y*foreground.width+x)*4;
        const a = [...foreground.data.subarray(i,i+3)], b = [...backdrop.data.subarray(i,i+3)];
        const delta = Math.max(...a.map((v,k)=>Math.abs(v-b[k])));
        if(delta>35) changed.push({delta,a,b});
      }
    }
    const name = expected+' '+box.index+' '+box.part;
    assert(changed.length>35,name+' invisible');
    const core = changed.sort((a,b)=>b.delta-a.delta).slice(0,Math.max(8,Math.floor(changed.length*.12)));
    const rgb = [0,1,2].map(i=>median(core.map(p=>p.a[i])));
    const ratio = median(core.map(p=>{
      const a=luminance(p.a), b=luminance(p.b);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    }));
    const dark = expected[box.index]==='B';
    if (box.active) {
      assert(dark ? Math.max(...rgb)<115 : Math.min(...rgb)>175,name+' '+rgb);
      assert(rgb[2]-rgb[0]>12,name+' missing blue accent '+rgb);
    } else assert(dark ? Math.max(...rgb)<15 : Math.min(...rgb)>240,name+' '+rgb);
    assert(ratio>=4.5,name+' contrast '+ratio);
    return +ratio.toFixed(2);
  });
}

async function verify(browser, width, theme) {
  const page = await browser.newPage({viewport:{width,height:840},deviceScaleFactor:2,reducedMotion:'reduce'});
  page.setDefaultTimeout(30000);
  await page.addInitScript(t=>{
    localStorage.setItem('sunny-ui-studio-theme',t);
    localStorage.setItem('sunny-ui-studio-material','clear');
  }, theme);
  await page.goto(base);
  const dock = page.locator(face);
  await dock.waitFor();
  const ink = page.getByRole('switch',{name:'图标随背景变色'});
  const count = () => dock.locator('[data-sunny-ink]').count();
  assert.equal(await count(),0);
  await page.getByRole('button',{name:'外观',exact:true}).click();
  await page.getByRole('button',{name:'主按钮微调'}).click();
  assert.equal(await ink.getAttribute('aria-checked'),'false');
  await ink.press('Space');
  assert.equal(await ink.getAttribute('aria-checked'),'true');
  await page.keyboard.press('Escape');
  await page.reload();
  await dock.waitFor();
  if(theme==='dark') {
    await dock.getByRole('button',{name:'更多'}).click();
    await page.locator('.sunny-more:popover-open').getByRole('button',{name:'待确认'}).click();
  }
  await page.waitForFunction(selector=>document.querySelector(selector)?.querySelectorAll('[data-sunny-ink]').length===8,face);
  await page.mouse.move(1,1);
  await page.evaluate(selector=>{
    const dock = document.querySelector(selector);
    const slots = [...dock.children].map(b=>b.getBoundingClientRect());
    const main = document.querySelector('.sunny-main');
    const fixture = document.createElement('div');
    fixture.style.cssText='height:2200px;position:relative';
    main.replaceChildren(fixture);
    const start = fixture.getBoundingClientRect().left;
    for(const [i,key] of ['BBBB','WWWW','BWBW','WBWB'].entries()) {
      const row = document.createElement('div');
      row.id = key;
      row.style.cssText='position:absolute;height:160px;top:'+(innerHeight+i*180)+'px';
      fixture.append(row);
      slots.forEach(({x,width},k)=>{
        const cell = document.createElement('div');
        cell.style.cssText='position:absolute;height:160px;left:'+(x-start)+'px;width:'+width+'px;background:'+(key[k]==='B'?'#f2f7fc':'#0d1626');
        row.append(cell);
      });
    }
  },face);
  const samples=[];
  for(const key of ['BBBB','WWWW','BWBW','WBWB','BBBB']) {
    await page.evaluate(key=>window.scrollBy(0,document.getElementById(key).getBoundingClientRect().top-innerHeight+120),key);
    await paint(page);
    samples.push(...await checkPixels(page,key));
  }
  // Image decode changes the local substrate with no additional scroll, navigation or theme switch.
  await page.evaluate(async ()=>{
    const img = new Image();
    img.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%';
    const tile = document.querySelector('#BBBB').firstElementChild;
    tile.append(img);
    img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect width="1" height="1" fill="#0d1626"/></svg>');
    await img.decode();
  });
  await paint(page);
  samples.push(...await checkPixels(page,'WBBB'));
  assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
  // A vertical edge crosses each icon. Inspect the entire filtered rectangle
  // before clipping to the SVG, so a single split stroke cannot hide in a median.
  for (const reverse of [false,true]) {
    await dock.evaluate((node,reverse)=>{
      for(const [i,btn] of [...node.children].entries()) {
        const r=btn.querySelector('svg').getBoundingClientRect();
        const tile=document.createElement('div');
        const a=(i%2===0)!==reverse?'#dedede':'#343434', b=a==='#dedede'?'#343434':'#dedede';
        tile.style.cssText='position:fixed;z-index:43;top:'+(r.top-9)+'px;left:'+(r.left-9)+'px;width:40px;height:40px;pointer-events:none;background:linear-gradient(90deg,'+a+' 23px,'+b+' 23px)';
        node.before(tile);
      }
    },reverse);
    await paint(page);
    const icons = dock.locator('button > svg');
    for (let i=0;i<4;i++) {
      const sample=PNG.sync.read(await icons.nth(i).screenshot({style:face+' svg[data-sunny-ink]{mask:none!important}'}));
      const values=new Set();
      for(let y=3;y<sample.height-3;y++) for(let x=3;x<sample.width-3;x++) values.add(sample.data[(y*sample.width+x)*4]);
      assert.equal(values.size,1,'split icon '+i+' '+[...values]);
      const red=[...values][0];
      assert((i%2===0)!==reverse ? red<110 : red>170,'majority '+i+' '+red);
    }
  }
  await page.emulateMedia({forcedColors:'active'});
  await page.locator(face+'[data-glass-renderer="solid"]').waitFor();
  assert.equal(await count(),0);
  assert(await dock.locator('button > :is(svg,span)').evaluateAll(nodes=>nodes.length===8 && nodes.every(node=>{
    const s=getComputedStyle(node);
    return s.backdropFilter==='none' && s.maskImage==='none' && s.color!=='rgba(0, 0, 0, 0)';
  })));
  await page.emulateMedia({forcedColors:'none'});
  await page.waitForFunction(selector=>document.querySelector(selector)?.querySelectorAll('[data-sunny-ink]').length===8,face);
  await page.close();
  console.log('PASS',width,theme,'minimum contrast',Math.min(...samples),'over',samples.length,'rendered symbols');
}

// Exercise the plain DOM API, including label updates, cleanup and blocked data URLs.
async function verifyHost(browser) {
  const page=await browser.newPage();
  page.setDefaultTimeout(30000);
  await page.goto(base);
  await page.evaluate(async()=>{
    const {createGlassDock} = await import('/src/index.ts');
    const node=document.createElement('div');
    node.id='plain-dock';
    node.innerHTML='<button aria-current="page"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/></svg><span>Demo</span></button>';
    document.body.append(node);
    window.mountDock = ()=>{ window.plainDock=createGlassDock(node,{},'blur'); window.plainDock.setDynamicInk(true); };
    window.mountDock();
  });
  await page.waitForFunction(()=>document.querySelectorAll('#plain-dock [data-sunny-ink]').length===2);
  const previous=await page.locator('#plain-dock span').evaluate(el=>{
    const original=el.style.getPropertyValue('--sunny-dock-glyph');
    el.textContent='A & B';
    return original;
  });
  await page.waitForFunction(previous=>{
    const label=document.querySelector('#plain-dock span');
    return label.hasAttribute('data-sunny-ink') && label.style.getPropertyValue('--sunny-dock-glyph')!==previous;
  },previous);
  await page.evaluate(()=>{ window.plainDock.dispose(); window.plainDock.dispose(); });
  assert.equal(await page.locator('#plain-dock [data-sunny-ink]').count(),0);
  assert.equal(await page.locator('#plain-dock [style*="--sunny-dock-glyph"]').count(),0);
  await page.evaluate(()=>{
    const meta=document.createElement('meta');
    meta.httpEquiv='Content-Security-Policy';
    meta.content="img-src 'self'";
    document.head.append(meta);
    window.violations=0;
    document.addEventListener('securitypolicyviolation',e=>{ if(e.violatedDirective==='img-src') window.violations++; });
    window.mountDock();
  });
  await page.waitForFunction(()=>window.violations>=2);
  await paint(page);
  assert.equal(await page.locator('#plain-dock [data-sunny-ink]').count(),0);
  assert(await page.locator('#plain-dock span, #plain-dock circle').evaluateAll(nodes=>nodes.every(node=>{
    const s=getComputedStyle(node);
    return s.visibility==='visible' && s.color!=='rgba(0, 0, 0, 0)' && s.maskImage==='none';
  })));
  await page.close();
  console.log('PASS dynamic labels, disposal and CSP fallback');
}

(async()=>{
  const browser=await chromium.launch(launchOptions);
  try { await verify(browser,390,'light'); await verify(browser,320,'dark'); await verifyHost(browser); }
  finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode=1; });
