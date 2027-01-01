import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const assets = "skills/sunny-ui-design/assets/appearance";
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: mode === "library" ? {
    lib: {
      entry: {
        "sunny-ui": "src/index.ts",
        "liquid-glass": assets + "/liquid-glass.ts",
        "glass-controls": assets + "/GlassControls.ts",
      },
      formats: ["es"],
      fileName: (_format, name) => name + ".js",
      cssFileName: "appearance",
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
