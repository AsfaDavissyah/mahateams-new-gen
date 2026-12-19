import type { CSSProperties } from "react";
import type { ModeBgConfig } from "@/components/providers/layout-bg-provider";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [37, 99, 235];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b].some(Number.isNaN) ? [37, 99, 235] : [r, g, b];
}

function getHexLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Shifts hex lightness to dark (on light bg) or light (on dark bg) while preserving hue. */
function invertHexPolarity(hex: string, makeLight: boolean): string {
  const [r0, g0, b0] = hexToRgb(hex);
  const r = r0 / 255;
  const g = g0 / 255;
  const b = b0 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const satPct = Math.round(Math.min(Math.max(s * 100, 14), 68));
  const lightPct = makeLight ? 92 : 16;
  return `hsl(${h} ${satPct}% ${lightPct}%)`;
}

export function getNegativeHeroSurface(
  config: ModeBgConfig,
  isDarkMode: boolean,
): { style?: CSSProperties; isLightCard: boolean } {
  if (config.type === "default") {
    return { isLightCard: isDarkMode };
  }
  if (config.type === "solid") {
    const bgIsLight = getHexLuminance(config.solidColor) > 0.55;
    const makeLight = !bgIsLight;
    return {
      isLightCard: makeLight,
      style: {
        backgroundColor: invertHexPolarity(config.solidColor, makeLight),
        backgroundImage: "none",
      },
    };
  }
  const avgLum =
    (getHexLuminance(config.gradientStart) + getHexLuminance(config.gradientEnd)) / 2;
  const makeLight = avgLum <= 0.55;
  const start = invertHexPolarity(config.gradientStart, makeLight);
  const end = invertHexPolarity(config.gradientEnd, makeLight);
  return {
    isLightCard: makeLight,
    style: { backgroundImage: `linear-gradient(${config.gradientAngle}deg, ${start}, ${end})` },
  };
}
