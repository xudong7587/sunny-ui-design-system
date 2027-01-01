// Offline, reproducible import of the pinned official registry. Fetching is a separate step.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { splitLayer, splitSurface } from "./split-glass-layer.mjs";
import { compile } from "tailwindcss";

const registry = readFileSync(process.argv[2]);
const sha = "6fb94058b91ecd85fe7495afd4c0e1b5405c4912dc066a1eb5e2c355ef9de49b";
if (createHash("sha256").update(registry).digest("hex") !== sha) throw Error("Review the updated registry before importing it.");
const base = fileURLToPath(new URL("../skills/sunny-ui-design/assets/appearance/glass-ui/", import.meta.url));
const classes = new Set();
const check = process.argv.includes("--check");
function save(name, text) {
  const path = join(base, name);
  if (check) {
    if (readFileSync(path, "utf8") !== text) throw Error(name + " differs from pinned import");
  } else {
    if (existsSync(path) && readFileSync(path, 'utf8') === text) return;
    mkdirSync(dirname(path), {recursive:true});
    writeFileSync(path, text);
  }
}

for (const { path, content } of JSON.parse(registry).files) {
  const name = path.replace(/^src\/components\/liquid-glass\//, "");
  if (!/^[\w/-]+\.tsx?$/.test(name) || name.startsWith("/")) throw Error(path);
  // Only scan string tokens, not the shaders or documentation comments.
  const source = ts.createSourceFile(name, content, ts.ScriptTarget.Latest);
  function visit(node) {
    if ((ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) && !node.text.includes("\n")) {
      for (const token of node.text.split(/\s+/)) classes.add(token);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  // A marker on each styled element also covers portals, slots and render-as-child.
  // No wrapper, no global utility rules, no edits to the shaders or their constants.
  const scoped = name.endsWith(".tsx") ? content
    .replace(/^(?!\s*\/\/)(.*?\bclassName(?:="|=\{`|: [`']))/gm, "$1sui-lg ")
    .replace(/className=\{([\w. ?:]+)\}/g, 'className={`sui-lg ${($1) ?? ""}`}') : content;
  // Pass through existing layer options and support localized values (e.g. 17%, 舒展).
  let output = scoped;
  if (name === "glass-surface.tsx") output = splitSurface(output, save);
  if (name === "glass-layer.tsx") output = splitLayer(output, save);
  // Avoid shadowing the public SDK types when emitting library declarations.
  if (name === "glass-dialog.tsx") output = output
    .replace("Title: DialogTitle } = useContext", "Title } = useContext")
    .replace("return <DialogTitle ", "return <Title ")
    .replace("Description: DialogDescription } = useContext", "Description } = useContext")
    .replace("return <DialogDescription ", "return <Description ");
  if (name === "glass-button.tsx") output = output
    .replace("type GlassMaterial }", "type GlassMaterial, type GlassOptics }")
    .replace("  tint?: number", "  tint?: number\n  optics?: GlassOptics\n  blur?: number")
    .replace("  tint,\n  pull", "  tint, optics, blur,\n  pull")
    .replace("tint === undefined &&", "tint === undefined && !optics && blur === undefined &&")
    .replace("tint={tint} pull", "tint={tint} optics={optics} blur={blur} pull");
  if (name === "controls/RangeSlider.tsx") output = output
    .replace("  showValue?: boolean", "  showValue?: boolean\n  valueText?: string")
    .replace("  showValue = true,", "  showValue = true, valueText,")
    .replace("{showValue && <GlassCounter", "{showValue && valueText != null && <output>{valueText}</output>}\n          {showValue && valueText == null && <GlassCounter")
    .replace("largeStep={(max - min) / 10}", "largeStep={Math.max(step, (max - min) / 10)}\n        format={valueText == null ? undefined : () => valueText}");
  if (name === "controls/Switch.tsx") output = output
    .replace("      id={id}", "      id={id}\n      aria-label={label || undefined}\n      aria-describedby={description ? id + '-description' : undefined}")
    .replace("{description && <span ", "{description && <span id={id + '-description'} ");
  save(name, output.replace(/[ \t]+$/gm, "").replace(/\n{2,}$/, "\n"));
}

const require = createRequire(import.meta.url);
const theme = readFileSync(require.resolve("tailwindcss/theme.css"), "utf8");
const tw = await compile(theme.replace("@theme default", "@theme inline") + `
@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *, .dark, .dark *));
@tailwind utilities;`);
const css = tw.build([...classes].sort())
  // Mark the utility class itself, even after @media indentation, :is( or an
  // ancestor attribute. Leave subsequent descendant and group selectors alone.
  .replace(/^([^@.{}\n]*?)\.([^{}\n]*\{)$/gm, "$1:where(.sui-lg).$2")
  .replace("*, ::before, ::after, ::backdrop", ".sui-lg, .sui-lg::before, .sui-lg::after")
  .replaceAll("--tw-", "--sui-tw-");
save("utilities.css", "/* Generated by docs/import-glass-controls.mjs. No global Preflight. */\n" + css);
