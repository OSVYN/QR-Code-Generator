import type QRCodeStyling from "qr-code-styling";
import type { Options } from "qr-code-styling";
import type { QrDesign } from "@/types/qr";
import { toQrStylingOptions } from "./options";

type QrConstructor = typeof QRCodeStyling;

let loader: Promise<QrConstructor> | null = null;

/** Loads qr-code-styling lazily: it touches browser APIs and is not needed on the server. */
export function loadQrStyling(): Promise<QrConstructor> {
  if (!loader) {
    loader = import("qr-code-styling").then((m) => m.default).catch((error) => {
      loader = null;
      throw error;
    });
  }
  return loader;
}

export async function createQrInstance(options: Options): Promise<QRCodeStyling> {
  const QR = await loadQrStyling();
  return new QR(options);
}

export type RasterExtension = "png" | "jpeg";

/** Renders a design to a Blob in the requested format and pixel size. */
export async function renderQrBlob(
  design: QrDesign,
  data: string,
  { size, extension }: { size: number; extension: RasterExtension | "svg" },
): Promise<Blob> {
  const options = toQrStylingOptions(design, data, {
    size,
    type: extension === "svg" ? "svg" : "canvas",
    opaqueBackground: extension === "jpeg",
  });
  const qr = await createQrInstance(options);
  const raw = await qr.getRawData(extension);
  // In the browser getRawData resolves to a Blob (a Buffer only under Node).
  if (!(raw instanceof Blob)) throw new Error("render-failed");
  return raw;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("read-failed"));
    reader.readAsDataURL(blob);
  });
}

/** Small PNG used as the project card thumbnail. */
export async function renderThumbnail(design: QrDesign, data: string): Promise<string> {
  const blob = await renderQrBlob(design, data, { size: 240, extension: "png" });
  return blobToDataUrl(blob);
}
