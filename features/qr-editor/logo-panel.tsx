"use client";

import { useRef, useState, type DragEvent } from "react";
import { ImagePlusIcon, Loader2Icon, Trash2Icon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import type { QrDesign } from "@/types/qr";
import { Button } from "@/components/ui/button";
import { DESIGN_LIMITS } from "@/lib/qr/defaults";
import { LOGO_ACCEPTED_TYPES, LogoError, readLogoFile } from "@/lib/qr/logo";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { PanelSection, SliderField, SwitchField } from "./controls";

interface LogoPanelProps {
  design: QrDesign;
  onChange: (updater: (design: QrDesign) => QrDesign) => void;
}

export function LogoPanel({ design, onChange }: LogoPanelProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const logo = design.logo;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const src = await readLogoFile(file);
      const raiseEc = design.errorCorrectionLevel !== "H";
      onChange((d) => ({ ...d, errorCorrectionLevel: raiseEc ? "H" : d.errorCorrectionLevel, logo: { ...d.logo, src } }));
      toast.success(t("logo.added"), raiseEc ? { description: t("logo.ecRaised") } : undefined);
    } catch (error) {
      const code = error instanceof LogoError ? error.code : "read";
      const message =
        code === "type" ? t("logo.errorType") : code === "size" ? t("logo.errorSize", { size: (error as LogoError).sizeMb ?? "" }) : t("logo.errorRead");
      toast.error(message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={LOGO_ACCEPTED_TYPES.join(",")}
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => void handleFile(e.target.files?.[0])}
    />
  );

  return (
    <div className="grid gap-6">
      <PanelSection title={t("logo.title")}>
        {fileInput}
        {logo.src ? (
          <div className="flex items-center gap-4 rounded-md border bg-background/30 p-3">
            <div className="checkerboard grid size-16 shrink-0 place-items-center overflow-hidden rounded-md border">
              {/* eslint-disable-next-line @next/next/no-img-element -- user-supplied data URL */}
              <img src={logo.src} alt={t("logo.current")} className="max-h-14 max-w-14 object-contain" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
                {busy ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}
                {t("logo.replace")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => {
                  onChange((d) => ({ ...d, logo: { ...d.logo, src: null } }));
                  toast(t("logo.removed"));
                }}
              >
                <Trash2Icon />
                {t("logo.remove")}
              </Button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              "grid place-items-center gap-3 rounded-lg border border-dashed px-4 py-8 text-center transition-colors",
              dragging ? "border-primary bg-accent" : "border-input bg-background/30",
            )}
          >
            <ImagePlusIcon className="size-7 text-muted-foreground" aria-hidden />
            <div className="grid gap-1">
              <p className="text-sm font-medium">{t("logo.dropTitle")}</p>
              <p className="text-xs text-muted-foreground">{t("logo.dropHint")}</p>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
              {busy ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}
              {t("logo.choose")}
            </Button>
          </div>
        )}
        <p className="text-xs text-muted-foreground">{t("logo.placementNote")}</p>
      </PanelSection>

      {logo.src && (
        <PanelSection title={t("logo.adjust")}>
          <SliderField
            label={t("logo.size")}
            value={logo.size}
            {...DESIGN_LIMITS.logoSize}
            format={(v) => `${Math.round(v * 100)}%`}
            onChange={(size) => onChange((d) => ({ ...d, logo: { ...d.logo, size } }))}
          />
          <SliderField
            label={t("logo.margin")}
            value={logo.margin}
            {...DESIGN_LIMITS.logoMargin}
            format={(v) => t("settings.pixels", { value: v })}
            onChange={(margin) => onChange((d) => ({ ...d, logo: { ...d.logo, margin } }))}
          />
          <SwitchField
            label={t("logo.hideDots")}
            hint={t("logo.hideDotsHint")}
            checked={logo.hideBackgroundDots}
            onChange={(hideBackgroundDots) => onChange((d) => ({ ...d, logo: { ...d.logo, hideBackgroundDots } }))}
          />
        </PanelSection>
      )}
    </div>
  );
}
