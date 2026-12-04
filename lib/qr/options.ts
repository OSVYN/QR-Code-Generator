import type { Gradient, Options } from "qr-code-styling";
import type { GradientSettings, QrDesign } from "@/types/qr";

/**
 * qr-code-styling's default encoder keeps only the low byte of each character, which corrupts
 * non-Latin text (Arabic, accents, emoji). Converting the payload into a "binary string" of
 * UTF-8 bytes first makes it encode correctly; scanners decode it back as UTF-8.
 */
export function toUtf8BinaryString(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let out = "";
  for (const byte of bytes) out += String.fromCharCode(byte);
  return out;
}

function toGradient(g: GradientSettings): Gradient {
  return {
    type: g.type,
    rotation: g.type === "linear" ? (g.rotation * Math.PI) / 180 : 0,
    colorStops: [
      { offset: 0, color: g.startColor },
      { offset: 1, color: g.endColor },
    ],
  };
}

export interface RenderOptions {
  /** Output width/height in pixels. Defaults to the design size. */
  size?: number;
  type?: "svg" | "canvas";
  /** Force an opaque background, e.g. for JPEG which has no alpha channel. */
  opaqueBackground?: boolean;
}

/** Maps a design and payload to qr-code-styling options, scaling margins to the output size. */
export function toQrStylingOptions(design: QrDesign, data: string, render: RenderOptions = {}): Options {
  const size = Math.round(render.size ?? design.size);
  const scale = size / design.size;
  const transparent = design.background.transparent && !render.opaqueBackground;

  const options: Options = {
    type: render.type ?? "svg",
    width: size,
    height: size,
    margin: Math.round(design.margin * scale),
    data: toUtf8BinaryString(data),
    qrOptions: { typeNumber: 0, mode: "Byte", errorCorrectionLevel: design.errorCorrectionLevel },
    dotsOptions: {
      type: design.dots.style,
      color: design.dots.color,
      gradient: design.dots.gradient.enabled ? toGradient(design.dots.gradient) : undefined,
      roundSize: true,
    },
    cornersSquareOptions: { type: design.cornerSquares.style, color: design.cornerSquares.color },
    cornersDotOptions: { type: design.cornerDots.style, color: design.cornerDots.color },
    // Keys are always present (possibly undefined) because instance.update() deep-merges:
    // an omitted key would keep a previous gradient alive.
    backgroundOptions: transparent
      ? { color: "transparent", gradient: undefined }
      : {
          color: design.background.transparent ? "#ffffff" : design.background.color,
          gradient:
            !design.background.transparent && design.background.gradient.enabled
              ? toGradient(design.background.gradient)
              : undefined,
        },
  };

  if (design.logo.src) {
    options.image = design.logo.src;
    options.imageOptions = {
      imageSize: design.logo.size,
      margin: Math.round(design.logo.margin * scale),
      hideBackgroundDots: design.logo.hideBackgroundDots,
      crossOrigin: "anonymous",
      saveAsBlob: true,
    };
  } else {
    // An empty string (not undefined) so that instance.update() clears a previous logo.
    options.image = "";
  }

  return options;
}
