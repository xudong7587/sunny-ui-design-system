// Focused material lifecycle, independent glass, custom-colour and CSP checks.
// Run against pnpm dev with SUNNY_UI_TEST_URL and optionally SUNNY_CHROMIUM.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const { chromium, launchOptions, dependency } = require('./local-browser.cjs');
const { PNG } = dependency('pngjs');
const project = path.resolve(__dirname, '..');
const base = new URL('/?classic', process.env.SUNNY_UI_TEST_URL || 'http://127.0.0.1:5198').href;
const output = path.resolve(project, process.env.SUNNY_UI_TEST_OUT || '.local-tests/material-refinements-2.2');
const refined = ['marble', 'metal', 'linen', 'duotone', 'clear', 'mesh'];
const report = { base, checks: [], errors: [], expectedCspViolations: [], limitations: ['Chromium boundary checks only; no other-engine or native Android claim.'] };
function check(name, value, detail) {
  report.checks.push({ name, pass: Boolean(value), ...(detail === undefined ? {} : { detail }) });
  assert(value, name + (detail === undefined ? '' : ': ' + JSON.stringify(detail)));
}
function sha(value) { return crypto.createHash('sha256').update(value).digest('hex'); }
const properties = ['backgroundColor', 'backgroundImage', 'borderTopColor', 'borderTopLeftRadius', 'boxShadow', 'backdropFilter', 'color', 'cornerShape'];
const appearancePath = 'skills/sunny-ui-design/assets/appearance/';
function previous(relative) { return execFileSync('git', ['show', `HEAD:${relative}`], { cwd: project, encoding: 'utf8' }); }
async function paint(page) { await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))); }
async function setState(page, material, theme = 'light', color = 'iris') {
  await page.evaluate(({ material, theme, color }) => Object.assign(document.documentElement.dataset, { material, theme, color, corner: 'default' }), { material, theme, color });
  await page.waitForFunction(id => document.querySelector('#face').dataset.sunnyMaterial === id, material);
  await paint(page);
}
async function face(page) { return page.locator('#face').evaluate(el => el.style.getPropertyValue('--sunny-material-face')); }
async function styles(page, selector) {
  return page.locator(selector).evaluate((element, properties) => {
    const computed = getComputedStyle(element);
    return Object.fromEntries(properties.map(property => [property, computed[property]]));
  }, properties);
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch(launchOptions);
  try {
    const context = await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    async function harness(csp = false) {
      const page = await context.newPage();
      page.on('pageerror', error => report.errors.push(error.message));
      if (csp) page.on('console', message => { if (message.type() === 'error' && message.text().includes('Content Security Policy')) report.expectedCspViolations.push(message.text().slice(0, 240)); });
      const url = new URL('/__sunny_material_boundaries__', base).href;
      await page.route(url, route => route.fulfill({ status: 200, contentType: 'text/html', ...(csp ? { headers: { 'Content-Security-Policy': "img-src 'self'" } } : {}), body: `<!doctype html><html data-theme="light" data-material="marble" data-color="iris" data-corner="default"><head><link rel="stylesheet" href="/${appearancePath}appearance.css"><style>*{transition:none!important;animation:none!important}body{padding:24px}#face,#owned{width:400px;height:230px;margin:16px}#canvas-color{background:Canvas}#samples{display:flex;gap:16px}.glass-example{width:300px;height:160px;padding:16px}.glass-child{width:160px;height:60px}</style></head><body><div class="panel" id="face"></div><div class="panel" id="owned" data-sunny-material="previous-owner" style="--sunny-material-face:linear-gradient(red,blue)!important"></div><span id="canvas-color"></span><div id="samples"></div><script type="module">import RefreshRuntime from '/@react-refresh';RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>type=>type;window.__vite_plugin_react_preamble_installed__=true;const {installMaterialRefinements,enhanceLiquidGlass,configureAppearance}=await import('/src/index.ts');window.boundaryApi={installMaterialRefinements,enhanceLiquidGlass,configureAppearance};</script></body></html>` }));
      await page.goto(url);
      await page.waitForFunction(() => window.boundaryApi);
      return page;
    }
    const page = await harness();
    const ownedBefore = await page.locator('#owned').evaluate(el => ({ marker: el.getAttribute('data-sunny-material'), face: el.style.getPropertyValue('--sunny-material-face'), priority: el.style.getPropertyPriority('--sunny-material-face') }));
    await page.evaluate(() => { window.stopMaterial = window.boundaryApi.installMaterialRefinements(); });
    await setState(page, 'marble');
    check('installer takes ownership of selected surfaces', await page.locator('#owned').evaluate(el => el.dataset.sunnyMaterial === 'marble' && el.style.getPropertyValue('--sunny-material-face').includes('data:image/svg+xml')));
    await page.evaluate(() => { window.stopMaterial(); window.stopMaterial(); });
    const ownedAfter = await page.locator('#owned').evaluate(el => ({ marker: el.getAttribute('data-sunny-material'), face: el.style.getPropertyValue('--sunny-material-face'), priority: el.style.getPropertyPriority('--sunny-material-face') }));
    check('dispose is idempotent and restores previous marker/style/priority', JSON.stringify(ownedAfter) === JSON.stringify(ownedBefore), { before: ownedBefore, after: ownedAfter });
    check('dispose clears newly owned surface marker/style', await page.locator('#face').evaluate(el => !el.hasAttribute('data-sunny-material') && el.style.getPropertyValue('--sunny-material-face') === ''));
    await page.evaluate(() => { window.stopMaterial = window.boundaryApi.installMaterialRefinements(); });
    await setState(page, 'metal');
    await page.evaluate(() => { const node = document.createElement('div'); node.className = 'panel'; node.id = 'dynamic'; node.style.cssText = 'width:240px;height:140px'; document.body.appendChild(node); window.detachedMaterialNode = node; });
    await page.waitForFunction(() => document.querySelector('#dynamic').dataset.sunnyMaterial === 'metal');
    const firstDynamicFace = await page.locator('#dynamic').evaluate(el => el.style.getPropertyValue('--sunny-material-face'));
    await page.locator('#dynamic').evaluate(el => { el.style.width = '470px'; });
    await page.waitForFunction(before => document.querySelector('#dynamic').style.getPropertyValue('--sunny-material-face') !== before, firstDynamicFace);
    check('resizing regenerates the actual material geometry', firstDynamicFace !== await page.locator('#dynamic').evaluate(el => el.style.getPropertyValue('--sunny-material-face')));
    await page.locator('#dynamic').evaluate(el => el.remove());
    await page.waitForFunction(() => !window.detachedMaterialNode.hasAttribute('data-sunny-material'));
    check('removed nodes restore owned properties', await page.evaluate(() => window.detachedMaterialNode.style.getPropertyValue('--sunny-material-face') === ''));
    await page.evaluate(() => { document.body.appendChild(window.detachedMaterialNode); });
    await page.waitForFunction(() => window.detachedMaterialNode.dataset.sunnyMaterial === 'metal');
    check('reinserted nodes are enhanced again', await page.locator('#dynamic').evaluate(el => el.dataset.sunnyMaterial === 'metal'));
    await page.locator('#dynamic').evaluate(el => el.remove());

    for (const material of refined) {
      await setState(page, material);
      await page.emulateMedia({ forcedColors: 'active' });
      await page.waitForFunction(() => !document.querySelector('#face').hasAttribute('data-sunny-material'));
      const forced = await styles(page, '#face');
      const canvas = await page.locator('#canvas-color').evaluate(el => getComputedStyle(el).backgroundColor);
      check(`${material}: forced colors uses Canvas and removes dynamic textures`, forced.backgroundImage === 'none' && forced.backgroundColor === canvas && forced.backdropFilter === 'none' && await page.locator('#face').evaluate(el => el.style.getPropertyValue('--sunny-material-face') === ''), forced);
      await page.emulateMedia({ forcedColors: 'none' });
      await page.waitForFunction(id => document.querySelector('#face').dataset.sunnyMaterial === id, material);
    }

    const customPalettes = {
      srgb: ['color(srgb .95 .1 .12)', 'color(srgb .12 .85 .3)', 'color(srgb .1 .2 .95)'],
      oklch: ['oklch(65% .23 35)', 'oklch(70% .15 145)', 'oklch(60% .2 270)'],
      displayP3: ['color(display-p3 .95 .1 .12)', 'color(display-p3 .12 .85 .3)', 'color(display-p3 .1 .2 .95)'],
    };
    for (const material of ['duotone', 'mesh']) for (const theme of ['light', 'dark']) {
      await setState(page, material, theme, 'iris');
      const preset = await face(page);
      const before = sha(await page.locator('#face').screenshot());
      for (const [space, colors] of Object.entries(customPalettes)) {
        await page.evaluate(colors => colors.forEach((color, i) => document.documentElement.style.setProperty(['--accent', '--accent-2', '--accent-3'][i], color)), colors);
        await page.waitForFunction(preset => document.querySelector('#face').style.getPropertyValue('--sunny-material-face') !== preset, preset);
        await paint(page);
        const customFace = await face(page), custom = sha(await page.locator('#face').screenshot());
        check(`${material}/${theme}: ${space} accents change rendered pixels`, customFace !== preset && custom !== before, { preset: before, custom });
        await page.evaluate(() => ['--accent', '--accent-2', '--accent-3'].forEach(name => document.documentElement.style.removeProperty(name)));
        await page.waitForFunction(preset => document.querySelector('#face').style.getPropertyValue('--sunny-material-face') === preset, preset);
        await paint(page);
        check(`${material}/${theme}: restoring preset after ${space} restores exact pixels`, sha(await page.locator('#face').screenshot()) === before);
      }
    }

    // Compare explicit independent glass with its unchanged 2.1 CSS under identical root tokens.
    const legacy = await context.newPage();
    const legacyCss = previous(appearancePath + 'preview.css') + '\n' + previous(appearancePath + 'liquid-glass.css');
    await legacy.setContent(`<style>${legacyCss}*{transition:none!important;animation:none!important}.glass-example{width:300px;height:160px;padding:16px}.glass-child{width:160px;height:60px}</style><div id="samples"></div>`);
    const glassMarkup = '<div class="panel glass-example" id="bare-panel"><div class="panel glass-child"></div></div><div class="sunny-glass panel glass-example" id="explicit"><div class="panel glass-child"></div></div><div class="on-hero" id="hero"><button class="btn on-hero ghost">Hero</button><div class="panel glass-child"></div></div>';
    await page.locator('#samples').evaluate((el, markup) => { el.innerHTML = markup; }, glassMarkup);
    await legacy.locator('#samples').evaluate((el, markup) => { el.innerHTML = markup; }, glassMarkup);
    // Let plain panel acquire a material first, then turn it into independent glass.
    await setState(page, 'marble');
    await page.waitForFunction(() => document.querySelector('#bare-panel').dataset.sunnyMaterial === 'marble');
    await page.evaluate(() => {
      window.stopGlass = [window.boundaryApi.enhanceLiquidGlass(document.querySelector('#bare-panel'), { variant: 'glass', renderer: 'blur' }), window.boundaryApi.enhanceLiquidGlass(document.querySelector('#explicit'), { variant: 'frosted', renderer: 'blur' })];
    });
    await page.waitForFunction(() => !document.querySelector('#bare-panel').hasAttribute('data-sunny-material'));
    await page.waitForFunction(() => document.querySelector('#bare-panel').dataset.glassRenderer === 'blur' && document.querySelector('#explicit').dataset.glassRenderer === 'blur');
    await legacy.evaluate(() => { document.querySelector('#bare-panel').dataset.sunnyGlass = 'glass'; document.querySelector('#bare-panel').dataset.glassRenderer = 'blur'; document.querySelector('#explicit').dataset.sunnyGlass = 'frosted'; document.querySelector('#explicit').dataset.glassRenderer = 'blur'; });
    for (const material of refined) {
      await setState(page, material);
      const tokens = await page.evaluate(() => {
        const style = getComputedStyle(document.documentElement);
        return Object.fromEntries([...style].filter(name => name.startsWith('--')).map(name => [name, style.getPropertyValue(name)]));
      });
      await legacy.evaluate(tokens => { for (const [name, value] of Object.entries(tokens)) document.documentElement.style.setProperty(name, value); }, tokens);
      await paint(page);
      for (const selector of ['#bare-panel', '#explicit', '#bare-panel .glass-child', '#explicit .glass-child', '#hero button', '#hero .glass-child']) {
        const actual = await styles(page, selector), expected = await styles(legacy, selector);
        // URL resolution in custom fallback variables differs between stylesheet and isolated HTML.
        // The glass faces themselves must be non-textured and exactly match 2.1 background/filter.
        const comparable = selector.includes('glass-child') ? properties.filter(name => name !== 'backgroundImage') : properties;
        const changed = comparable.filter(name => actual[name] !== expected[name]);
        check(`${material}: ${selector} preserves independent glass/hero styles`, !changed.length && await page.locator(selector).evaluate(el => !el.hasAttribute('data-sunny-material')), { changed, actual, expected });
      }
    }
    await page.evaluate(() => { window.stopGlass.forEach(dispose => dispose()); document.querySelector('#samples').replaceChildren(); window.stopMaterial(); });
    await legacy.close();

    // Reconfiguration owns one lifecycle: repeated calls must not stack observers or idle frames.
    await page.evaluate(() => { localStorage.setItem('boundary-material', 'linen'); localStorage.setItem('boundary-color', 'blue'); localStorage.setItem('boundary-theme', 'light'); window.boundaryApi.configureAppearance({ storagePrefix: 'boundary' }); });
    await page.waitForFunction(() => document.querySelector('#face').dataset.sunnyMaterial === 'linen');
    const hiddenBefore = await page.locator('body > span[hidden][aria-hidden="true"]').count();
    for (let i = 0; i < 3; i++) await page.evaluate(() => window.boundaryApi.configureAppearance({ storagePrefix: 'boundary' }));
    await page.waitForFunction(() => document.querySelector('#face').dataset.sunnyMaterial === 'linen');
    check('repeated configure preserves one color probe and current material', await page.locator('body > span[hidden][aria-hidden="true"]').count() === hiddenBefore && await page.locator('#face').evaluate(el => el.dataset.sunnyMaterial === 'linen'));
    await page.waitForTimeout(150);
    await page.evaluate(() => { window.boundaryFrames = 0; window.originalRaf = window.requestAnimationFrame; window.requestAnimationFrame = callback => { window.boundaryFrames++; return window.originalRaf(callback); }; });
    await page.waitForTimeout(300);
    check('repeat configuration leaves no continuous animation loop', await page.evaluate(() => window.boundaryFrames === 0));
    await page.evaluate(() => { window.requestAnimationFrame = window.originalRaf; });

    const constrained = await harness(true);
    await constrained.evaluate(() => { window.stopMaterial = window.boundaryApi.installMaterialRefinements(); });
    for (const material of refined) {
      await setState(constrained, material);
      const constrainedStyle = await styles(constrained, '#face');
      const surface = await constrained.evaluate(() => { const el = document.createElement('span'); el.style.background = 'var(--surface)'; document.body.appendChild(el); const color = getComputedStyle(el).backgroundColor; el.remove(); return color; });
      check(`${material}: CSP rejecting data images retains opaque readable base`, constrainedStyle.backgroundColor === surface && constrainedStyle.color !== surface && constrainedStyle.backgroundColor !== 'rgba(0, 0, 0, 0)', constrainedStyle);
      await constrained.locator('#face').screenshot({ path: path.join(output, `${material}-csp-self.png`) });
    }
    check('self-only image CSP actually rejected generated data images', report.expectedCspViolations.length > 0, report.expectedCspViolations.length);
    const cssOnly = await context.newPage();
    cssOnly.on('pageerror', error => report.errors.push(error.message));
    const cssOnlyUrl = new URL('/__sunny_material_css_only__', base).href;
    await cssOnly.route(cssOnlyUrl, route => route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><html data-theme="light" data-material="marble" data-color="iris" data-corner="default"><head><link rel="stylesheet" href="/${appearancePath}appearance.css"><style>*{transition:none!important;animation:none!important}.panel{width:400px;height:220px;margin:20px}</style></head><body><div class="panel" id="static-face">静态材质阅读面</div></body></html>` }));
    await cssOnly.goto(cssOnlyUrl);
    for (const material of refined) for (const theme of ['light', 'dark']) {
      await cssOnly.evaluate(({ material, theme }) => Object.assign(document.documentElement.dataset, { material, theme, corner: 'default' }), { material, theme });
      const staticFace = await cssOnly.locator('#static-face').evaluate(async element => {
        const style = getComputedStyle(element);
        const urls = [...style.backgroundImage.matchAll(/url\("([^"]+)"\)/g)].map(match => match[1]);
        const images = await Promise.all(urls.map(url => new Promise(resolve => { const image = new Image(); image.onload = () => resolve({ url, loaded: image.naturalWidth > 0 }); image.onerror = () => resolve({ url, loaded: false }); image.src = url; })));
        return { background: style.backgroundColor, fill: style.backgroundImage, radius: parseFloat(style.borderTopLeftRadius), color: style.color, marker: element.hasAttribute('data-sunny-material'), images };
      });
      check(`${material}/${theme}: CSS-only fallback is readable without enhancement`, !staticFace.marker && staticFace.background !== 'rgba(0, 0, 0, 0)' && staticFace.color !== staticFace.background && staticFace.images.every(image => image.loaded) && (!['marble', 'metal', 'linen'].includes(material) || staticFace.images.length > 0), staticFace);
      const radii = [];
      for (const corner of ['tight', 'default', 'round']) {
        await cssOnly.evaluate(corner => { document.documentElement.dataset.corner = corner; }, corner);
        radii.push(await cssOnly.locator('#static-face').evaluate(el => parseFloat(getComputedStyle(el).borderTopLeftRadius)));
      }
      check(`${material}/${theme}: CSS-only radius follows all three corner choices`, radii.every((radius, i) => Math.abs(radius - [7.56, 18, 34.2][i]) < .1), radii);
    }
    const demo = await context.newPage();
    demo.on('pageerror', error => report.errors.push(error.message));
    await demo.goto(base);
    await demo.getByRole('button', { name: '外观', exact: true }).click();
    await demo.addStyleTag({ content: '*{transition:none!important;animation:none!important}' });
    for (const glass of ['iOS 玻璃', '雾面玻璃', '极光玻璃']) {
      await demo.getByRole('radio', { name: glass, exact: true }).click();
      await demo.locator('.sunny-picker[data-sunny-glass]').waitFor();
      for (const material of refined) {
        const selector = `.sunny-picker .ms[data-sunny-material-preview="${material}"]`;
        await demo.waitForFunction(({ selector, material }) => {
          const preview = document.querySelector(selector);
          return preview?.dataset.sunnyMaterial === material && getComputedStyle(preview).getPropertyValue('--sunny-material-face').includes('url(');
        }, { selector, material });
        await paint(demo);
        const drawing = await demo.locator(selector).evaluate(element => {
          const computed = getComputedStyle(element), face = computed.getPropertyValue('--sunny-material-face').trim();
          const match = face.match(/^url\((["']?)([\s\S]+)\1\)$/);
          const source = decodeURIComponent(match[2].slice(match[2].indexOf(',') + 1));
          const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
          return { marker: element.dataset.sunnyMaterial, actualImage: computed.backgroundImage, paths: svg.querySelectorAll('path').length, radial: svg.querySelectorAll('radialGradient').length, stops: [...svg.querySelectorAll('stop')].map(stop => stop.getAttribute('stop-color')) };
        });
        const image = PNG.sync.read(await demo.locator(selector).screenshot());
        const colors = new Set();
        // Ignore the corner antialiasing and lower-right accent badge.
        for (let y = 6; y < image.height - 18; y++) for (let x = 6; x < image.width - 6; x++) {
          const i = (y * image.width + x) * 4;
          colors.add([...image.data.subarray(i, i + 3)].join(','));
        }
        const texturePresent = ['marble', 'metal', 'linen'].includes(material) ? drawing.paths > 0 : material === 'mesh' ? drawing.radial === 3 : material === 'duotone' ? new Set(drawing.stops).size > 1 : true;
        check(`${glass}: ${material} comparison preview keeps its own drawn face`, drawing.marker === material && drawing.actualImage.includes('data:image/svg+xml') && texturePresent && (material === 'clear' || colors.size > 1), { marker: drawing.marker, paths: drawing.paths, radial: drawing.radial, interiorColors: colors.size });
      }
      check(`${glass}: comparison previews do not mark their surrounding glass picker`, await demo.locator('.sunny-picker').evaluate(element => !element.hasAttribute('data-sunny-material') && getComputedStyle(element).backdropFilter !== 'none'));
    }
    check('no browser runtime errors', report.errors.length === 0, report.errors);
    report.success = true;
    console.log(`PASS: ${report.checks.length} material boundary checks; expected self-only CSP rejections ${report.expectedCspViolations.length}.`);
  } catch (error) {
    report.success = false; report.failure = error.stack || String(error);
    throw error;
  } finally {
    fs.writeFileSync(path.join(output, 'boundary-checks.json'), JSON.stringify(report, null, 2) + '\n');
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
