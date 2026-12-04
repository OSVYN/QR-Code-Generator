import { describe, expect, it } from "vitest";
import {
  EXPORT_LIMITS,
  PDF_PAGE_MARGIN_MM,
  computePdfLayout,
  createQrPdf,
  getExportFileName,
  normalizeExportSettings,
  pixelsForPrint,
  sanitizeFileName,
} from "@/lib/export/export";

// 1×1 transparent PNG.
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

describe("file names", () => {
  it("sanitises project names", () => {
    expect(sanitizeFileName('Menu: "Spring" / 2026')).toBe("Menu-Spring-2026");
    expect(sanitizeFileName("   ")).toBe("qr-code");
    expect(sanitizeFileName("بطاقة العمل")).toBe("بطاقة-العمل");
  });
  it("uses the right extension", () => {
    expect(getExportFileName("Card", "jpeg")).toBe("Card.jpg");
    expect(getExportFileName("Card", "svg")).toBe("Card.svg");
    expect(getExportFileName("Card", "pdf")).toBe("Card.pdf");
  });
});

describe("export settings", () => {
  it("clamps sizes into the supported range", () => {
    const s = normalizeExportSettings({ format: "png", pixels: 99999, pdf: { pageSize: "a4", printMm: 1 } });
    expect(s.pixels).toBe(EXPORT_LIMITS.pixels.max);
    expect(s.pdf.printMm).toBe(EXPORT_LIMITS.printMm.min);
    expect(normalizeExportSettings({ format: "gif" as never, pixels: NaN, pdf: { pageSize: "x" as never, printMm: 50 } })).toEqual({
      format: "png",
      pixels: EXPORT_LIMITS.pixels.min,
      pdf: { pageSize: "a4", printMm: 50 },
    });
  });
  it("computes print resolution at 300 DPI", () => {
    expect(pixelsForPrint(25.4)).toBe(300);
    expect(pixelsForPrint(500)).toBe(EXPORT_LIMITS.pixels.max);
  });
});

describe("PDF layout", () => {
  it("centres the code on A4", () => {
    const l = computePdfLayout("a4", 60);
    expect(l).toMatchObject({ pageWidth: 210, pageHeight: 297, size: 60, x: 75, y: 118.5 });
  });
  it("fits the page to the code", () => {
    const l = computePdfLayout("fit", 50);
    expect(l.pageWidth).toBe(50 + PDF_PAGE_MARGIN_MM * 2);
    expect(l.x).toBe(PDF_PAGE_MARGIN_MM);
  });
  it("keeps the largest code inside the page margins", () => {
    const l = computePdfLayout("letter", EXPORT_LIMITS.printMm.max);
    expect(l.size).toBeLessThanOrEqual(215.9 - PDF_PAGE_MARGIN_MM * 2);
    expect(l.x).toBeGreaterThanOrEqual(PDF_PAGE_MARGIN_MM);
    expect(l.y + l.size).toBeLessThanOrEqual(279.4 - PDF_PAGE_MARGIN_MM);
  });
});

describe("PDF generation", () => {
  it("creates a one-page PDF of the requested size", () => {
    const doc = createQrPdf(PNG, computePdfLayout("fit", 40), "Test");
    expect(doc.getNumberOfPages()).toBe(1);
    expect(doc.internal.pageSize.getWidth()).toBeCloseTo(64, 0);
    const out = doc.output();
    expect(out.startsWith("%PDF-")).toBe(true);
    expect(out).toContain("/Subtype /Image");
  });
});
