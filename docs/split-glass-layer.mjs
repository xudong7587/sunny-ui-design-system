// Extract the upstream layer effect once. Both React and DOM hosts bind this same view,
// cache, measurement queue and shader. Boundaries are pinned to the reviewed registry.
function sections(source, ...anchors) {
  const parts = [];
  let from = 0;
  for (const marker of anchors) {
    const to = source.indexOf(marker, from);
    if (to < 0) throw Error("Missing glass source boundary: " + marker);
    parts.push(source.slice(from, to));
    from = to;
  }
  return [...parts, source.slice(from)];
}

export function splitSurface(source, save) {
  const [header, react, types, provider, constants, hook, face] = sections(source,
    "import { createContext", "import { clamp,", "const SurfaceContext =",
    "/** Lengths in CSS px", "/** The dark tint of a surface", "/** The face of glass this large.");
  // Keep the MIT notice with the optics as well as in the original component.
  save("surface-runtime.ts", header.replace("'use client'\n\n", "") + types + constants + face);
  return header + react + `import { DEFAULT_SURFACE, PANEL_DARK, type GlassPanelDark, type GlassSurface } from './surface-runtime'
export * from './surface-runtime'

` + provider + hook;
}

// The shader and its cache use local CSS pixels. DOMRect, scrolling and the snapshot
// walk use viewport pixels. Convert at their boundary, not by dividing by the host's
// bounding width, which also includes the engine's animated hover and pull transforms.
function zoomAwareSnapshot(effect) {
  function patch(before, after) {
    if (effect.split(before).length !== 2) throw Error("Unknown glass snapshot boundary: " + before);
    effect = effect.replace(before, after);
  }
  patch("    lx: 0,", "    zoom: 1,\n    lx: 0,");
  patch("      const rect = host.getBoundingClientRect()", `      const rect = host.getBoundingClientRect()
      // CSS zoom changes the DOM sampling footprint, independently of the lens springs.
      const zoom = host.currentCSSZoom || 1
      if (page.zoom !== zoom) {
        page.zoom = zoom
        page.stale = true
      }
      const originOf = (r: DOMRect) => ({
        left: r.left + (r.width - w * zoom) / 2,
        top: r.top + (r.height - h * zoom) / 2,
      })`);
  patch("const box = { left: r.left + (r.width - w) / 2 - padX, top: r.top + (r.height - h) / 2 - padTop, width: w + 2 * padX + spare, height: h + padTop + padBottom }",
    `const origin = originOf(r)
            const box = { left: origin.left - padX * zoom, top: origin.top - padTop * zoom,
              width: (w + 2 * padX + spare) * zoom, height: (h + padTop + padBottom) * zoom }
            if (zoom !== 1) around.scale(1 / zoom, 1 / zoom)`);
  patch("document.body, box, reach, {", "document.body, box, reach * zoom, {");
  patch("const lx = r.left + (r.width - w) / 2\n                const ly = r.top + (r.height - h) / 2",
    "const { left: lx, top: ly } = originOf(r)");
  patch("const region = { left: lx - padX, top: ly - padTop, right: lx + w + padX, bottom: ly + h + padBottom }",
    `const region = { left: lx - padX * zoom, top: ly - padTop * zoom,
                  right: lx + (w + padX) * zoom, bottom: ly + (h + padBottom) * zoom }`);
  patch("const dx = lx - page.lx + scrollX - page.sx", "const dx = (lx - page.lx + scrollX - page.sx) / zoom");
  patch("const dy = ly - page.ly + scrollY - page.sy", "const dy = (ly - page.ly + scrollY - page.sy) / zoom");
  patch("left: region.left - rx, top: region.top - ry, right: region.right + rx, bottom: region.bottom + ry",
    "left: region.left - rx * zoom, top: region.top - ry * zoom, right: region.right + rx * zoom, bottom: region.bottom + ry * zoom");
  patch("pc2.setTransform(at.a, at.b, at.c, at.d, at.e + ex, at.f + ey)",
    "pc2.setTransform(at.a / zoom, at.b / zoom, at.c / zoom, at.d / zoom, at.e + ex, at.f + ey)");
  patch("right: lx + w, bottom: ly + h", "right: lx + w * zoom, bottom: ly + h * zoom");
  patch("left: b.left - lx, top: b.top - ly, right: b.right - lx, bottom: b.bottom - ly",
    "left: (b.left - lx) / zoom, top: (b.top - ly) / zoom, right: (b.right - lx) / zoom, bottom: (b.bottom - ly) / zoom");
  return effect;
}

export function splitLayer(source, save) {
  const [header, runtime, components, resolution, hook, effect, tail] = sections(source,
    "import { drawAround,", "/** The CSS the glass relies on.", "  const surfaced = material",
    "  const canvasRef = useRef", "  useEffect(() => {\n    const canvas = canvasRef.current",
    "  }, [material, backdrop, live,");
  const [effectSetup, effectBody] = sections(effect, "    const host = canvas?.parentElement");
  if (!effectSetup.includes("const canvas = canvasRef.current")) throw Error("Unknown glass effect setup");

  const fields = "tint, blur, covers, optics, restHeight, surfaced, surfacedDark, floating, amount, dye, adaptive, squircle";
  const options = "material, backdrop, live, roomX, roomY, fixedWidth, except, trigger, disabled, swell, flash, pull";
  const signals = "tuneRef, dropletRef, pokeRef, pulseRef, pulseHoldRef, nodRef";

  save("layer-runtime.ts", `// Liquid Glass UI (MIT), see LICENSE.txt and NOTICE.txt.
// Shared React/DOM view generated by docs/import-glass-controls.mjs.
` + runtime
    .replace(/^(?:  (?:TEMPO_CSS|onGlassTempo|tempoOf|type GlassTempo),)\n/gm, "")
    .replace("labelsOn, useGlassSurface,", "labelsOn,")
    .replace("from './glass-surface'", "from './surface-runtime'") +
`export function resolveLayer({
  material = 'clear', surface: around = 'liquid', darkSurface, look,
  tint: ownTint, blur: ownBlur, optics, restHeight, floating = false,
}: GlassLayerProps) {
${resolution}  return { ${fields} }
}

type Ref<T> = { current: T }
type Signal = Ref<(() => void) | null>
type Signals = {
  tuneRef: Ref<ReturnType<typeof resolveLayer>>
  dropletRef: Ref<GlassDroplet>
  pulseHoldRef: Ref<number | undefined>
  pokeRef: Signal
  pulseRef: Signal
  nodRef: Signal
}
type Binding = Pick<GlassLayerProps, 'material' | 'backdrop' | 'live' | 'except' | 'trigger' | 'disabled' | 'swell' | 'flash' | 'pull'> & {
  roomX: number
  roomY: number
  fixedWidth: boolean
}

/** Attach the upstream view. A static DOM surface never pulls or scales its host. */
export function bindGlassLayer(
  canvas: HTMLCanvasElement | null,
  { material = 'clear', backdrop, live = false, roomX, roomY, fixedWidth, except, trigger,
    disabled = false, swell = false, flash = 0, pull = false }: Binding,
  { ${signals} }: Signals,
) {
` + zoomAwareSnapshot(effectBody.replace(/^  /gm, "")) + `}

export type GlassLayerOptions = Required<Pick<GlassLayerProps, 'tint' | 'blur' | 'optics'>>
  & Pick<GlassLayerProps, 'surface' | 'swell' | 'live' | 'flash' | 'except'>

/** The caller owns the canvas, its positioned parent and the CSS fallback. */
export function mountGlassLayer(canvas: HTMLCanvasElement, options: GlassLayerOptions) {
  const signals: Signals = {
    tuneRef: { current: resolveLayer(options) },
    dropletRef: { current: 'none' },
    pulseHoldRef: { current: undefined },
    pokeRef: { current: null },
    pulseRef: { current: null },
    nodRef: { current: null },
  }
  const start = ({ swell, live, flash, except }: GlassLayerOptions) =>
    bindGlassLayer(canvas, { swell, live, flash, except, roomX: 0, roomY: 0, fixedWidth: true }, signals)
  let release = start(options)
  if (!release) return null
  return {
    update(next: GlassLayerOptions) {
      if (!release) return
      signals.tuneRef.current = resolveLayer(next)
      if (options.swell !== next.swell || options.live !== next.live || options.flash !== next.flash || options.except !== next.except) {
        release()
        release = start(next)
      } else {
        signals.pokeRef.current?.()
      }
      options = next
    },
    dispose() {
      release?.()
      release = undefined
    },
  }
}
`);
  return header + `import { TEMPO_CSS, getGlassEngine, onGlassTempo, tempoOf, type GlassTempo } from './engine'
import { useGlassSurface } from './glass-surface'
import { bindGlassLayer, resolveLayer, type GlassLayerProps } from './layer-runtime'
export { lightGlass, stretchGlass, whenSettled, type GlassMaterial, type GlassDroplet, type GlassOptics, type GlassLayerProps } from './layer-runtime'

` + components +
`  const tune = resolveLayer({ material, surface: around, darkSurface, look, tint: ownTint, blur: ownBlur, optics, restHeight, floating })
  const { tint, blur, covers, surfaced, surfacedDark, amount, dye, adaptive, squircle } = tune
` + hook.replaceAll("{ " + fields + " }", "tune") +
`  useEffect(() => {
    return bindGlassLayer(canvasRef.current, {
      ${options},
    }, { ${signals} })
` + tail;
}
