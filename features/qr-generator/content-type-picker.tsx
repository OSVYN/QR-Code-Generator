"use client";

import { QR_CONTENT_TYPES, type QrContentType } from "@/types/qr";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { CONTENT_TYPE_DEFINITIONS } from "./content-types";

interface ContentTypePickerProps {
  value: QrContentType;
  onChange: (type: QrContentType) => void;
  className?: string;
}

export function ContentTypePicker({ value, onChange, className }: ContentTypePickerProps) {
  const { t } = useI18n();
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as QrContentType)}
      aria-label={t("editor.contentType")}
      className={cn("grid grid-cols-3 gap-1.5", className)}
    >
      {QR_CONTENT_TYPES.map((type) => {
        const Icon = CONTENT_TYPE_DEFINITIONS[type].icon;
        return (
          <ToggleGroupItem
            key={type}
            value={type}
            title={t(`types.${type}.description`)}
            className="h-auto min-h-16 flex-col gap-1.5 px-1.5 py-2.5 text-xs"
          >
            <Icon className="size-[18px]" aria-hidden />
            <span className="leading-tight">{t(`types.${type}.label`)}</span>
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
