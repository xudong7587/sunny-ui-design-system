// Regenerate the six CSS-only SVG fallbacks from the same pure renderer used at runtime.
// Uses the project's pinned TypeScript; no browser, service or network access is needed.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const directory = path.resolve(__dirname, '../skills/sunny-ui-design/assets/appearance');
function compile(name, requireLocal) {
  const exports = {};
  const source = fs.readFileSync(path.join(directory, name + '.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  new Function('require', 'exports', outputText)(requireLocal, exports);
  return exports;
}
const presets = compile('presets', name => { throw new Error('Unexpected dependency: ' + name); });
const material = compile('material-refinements', name => {
  if (name === './presets') return presets;
  throw new Error('Unexpected dependency: ' + name);
});
fs.mkdirSync(path.join(directory, 'textures'), { recursive: true });
for (const id of ['marble', 'metal', 'linen']) for (const theme of ['light', 'dark']) {
  fs.writeFileSync(path.join(directory, 'textures', `${id}-${theme}.svg`), material.createMaterialFaceSvg(id, theme, 512, 320) + '\n');
}
console.log('Generated 6 static material SVGs (512 × 320).');
