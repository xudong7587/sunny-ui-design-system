'use client'

// GlassLayer — turns any positioned element (a button, a link, a pill) into liquid glass.
// Put it as the FIRST child of the host and mark the host with `data-glass-host`:
//
//   <a data-glass-host href="/start" className="… rounded-full px-6 h-12">
//     <GlassLayer material="clear" />
//     Get started <ArrowRight />
//   </a>
//
// The host keeps its own CSS look until the first glass frame is drawn, then the layer
// sets `data-glass-ready` and the host drops its background, border and shadow (the
// glass now draws them). Without WebGL2 nothing changes: the CSS look stays. Clear glass
// also sets `data-glass-tone="light" | "dark"` from the colour it ends up, for the text.
//
// Hover swells the glass with wobbly springs and press grows it (the host scales with it);
// `swell={false}` keeps it still, as a card's glass is. `blur` frosts what clear glass shows.
// The gooey droplet (used only by GlassActionButton): the host's direct child marked
// `data-glass-drop` sits at the end, and the glass separates around it (`apart`) or melts
// back into one body (`merged`). Switching between the two animates, and the glass swells
// once as it does under the pointer. With more than one such child (GlassSearch's layers) they
// bud off the body's end as a chain instead, each to the place its own element has (BUD in
// engine.ts). Each of those elements then carries `--glass-drop-x` (how far its droplet is from
// that place, px), `--glass-drop-size` (the droplet's size, × its own) and `--glass-drop-out`
// (how far out it is, 0–1): put them on its `translate`, `scale` and what fades in, and its
// content rides with the glass. One such child that stands outside the host and says where
// (`data-glass-drop="beside"`, at either side of it, or `"above"`: the play button beside the
// dots of a GlassCarousel, over them in a vertical one) buds off the body's end by the same law:
// merged, the body reaches out over the droplet's place; apart, its end goes back to the host's
// own and leaves the droplet there.
// Resize the host yourself, frame by frame (a spring on its height), and dispatch a
// `glass-measure` event on it each time: the glass measures again on its very next frame
// instead of waiting to be told the size changed.
// `pulse`: change it and the glass answers once, as if hovered and pressed for a moment
// (GlassActionButton does it when its action succeeds). While it does, the host carries `--glass-bend` (two numbers): put `scale: var(--glass-bend, 1)` on the
// content that should stretch with the glass. `pulseHold` (seconds) keeps it swollen longer
// before it lets go.
// Hold the glass and drag away, and it comes after the pointer a little way, stretched along the
// pull, then swings back like gel when let go (PULL in engine.ts): that is for buttons, which all
// stand on this layer. `pull={false}` keeps one in its place. The host is stretched with CSS, label
// included; the glass undoes that on its canvas and draws the stretch itself, so it stays a pill
// and bends what really lies behind it. COPY VERBATIM.
// MIT — https://github.com/bilalgursen/liquid-glass

import { isValidElement, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'

import { TEMPO_CSS, getGlassEngine, onGlassTempo, tempoOf, type GlassTempo } from './engine'
import { useGlassSurface } from './glass-surface'
import { bindGlassLayer, resolveLayer, type GlassLayerProps } from './layer-runtime'
export { lightGlass, stretchGlass, whenSettled, type GlassMaterial, type GlassDroplet, type GlassOptics, type GlassLayerProps } from './layer-runtime'

/** The CSS the glass relies on. Rendered once per page by <GlassStyles /> (React 19 dedupes it). */
export const GLASS_CSS = `
${TEMPO_CSS}
/* Layered, so a utility class on the host (absolute, fixed) still wins over relative. */
@layer components{:where([data-glass-host]){position:relative;isolation:isolate}}
/* Unlayered on purpose: once the glass draws, it must beat the host's own fill utilities. */
/* No grey flash on a tap: the glass answers the press itself. */
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
/* Focus as an outline: the reset above clears box-shadow, focus rings included, and forced colors draws no shadows. Unlayered, so it beats a host's outline-none. */
[data-glass-host]:focus-visible{outline:2px solid #3291FF;outline-offset:2px}
@keyframes glass-marquee{to{transform:translateX(-50%)}}
[data-glass-marquee]{animation:glass-marquee var(--glass-marquee-duration,5s) linear infinite}
/* Swapped labels and icons rise from a soft blur; a check draws itself in. */
@keyframes glass-in{from{opacity:0;filter:blur(3px);transform:translateY(4px)}}
[data-glass-in]{animation:glass-in var(--glass-swap-time,.38s) var(--glass-swap-ease,cubic-bezier(.2,.8,.2,1)) both}
/* What a button says changes letter by letter, each letter out of a blur and the dark (GlassSwap). */
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-draw{from{stroke-dashoffset:25}}
[data-glass-draw]{stroke-dasharray:25;animation:glass-draw .42s cubic-bezier(.65,0,.35,1) .12s both}
@keyframes glass-spin{to{transform:rotate(1turn)}}
[data-glass-spin]{animation:glass-spin .8s linear infinite}
[data-glass-ready] [data-glass-fallback]{visibility:hidden}
/* A hidden fallback stops moving too. Its marquee ran on unseen, on the main thread, and made the browser work out the page's layers again on every frame of anything else on the page. */
[data-glass-ready] [data-glass-fallback] [data-glass-marquee]{animation:none}
/* Reduced motion keeps what is not movement: a swap fades, a spinner breathes instead of turning. */
@keyframes glass-fade{from{opacity:0}}
@keyframes glass-breathe{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){[data-glass-marquee],[data-glass-draw]{animation:none}[data-glass-in],[data-glass-letter]{animation:glass-fade .15s ease-out both}[data-glass-spin]{animation:glass-breathe 1.6s ease-in-out infinite}}
`

/**
 * Whether two things a button shows look the same: the same text, or the same element with the
 * same look (its type and key, what it is given that is plain text or a number, an `icon` it is
 * handed, and what is inside it). Handlers, styles and other objects are made again on every
 * render and say nothing about the look: they are not read.
 */
function sameLook(a: ReactNode, b: ReactNode): boolean {
  if (Object.is(a, b)) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => sameLook(item, b[i]))
  if (!isValidElement(a) || !isValidElement(b)) return false
  if (a.type !== b.type || a.key !== b.key) return false
  const pa = a.props as Record<string, unknown>
  const pb = b.props as Record<string, unknown>
  for (const key of new Set([...Object.keys(pa), ...Object.keys(pb)])) {
    const x = pa[key]
    const y = pb[key]
    if (key === 'children') {
      if (!sameLook(x as ReactNode, y as ReactNode)) return false
    } else if (key === 'icon' || ((x === null || typeof x !== 'object') && typeof x !== 'function') || ((y === null || typeof y !== 'object') && typeof y !== 'function')) {
      if (!Object.is(x, y) && !(typeof x === 'function' && typeof y === 'function')) return false
    }
  }
  return true
}

/**
 * What a button says or shows, changing as it does in every glass button: when it becomes
 * something else, plain text comes in letter by letter, each letter out of a blur and the dark,
 * and anything else (an icon) rises in as one piece out of a soft blur. Nothing plays for what
 * was there from the start, and until the first change the children are rendered as they are.
 * GlassButton and GlassButtonGroupItem wrap their label and their icon in it; use it for a label
 * of your own that changes inside glass.
 */
/** A component's tempo, as React state: its own `tempo`, else the page's (setGlassTempo), kept up to date. */
export function useGlassTempo(own?: GlassTempo): GlassTempo {
  return useSyncExternalStore(onGlassTempo, () => tempoOf(own), () => own ?? 'default')
}

export function GlassSwap({ children }: { children?: ReactNode }) {
  const [shown, setShown] = useState({ look: children, turn: 0 })
  // Several things side by side (an icon and a word) each change by themselves, and stay the host's own children: its gap still lies between them.
  const many = Array.isArray(children)
  // (Derived during render: the new look is on the screen in the same paint as the change.)
  if (!many && !sameLook(shown.look, children)) setShown({ look: children, turn: shown.turn + 1 })
  if (many) return <>{children.map((child, i) => <GlassSwap key={i}>{child}</GlassSwap>)}</>
  if (shown.turn === 0 || children === null || children === undefined || typeof children === 'boolean') return <>{children}</>
  if (typeof children === 'string' || typeof children === 'number') {
    const text = String(children)
    return (
      <>
        <span key={shown.turn} aria-hidden>
          {Array.from(text, (char, i) => (
            <span key={i} data-glass-letter="" style={{ '--glass-c': i } as CSSProperties}>
              {char}
            </span>
          ))}
        </span>
        <span className="sui-lg sr-only">{text}</span>
      </>
    )
  }
  return (
    <span key={shown.turn} data-glass-in="" style={{ display: 'inline-flex' }}>
      {children}
    </span>
  )
}

/**
 * How a button changes between its icon and its word (GlassReveal): 320 ms that begin as gently
 * as they end, as the buttons of a notification centre do. (An ease-out of the same length is
 * four fifths over in its first 120 ms, and reads as a snap.) Put it on whatever else of the
 * button changes with it: its padding.
 */
export const GLASS_REVEAL = 'duration-[320ms] ease-[cubic-bezier(0.4,0,0.6,1)] motion-reduce:transition-none'

/**
 * An icon that opens into its word, and back: the other way something changes inside a glass
 * button (GlassSwap is the first). The button grows or shrinks to what it shows (the word is
 * measured) and its far edge cuts the word; nothing slides.
 * - `keep`: the icon stays where it is and the word comes in beside it, out of nothing.
 *   `--glass-open: 1` on anything around it keeps the word shown whatever `shown` says: set it
 *   from a breakpoint, and a button has its word where there is room and shows it when asked
 *   where there is not.
 * - Otherwise the word takes the icon's place: the two lie one over the other at the button's
 *   leading edge and fade through each other, as the buttons of a notification centre do.
 * Hand it `shown` from something a GlassSwap around it does not read (state of its own, a
 * context): a GlassSwap builds what it holds anew when that is given something else, and a face
 * built anew has nothing to change from.
 */
export function GlassReveal({ word, shown, keep = false, children }: { word: ReactNode; shown: boolean; keep?: boolean; children?: ReactNode }) {
  const text = useRef<HTMLSpanElement>(null)
  const mark = useRef<HTMLSpanElement>(null)
  const [wide, setWide] = useState<{ word: number; icon: number }>()
  useLayoutEffect(() => {
    const a = text.current
    const b = mark.current
    if (!a) return
    // (The style's width, not the box on screen: a pressed button is scaled.)
    const measure = () => {
      const word = parseFloat(getComputedStyle(a).width)
      const icon = b ? parseFloat(getComputedStyle(b).width) : 0
      if (word > 0 && (icon > 0 || !b)) setWide((was) => (was && was.word === word && was.icon === icon ? was : { word, icon }))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(a)
    if (b) watch.observe(b)
    return () => watch.disconnect()
  }, [keep])
  if (keep) {
    // How open it is: 1 when shown, or when the page says so (`--glass-open`).
    const open = `max(var(--glass-open, 0), ${shown ? 1 : 0})`
    return (
      <span className="sui-lg inline-flex items-center">
        {children}
        {/* (Until the word is measured it is as wide as it is, or not there: right from the first paint.) */}
        {/* (`interpolate-size: numeric-only`: once measured, the width goes from `auto` to a number. On a page that sets `interpolate-size: allow-keywords` that is a transition, from the whole word to none: a closed button opened and shut by itself as the page loaded.) */}
        <span
          aria-hidden={!shown}
          className={`sui-lg block overflow-hidden [interpolate-size:numeric-only] transition-[width,opacity] ${GLASS_REVEAL}`}
          style={wide ? { width: `calc(${wide.word}px * ${open})`, opacity: open } : { maxWidth: `calc(999px * ${open})`, opacity: open }}
        >
          {/* (The space between the icon and the word is the word's own, so it opens with it: `--glass-gap`, else half an em.) */}
          <span ref={text} className="sui-lg block w-max ps-[var(--glass-gap,0.5em)] whitespace-nowrap">
            {word}
          </span>
        </span>
      </span>
    )
  }
  // (Until it is measured, a word that is not shown takes no room: the button is its icon's size from the first paint.)
  const unseen = wide || shown ? '' : 'w-0'
  const fade = `col-start-1 row-start-1 transition-opacity ${GLASS_REVEAL}`
  return (
    <span className={`sui-lg relative grid items-center overflow-hidden [interpolate-size:numeric-only] transition-[width] ${GLASS_REVEAL}`} style={{ width: wide && (shown ? wide.word : wide.icon) }}>
      <span aria-hidden={!shown} className={`sui-lg block ${fade} ${unseen}`} style={{ opacity: shown ? 1 : 0 }}>
        <span ref={text} className="sui-lg block w-max whitespace-nowrap">
          {word}
        </span>
      </span>
      <span ref={mark} aria-hidden={shown} className={`sui-lg flex w-max items-center justify-self-start ${fade}`} style={{ opacity: shown ? 0 : 1 }}>
        {children}
      </span>
    </span>
  )
}

/** The roots whose glass is being followed. */
const followed = new WeakSet<Element>()
/**
 * Glass that CSS moves (a button that grows pushes the ones beside it) is told nothing: for as
 * long as anything under `root` moves, every glass host in it is measured at the start of the
 * engine's frame, before the glass draws, and one that changed is told (`glass-measure`), so it
 * is drawn where it is on that same frame. A quarter of a second after the last of them came to
 * rest, the measuring stops. Call it when the move begins.
 */
export function followGlass(root: Element) {
  const engine = getGlassEngine()
  if (!engine || followed.has(root)) return
  followed.add(root)
  const placed = new Map<Element, string>()
  let still = 0
  engine.drive((dt) => {
    let moved = false
    const hosts = root.querySelectorAll('[data-glass-host]')
    for (const el of root.matches('[data-glass-host]') ? [root, ...hosts] : hosts) {
      const box = el.getBoundingClientRect()
      const at = `${box.left.toFixed(2)}|${box.top.toFixed(2)}|${box.width.toFixed(2)}|${box.height.toFixed(2)}`
      if (at === placed.get(el)) continue
      placed.set(el, at)
      el.dispatchEvent(new Event('glass-measure'))
      moved = true
    }
    still = moved ? 0 : still + dt
    if (still < 0.25 && root.isConnected) return true
    followed.delete(root)
    return false
  })
}

/** Injects GLASS_CSS once (React 19 hoists and dedupes `<style href precedence>`). */
export function GlassStyles() {
  return (
    <style href="liquid-glass" precedence="default">
      {GLASS_CSS}
    </style>
  )
}

export function GlassLayer({
  material = 'clear',
  droplet = 'none',
  tint: ownTint,
  blur: ownBlur,
  backdrop,
  live = false,
  slack = 0,
  except,
  trigger,
  disabled = false,
  swell = true,
  flash = 0,
  pulse,
  pulseHold,
  pull = true,
  restHeight,
  optics,
  surface: ownSurface,
  darkSurface,
  look,
  floating = false,
}: GlassLayerProps) {
  const given = useGlassSurface(ownSurface === 'clear' ? undefined : ownSurface)
  const around = ownSurface === 'clear' ? ownSurface : given
  const tune = resolveLayer({ material, surface: around, darkSurface, look, tint: ownTint, blur: ownBlur, optics, restHeight, floating })
  const { tint, blur, covers, surfaced, surfacedDark, amount, dye, adaptive, squircle } = tune
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // The droplet mode changes without rebuilding the glass, so the change itself animates.
  const dropletRef = useRef(droplet)
  dropletRef.current = droplet
  // The room in the picture of the page, each way (`slack`), as two numbers: an object written in place is a new one on every render.
  const roomX = Math.max(0, typeof slack === 'number' ? slack : (slack.x ?? 0))
  const roomY = Math.max(0, typeof slack === 'number' ? slack : (slack.y ?? 0))
  const fixedWidth = typeof slack === 'object' && !!slack.fixedWidth
  // Tint, frost and optics are read on every frame: changing them redraws, never rebuilds.
  const tuneRef = useRef(tune)
  tuneRef.current = tune
  const pokeRef = useRef<(() => void) | null>(null)
  useEffect(() => pokeRef.current?.(), [droplet, tint, blur, covers, optics, restHeight, surfaced, surfacedDark, floating, amount, dye, adaptive, squircle])
  // A pulse plays when the value changes, never for the one the glass was mounted with.
  const pulseRef = useRef<(() => void) | null>(null)
  const pulseHoldRef = useRef(pulseHold)
  pulseHoldRef.current = pulseHold
  // The droplet splitting off or melting in: the glass swells once, as under a hover.
  const nodRef = useRef<(() => void) | null>(null)
  const lastDroplet = useRef(droplet)
  useEffect(() => {
    const from = lastDroplet.current
    lastDroplet.current = droplet
    if (from !== droplet && from !== 'none' && droplet !== 'none') nodRef.current?.()
  }, [droplet])
  const lastPulse = useRef(pulse)
  useEffect(() => {
    if (Object.is(lastPulse.current, pulse)) return
    lastPulse.current = pulse
    pulseRef.current?.()
  }, [pulse])

  useEffect(() => {
    return bindGlassLayer(canvasRef.current, {
      material, backdrop, live, roomX, roomY, fixedWidth, except, trigger, disabled, swell, flash, pull,
    }, { tuneRef, dropletRef, pokeRef, pulseRef, pulseHoldRef, nodRef })
  }, [material, backdrop, live, roomX, roomY, fixedWidth, except, trigger, disabled, swell, flash, pull])

  return (
    <>
      <GlassStyles />
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: 'absolute', zIndex: -1, maxWidth: 'none', pointerEvents: 'none', width: 0, height: 0 }}
      />
    </>
  )
}

export default GlassLayer
