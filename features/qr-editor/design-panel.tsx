"use client";

import { PipetteIcon } from "lucide-react";
import {
  CORNER_DOT_STYLES,
  CORNER_SQUARE_STYLES,
  DOT_STYLES,
  type CornerDotStyle,
  type CornerSquareStyle,
  type DotStyle,
  type GradientSettings,
  type QrDesign,
} from "@/types/qr";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DESIGN_LIMITS } from "@/lib/qr/defaults";
import { DESIGN_PRESETS } from "@/lib/qr/presets";
import { useI18n } from "@/lib/i18n/provider";
import { ColorField, PanelSection, SliderField, SwitchField } from "./controls";

interface DesignPanelProps {
  design: QrDesign;
  onChange: (updater: (design: QrDesign) => QrDesign) => void;
}

export function DesignPanel({ design, onChange }: DesignPanelProps) {
  const { t } = useI18n();

  return (
    <div className="grid gap-6">
      <PanelSection title={t("design.presets")}>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6">
          {DESIGN_PRESETS.map((preset) => {
            const name = t(`design.presetNames.${preset.id}`);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset.apply)}
                aria-label={t("design.applyPreset", { name })}
                className="group grid gap-1.5 rounded-md border border-input bg-background/40 p-2 text-xs text-muted-foreground transition-colors outline-none hover:border-muted-foreground/40 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="flex h-7 overflow-hidden rounded-sm border border-black/10" aria-hidden>
                  <span className="flex-[2]" style={{ background: preset.swatch[0] }} />
                  <span className="flex-1" style={{ background: preset.swatch[1] }} />
                  <span className="flex-[2]" style={{ background: preset.swatch[2] }} />
                </span>
                <span className="truncate">{name}</span>
              </button>
            );
          })}
        </div>
      </PanelSection>

      <PanelSection title={t("design.shapes")}>
        <ShapePicker
          label={t("design.dotStyle")}
          options={DOT_STYLES}
          value={design.dots.style}
          labelKey="design.dotStyles"
          glyph={(s) => <DotGlyph style={s} />}
          onChange={(style) => onChange((d) => ({ ...d, dots: { ...d.dots, style } }))}
        />
        <ShapePicker
          label={t("design.cornerSquareStyle")}
          options={CORNER_SQUARE_STYLES}
          value={design.cornerSquares.style}
          labelKey="design.cornerSquareStyles"
          glyph={(s) => <CornerGlyph frame={s} />}
          onChange={(style) => onChange((d) => ({ ...d, cornerSquares: { ...d.cornerSquares, style } }))}
        />
        <ShapePicker
          label={t("design.cornerDotStyle")}
          options={CORNER_DOT_STYLES}
          value={design.cornerDots.style}
          labelKey="design.cornerDotStyles"
          glyph={(s) => <CornerGlyph center={s} />}
          onChange={(style) => onChange((d) => ({ ...d, cornerDots: { ...d.cornerDots, style } }))}
        />
      </PanelSection>

      <PanelSection title={t("design.colors")}>
        {!design.dots.gradient.enabled && (
          <ColorField
            label={t("design.patternColor")}
            value={design.dots.color}
            onChange={(color) => onChange((d) => ({ ...d, dots: { ...d.dots, color } }))}
          />
        )}
        <SwitchField
          label={t("design.useGradient")}
          checked={design.dots.gradient.enabled}
          onChange={(enabled) =>
            onChange((d) => ({
              ...d,
              dots: {
                ...d.dots,
                gradient: {
                  ...d.dots.gradient,
                  enabled,
                  // Start the gradient from the current solid colour so the change is gentle.
                  startColor: enabled ? d.dots.color : d.dots.gradient.startColor,
                },
              },
            }))
          }
        />
        {design.dots.gradient.enabled && (
          <GradientControls
            gradient={design.dots.gradient}
            onChange={(gradient) => onChange((d) => ({ ...d, dots: { ...d.dots, gradient, color: gradient.startColor } }))}
          />
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ColorField
            label={t("design.cornerSquareColor")}
            value={design.cornerSquares.color}
            onChange={(color) => onChange((d) => ({ ...d, cornerSquares: { ...d.cornerSquares, color } }))}
          />
          <ColorField
            label={t("design.cornerDotColor")}
            value={design.cornerDots.color}
            onChange={(color) => onChange((d) => ({ ...d, cornerDots: { ...d.cornerDots, color } }))}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="justify-self-start"
          onClick={() =>
            onChange((d) => {
              const color = d.dots.gradient.enabled ? d.dots.gradient.startColor : d.dots.color;
              return { ...d, cornerSquares: { ...d.cornerSquares, color }, cornerDots: { ...d.cornerDots, color } };
            })
          }
        >
          <PipetteIcon />
          {t("design.matchPattern")}
        </Button>
      </PanelSection>

      <PanelSection title={t("design.background")}>
        <SwitchField
          label={t("design.transparent")}
          hint={t("design.transparentHint")}
          checked={design.background.transparent}
          onChange={(transparent) => onChange((d) => ({ ...d, background: { ...d.background, transparent } }))}
        />
        {!design.background.transparent && (
          <>
            {!design.background.gradient.enabled && (
              <ColorField
                label={t("design.backgroundColor")}
                value={design.background.color}
                onChange={(color) => onChange((d) => ({ ...d, background: { ...d.background, color } }))}
              />
            )}
            <SwitchField
              label={t("design.backgroundGradient")}
              checked={design.background.gradient.enabled}
              onChange={(enabled) =>
                onChange((d) => ({
                  ...d,
                  background: {
                    ...d.background,
                    gradient: { ...d.background.gradient, enabled, startColor: enabled ? d.background.color : d.background.gradient.startColor },
                  },
                }))
              }
            />
            {design.background.gradient.enabled && (
              <GradientControls
                gradient={design.background.gradient}
                onChange={(gradient) => onChange((d) => ({ ...d, background: { ...d.background, gradient, color: gradient.startColor } }))}
              />
            )}
          </>
        )}
      </PanelSection>
    </div>
  );
}

function GradientControls({ gradient, onChange }: { gradient: GradientSettings; onChange: (g: GradientSettings) => void }) {
  const { t } = useI18n();
  return (
    <div className="grid gap-4 rounded-md border bg-background/30 p-3">
      <div className="grid gap-2">
        <Label id="gradient-type-label">{t("design.gradientType")}</Label>
        <ToggleGroup
          type="single"
          value={gradient.type}
          onValueChange={(v) => v && onChange({ ...gradient, type: v as GradientSettings["type"] })}
          aria-labelledby="gradient-type-label"
          className="grid grid-cols-2 gap-1.5"
        >
          <ToggleGroupItem value="linear">{t("design.linear")}</ToggleGroupItem>
          <ToggleGroupItem value="radial">{t("design.radial")}</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ColorField label={t("design.startColor")} value={gradient.startColor} onChange={(startColor) => onChange({ ...gradient, startColor })} />
        <ColorField label={t("design.endColor")} value={gradient.endColor} onChange={(endColor) => onChange({ ...gradient, endColor })} />
      </div>
      {gradient.type === "linear" && (
        <SliderField
          label={t("design.rotation")}
          value={gradient.rotation}
          {...DESIGN_LIMITS.rotation}
          format={(v) => `${v}°`}
          onChange={(rotation) => onChange({ ...gradient, rotation })}
        />
      )}
    </div>
  );
}

function ShapePicker<S extends string>({
  label,
  options,
  value,
  labelKey,
  glyph,
  onChange,
}: {
  label: string;
  options: readonly S[];
  value: S;
  labelKey: string;
  glyph: (style: S) => React.ReactNode;
  onChange: (style: S) => void;
}) {
  const { t } = useI18n();
  const id = `shape-${labelKey.replace(/\W/g, "-")}`;
  return (
    <div className="grid gap-2">
      <Label id={id}>{label}</Label>
      <ToggleGroup type="single" value={value} onValueChange={(v) => v && onChange(v as S)} aria-labelledby={id} className="grid grid-cols-3 gap-1.5">
        {options.map((option) => (
          <ToggleGroupItem key={option} value={option} className="h-auto flex-col gap-1 py-2 text-xs">
            {glyph(option)}
            <span className="leading-tight">{t(`${labelKey}.${option}`)}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

/** A 3×3 cluster of modules showing how each dot style joins neighbours. */
function DotGlyph({ style }: { style: DotStyle }) {
  const cells: [number, number][] = [
    [0, 0], [1, 0], [0, 1], [2, 1], [1, 2], [2, 2],
  ];
  return (
    <svg viewBox="0 0 30 30" className="size-6" aria-hidden fill="currentColor">
      {cells.map(([x, y]) => {
        const px = x * 10 + 1;
        const py = y * 10 + 1;
        switch (style) {
          case "dots":
            return <circle key={`${x}${y}`} cx={px + 4} cy={py + 4} r={4} />;
          case "rounded":
            return <rect key={`${x}${y}`} x={px} y={py} width={8} height={8} rx={2.5} />;
          case "extra-rounded":
            return <rect key={`${x}${y}`} x={px} y={py} width={8} height={8} rx={4} />;
          case "classy":
            return <path key={`${x}${y}`} d={`M${px} ${py}h8v4a4 4 0 0 1-4 4h-4z`} />;
          case "classy-rounded":
            return <path key={`${x}${y}`} d={`M${px + 2} ${py}h6v4a4 4 0 0 1-4 4h-4v-6a2 2 0 0 1 2-2z`} />;
          default:
            return <rect key={`${x}${y}`} x={px} y={py} width={8} height={8} />;
        }
      })}
    </svg>
  );
}

function CornerGlyph({ frame = "square", center = "square" }: { frame?: CornerSquareStyle; center?: CornerDotStyle }) {
  const frameRx = frame === "dot" ? 12 : frame === "extra-rounded" ? 6 : 1;
  return (
    <svg viewBox="0 0 28 28" className="size-6" aria-hidden>
      <rect x="2.5" y="2.5" width="23" height="23" rx={frameRx} fill="none" stroke="currentColor" strokeWidth="3.5" />
      {center === "dot" ? <circle cx="14" cy="14" r="5" fill="currentColor" /> : <rect x="9" y="9" width="10" height="10" rx="1" fill="currentColor" />}
    </svg>
  );
}
