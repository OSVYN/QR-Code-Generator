import type { CornerDotStyle, CornerSquareStyle, DotStyle, QrDesign } from "@/types/qr";

export interface DesignPreset {
  id: "classic" | "ink" | "ocean" | "dusk" | "forest" | "ember";
  /** Swatches shown in the picker: [pattern, accent, background]. */
  swatch: [string, string, string];
  apply: (design: QrDesign) => QrDesign;
}

function preset(
  id: DesignPreset["id"],
  colors: { dots: string; corners: string; centers: string; bg: string; gradientEnd?: string },
  shapes: { dots: DotStyle; squares: CornerSquareStyle; centers: CornerDotStyle },
): DesignPreset {
  return {
    id,
    swatch: [colors.dots, colors.gradientEnd ?? colors.corners, colors.bg],
    apply: (design) => ({
      ...design,
      dots: {
        style: shapes.dots,
        color: colors.dots,
        gradient: {
          ...design.dots.gradient,
          enabled: Boolean(colors.gradientEnd),
          startColor: colors.dots,
          endColor: colors.gradientEnd ?? colors.dots,
        },
      },
      cornerSquares: { style: shapes.squares, color: colors.corners },
      cornerDots: { style: shapes.centers, color: colors.centers },
      background: {
        ...design.background,
        color: colors.bg,
        transparent: false,
        gradient: { ...design.background.gradient, enabled: false },
      },
    }),
  };
}

/** Every preset keeps at least WCAG AA contrast (4.5:1) between pattern and background. */
export const DESIGN_PRESETS: DesignPreset[] = [
  preset("classic", { dots: "#000000", corners: "#000000", centers: "#000000", bg: "#ffffff" }, { dots: "square", squares: "square", centers: "square" }),
  preset("ink", { dots: "#0f172a", corners: "#0f172a", centers: "#05506a", bg: "#ffffff" }, { dots: "rounded", squares: "extra-rounded", centers: "dot" }),
  preset("ocean", { dots: "#06345a", corners: "#0b4f7a", centers: "#06345a", bg: "#f1f8fc", gradientEnd: "#0e6f8f" }, { dots: "dots", squares: "extra-rounded", centers: "dot" }),
  preset("dusk", { dots: "#2e1065", corners: "#4c1d95", centers: "#2e1065", bg: "#faf7ff", gradientEnd: "#6b21a8" }, { dots: "classy-rounded", squares: "extra-rounded", centers: "dot" }),
  preset("forest", { dots: "#14361f", corners: "#14361f", centers: "#1f6b3b", bg: "#f6faf3" }, { dots: "extra-rounded", squares: "dot", centers: "dot" }),
  preset("ember", { dots: "#5a1a05", corners: "#7c2d12", centers: "#5a1a05", bg: "#fffaf5", gradientEnd: "#9a3412" }, { dots: "classy", squares: "square", centers: "square" }),
];
