'use client'

// GlassSurface — which glass the kit's components are made of. The look only: a component moves,
// answers the keyboard and is used in the same way on either.
//
//   <GlassButton surface="frosted">Save</GlassButton>                // this one
//   <GlassSurfaceProvider surface="frosted">…</GlassSurfaceProvider> // everything inside
//
// `hybrid` is what the components are made of when nobody says (DEFAULT_SURFACE). One that is given
// a `tint`, `blur` or `optics` is `liquid` then: those are that glass's.
//
// `liquid` is the kit's own glass: clear, bent deep at the rim, lit from the side.
// `frosted` is a soft, milky glass: what lies behind is blurred, its tones are drawn towards
// white (black on a dark page), and the light comes from straight above.
// `hybrid` is `frosted` with a brighter light on its rim, which comes from the side the pointer is
// on; what is behind it is blurred as `frosted` blurs it, to the very edge. On a dark page it is darker.
// The lens that moves over Tabs is the clear glass of `liquid`, that of Tab Bar is `frosted`'s
// (its `lens` says otherwise), and on a dark page the light on the glass is that of `liquid`, and a Card is its Card, line and all.
//
// A Card can also be `clear`: no frost and no tone at all, only the bend, a split of the colours
// at the rim, and the light. It is the other material of the same source, and what a Card may be
// told about either is a GlassLook.
//
// `frosted` is the regular material of moerat's Liquid Glass (https://github.com/unzoid/liquid-glass,
// `core/material.ts` and its shaders at 918891d): the numbers below are its own, taken as they
// stand, and so is the way the engine draws them (`faceGlass` in engine.ts). It builds on
// ktiays's UiUi and IPR. Do not tune them casually. Its notice:
//
//   MIT License
//   Copyright (c) 2026 Glass HQ
//   Copyright (c) 2026 unzoid
//   Copyright (c) 2026 ktiays (UiUi)
//   Copyright (c) 2025-2026 ktiays (IPR)
//   Copyright (c) 2024-Present ktiays (Respring)
//
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software
//   and associated documentation files (the "Software"), to deal in the Software without
//   restriction, including without limitation the rights to use, copy, modify, merge, publish,
//   distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
//   Software is furnished to do so, subject to the following conditions:
//
//   The above copyright notice and this permission notice shall be included in all copies or
//   substantial portions of the Software.
//
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
//   BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
//   NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
//   DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
//   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

import { createContext, useContext, type ReactNode } from 'react'

import { DEFAULT_SURFACE, PANEL_DARK, type GlassPanelDark, type GlassSurface } from './surface-runtime'
export * from './surface-runtime'

const SurfaceContext = createContext<GlassSurface | null>(null)

/** The glass of every component inside it that does not say its own. */
export function GlassSurfaceProvider({ surface, children }: { surface: GlassSurface; children?: ReactNode }) {
  return <SurfaceContext.Provider value={surface}>{children}</SurfaceContext.Provider>
}

/** A component's surface: its own `surface`, the nearest provider's, or `otherwise`. */
export function useGlassSurface(own?: GlassSurface, otherwise: GlassSurface = 'liquid'): GlassSurface {
  const around = useContext(SurfaceContext)
  return own ?? around ?? otherwise
}

/** The dark tint of a surface that opens over the page, by the glass the controls around it are made of. */
export function usePanelDark(): GlassPanelDark {
  return useGlassSurface(undefined, DEFAULT_SURFACE) === 'liquid' ? PANEL_DARK.liquid : PANEL_DARK.controls
}
