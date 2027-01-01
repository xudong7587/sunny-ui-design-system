// Run after pnpm build. Use only public package paths so this can also run in a consumer.
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import * as studio from "@xudong7587/sunny-ui-design-system";
import * as glass from "@xudong7587/sunny-ui-design-system/glass-controls";
import { glassRenderer } from "@xudong7587/sunny-ui-design-system/liquid-glass";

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
assert.equal(typeof glassRenderer, "function");
for (const path of ["styles.css", "glass-controls.css", "liquid-glass.css"]) {
  await access(new URL(import.meta.resolve("@xudong7587/sunny-ui-design-system/" + path)));
}
console.log("PASS", components.length, "controls,", Object.keys(glass).length, "shared exports, Studio, classic glass and styles");
