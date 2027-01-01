// Build both examples for direct local viewing. Do not depend on a dev server or a CDN.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve, join } from "node:path";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const output = resolve(process.argv[2] ?? ".local-tests/controls-2.4/SunnyUI.html");
const result = await build({
  configFile: false,
  plugins: [react()],
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    write: false, target: "es2022", modulePreload: false, cssCodeSplit: false,
    lib: { entry: "demo/main.tsx", formats: ["iife"], name: "SunnyUIDemo" },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const files = [result].flat().flatMap(r => r.output);
const js = files.find(f => f.type === "chunk")?.code;
const css = files.find(f => f.fileName.endsWith(".css"))?.source;
if (!js || !css || files.length !== 2) throw Error("Unexpected offline assets: " + files.map(f => f.fileName));

const read = path => readFileSync(path, "utf8");
const assets = "skills/sunny-ui-design/assets/appearance/";
const fromDom = createRequire(import.meta.resolve("react-dom"));
const licenses = [
  "Sunny UI · GPL-3.0-only", read("LICENSE"),
  ...["react","react-dom","@phosphor-icons/react","@ui-sdk/core","@ui-sdk/react"].map(pkg => pkg + "\n" + read("node_modules/"+pkg+"/LICENSE")),
  "scheduler", read(join(dirname(fromDom.resolve("scheduler")), "LICENSE")),
  read(assets+"liquid-glass-NOTICE.txt"), read(assets+"liquid-glass-LICENSE.txt"),
  "Liquid Glass UI", read(assets+"glass-ui/LICENSE.txt"), read(assets+"glass-ui/Tailwind-LICENSE.txt"),
  read(assets+"glass-ui/glass-surface.tsx").split("\n").slice(28,49).join("\n"),
  read(assets+"glass-ui/glass-wave-renderer.ts").split("\n").slice(8,20).join("\n"),
].join("\n\n");
const html = read("index.html")
  .replace("</head>", () => "<style>"+css+"</style></head>")
  .replace(/<script type="module"[^>]*><\/script>/, () =>
    '<script type="text/plain" id="third-party-notices">' + licenses + "</script>\n<script>" +
    js.replace(/<\/script/gi, "<\\/script") + "</script>");
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, html);
console.log(output);
