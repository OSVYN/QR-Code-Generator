export const QR_CONTENT_TYPES = [
  "url",
  "text",
  "wifi",
  "email",
  "phone",
  "sms",
  "vcard",
  "whatsapp",
  "location",
] as const;

export type QrContentType = (typeof QR_CONTENT_TYPES)[number];

export type WifiEncryption = "WPA" | "WEP" | "nopass";
export type LocationMode = "coordinates" | "url";
export type LocationFormat = "maps" | "geo";

export interface UrlContent {
  url: string;
}

export interface TextContent {
  text: string;
}

export interface WifiContent {
  ssid: string;
  password: string;
  encryption: WifiEncryption;
  hidden: boolean;
}

export interface EmailContent {
  to: string;
  subject: string;
  body: string;
}

export interface PhoneContent {
  phone: string;
}

export interface SmsContent {
  phone: string;
  message: string;
}

export interface VCardContent {
  firstName: string;
  lastName: string;
  organization: string;
  title: string;
  mobile: string;
  workPhone: string;
  email: string;
  website: string;
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  note: string;
}

export interface WhatsAppContent {
  phone: string;
  message: string;
}

export interface LocationContent {
  mode: LocationMode;
  latitude: string;
  longitude: string;
  label: string;
  format: LocationFormat;
  mapsUrl: string;
}

export interface QrContentMap {
  url: UrlContent;
  text: TextContent;
  wifi: WifiContent;
  email: EmailContent;
  phone: PhoneContent;
  sms: SmsContent;
  vcard: VCardContent;
  whatsapp: WhatsAppContent;
  location: LocationContent;
}

/** All per-type field values. Keeping every type lets users switch types without losing input. */
export type QrContentValues = { [K in QrContentType]: QrContentMap[K] };

export interface QrContentState {
  type: QrContentType;
  values: QrContentValues;
}

export const DOT_STYLES = ["square", "dots", "rounded", "extra-rounded", "classy", "classy-rounded"] as const;
export const CORNER_SQUARE_STYLES = ["square", "extra-rounded", "dot"] as const;
export const CORNER_DOT_STYLES = ["square", "dot"] as const;
export const ERROR_CORRECTION_LEVELS = ["L", "M", "Q", "H"] as const;

export type DotStyle = (typeof DOT_STYLES)[number];
export type CornerSquareStyle = (typeof CORNER_SQUARE_STYLES)[number];
export type CornerDotStyle = (typeof CORNER_DOT_STYLES)[number];
export type ErrorCorrectionLevel = (typeof ERROR_CORRECTION_LEVELS)[number];

export interface GradientSettings {
  enabled: boolean;
  type: "linear" | "radial";
  /** Rotation in degrees (linear only). */
  rotation: number;
  startColor: string;
  endColor: string;
}

export interface LogoSettings {
  /** Image as a data URL, or null when no logo is used. */
  src: string | null;
  /** Logo size as a fraction of the QR code (0.1 – 0.5). */
  size: number;
  /** Clear space around the logo in pixels at the base size. */
  margin: number;
  hideBackgroundDots: boolean;
}

export interface QrDesign {
  /** Base rendering size in pixels. */
  size: number;
  /** Quiet zone in pixels at the base size. */
  margin: number;
  errorCorrectionLevel: ErrorCorrectionLevel;
  dots: { style: DotStyle; color: string; gradient: GradientSettings };
  cornerSquares: { style: CornerSquareStyle; color: string };
  cornerDots: { style: CornerDotStyle; color: string };
  background: { color: string; transparent: boolean; gradient: GradientSettings };
  logo: LogoSettings;
}
