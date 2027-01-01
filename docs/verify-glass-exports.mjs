// After pnpm build. This script can also be copied to a consumer of the packed tarball.
// Add --consumer for in-memory checks with the host's TypeScript and Vite.
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import * as modules from "node:module";
import { fileURLToPath } from "node:url";

const pkg = "@xudong7587/sunny-ui-design-system";
const native = pkg + "/liquid-glass";
const controls = pkg + "/glass-controls";
// Load the DOM entry before React and reject even transitive UI framework imports.
const hooks = modules.registerHooks?.({
  resolve(id, ctx, next) {
    assert(!/^(react(?:-dom)?|@ui-sdk|@phosphor-icons)(?:\/|$)/.test(id), "DOM import loaded " + id);
    return next(id, ctx);
  },
});
const dom = await import(native);
hooks?.deregister();
for (const name of ["glassRenderer", "enhanceLiquidGlass", "installLiquidGlass"]) {
  assert.equal(typeof dom[name], "function", name);
}
const studio = await import(pkg);
const glass = await import(controls);
for (const id of [pkg, controls]) {
  const js = await readFile(new URL(import.meta.resolve(id)), "utf8");
  assert.match(js, /^["']use client["']/, id);
}
const components = [
  "GlassButton", "GlassActionButton", "GlassTabs", "GlassTabBar", "GlassBadge",
  "GlassSlideToConfirm", "GlassCard", "RangeSlider", "Switch", "Checkbox",
  "GlassSelect", "GlassButtonGroup", "GlassDropdownMenu", "GlassPopover", "GlassMenu",
  "GlassSearch", "GlassInput", "GlassDialog", "GlassAccordion", "GlassToaster",
  "GlassDateReel", "sweepPage",
];
for (const key of components) assert.equal(typeof glass[key], "function", key);
for (const [key, value] of Object.entries(glass)) assert.equal(studio[key], value, key);
for (const key of ["configureStudio", "StudioShell", "StudioButton", "StudioSearch", "StudioSlider", "useStudioGlassControls"]) {
  assert.equal(typeof studio[key], "function", key);
}
const styles = [pkg + "/styles.css", controls + ".css", native + ".css"];
for (const id of styles) {
  const file = new URL(import.meta.resolve(id));
  assert(file.pathname.endsWith(".css"), id);
  await access(file);
}
console.log("PASS", components.length, "controls,", Object.keys(glass).length, "shared exports, React entries, native glass and styles");

if (process.argv.includes("--consumer")) {
  const { default: ts } = await import("typescript");
  const { build } = await import("vite");
  const entry = fileURLToPath(new URL("./sunny-consumer.ts", import.meta.url)).replaceAll("\\", "/");
  const example = `
    import { StudioShell } from "${pkg}";
    import { GlassButton } from "${controls}";
    import { enhanceLiquidGlass } from "${native}";
    ${styles.map(id => `import "${id}";`).join("\n")}
    export { StudioShell, GlassButton, enhanceLiquidGlass };
  `;
  const options = {
    strict: true, noEmit: true, noUncheckedSideEffectImports: true,
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX, types: [],
  };
  const host = ts.createCompilerHost(options);
  const read = host.readFile;
  host.readFile = path => path === entry ? example : read(path);
  const errors = ts.getPreEmitDiagnostics(ts.createProgram([entry], options, host));
  assert.equal(errors.length, 0, ts.formatDiagnostics(errors, host));

  async function bundledCss(source, extension = "js") {
    const input = entry.replace(/\.ts$/, "." + extension);
    const { output } = await build({
      configFile: false, logLevel: "error", publicDir: false,
      plugins: [{
        name: "sunny-consumer", enforce: "pre",
        resolveId: id => id === input ? input : null,
        load: id => id === input ? source : null,
      }],
      build: {
        write: false, minify: false, cssMinify: false,
        rollupOptions: { input, external: [/^react(?:-dom)?(?:\/|$)/, /^@ui-sdk\//, /^@phosphor-icons\//] },
      },
    });
    return output.filter(file => file.fileName.endsWith(".css")).map(file => file.source).join("\n");
  }
  const root = `import { StudioShell } from "${pkg}"; console.log(StudioShell);`;
  const sub = `import { GlassButton } from "${controls}"; console.log(GlassButton);`;
  const mixed = `${root} ${sub} import "${styles[0]}"; import "${styles[1]}";`;
  for (const [name, source, full, ext] of [
    ["root", root, true], ["controls", sub, false], ["both + explicit CSS", mixed, true],
    ["CSS @import", `@import "${styles[0]}";`, true, "css"],
  ]) {
    const css = await bundledCss(source, ext);
    assert.equal(css.split(".sui-lg.sunny-action-primary").length - 1, 1, name + " control stylesheet");
    assert.equal(css.includes(".sunny-picker:popover-open"), full, name + " Studio stylesheet");
  }
  console.log("PASS strict CSS types, browser imports, shared CSS, standalone CSS @import");
}
