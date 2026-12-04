export const LOGO_ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"] as const;
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
/** Logos are downscaled to this many pixels on the longest side to keep saved projects small. */
export const LOGO_MAX_DIMENSION = 1024;

export type LogoErrorCode = "type" | "size" | "read";

export class LogoError extends Error {
  constructor(
    public readonly code: LogoErrorCode,
    public readonly sizeMb?: string,
  ) {
    super(`Logo rejected: ${code}`);
    this.name = "LogoError";
  }
}

/** Checks type and size before reading the file. Throws a LogoError when invalid. */
export function validateLogoFile(file: { type: string; size: number; name?: string }): void {
  const type = file.type || (file.name?.toLowerCase().endsWith(".svg") ? "image/svg+xml" : "");
  if (!(LOGO_ACCEPTED_TYPES as readonly string[]).includes(type)) throw new LogoError("type");
  if (file.size > LOGO_MAX_BYTES) throw new LogoError("size", (file.size / 1024 / 1024).toFixed(1));
  if (file.size === 0) throw new LogoError("read");
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new LogoError("read"));
    reader.readAsDataURL(file);
  });
}

function decodeImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new LogoError("read"));
    img.src = src;
  });
}

/**
 * Reads, verifies and normalises an uploaded logo. SVGs and very large images are rasterised
 * to PNG so they render identically in previews, canvases and every export format.
 */
export async function readLogoFile(file: File): Promise<string> {
  validateLogoFile(file);
  const dataUrl = await readAsDataUrl(file);
  const img = await decodeImage(dataUrl);
  const isSvg = file.type === "image/svg+xml" || dataUrl.startsWith("data:image/svg+xml");
  const width = img.naturalWidth || (isSvg ? 512 : 0);
  const height = img.naturalHeight || (isSvg ? 512 : 0);
  if (!width || !height) throw new LogoError("read");

  const longest = Math.max(width, height);
  if (!isSvg && longest <= LOGO_MAX_DIMENSION) return dataUrl;

  const scale = isSvg ? Math.max(1, 512 / longest) : LOGO_MAX_DIMENSION / longest;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(Math.min(width * scale, LOGO_MAX_DIMENSION)));
  canvas.height = Math.max(1, Math.round(Math.min(height * scale, LOGO_MAX_DIMENSION)));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new LogoError("read");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    throw new LogoError("read");
  }
}
