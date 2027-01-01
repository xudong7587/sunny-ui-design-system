import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const assets = "skills/sunny-ui-design/assets/appearance";
// Browser bundlers share the same CSS module IDs even when a host imports both
// React entries and their explicit stylesheets. Node and SSR load only ESM.
function libraryEntries() {
  return {
    name: "sunny-ui:library-entries",
    enforce: "pre",
    transform(source, id) {
      if (!id.endsWith("/" + assets + "/appearance.css")) return;
      const controls = '@import "./glass-controls.css";';
      if (!source.includes(controls)) this.error("Check the Studio control stylesheet import");
      return source.replace(controls, "");
    },
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const emit = (fileName, source) => this.emitFile({ type: "asset", fileName, source });
        const parts = ["appearance-base.css", "control-styles.css"];
        // Keep one self-contained CSS file for plain CSS @import, SSR and direct links.
        emit("appearance.css", parts.map(file => bundle[file].source).join("\n"));
        emit("styles.browser.js", parts.map(file => `import "./${file}";\n`).join(""));
        for (const [entry, style] of [["sunny-ui", "styles.browser.js"], ["glass-controls", "control-styles.css"]]) {
          const chunk = bundle[entry + ".js"];
          // Rollup strips source directives. Restore the React boundary on public entries only.
          chunk.code = '"use client";\n' + chunk.code;
          emit(entry + ".browser.js", `"use client";\nimport "./${style}";\nexport * from "./${entry}.js";\n`);
        }
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), mode === "library" && libraryEntries()],
  build: mode === "library" ? {
    cssCodeSplit: true,
    lib: {
      entry: {
        "appearance-base": assets + "/appearance.css",
        "control-styles": assets + "/glass-controls.css",
        "dom-styles": assets + "/liquid-glass.css",
        "sunny-ui": "src/index.ts",
        "liquid-glass": assets + "/liquid-glass.ts",
        "glass-controls": assets + "/GlassControls.ts",
      },
      formats: ["es"],
      fileName: (_format, name) => name + ".js",
    },
    rollupOptions: {
      external: ["react", "react/jsx-runtime", "react-dom", "@phosphor-icons/react", /^@ui-sdk\//],
    },
  } : {
    outDir: "dist-demo",
    // Keep framework and optics cacheable between changes to the examples.
    rollupOptions: { output: { manualChunks: {
      react: ["react", "react-dom/client"],
      "ui-sdk": ["button", "input", "slider", "switch", "checkbox", "toolbar", "segmented-control"]
        .map(name => "@ui-sdk/react/" + name),
      "glass-engine": [assets + "/glass-ui/engine.ts", assets + "/glass-ui/dom-snapshot.ts"],
    } } },
  },
}));
