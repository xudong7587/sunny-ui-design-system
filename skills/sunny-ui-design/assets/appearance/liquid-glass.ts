/** Sunny UI uses Liquid Glass UI's own layer in both the React and plain DOM entry points. */
import { enhanceLiquidGlass as enhanceClassicGlass } from "./classic-glass";
import { getGlassEngine } from "./glass-ui/engine";
import { mountGlassLayer, type GlassLayerOptions, type GlassOptics } from "./glass-ui/layer-runtime";

export type GlassVariant = "glass" | "glass2" | "frosted" | "aurora";
export type GlassRenderer = "refracted" | "blur" | "solid";
export interface GlassOptions {
  variant?: GlassVariant;
  renderer?: "auto" | "refracted" | "blur";
  radius?: number;
  /** Tint from 0 to 1. Unset uses the Studio card opacity. */
  tint?: number;
  blur?: number;
  optics?: GlassOptics;
  /** Enable only when the background itself is animated. */
  live?: boolean;
  swell?: boolean;
  /** Ignore foreground content that should not be reflected inside this surface. */
  except?: string;
}
const access = "(forced-colors: active), (prefers-reduced-transparency: reduce)";
const variants = new Set(["glass2","glass", "frosted", "aurora"]);

export function glassRenderer(preference: GlassOptions["renderer"] = "auto"): GlassRenderer {
  if (typeof window === "undefined" || matchMedia(access).matches) return "solid";
  if (preference !== "blur" && getGlassEngine()) return "refracted";
  return CSS.supports("backdrop-filter", "blur(2px)") || CSS.supports("-webkit-backdrop-filter", "blur(2px)") ? "blur" : "solid";
}

/** Map Studio's persisted percentages once, including their zero endpoints. */
export function glassFrostPx(frost: number) {
  return Number((.04 * frost + .0008 * frost ** 2).toFixed(2));
}
export function studioOptics({highlight, shadow, depth}: {highlight:number; shadow:number; depth:number}) {
  const light = Math.sqrt(highlight / 17);
  return { light, refraction:depth / 66, shadow:shadow / 59, clearBlur:0, clearBlurEdge:0,
    rimShine: Math.min(1, light * .68), cursorLight:highlight > 0, pointerLight:highlight > 0 };
}

const mounted = new WeakMap<HTMLElement, () => void>();

/** One view per host. The upstream engine shares its WebGL2 context across all views. */
export function bindLiquidGlass(element: HTMLElement, initial: GlassOptions = {}) {
  mounted.get(element)?.();
  if (initial.variant !== "glass2") {
    let current=initial;
    let stop = enhanceClassicGlass(element,{variant:initial.variant,renderer:initial.renderer,radius:initial.radius});
    const dispose = () => {
      if (mounted.get(element) !== dispose) return;
      mounted.delete(element);
      stop();
    };
    mounted.set(element,dispose);
    return {
      update(next: GlassOptions) {
        if (mounted.get(element) !== dispose || next.variant === "glass2") return;
        if (next.variant === current.variant && next.renderer === current.renderer && next.radius === current.radius) return;
        stop();
        current = next;
        stop = enhanceClassicGlass(element,{variant:next.variant,renderer:next.renderer,radius:next.radius});
      },
      dispose,
    };
  }
  const root = document.documentElement;
  const attrs = ["data-sunny-glass","data-glass-renderer","data-glass-host","data-glass-ready","data-glass-tone"];
  const before = attrs.map(name => [name,element.getAttribute(name)] as const);
  const style = element.style;
  const keys = ["--sunny-glass-inner-radius","--sunny-glass-opacity","--sunny-lens-blur","--sunny-lens-light","--sunny-lens-depth","border-radius"];
  const previous = keys.map(k => [k, style.getPropertyValue(k), style.getPropertyPriority(k)] as const);
  const media = matchMedia(access);
  const canvas = document.createElement("canvas");
  canvas.dataset.sunnyLayer = "";
  canvas.setAttribute("aria-hidden","true");
  canvas.style.cssText = "position:absolute;z-index:-1;pointer-events:none;max-width:none;width:0;height:0";
  let layer: ReturnType<typeof mountGlassLayer> = null;
  let options = initial, closed = false, frame = 0;
  const release = () => {
    layer?.dispose();
    layer = null;
    canvas.remove();
    element.removeAttribute("data-glass-host");
  };
  function apply() {
    frame = 0;
    if (closed) return;
    const {variant="glass2", renderer, radius, live=false, swell=element.matches("button,a[href]")} = options;
    element.dataset.sunnyGlass = variant;
    if (radius != null) style.borderRadius = Math.max(0,radius)+"px";
    const css = getComputedStyle(element);
    const corner = Math.min(parseFloat(css.borderTopLeftRadius) || 0,element.offsetWidth/2,element.offsetHeight/2);
    const inset = (parseFloat(css.paddingTop)||0) + (parseFloat(css.borderTopWidth)||0);
    if (!element.matches("button,a")) style.setProperty("--sunny-glass-inner-radius",Math.max(0,corner-inset)+"px");
    const base = parseFloat(css.getPropertyValue("--sunny-glass-user-opacity"));
    const tint = Math.max(0, Math.min(1,options.tint ?? (Number.isFinite(base) ? base/100 : .11)));
    const blur = Math.max(0,options.blur ?? (parseFloat(css.getPropertyValue("--sunny-optics-blur")) || 0));
    const optics: GlassOptics = {
      bendMode:swell ? "bezel" : "radial", shadowFlush:!swell,
      ...(swell ? {bendDepth:.36} : {bendDepth:.7,bendCurve:12,dispersion:0,magnify:0,saturation:1.5,bevel:.36}),
      ...studioOptics({
        highlight:Number(css.getPropertyValue("--sunny-optics-highlight") || 17),
        shadow:Number(css.getPropertyValue("--sunny-optics-shadow") || 59),
        depth:Number(css.getPropertyValue("--sunny-optics-depth") || 66),
      }),
      ...options.optics,
    };
    style.setProperty("--sunny-glass-opacity",Number((100*tint).toFixed(3))+"%");
    style.setProperty("--sunny-lens-blur",blur+"px");
    style.setProperty("--sunny-lens-light",String(optics.light??1));
    style.setProperty("--sunny-lens-depth",String(optics.refraction??1));
    const low = root.dataset.low==="true" || root.dataset.playing==="true" || root.dataset.glassSuspended==="true";
    const mode = glassRenderer(low ? "blur" : renderer);
    element.dataset.glassRenderer = mode;
    if (mode !== "refracted") { release(); return; }
    // A zero-frost sheet must not reproduce the underlying text over its own labels.
    const except = options.except ?? (element.closest("[popover],dialog,.sunny-dock-face") ? ".sunny-main,.sunny-footer" : "[popover],dialog,.sunny-dock-face");
    const tune: GlassLayerOptions = {tint, blur, optics, surface:"liquid", live, swell, except};
    if (layer) { layer.update(tune); return; }
    element.dataset.glassHost = "";
    element.prepend(canvas);
    layer = mountGlassLayer(canvas, tune);
    if (!layer) { release(); element.dataset.glassRenderer = "blur"; }
  }
  function schedule() { if (!closed && !frame) frame=requestAnimationFrame(apply); }
  const resize = new ResizeObserver(schedule);
  resize.observe(element);
  const settings = new MutationObserver(schedule);
  settings.observe(root,{attributes:true,attributeFilter:["data-theme","data-material","data-corner","data-color","data-low","data-playing","data-glass-suspended","style"]});
  media.addEventListener("change", schedule);
  element.addEventListener("toggle", schedule);
  function dispose() {
    if (closed) return;
    closed=true;
    mounted.delete(element);
    cancelAnimationFrame(frame);
    media.removeEventListener("change", schedule);
    element.removeEventListener("toggle", schedule);
    resize.disconnect();
    settings.disconnect();
    release();
    for (const [name,value] of before) {
      if (value == null) element.removeAttribute(name);
      else element.setAttribute(name,value);
    }
    for (const [key,value,priority] of previous) {
      if (value) style.setProperty(key,value,priority);
      else style.removeProperty(key);
    }
  }
  mounted.set(element,dispose);
  apply();
  return { update(next: GlassOptions) { options=next; schedule(); }, dispose };
}

export function enhanceLiquidGlass(element: HTMLElement, options: GlassOptions = {}) {
  return bindLiquidGlass(element,options).dispose;
}

/** Supports dynamic native dialogs, toolbars and explicitly opted-in standalone hosts. */
export function installLiquidGlass(root: HTMLElement = document.documentElement, glass2Selector = "") {
  // Reject invalid selectors during setup, before installing observers.
  const extra = glass2Selector.trim();
  if (extra) root.matches(extra);
  const surfaces = new Map<HTMLElement, {variant:GlassVariant; dispose:()=>void}>();
  let queued=0;
  function scan() {
    queued=0;
    const material=root.dataset.material;
    const active=material && variants.has(material);
    const chrome=".topbar,.sunny-picker,.task-dialog,dialog.detail";
    const selector=material==="glass2"
      ? [chrome, ".sunny-editor", "[data-sunny-surface]", ".sunny-studio button.btn",
         ".sunny-studio button.icon-btn", ".sunny-studio .sunny-glass-open", ".sunny-studio .seg button",
         ".sunny-studio-top nav button[aria-current]", ".sunny-sections button[aria-pressed=true]",
         ".sunny-studio .appearance-btn", ".sunny-studio .sunny-dock-face button[aria-current]",
         ".sunny-studio .sunny-dock-face button[aria-expanded=true]",extra].filter(Boolean).join(",")
      : chrome;
    const found=new Set(active ? root.querySelectorAll<HTMLElement>(selector) : []);
    for (const [node,entry] of surfaces) {
      if (!found.has(node) || entry.variant!==material) { entry.dispose(); surfaces.delete(node); }
    }
    for (const node of found) {
      if (surfaces.has(node) || mounted.has(node) || node.hasAttribute("data-glass-host") || node.matches(".sui-lg,[data-sunny-card],input,textarea,select,img,video,canvas,svg,br,hr")) continue;
      const variant=material as GlassVariant;
      surfaces.set(node,{variant,dispose:enhanceLiquidGlass(node,{variant})});
    }
  }
  const observer=new MutationObserver(()=>{if(!queued) queued=requestAnimationFrame(scan);});
  observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:["data-material","data-sunny-surface","aria-current","aria-expanded","aria-pressed",...(extra ? ["class"] : [])]});
  scan();
  return ()=>{observer.disconnect(); cancelAnimationFrame(queued); for(const entry of surfaces.values())entry.dispose(); surfaces.clear();};
}
