// Run against the local Vite demo. Uses the existing Playwright runtime; never installs browsers.
// SUNNY_UI_TEST_URL / SUNNY_CHROMIUM / SUNNY_UI_TEST_OUT / SUNNY_UI_BASE_REV are optional.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const project = path.resolve(__dirname, '..');
const base = new URL('/?classic', process.env.SUNNY_UI_TEST_URL || 'http://127.0.0.1:5198').href;
const output = path.resolve(project, process.env.SUNNY_UI_TEST_OUT || '.local-tests/material-refinements-2.2');
const revision = process.env.SUNNY_UI_BASE_REV || 'HEAD';
const assetRoot = 'skills/sunny-ui-design/assets/appearance/';
const updated = ['marble', 'metal', 'linen', 'duotone', 'clear', 'mesh'];
const { chromium, launchOptions, dependency } = require('./local-browser.cjs');
const { PNG } = dependency('pngjs');
const report = { base, revision, checks: [], pageErrors: [], limitations: ['Chromium only; native Android pixel equivalence and other browser engines are not certified.'] };
function verify(name, condition, detail) {
  report.checks.push({ name, pass: Boolean(condition), ...(detail === undefined ? {} : { detail }) });
  assert(condition, `${name}${detail === undefined ? '' : ': ' + JSON.stringify(detail)}`);
}
function original(relative) { return execFileSync('git', ['show', `${revision}:${relative}`], { cwd: project, encoding: 'utf8' }); }
function sha(value) { return crypto.createHash('sha256').update(value).digest('hex'); }
const styleProperties = ['backgroundColor', 'backgroundImage', 'color', 'borderTopColor', 'borderTopLeftRadius', 'boxShadow', 'backdropFilter', 'fontFamily'];
async function noMotion(page) { await page.addStyleTag({ content: '*{transition:none!important;animation:none!important}' }); }
async function state(page) {
  return page.evaluate(() => {
    const { theme, material, color, corner } = document.documentElement.dataset;
    return { theme, material, color, corner };
  });
}
async function picker(page) {
  if (!await page.locator('.sunny-picker').evaluate(el => el.matches(':popover-open'))) {
    await page.getByRole('button', { name: '外观', exact: true }).click();
  }
}
async function closePicker(page) {
  if (await page.locator('.sunny-picker').evaluate(el => el.matches(':popover-open'))) await page.keyboard.press('Escape');
}
async function choose(page, role, name) {
  await picker(page);
  await page.getByRole(role, { name, exact: true }).click();
}
async function renderState(page, selection) {
  await page.evaluate(selection => Object.assign(document.documentElement.dataset, selection), selection);
  await page.waitForFunction(id => {
    const face = document.querySelector('#material-pixel-probe');
    return face?.getAttribute('data-sunny-material') === id && getComputedStyle(face).getPropertyValue('--sunny-material-face').includes('url(');
  }, selection.material);
  // A second paint ensures a newly installed SVG image is decoded before screenshot sampling.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
async function unchangedMatrix(page, catalog) {
  return page.evaluate(({ catalog, properties }) => {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:-2000px;top:0;width:320px;pointer-events:none';
    probe.innerHTML = '<div class="panel">Panel</div><input class="input"><button class="btn primary">Action</button><button class="mini-btn">Mini</button><div class="entry-card">Inner</div><div class="appearance-pop">Popover</div><div class="sidebar">Sidebar</div>';
    document.body.appendChild(probe);
    const result = [];
    for (const theme of ['light', 'dark']) for (const material of catalog.materials) for (const color of catalog.colors) for (const corner of catalog.corners) {
      Object.assign(document.documentElement.dataset, { theme, material, color, corner });
      result.push({ key: [theme, material, color, corner].join('/'), styles: [...probe.children, document.body].map(el => {
        const computed = getComputedStyle(el);
        return properties.map(property => computed[property]);
      }) });
    }
    probe.remove();
    return result;
  }, { catalog, properties: styleProperties });
}
function textureMeasure(buffer) {
  const image = PNG.sync.read(buffer);
  // Compare adjacent interior pixels: shadows and rounded boundaries are excluded.
  const pixel = (x, y) => {
    const i = (y * image.width + x) * 4;
    return [...image.data.subarray(i, i + 3)];
  };
  let vertical = 0, horizontal = 0, count = 0;
  for (let y = 40; y < image.height - 40; y += 2) for (let x = 40; x < image.width - 40; x += 2) {
    const p = pixel(x, y), below = pixel(x, y + 1), right = pixel(x + 1, y);
    vertical += p.reduce((s, c, i) => s + Math.abs(c - below[i]), 0);
    horizontal += p.reduce((s, c, i) => s + Math.abs(c - right[i]), 0);
    count += 3;
  }
  return { verticalMeanDifference: vertical / count, horizontalMeanDifference: horizontal / count, width: image.width, height: image.height };
}
function textureDifference(beforeBuffer, afterBuffer) {
  const before = PNG.sync.read(beforeBuffer), after = PNG.sync.read(afterBuffer);
  assert.equal(before.width, after.width); assert.equal(before.height, after.height);
  let difference = 0, changed = 0, samples = 0;
  for (let y = 40; y < before.height - 40; y++) for (let x = 40; x < before.width - 40; x++) {
    const offset = (y * before.width + x) * 4;
    for (let channel = 0; channel < 3; channel++) {
      const delta = Math.abs(before.data[offset + channel] - after.data[offset + channel]);
      difference += delta; changed += delta > 0 ? 1 : 0; samples++;
    }
  }
  return { meanDifference: difference / samples, changedSamples: changed, samples };
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch(launchOptions);
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', deviceScaleFactor: 2 });
    context.on('page', page => page.on('pageerror', error => report.pageErrors.push(error.message)));
    const page = await context.newPage();
    const reference = await context.newPage();
    await page.goto(base);
    await page.getByRole('button', { name: '外观', exact: true }).waitFor();
    await noMotion(page);
    const catalog = await page.evaluate(async () => {
      const { materials, accents, corners } = await import('/src/index.ts');
      return { materials: materials.map(x => x.id), colors: accents.map(x => x.id), corners: corners.map(x => x.id) };
    });
    verify('catalog includes glass2 and the 16 original materials, 26 colors, 3 corners', catalog.materials.includes("glass2") && catalog.materials.length === 17 && catalog.colors.length === 26 && catalog.corners.length === 3, catalog);
    // The historical design-source.json hash is stale. Git HEAD is the explicit baseline here.
    const locked = ['preview.css', 'presets.ts'];
    // The classic implementation is now isolated from the new dispatcher.
    const classic = fs.readFileSync(path.join(project,assetRoot,'classic-glass.ts'),'utf8').trim();
    const baseline = original(assetRoot+'liquid-glass.ts');
    const referenceClassic = baseline.includes('./classic-glass')
      ? original(assetRoot+'classic-glass.ts') : baseline.split('/** Automatic treatment')[0];
    verify('classic renderer still matches '+revision,classic === referenceClassic.trim());
    report.unchangedSourceHashes = {};
    for (const file of locked) {
      const before = original(assetRoot + file), current = fs.readFileSync(path.join(project, assetRoot, file), 'utf8');
      verify(`${file} bytes unchanged from ${revision}`, before === current);
      report.unchangedSourceHashes[file] = sha(current);
    }
    const legacyMechanics = original(assetRoot + 'appearance.css').replace(/@import[^;]+;/g, '');
    await reference.setContent(`<style>${original(assetRoot + 'preview.css')}\n${original(assetRoot + 'liquid-glass.css')}\n${legacyMechanics}</style>`);
    await reference.evaluate(() => document.documentElement.style.setProperty('--sunny-glass-user-opacity', '11%'));
    await noMotion(reference);
    const unchanged = { ...catalog, materials: catalog.materials.filter(id => id !== "glass2" && !updated.includes(id)) };
    const expected = await unchangedMatrix(reference, unchanged), actual = await unchangedMatrix(page, unchanged);
    const mismatch = actual.find((entry, index) => JSON.stringify(entry) !== JSON.stringify(expected[index]));
    verify('all unselected material computed styles remain identical', !mismatch, mismatch ? { actual: mismatch, expected: expected.find(x => x.key === mismatch.key) } : { combinations: actual.length, probes: 8, properties: styleProperties });
    report.unchangedComputedStyleCombinations = actual.length;

    await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.className = 'panel'; probe.id = 'material-pixel-probe';
      probe.style.cssText = 'position:fixed;left:80px;top:100px;width:440px;height:270px;z-index:999999;pointer-events:none';
      document.body.appendChild(probe);
    });
    const selectedStyles = [];
    for (const material of updated) for (const theme of ['light', 'dark']) for (const color of ['blue', 'iris']) for (const corner of catalog.corners) {
      await renderState(page, { material, theme, color, corner });
      const sample = await page.locator('#material-pixel-probe').evaluate(el => {
        const s = getComputedStyle(el);
        return { radius: parseFloat(s.borderTopLeftRadius), edge: s.borderTopColor, borderStyle: s.borderTopStyle, shadow: s.boxShadow, fill: s.backgroundImage, color: s.color, textOpacity: s.opacity, backdrop: s.backdropFilter };
      });
      const desiredRadius = 18 * ({ tight: .42, default: 1, round: 1.9 }[corner]);
      verify(`${material}/${theme}/${color}/${corner}: opaque face, common radius and no decorative edge`, sample.fill !== 'none' && sample.textOpacity === '1' && Math.abs(sample.radius - desiredRadius) < .1 && (sample.borderStyle === 'none' || /(?:rgba|color\().*(?:, 0\)|\/ 0\))$/.test(sample.edge)), sample);
      selectedStyles.push({ material, theme, color, corner, ...sample });
    }
    report.refinedComputedStyleCombinations = selectedStyles.length;
    for (const material of ['marble', 'metal', 'linen']) {
      await renderState(page, { material, theme: 'dark', color: 'blue', corner: 'default' });
      const file = path.join(output, `${material}-dark.png`);
      const buffer = await page.locator('#material-pixel-probe').screenshot({ path: file });
      const measure = textureMeasure(buffer);
      // Remove only stroked SVG geometry and keep the original base/gradient intact.
      // This pixel difference cannot pass solely because a smooth gradient exists.
      const texture = await page.locator('#material-pixel-probe').evaluate(el => {
        const face = el.style.getPropertyValue('--sunny-material-face') || getComputedStyle(el).getPropertyValue('--sunny-material-face');
        const match = face.trim().match(/^url\((["']?)([\s\S]+)\1\)$/);
        if (!match) throw new Error('Expected generated SVG face URL');
        const data = match[2], comma = data.indexOf(',');
        const source = /;base64$/.test(data.slice(0, comma)) ? atob(data.slice(comma + 1)) : decodeURIComponent(data.slice(comma + 1));
        const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
        const strokes = [...svg.querySelectorAll('path,line,polyline')].filter(node => !node.closest('defs') && (node.getAttribute('fill') === 'none' || node.closest('[stroke]')));
        for (const stroke of strokes) stroke.remove();
        const simplified = new XMLSerializer().serializeToString(svg.documentElement);
        el.style.setProperty('--sunny-material-face', `url("data:image/svg+xml,${encodeURIComponent(simplified)}")`);
        return { original: face, strokes: strokes.length };
      });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const withoutStrokes = await page.locator('#material-pixel-probe').screenshot();
      const difference = textureDifference(buffer, withoutStrokes);
      verify(`${material}: stroked texture changes real interior pixels`, texture.strokes > 0 && difference.meanDifference > .001, { ...measure, ...difference, strokes: texture.strokes });
      await page.locator('#material-pixel-probe').evaluate((el, original) => el.style.setProperty('--sunny-material-face', original), texture.original);
    }
    await renderState(page, { material: 'marble', theme: 'light', color: 'iris', corner: 'default' });
    await page.locator('#material-pixel-probe').screenshot({ path: path.join(output, 'marble-light.png') });
    await page.waitForTimeout(120);
    await page.evaluate(() => {
      window.materialIdleFrames = 0;
      window.materialOriginalRaf = window.requestAnimationFrame;
      window.requestAnimationFrame = callback => { window.materialIdleFrames++; return window.materialOriginalRaf(callback); };
    });
    await page.waitForTimeout(250);
    verify('idle material surfaces do not schedule a continuous animation loop', await page.evaluate(() => window.materialIdleFrames === 0));
    await page.evaluate(() => { window.requestAnimationFrame = window.materialOriginalRaf; });
    await page.evaluate(() => { document.documentElement.dataset.material = 'paper'; });
    await page.waitForFunction(() => !document.querySelector('#material-pixel-probe').hasAttribute('data-sunny-material'));
    verify('leaving refined material removes enhancement from ordinary panels', await page.locator('#material-pixel-probe').evaluate(el => !el.hasAttribute('data-sunny-material') && el.style.getPropertyValue('--sunny-material-face') === ''));
    await page.evaluate(() => document.getElementById('material-pixel-probe').remove());

    await page.reload(); await noMotion(page);
    await choose(page, 'radio', '大理石');
    await choose(page, 'radio', '鸢尾暮色');
    await choose(page, 'button', '圆润');
    await choose(page, 'button', '深色');
    const chosen = { theme: 'dark', material: 'marble', color: 'iris', corner: 'round' };
    verify('four dimensions remain independent', JSON.stringify(await state(page)) === JSON.stringify(chosen), await state(page));
    await closePicker(page); await page.reload(); await noMotion(page);
    verify('all four preferences survive reload', JSON.stringify(await state(page)) === JSON.stringify(chosen), await state(page));
    const other = await context.newPage(); await other.goto(base); await noMotion(other);
    await choose(other, 'radio', '雾面色场');
    await page.waitForFunction(() => document.documentElement.dataset.material === 'mesh');
    verify('cross-tab material change preserves other dimensions', JSON.stringify(await state(page)) === JSON.stringify({ ...chosen, material: 'mesh' }), await state(page));
    await other.close();

    // Native buttons must remain operable with a keyboard, including focus and Enter.
    await picker(page);
    const metalChoice = page.getByRole('radio', { name: '拉丝金属', exact: true });
    await metalChoice.focus(); await page.keyboard.press('Enter');
    verify('material is keyboard operable', (await state(page)).material === 'metal');
    verify('keyboard focus remains visible', await metalChoice.evaluate(el => { const s = getComputedStyle(el); return el.matches(':focus-visible') && (s.outlineStyle !== 'none' || s.boxShadow !== 'none'); }));
    await closePicker(page);

    for (const material of updated) {
      const names = { marble: '大理石', metal: '拉丝金属', linen: '亚麻织纹', duotone: '双色渐层', clear: '清晰默认', mesh: '雾面色场' };
      await choose(page, 'radio', names[material]); await closePicker(page);
      for (const width of [320, 390, 700, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await picker(page);
        const bounds = await page.locator('.sunny-picker').boundingBox();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
        verify(`${material}: picker and page fit ${width}px`, !overflow && bounds.x >= -1 && bounds.x + bounds.width <= width + 1, { overflow, bounds });
        await closePicker(page);
      }
    }
    // The unrelated 2.1 optical path and its 11% preference remain active after material changes.
    await choose(page, 'radio', 'iOS 玻璃');
    const slider = page.getByRole('slider', { name: '玻璃不透明度' });
    verify('glass default remains 11%', await slider.inputValue() === '11');
    for (const name of ['iOS 玻璃', '雾面玻璃', '极光玻璃']) {
      await choose(page, 'radio', name); await slider.focus(); await page.keyboard.press('End');
      verify(`${name}: opacity reaches 100 by keyboard`, await slider.inputValue() === '100');
      await page.keyboard.press('Home');
      verify(`${name}: opacity reaches 0 without dimming foreground`, await slider.inputValue() === '0' && await page.locator('.sunny-glass-opacity-preview [data-sunny-glass]').evaluate(el => getComputedStyle(el).opacity === '1'));
      await page.getByRole('button', { name: '恢复默认 · 11%', exact: true }).click();
      await page.locator('.sunny-picker[data-sunny-glass]').waitFor();
      verify(`${name}: optical surface is preserved and opaque extension is absent`, await page.locator('.sunny-picker').evaluate(el => el.hasAttribute('data-glass-renderer') && !el.hasAttribute('data-sunny-material')));
    }
    await page.emulateMedia({ forcedColors: 'active' });
    verify('glass forced-colors fallback remains solid', await page.locator('.sunny-glass-opacity-preview [data-sunny-glass]').evaluate(el => getComputedStyle(el).backdropFilter === 'none'));
    await page.emulateMedia({ forcedColors: 'none' });
    await closePicker(page);
    verify('no browser runtime errors', report.pageErrors.length === 0, report.pageErrors);
    report.success = true;
    console.log(`PASS: ${actual.length} unchanged computed-style combinations; ${selectedStyles.length} refined combinations; ${report.checks.length} checks.`);
  } catch (error) {
    report.success = false; report.failure = error.stack || String(error);
    throw error;
  } finally {
    fs.writeFileSync(path.join(output, 'checks.json'), JSON.stringify(report, null, 2) + '\n');
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
