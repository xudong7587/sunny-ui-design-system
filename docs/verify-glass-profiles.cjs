// Run against pnpm dev. Keep the Vite preamble, without mounting the demo or its canvases.
const assert = require("node:assert/strict");
const { chromium, launchOptions } = require("./local-browser.cjs");
const base = process.env.SUNNY_UI_TEST_URL || "http://127.0.0.1:5362/";

(async () => {
  const browser = await chromium.launch(launchOptions);
  try {
    const page = await browser.newPage({ viewport: { width: 380, height: 240 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/demo/main.tsx*", route => route.fulfill({ contentType:"text/javascript", body:"export {}" }));
    await page.goto(base);
    const mount = () => page.evaluate(async () => {
      const { configureStudio, configureAppearance, useStudioAppearance } = await import("/skills/sunny-ui-design/assets/appearance/AppearancePicker.tsx");
      const { default: React } = await import("/@id/react");
      const { default: { createRoot } } = await import("/@id/react-dom/client");
      const { default: { flushSync } } = await import("/@id/react-dom");
      const html = document.documentElement;
      configureStudio({ storagePrefix:"fresh" });
      const studio = html.dataset.material;
      configureAppearance({ storagePrefix:"fresh" });
      const classic = html.dataset.material;
      configureStudio({ storagePrefix:"existing", initialMaterial:"glass2" });
      let profile;
      function Probe() { profile = useStudioAppearance(); return null; }
      const app = createRoot(document.querySelector("#root"));
      flushSync(() => app.render(React.createElement(Probe)));
      window.profile = (material, values) => {
        if (material) flushSync(() => profile.change("material", material));
        if (values) {
          const [highlight, opacity, card, ink] = values;
          flushSync(() => profile.setGlass({ highlight, opacity }));
          flushSync(() => profile.setCardOpacity(card));
          flushSync(() => profile.setDynamicInk(ink));
        }
        const { dock, cardOpacity, dynamicInk } = profile;
        return [profile.material, dock.highlight, dock.opacity, cardOpacity, dynamicInk];
      };
      return [studio, classic, window.profile()];
    });
    await page.evaluate(() => Object.assign(localStorage, {
      "existing-material":"glass", "existing-glass-highlight":"81", "existing-glass-opacity":"34",
      "existing-card-opacity":"21", "existing-glass-ink":"true",
    }));
    const read = (name, values) => page.evaluate(([id, patch]) => window.profile(id, patch), [name, values]);
    const old = ["glass", 81, 34, 21, true];
    const next = ["glass2", 0, 63, 14, true];
    const revised = ["glass", 9, 0, 42, false];
    assert.deepEqual(await mount(), ["clear", "soft", old]);
    assert.deepEqual(await read("glass2"), ["glass2", 17, 0, 0, false]);
    assert.deepEqual(await read(null, next.slice(1)), next);
    assert.deepEqual(await read("glass"), old);
    assert.deepEqual(await read(null, revised.slice(1)), revised);
    assert.deepEqual(await read("glass2"), next);
    await page.reload();
    assert.deepEqual(await mount(), ["clear", "soft", next]);
    assert.deepEqual(await read("glass"), revised);
    await page.reload();
    assert.deepEqual(await mount(), ["clear", "soft", revised]);
    assert.deepEqual(await read("glass2"), next);

    // Start with no global installer so a leaked listener cannot be hidden by another owner.
    await page.reload();
    await page.evaluate(async () => {
      await import("/skills/sunny-ui-design/assets/appearance/liquid-glass.css");
      const { installLiquidGlass } = await import("/skills/sunny-ui-design/assets/appearance/liquid-glass.ts");
      document.body.style.height = "100vh";
      const root = document.querySelector("#root");
      root.dataset.material = "glass2";
      window.stopGlass = installLiquidGlass(root,".host-action");
      const host = window.surface = document.createElement("div");
      host.style.cssText = "width:160px;height:44px;border-radius:13px";
      host.dataset.sunnySurface = "";
      root.append(host);
    });
    const ready = () => page.waitForFunction(() => window.surface.matches('[data-sunny-glass="glass2"][data-glass-ready]') &&
      window.surface.querySelectorAll("canvas[data-sunny-layer]").length === 1);
    const clean = () => page.waitForFunction(() => !window.surface.querySelector("canvas") &&
      !window.surface.matches("[data-glass-ready],[data-glass-host],[data-sunny-glass],[data-glass-renderer]"));
    await ready();
    await page.evaluate(() => document.documentElement.dataset.low = "true");
    await page.waitForFunction(() => window.surface.dataset.glassRenderer === "blur" &&
      !window.surface.matches("[data-glass-ready],[data-glass-host]") && !window.surface.querySelector("canvas"));
    await page.evaluate(() => delete document.documentElement.dataset.low);
    await ready();
    await page.evaluate(() => window.surface.remove());
    await clean();
    await page.evaluate(() => document.querySelector("#root").append(window.surface));
    await ready();
    await page.evaluate(() => delete window.surface.dataset.sunnySurface);
    await clean();
    await page.evaluate(() => window.surface.className = "host-action");
    await ready();
    await page.evaluate(() => window.stopGlass());
    await clean();
    assert.equal(await page.evaluate(() => window.surface.style.borderRadius), "13px");
    assert.deepEqual(errors, []);
    console.log("PASS clear/soft defaults, independent glass/glass2 edits and reloads, DOM add, suspend, resume, remove and dispose");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
