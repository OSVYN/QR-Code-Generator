import type { GradientSettings, QrContentState, QrContentType, QrContentValues, QrDesign } from "@/types/qr";

export function createDefaultContentValues(): QrContentValues {
  return {
    url: { url: "" },
    text: { text: "" },
    wifi: { ssid: "", password: "", encryption: "WPA", hidden: false },
    email: { to: "", subject: "", body: "" },
    phone: { phone: "" },
    sms: { phone: "", message: "" },
    vcard: {
      firstName: "",
      lastName: "",
      organization: "",
      title: "",
      mobile: "",
      workPhone: "",
      email: "",
      website: "",
      street: "",
      city: "",
      region: "",
      postalCode: "",
      country: "",
      note: "",
    },
    whatsapp: { phone: "", message: "" },
    location: { mode: "coordinates", latitude: "", longitude: "", label: "", format: "maps", mapsUrl: "" },
  };
}

export function createDefaultContent(type: QrContentType = "url"): QrContentState {
  return { type, values: createDefaultContentValues() };
}

const defaultGradient = (startColor: string, endColor: string): GradientSettings => ({
  enabled: false,
  type: "linear",
  rotation: 45,
  startColor,
  endColor,
});

export const DEFAULT_DESIGN: QrDesign = {
  size: 300,
  margin: 12,
  errorCorrectionLevel: "M",
  dots: { style: "rounded", color: "#0f172a", gradient: defaultGradient("#0f172a", "#1e6fa8") },
  cornerSquares: { style: "extra-rounded", color: "#0f172a" },
  cornerDots: { style: "dot", color: "#0f172a" },
  background: { color: "#ffffff", transparent: false, gradient: defaultGradient("#ffffff", "#e6f4fb") },
  logo: { src: null, size: 0.3, margin: 4, hideBackgroundDots: true },
};

export function createDefaultDesign(): QrDesign {
  return structuredClone(DEFAULT_DESIGN);
}

/** Bounds shared by the editor controls, validation and normalisation. */
export const DESIGN_LIMITS = {
  size: { min: 160, max: 600, step: 10 },
  margin: { min: 0, max: 60, step: 1 },
  logoSize: { min: 0.1, max: 0.5, step: 0.01 },
  logoMargin: { min: 0, max: 20, step: 1 },
  rotation: { min: 0, max: 360, step: 5 },
} as const;

/**
 * Merge a possibly partial or outdated design (e.g. loaded from storage) with defaults,
 * so older saved projects keep working when new settings are introduced.
 */
export function normalizeDesign(input: Partial<QrDesign> | undefined | null): QrDesign {
  const d = createDefaultDesign();
  if (!input) return d;
  return {
    ...d,
    ...input,
    dots: { ...d.dots, ...input.dots, gradient: { ...d.dots.gradient, ...input.dots?.gradient } },
    cornerSquares: { ...d.cornerSquares, ...input.cornerSquares },
    cornerDots: { ...d.cornerDots, ...input.cornerDots },
    background: {
      ...d.background,
      ...input.background,
      gradient: { ...d.background.gradient, ...input.background?.gradient },
    },
    logo: { ...d.logo, ...input.logo },
  };
}

export function normalizeContent(input: Partial<QrContentState> | undefined | null): QrContentState {
  const base = createDefaultContent();
  if (!input) return base;
  const values = { ...base.values } as QrContentValues;
  if (input.values) {
    for (const key of Object.keys(base.values) as QrContentType[]) {
      (values as Record<QrContentType, object>)[key] = { ...base.values[key], ...input.values[key] };
    }
  }
  return { type: input.type && input.type in base.values ? input.type : base.type, values };
}
