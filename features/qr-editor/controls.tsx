"use client";

import { useId, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/lib/i18n/provider";
import { isValidHexColor } from "@/lib/qr/scannability";
import { cn } from "@/lib/utils";

export function PanelSection({ title, children, action, className }: { title: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <section className={cn("grid gap-3 border-b pb-6 last:border-b-0 last:pb-0", className)}>
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h3 className="font-display text-[0.95rem] font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  hint?: string;
}

export function SliderField({ label, value, min, max, step, onChange, format, hint }: SliderFieldProps) {
  const id = useId();
  const display = format ? format(value) : String(value);
  return (
    <div className="grid gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <Label id={`${id}-label`}>{label}</Label>
        <output htmlFor={id} className="text-sm text-muted-foreground tabular-nums" dir="ltr">
          {display}
        </output>
      </div>
      <Slider
        id={id}
        aria-labelledby={`${id}-label`}
        aria-valuetext={display}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(v)}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

/** Native colour picker paired with a hex input that only commits valid values. */
export function ColorField({ label, value, onChange, disabled }: ColorFieldProps) {
  const { t } = useI18n();
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    // Sync the text field when the colour changes from outside (picker, preset, reset).
    setPrevValue(value);
    setDraft(value);
  }
  const invalid = !isValidHexColor(draft);

  const commit = (raw: string) => {
    const next = raw.trim().startsWith("#") ? raw.trim() : `#${raw.trim()}`;
    setDraft(next);
    if (isValidHexColor(next)) onChange(expandHex(next));
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor={`${id}-hex`}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={expandHex(isValidHexColor(value) ? value : "#000000")}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          aria-label={t("design.pickColor", { label })}
          className="size-9 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <Input
          id={`${id}-hex`}
          value={draft}
          onChange={(e) => commit(e.target.value)}
          onBlur={() => setDraft(value)}
          disabled={disabled}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          dir="ltr"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : undefined}
          aria-label={t("design.colorValue", { label })}
          className="font-mono text-xs uppercase rtl:text-end"
        />
      </div>
      {invalid && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {t("validation.color")}
        </p>
      )}
    </div>
  );
}

function expandHex(hex: string): string {
  const h = hex.replace("#", "");
  if (h.length === 3) return `#${h.split("").map((c) => c + c).join("")}`.toLowerCase();
  return `#${h}`.toLowerCase();
}

export function SwitchField({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="grid gap-1">
        <Label htmlFor={id}>{label}</Label>
        {hint && (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={hint ? `${id}-hint` : undefined} />
    </div>
  );
}
