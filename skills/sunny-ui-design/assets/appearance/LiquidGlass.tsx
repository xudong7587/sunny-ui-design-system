import { useEffect, useRef, type HTMLAttributes } from "react";
import { bindLiquidGlass, type GlassOptions } from "./liquid-glass";
export { enhanceLiquidGlass, installLiquidGlass, glassRenderer, type GlassOptions, type GlassVariant, type GlassRenderer } from "./liquid-glass";

export function useLiquidGlass<T extends HTMLElement = HTMLDivElement>(options: GlassOptions = {}) {
  const ref = useRef<T>(null);
  const lens = useRef<ReturnType<typeof bindLiquidGlass> | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const binding=bindLiquidGlass(ref.current,options);
    lens.current=binding;
    return () => { binding.dispose(); lens.current=null; };
  }, [options.variant]);
  useEffect(() => { lens.current?.update(options); }, [options]);
  return ref;
}

export interface LiquidGlassProps extends HTMLAttributes<HTMLDivElement>, GlassOptions {}
/** Background optics only. Children remain ordinary, accessible HTML with undistorted text/icons. */
export function LiquidGlass({ children, className = "", variant = "glass", renderer = "auto", radius, tint, blur, optics, live, swell, except, style, ...props }: LiquidGlassProps) {
  const ref = useLiquidGlass<HTMLDivElement>({ variant, renderer, radius, tint, blur, optics, live, swell, except });
  return <div {...props} ref={ref} className={`sunny-glass ${className}`} style={{ ...(radius === undefined ? {} : { borderRadius: radius }), ...style }}>{children}</div>;
}
