import { jsPDF } from "jspdf";

export const EXPORT_FORMATS = ["png", "svg", "jpeg", "pdf"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const PDF_PAGE_SIZES = ["a4", "letter", "fit"] as const;
export type PdfPageSize = (typeof PDF_PAGE_SIZES)[number];

export const EXPORT_LIMITS = {
  pixels: { min: 128, max: 4096 },
  printMm: { min: 20, max: 180 },
} as const;

export const PIXEL_PRESETS = [512, 1024, 2048, 4096] as const;

export interface ExportSettings {
  format: ExportFormat;
  /** Raster output size in pixels (PNG/JPEG) and nominal SVG size. */
  pixels: number;
  pdf: { pageSize: PdfPageSize; printMm: number };
}

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  format: "png",
  pixels: 1024,
  pdf: { pageSize: "a4", printMm: 60 },
};

const PAGE_DIMENSIONS_MM: Record<Exclude<PdfPageSize, "fit">, [number, number]> = {
  a4: [210, 297],
  letter: [215.9, 279.4],
};

/** Minimum clear space around the code on a PDF page. */
export const PDF_PAGE_MARGIN_MM = 12;
/** Raster resolution embedded into PDFs. */
export const PDF_DPI = 300;

export interface PdfLayout {
  pageWidth: number;
  pageHeight: number;
  x: number;
  y: number;
  size: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Centres a code of the requested print size on the page, shrinking it if the page is too small. */
export function computePdfLayout(pageSize: PdfPageSize, printMm: number): PdfLayout {
  const requested = clamp(printMm, EXPORT_LIMITS.printMm.min, EXPORT_LIMITS.printMm.max);
  if (pageSize === "fit") {
    const page = requested + PDF_PAGE_MARGIN_MM * 2;
    return { pageWidth: page, pageHeight: page, x: PDF_PAGE_MARGIN_MM, y: PDF_PAGE_MARGIN_MM, size: requested };
  }
  const [pageWidth, pageHeight] = PAGE_DIMENSIONS_MM[pageSize];
  const size = Math.min(requested, pageWidth - PDF_PAGE_MARGIN_MM * 2, pageHeight - PDF_PAGE_MARGIN_MM * 2);
  return { pageWidth, pageHeight, x: (pageWidth - size) / 2, y: (pageHeight - size) / 2, size };
}

/** Pixel size needed to print `printMm` at the given DPI, within export limits. */
export function pixelsForPrint(printMm: number, dpi = PDF_DPI): number {
  return Math.round(clamp((printMm / 25.4) * dpi, EXPORT_LIMITS.pixels.min, EXPORT_LIMITS.pixels.max));
}

export function sanitizeFileName(name: string): string {
  const cleaned = name
    .normalize("NFKC")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 80);
  return cleaned || "qr-code";
}

export function getExportFileName(name: string, format: ExportFormat): string {
  const ext = format === "jpeg" ? "jpg" : format;
  return `${sanitizeFileName(name)}.${ext}`;
}

export function normalizeExportSettings(settings: ExportSettings): ExportSettings {
  return {
    format: EXPORT_FORMATS.includes(settings.format) ? settings.format : "png",
    pixels: Math.round(clamp(settings.pixels, EXPORT_LIMITS.pixels.min, EXPORT_LIMITS.pixels.max)),
    pdf: {
      pageSize: PDF_PAGE_SIZES.includes(settings.pdf.pageSize) ? settings.pdf.pageSize : "a4",
      printMm: clamp(settings.pdf.printMm, EXPORT_LIMITS.printMm.min, EXPORT_LIMITS.printMm.max),
    },
  };
}

/** Builds a single-page PDF containing the QR image at its physical print size. */
export function createQrPdf(pngDataUrl: string, layout: PdfLayout, title: string): jsPDF {
  const doc = new jsPDF({
    unit: "mm",
    format: [layout.pageWidth, layout.pageHeight],
    orientation: layout.pageWidth > layout.pageHeight ? "landscape" : "portrait",
    compress: true,
  });
  doc.setProperties({ title, creator: "QR Studio" });
  doc.addImage(pngDataUrl, "PNG", layout.x, layout.y, layout.size, layout.size, undefined, "FAST");
  return doc;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser time to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
