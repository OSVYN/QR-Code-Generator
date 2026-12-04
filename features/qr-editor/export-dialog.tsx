"use client";

import { useId, useState } from "react";
import { DownloadIcon, FileImageIcon, FileTextIcon, ImageIcon, Loader2Icon, PenToolIcon } from "lucide-react";
import { toast } from "sonner";
import type { QrDesign } from "@/types/qr";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  DEFAULT_EXPORT_SETTINGS,
  EXPORT_FORMATS,
  EXPORT_LIMITS,
  PDF_PAGE_SIZES,
  PIXEL_PRESETS,
  computePdfLayout,
  getExportFileName,
  pixelsForPrint,
  type ExportFormat,
  type ExportSettings,
  type PdfPageSize,
} from "@/lib/export/export";
import { exportQrCode } from "@/lib/export/run-export";
import { useI18n } from "@/lib/i18n/provider";
import { SliderField } from "./controls";

const FORMAT_ICONS: Record<ExportFormat, typeof ImageIcon> = {
  png: ImageIcon,
  svg: PenToolIcon,
  jpeg: FileImageIcon,
  pdf: FileTextIcon,
};

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  design: QrDesign;
  data: string | null;
  name: string;
}

export function ExportDialog({ open, onOpenChange, design, data, name }: ExportDialogProps) {
  const { t } = useI18n();
  const id = useId();
  const [settings, setSettings] = useState<ExportSettings>(DEFAULT_EXPORT_SETTINGS);
  const [customPixels, setCustomPixels] = useState(String(DEFAULT_EXPORT_SETTINGS.pixels));
  const [busy, setBusy] = useState(false);

  const pixelsValid = Number.isInteger(Number(customPixels)) && Number(customPixels) >= EXPORT_LIMITS.pixels.min && Number(customPixels) <= EXPORT_LIMITS.pixels.max;
  const layout = computePdfLayout(settings.pdf.pageSize, settings.pdf.printMm);
  const fileName = getExportFileName(name, settings.format);
  const formatLabel = t(`export.formats.${settings.format}.label`);

  const run = async () => {
    if (!data) {
      toast.error(t("export.invalid"));
      return;
    }
    setBusy(true);
    try {
      const file = await exportQrCode({ design, data, name, settings });
      toast.success(t("export.done", { file }));
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error(t("export.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent closeLabel={t("common.close")} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("export.title")}</DialogTitle>
          <DialogDescription>{t("export.description")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-6">
          <div className="grid gap-2">
            <Label id={`${id}-format`}>{t("export.format")}</Label>
            <ToggleGroup
              type="single"
              value={settings.format}
              onValueChange={(v) => v && setSettings((s) => ({ ...s, format: v as ExportFormat }))}
              aria-labelledby={`${id}-format`}
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {EXPORT_FORMATS.map((format) => {
                const Icon = FORMAT_ICONS[format];
                return (
                  <ToggleGroupItem key={format} value={format} className="h-auto flex-col items-start gap-1 px-3 py-2.5 text-start">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Icon className="size-4" aria-hidden />
                      {t(`export.formats.${format}.label`)}
                    </span>
                    <span className="text-xs leading-snug font-normal whitespace-normal">{t(`export.formats.${format}.description`)}</span>
                  </ToggleGroupItem>
                );
              })}
            </ToggleGroup>
          </div>

          {settings.format !== "pdf" ? (
            <div className="grid gap-3">
              <Label id={`${id}-res`}>{t("export.resolution")}</Label>
              <ToggleGroup
                type="single"
                value={(PIXEL_PRESETS as readonly number[]).includes(settings.pixels) ? String(settings.pixels) : ""}
                onValueChange={(v) => {
                  if (!v) return;
                  setSettings((s) => ({ ...s, pixels: Number(v) }));
                  setCustomPixels(v);
                }}
                aria-labelledby={`${id}-res`}
                className="grid grid-cols-4 gap-1.5"
              >
                {PIXEL_PRESETS.map((px) => (
                  <ToggleGroupItem key={px} value={String(px)} className="tabular-nums" dir="ltr">
                    {px}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <div className="grid gap-2">
                <Label htmlFor={`${id}-custom`}>{t("export.customSize")}</Label>
                <Input
                  id={`${id}-custom`}
                  type="number"
                  inputMode="numeric"
                  min={EXPORT_LIMITS.pixels.min}
                  max={EXPORT_LIMITS.pixels.max}
                  step={1}
                  value={customPixels}
                  dir="ltr"
                  className="w-40 tabular-nums rtl:text-end"
                  aria-invalid={!pixelsValid || undefined}
                  aria-describedby={`${id}-custom-hint`}
                  onChange={(e) => {
                    setCustomPixels(e.target.value);
                    const n = Number(e.target.value);
                    if (Number.isInteger(n) && n >= EXPORT_LIMITS.pixels.min && n <= EXPORT_LIMITS.pixels.max) {
                      setSettings((s) => ({ ...s, pixels: n }));
                    }
                  }}
                />
                <p id={`${id}-custom-hint`} className={pixelsValid ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>
                  {settings.format === "svg" ? t("export.svgNote") : t("export.sizeRange", EXPORT_LIMITS.pixels)}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label id={`${id}-page`}>{t("export.pageSize")}</Label>
                <ToggleGroup
                  type="single"
                  value={settings.pdf.pageSize}
                  onValueChange={(v) => v && setSettings((s) => ({ ...s, pdf: { ...s.pdf, pageSize: v as PdfPageSize } }))}
                  aria-labelledby={`${id}-page`}
                  className="grid grid-cols-3 gap-1.5"
                >
                  {PDF_PAGE_SIZES.map((size) => (
                    <ToggleGroupItem key={size} value={size}>
                      {t(`export.pageSizes.${size}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
              <SliderField
                label={t("export.printSize")}
                value={settings.pdf.printMm}
                min={EXPORT_LIMITS.printMm.min}
                max={EXPORT_LIMITS.printMm.max}
                step={5}
                format={(mm) => t("export.printSizeValue", { mm: Math.round(Math.min(mm, layout.size)) })}
                hint={t("export.printNote", { px: pixelsForPrint(layout.size) })}
                onChange={(printMm) => setSettings((s) => ({ ...s, pdf: { ...s.pdf, printMm } }))}
              />
            </div>
          )}

          <p className="truncate text-xs text-muted-foreground">
            {t("export.fileName", { name: "" })}
            <bdi className="font-mono">{fileName}</bdi>
          </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="button" onClick={run} disabled={busy || !data || (settings.format !== "pdf" && !pixelsValid)}>
            {busy ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />}
            {busy ? t("export.exporting") : t("export.download", { format: formatLabel })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
