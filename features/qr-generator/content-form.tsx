"use client";

import { useId, useState } from "react";
import { EyeIcon, EyeOffIcon, LocateFixedIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { LocationContent, QrContentMap, QrContentType } from "@/types/qr";
import type { ValidationErrors } from "@/lib/qr/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { getContentTypeDefinition, type FieldConfig } from "./content-types";

interface ContentFormProps<K extends QrContentType> {
  type: K;
  values: QrContentMap[K];
  errors: ValidationErrors;
  /** Show errors for every field, e.g. after the user tried to save. */
  showAllErrors: boolean;
  onChange: (values: QrContentMap[K]) => void;
}

export function ContentForm<K extends QrContentType>({ type, values, errors, showAllErrors, onChange }: ContentFormProps<K>) {
  const { t } = useI18n();
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const definition = getContentTypeDefinition(type);
  const formError = errors._form;

  const update = (name: string, value: string | boolean) => onChange({ ...values, [name]: value } as QrContentMap[K]);
  const touch = (name: string) => setTouched((prev) => (prev.has(name) ? prev : new Set(prev).add(name)));

  return (
    <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2">
      {definition.fields.map((field) => {
        if (field.visible && !field.visible(values)) return null;
        const error = errors[field.name];
        const visibleError = error && (showAllErrors || touched.has(field.name)) ? t(error.key, error.values) : undefined;
        return (
          <div key={field.name} className={cn("contents")}>
            {field.section && (
              <h3 className="col-span-full -mb-1 pt-2 text-xs font-semibold text-muted-foreground first:pt-0">{t(field.section)}</h3>
            )}
            <FormField
              type={type}
              field={field as FieldConfig<QrContentMap[K]>}
              value={values[field.name as keyof QrContentMap[K]] as string | boolean}
              error={visibleError}
              onChange={(v) => update(field.name, v)}
              onBlur={() => touch(field.name)}
            />
          </div>
        );
      })}
      {type === "location" && (values as LocationContent).mode === "coordinates" && (
        <UseCurrentLocation onLocate={(lat, lng) => onChange({ ...values, latitude: lat, longitude: lng } as QrContentMap[K])} />
      )}
      {formError && (
        <p role="alert" className="col-span-full rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t(formError.key, formError.values)}
        </p>
      )}
    </div>
  );
}

interface FormFieldProps<V> {
  type: QrContentType;
  field: FieldConfig<V>;
  value: string | boolean;
  error?: string;
  onChange: (value: string | boolean) => void;
  onBlur: () => void;
}

function FormField<V>({ type, field, value, error, onChange, onBlur }: FormFieldProps<V>) {
  const { t } = useI18n();
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const base = `fields.${type}.${field.name}`;
  const label = t(`${base}.label`);
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [field.hasHint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  const placeholder = t(`${base}.placeholder`);
  const hasPlaceholder = placeholder !== `${base}.placeholder`;

  const shared = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    "aria-required": field.required || undefined,
    onBlur,
  };

  let control: React.ReactNode;
  switch (field.kind) {
    case "switch":
      return (
        <div className={cn("flex items-start justify-between gap-4 rounded-md border bg-background/30 px-3 py-2.5", field.wide && "col-span-full")}>
          <div className="grid gap-1">
            <Label htmlFor={id}>{label}</Label>
            {field.hasHint && (
              <p id={hintId} className="text-xs text-muted-foreground">
                {t(`${base}.hint`)}
              </p>
            )}
          </div>
          <Switch id={id} checked={Boolean(value)} onCheckedChange={onChange} aria-describedby={describedBy} />
        </div>
      );
    case "segmented":
      return (
        <div className={cn("grid gap-2", field.wide && "col-span-full")}>
          <Label id={`${id}-label`}>{label}</Label>
          <ToggleGroup
            type="single"
            value={String(value)}
            onValueChange={(v) => v && onChange(v)}
            aria-labelledby={`${id}-label`}
            className="grid grid-cols-2 gap-1.5"
          >
            {field.options?.map((option) => (
              <ToggleGroupItem key={option} value={option}>
                {t(`${field.optionsKey}.${option}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      );
    case "select":
      control = (
        <Select value={String(value)} onValueChange={onChange}>
          <SelectTrigger id={id} aria-describedby={describedBy}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((option) => (
              <SelectItem key={option} value={option}>
                {t(`${field.optionsKey}.${option}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
      break;
    case "textarea":
      control = (
        <Textarea
          {...shared}
          value={String(value)}
          rows={field.rows}
          maxLength={field.maxLength}
          placeholder={hasPlaceholder ? placeholder : undefined}
          onChange={(e) => onChange(e.target.value)}
          className="resize-y"
        />
      );
      break;
    case "password":
      control = (
        <div className="relative">
          <Input
            {...shared}
            type={revealed ? "text" : "password"}
            value={String(value)}
            maxLength={field.maxLength}
            autoComplete={field.autoComplete}
            placeholder={hasPlaceholder ? placeholder : undefined}
            onChange={(e) => onChange(e.target.value)}
            spellCheck={false}
            className="pe-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute end-0.5 top-0.5"
            onClick={() => setRevealed((r) => !r)}
            aria-label={revealed ? t("common.hidePassword") : t("common.showPassword")}
            aria-pressed={revealed}
          >
            {revealed ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
        </div>
      );
      break;
    default:
      control = (
        <Input
          {...shared}
          type={field.kind === "url" ? "url" : field.kind === "email" ? "email" : field.kind === "tel" ? "tel" : "text"}
          value={String(value)}
          maxLength={field.maxLength}
          autoComplete={field.autoComplete}
          inputMode={field.inputMode}
          placeholder={hasPlaceholder ? placeholder : undefined}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={field.ltr ? false : undefined}
          dir={field.ltr ? "ltr" : "auto"}
          className={field.ltr ? "rtl:text-end" : undefined}
        />
      );
  }

  return (
    <div className={cn("grid content-start gap-2", field.wide && "col-span-full")}>
      <Label htmlFor={id}>
        {label}
        {field.required && <span aria-hidden className="text-primary">*</span>}
      </Label>
      {control}
      {field.hasHint && !error && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {t(`${base}.hint`)}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function UseCurrentLocation({ onLocate }: { onLocate: (lat: string, lng: string) => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);

  const locate = () => {
    if (!("geolocation" in navigator)) {
      toast.error(t("fields.location.locateUnsupported"));
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        onLocate(pos.coords.latitude.toFixed(6), pos.coords.longitude.toFixed(6));
      },
      () => {
        setBusy(false);
        toast.error(t("fields.location.locateFailed"));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="col-span-full">
      <Button type="button" variant="outline" size="sm" onClick={locate} disabled={busy}>
        {busy ? <Loader2Icon className="animate-spin" /> : <LocateFixedIcon />}
        {busy ? t("fields.location.locating") : t("fields.location.useCurrent")}
      </Button>
    </div>
  );
}
