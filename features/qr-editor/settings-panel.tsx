"use client";

import { useState } from "react";
import { RotateCcwIcon } from "lucide-react";
import { ERROR_CORRECTION_LEVELS, type ErrorCorrectionLevel, type QrDesign } from "@/types/qr";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DESIGN_LIMITS } from "@/lib/qr/defaults";
import { useI18n } from "@/lib/i18n/provider";
import { PanelSection, SliderField } from "./controls";

interface SettingsPanelProps {
  design: QrDesign;
  onChange: (updater: (design: QrDesign) => QrDesign) => void;
  onReset: () => void;
}

export function SettingsPanel({ design, onChange, onReset }: SettingsPanelProps) {
  const { t } = useI18n();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="grid gap-6">
      <PanelSection title={t("settings.dimensions")}>
        <SliderField
          label={t("settings.size")}
          hint={t("settings.sizeHint")}
          value={design.size}
          {...DESIGN_LIMITS.size}
          format={(value) => t("settings.pixels", { value })}
          onChange={(size) => onChange((d) => ({ ...d, size }))}
        />
        <SliderField
          label={t("settings.margin")}
          hint={t("settings.marginHint")}
          value={design.margin}
          {...DESIGN_LIMITS.margin}
          format={(value) => t("settings.pixels", { value })}
          onChange={(margin) => onChange((d) => ({ ...d, margin }))}
        />
      </PanelSection>

      <PanelSection title={t("settings.errorCorrection")}>
        <p id="ec-hint" className="-mt-1 text-xs text-muted-foreground">
          {t("settings.errorCorrectionHint")}
        </p>
        <Label id="ec-label" className="sr-only">
          {t("settings.errorCorrection")}
        </Label>
        <ToggleGroup
          type="single"
          value={design.errorCorrectionLevel}
          onValueChange={(v) => v && onChange((d) => ({ ...d, errorCorrectionLevel: v as ErrorCorrectionLevel }))}
          aria-labelledby="ec-label"
          aria-describedby="ec-hint"
          className="grid grid-cols-1 gap-1.5 sm:grid-cols-2"
        >
          {ERROR_CORRECTION_LEVELS.map((level) => (
            <ToggleGroupItem key={level} value={level} className="justify-start gap-3 px-3 py-2 text-start">
              <span className="grid size-6 shrink-0 place-items-center rounded-sm bg-secondary font-display text-xs font-semibold text-foreground" dir="ltr">
                {level}
              </span>
              <span className="text-xs leading-snug">{t(`settings.levels.${level}`)}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </PanelSection>

      <PanelSection title={t("settings.reset")}>
        <Button type="button" variant="outline" className="justify-self-start" onClick={() => setConfirmReset(true)}>
          <RotateCcwIcon />
          {t("settings.reset")}
        </Button>
      </PanelSection>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("settings.resetTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("settings.resetBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onReset}>
              {t("settings.resetConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
