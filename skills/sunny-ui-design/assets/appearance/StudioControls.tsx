"use client";

import { useId, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { accents, useStudioAppearance } from "./AppearancePicker";
import { glassFrostPx, studioOptics } from "./liquid-glass";
import { GlassButton, GlassInput, RangeSlider, Switch } from "./GlassControls";

const solid = "(forced-colors: active), (prefers-reduced-transparency: reduce)";
function watchContrast(sync: () => void) {
  const media = matchMedia(solid);
  media.addEventListener("change", sync);
  return () => media.removeEventListener("change", sync);
}
type Appearance = ReturnType<typeof useStudioAppearance>;

/** The picker owns the preferences. No second store or extra keys for controls. */
export function useControlStyle({ material, theme, color: palette, dock }: Appearance) {
  const opaque = useSyncExternalStore(watchContrast, () => matchMedia(solid).matches, () => true);
  const tone = accents.find(c => c.id === palette)?.[theme];
  const color = palette === "amber" && theme === "dark" ? "#e8c07c" :
    typeof tone === "string" ? tone : tone?.[0];
  const { frost } = dock;
  const optics = material === "glass2" ? studioOptics(dock) : {
    light: Math.sqrt(dock.highlight / 17), shadow: dock.shadow / 59,
    refraction: dock.depth / 66, clearBlur: 0, clearBlurEdge: 0,
  };
  const { refraction } = optics;
  const field = { surface: "liquid" as const, blur: glassFrostPx(frost), optics };
  const slider = { theme, color, refraction: 37 * refraction, rimIntensity: Math.min(1, .55 * optics.light) };
  return { glass2: material === "glass2", enabled: (material === "glass" || material === "glass2") && !opaque, theme, color, slider, field };
}

export function useStudioGlassControls() {
  return useControlStyle(useStudioAppearance());
}

type Style = ReturnType<typeof useControlStyle>;

/** For labels with units or a discrete scale. The host remains in charge of the value. */
export function StudioSlider({ label, min = 0, max = 100, value, text = value + "%", onChange, controls }: {
  label: string; min?: number; max?: number; value: number; text?: string;
  onChange: (value: number) => void; controls: Style;
}) {
  const id = useId();
  if (controls.enabled) return <div className="sunny-range">
    <RangeSlider {...controls.slider} label={label} valueText={text} size="sm"
      min={min} max={max} value={value} onChange={onChange}/>
  </div>;
  return <div className="sunny-slider">
    <div><label htmlFor={id}>{label}</label><output htmlFor={id}>{text}</output></div>
    <input id={id} type="range" min={min} max={max} step={1} value={value} aria-valuetext={text}
      style={{"--fill": 100 * (value - min) / (max - min) + "%"} as CSSProperties} onChange={e => onChange(e.currentTarget.valueAsNumber)} />
  </div>;
}

export function InkSwitch({ controls, checked, onChange }: {
  controls: Style; checked: boolean; onChange: (next: boolean) => void;
}) {
  const label = "图标随背景变色";
  const hint = "按每枚图标下方占比更大的明暗区域选色，当前项和焦点使用主题色。";
  const id = useId();
  if (controls.enabled) return <div className="sunny-glass-switch">
    <Switch label={label} description={hint} labelSide="left" size="sm" color={controls.color}
      refraction={26 * controls.field.optics.refraction} checked={checked} onChange={onChange}/>
  </div>;
  return <button type="button" role="switch" className="sunny-ink-switch" aria-checked={checked}
    aria-labelledby={id} aria-describedby={id+"-hint"} onClick={() => onChange(!checked)}>
    <span><strong id={id}>{label}</strong><small id={id+"-hint"}>{hint}</small></span>
    <i aria-hidden="true"/>
  </button>;
}

export function StudioButton({ children, primary, icon, disabled, onClick }: {
  children: ReactNode; primary?: boolean; icon?: ReactNode; disabled?: boolean; onClick: () => void;
}) {
  const controls = useStudioGlassControls();
  if (!controls.enabled) return <button type="button" className={primary ? "btn primary" : "btn ghost"}
    disabled={disabled} onClick={onClick}>{icon}{children}</button>;
  return <GlassButton {...controls.field} material={primary ? "tinted" : "clear"}
    className={primary ? "sunny-action-primary" : undefined} disabled={disabled} onClick={onClick}
    icon={icon} iconPosition="start">{children}</GlassButton>;
}

/** Live filtering has a single controlled query. Use GlassSearch for ranked, multi-source results. */
export function StudioSearch({ label, placeholder, value, onChange }: {
  label: string; placeholder?: string; value: string; onChange: (value: string) => void;
}) {
  const controls = useStudioGlassControls();
  const icon = <MagnifyingGlass size={17}/>;
  if (controls.enabled) return <GlassInput {...controls.field} type="search" aria-label={label}
    placeholder={placeholder} className="sunny-search-glass" value={value} onValueChange={onChange}
    clearLabel="清空搜索" start={icon}/>;
  return <label className="sunny-search">{icon}<input type="search" aria-label={label}
    placeholder={placeholder} value={value} onChange={e => onChange(e.currentTarget.value)}/></label>;
}
