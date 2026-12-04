import type { QrDesign } from "@/types/qr";

export type ScanSeverity = "error" | "warning" | "info";

export interface ScanIssue {
  id: string;
  severity: ScanSeverity;
  /** Translation key for the message. */
  key: string;
  values?: Record<string, string | number>;
}

export interface ScanReport {
  status: "good" | "warning" | "error";
  contrast: number;
  issues: ScanIssue[];
}

export function parseHexColor(hex: string): [number, number, number] | null {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function isValidHexColor(hex: string): boolean {
  return parseHexColor(hex) !== null;
}

/** WCAG relative luminance (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const rgb = parseHexColor(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

function foregroundColors(design: QrDesign): string[] {
  const dots = design.dots.gradient.enabled
    ? [design.dots.gradient.startColor, design.dots.gradient.endColor]
    : [design.dots.color];
  return [...dots, design.cornerSquares.color, design.cornerDots.color];
}

function backgroundColors(design: QrDesign): string[] {
  // A transparent code is most often placed on a light surface; assume white.
  if (design.background.transparent) return ["#ffffff"];
  return design.background.gradient.enabled
    ? [design.background.gradient.startColor, design.background.gradient.endColor]
    : [design.background.color];
}

/**
 * Heuristic readability check for a design. It catches the common causes of unscannable
 * codes: low contrast, inverted colours, oversized logos and a missing quiet zone.
 */
export function analyzeScannability(design: QrDesign): ScanReport {
  const issues: ScanIssue[] = [];
  const fg = foregroundColors(design);
  const bg = backgroundColors(design);

  let contrast = Infinity;
  for (const f of fg) for (const b of bg) contrast = Math.min(contrast, contrastRatio(f, b));
  contrast = Math.round(contrast * 100) / 100;

  if (contrast < 2.5) {
    issues.push({ id: "contrast", severity: "error", key: "scan.lowContrast", values: { ratio: contrast.toFixed(1) } });
  } else if (contrast < 4) {
    issues.push({ id: "contrast", severity: "warning", key: "scan.weakContrast", values: { ratio: contrast.toFixed(1) } });
  }

  const fgLum = Math.max(...fg.map(relativeLuminance));
  const bgLum = Math.min(...bg.map(relativeLuminance));
  if (fgLum > bgLum) {
    issues.push({ id: "inverted", severity: "warning", key: "scan.inverted" });
  }

  if (design.logo.src) {
    if (design.errorCorrectionLevel === "L" || design.errorCorrectionLevel === "M") {
      issues.push({ id: "logo-ec", severity: "warning", key: "scan.logoNeedsHighEc" });
    }
    // Area covered by the logo relative to the code, compared with the share of modules the
    // error correction level can recover. Using more than ~60% of that budget leaves too
    // little headroom for print defects, glare and camera blur.
    const coverage = design.logo.size ** 2;
    const tolerance = { L: 0.07, M: 0.15, Q: 0.25, H: 0.3 }[design.errorCorrectionLevel];
    if (coverage > tolerance * 0.6) {
      issues.push({
        id: "logo-size",
        severity: coverage > tolerance ? "error" : "warning",
        key: "scan.logoTooLarge",
        values: { percent: Math.round(design.logo.size * 100) },
      });
    }
  }

  if (design.margin < design.size * 0.03) {
    issues.push({ id: "quiet-zone", severity: "warning", key: "scan.smallMargin" });
  }

  if (design.background.transparent) {
    issues.push({ id: "transparent", severity: "info", key: "scan.transparent" });
  }

  const status = issues.some((i) => i.severity === "error")
    ? "error"
    : issues.some((i) => i.severity === "warning")
      ? "warning"
      : "good";
  return { status, contrast, issues };
}
