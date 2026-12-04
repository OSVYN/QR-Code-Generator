import type { QrDesign } from "@/types/qr";
import { blobToDataUrl, renderQrBlob } from "@/lib/qr/render";
import {
  computePdfLayout,
  createQrPdf,
  downloadBlob,
  getExportFileName,
  normalizeExportSettings,
  pixelsForPrint,
  type ExportSettings,
} from "./export";

export interface ExportRequest {
  design: QrDesign;
  data: string;
  name: string;
  settings: ExportSettings;
}

/** Produces the export file as a Blob together with its file name. */
export async function createExportFile({ design, data, name, settings }: ExportRequest): Promise<{ blob: Blob; fileName: string }> {
  const s = normalizeExportSettings(settings);
  const fileName = getExportFileName(name, s.format);

  if (s.format === "pdf") {
    const layout = computePdfLayout(s.pdf.pageSize, s.pdf.printMm);
    const png = await renderQrBlob(design, data, { size: pixelsForPrint(layout.size), extension: "png" });
    const doc = createQrPdf(await blobToDataUrl(png), layout, name);
    return { blob: doc.output("blob"), fileName };
  }

  const blob = await renderQrBlob(design, data, { size: s.pixels, extension: s.format });
  return { blob, fileName };
}

export async function exportQrCode(request: ExportRequest): Promise<string> {
  const { blob, fileName } = await createExportFile(request);
  downloadBlob(blob, fileName);
  return fileName;
}
