import {
  ContactRoundIcon,
  GlobeIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  MessageSquareTextIcon,
  PhoneIcon,
  TypeIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react";
import type { QrContentMap, QrContentType } from "@/types/qr";

export type FieldKind = "text" | "url" | "email" | "tel" | "password" | "number" | "textarea" | "select" | "switch" | "segmented";

export interface FieldConfig<V> {
  name: keyof V & string;
  kind: FieldKind;
  /** Occupies the full row in two-column layouts. */
  wide?: boolean;
  /** Values are Latin-script data (URLs, numbers) — keep left-to-right inside RTL layouts. */
  ltr?: boolean;
  required?: boolean;
  autoComplete?: string;
  inputMode?: "text" | "url" | "email" | "tel" | "decimal" | "numeric";
  maxLength?: number;
  rows?: number;
  /** Option values for select/segmented fields; labels come from `${optionsKey}.${value}`. */
  options?: readonly string[];
  optionsKey?: string;
  hasHint?: boolean;
  /** Group heading translation key, rendered before the first field of a section. */
  section?: string;
  visible?: (values: V) => boolean;
}

export interface ContentTypeDefinition<K extends QrContentType = QrContentType> {
  type: K;
  icon: LucideIcon;
  fields: FieldConfig<QrContentMap[K]>[];
}

type Definitions = { [K in QrContentType]: ContentTypeDefinition<K> };

export const CONTENT_TYPE_DEFINITIONS: Definitions = {
  url: {
    type: "url",
    icon: GlobeIcon,
    fields: [{ name: "url", kind: "url", wide: true, ltr: true, required: true, autoComplete: "url", inputMode: "url", hasHint: true, maxLength: 2000 }],
  },
  text: {
    type: "text",
    icon: TypeIcon,
    fields: [{ name: "text", kind: "textarea", wide: true, required: true, rows: 6, maxLength: 2900 }],
  },
  wifi: {
    type: "wifi",
    icon: WifiIcon,
    fields: [
      { name: "ssid", kind: "text", wide: true, required: true, autoComplete: "off", maxLength: 64 },
      { name: "encryption", kind: "select", wide: true, options: ["WPA", "WEP", "nopass"], optionsKey: "fields.wifi.encryptionOptions" },
      { name: "password", kind: "password", wide: true, required: true, autoComplete: "off", maxLength: 63, visible: (v) => v.encryption !== "nopass" },
      { name: "hidden", kind: "switch", wide: true, hasHint: true },
    ],
  },
  email: {
    type: "email",
    icon: MailIcon,
    fields: [
      { name: "to", kind: "email", wide: true, ltr: true, required: true, autoComplete: "email", inputMode: "email", maxLength: 254 },
      { name: "subject", kind: "text", wide: true, maxLength: 200 },
      { name: "body", kind: "textarea", wide: true, rows: 4, maxLength: 1500 },
    ],
  },
  phone: {
    type: "phone",
    icon: PhoneIcon,
    fields: [{ name: "phone", kind: "tel", wide: true, ltr: true, required: true, autoComplete: "tel", inputMode: "tel", hasHint: true, maxLength: 30 }],
  },
  sms: {
    type: "sms",
    icon: MessageSquareTextIcon,
    fields: [
      { name: "phone", kind: "tel", wide: true, ltr: true, required: true, autoComplete: "tel", inputMode: "tel", maxLength: 30 },
      { name: "message", kind: "textarea", wide: true, rows: 4, maxLength: 1000 },
    ],
  },
  vcard: {
    type: "vcard",
    icon: ContactRoundIcon,
    fields: [
      { name: "firstName", kind: "text", section: "fields.vcard.sectionPerson", autoComplete: "given-name", maxLength: 60 },
      { name: "lastName", kind: "text", autoComplete: "family-name", maxLength: 60 },
      { name: "organization", kind: "text", autoComplete: "organization", maxLength: 100 },
      { name: "title", kind: "text", autoComplete: "organization-title", maxLength: 100 },
      { name: "mobile", kind: "tel", section: "fields.vcard.sectionContact", ltr: true, autoComplete: "tel", inputMode: "tel", maxLength: 30 },
      { name: "workPhone", kind: "tel", ltr: true, autoComplete: "tel", inputMode: "tel", maxLength: 30 },
      { name: "email", kind: "email", ltr: true, autoComplete: "email", inputMode: "email", maxLength: 254 },
      { name: "website", kind: "url", ltr: true, autoComplete: "url", inputMode: "url", maxLength: 300 },
      { name: "street", kind: "text", wide: true, section: "fields.vcard.sectionAddress", autoComplete: "street-address", maxLength: 120 },
      { name: "city", kind: "text", autoComplete: "address-level2", maxLength: 60 },
      { name: "region", kind: "text", autoComplete: "address-level1", maxLength: 60 },
      { name: "postalCode", kind: "text", autoComplete: "postal-code", maxLength: 20 },
      { name: "country", kind: "text", autoComplete: "country-name", maxLength: 60 },
      { name: "note", kind: "textarea", wide: true, rows: 3, maxLength: 500 },
    ],
  },
  whatsapp: {
    type: "whatsapp",
    icon: MessageCircleIcon,
    fields: [
      { name: "phone", kind: "tel", wide: true, ltr: true, required: true, autoComplete: "tel", inputMode: "tel", hasHint: true, maxLength: 30 },
      { name: "message", kind: "textarea", wide: true, rows: 4, maxLength: 1000 },
    ],
  },
  location: {
    type: "location",
    icon: MapPinIcon,
    fields: [
      { name: "mode", kind: "segmented", wide: true, options: ["coordinates", "url"], optionsKey: "fields.location.modeOptions" },
      { name: "latitude", kind: "text", ltr: true, required: true, inputMode: "decimal", maxLength: 20, visible: (v) => v.mode === "coordinates" },
      { name: "longitude", kind: "text", ltr: true, required: true, inputMode: "decimal", maxLength: 20, visible: (v) => v.mode === "coordinates" },
      { name: "format", kind: "select", wide: true, options: ["maps", "geo"], optionsKey: "fields.location.formatOptions", visible: (v) => v.mode === "coordinates" },
      { name: "label", kind: "text", wide: true, maxLength: 80, visible: (v) => v.mode === "coordinates" && v.format === "geo" },
      { name: "mapsUrl", kind: "url", wide: true, ltr: true, required: true, inputMode: "url", hasHint: true, maxLength: 2000, visible: (v) => v.mode === "url" },
    ],
  },
};

export function getContentTypeDefinition<K extends QrContentType>(type: K): ContentTypeDefinition<K> {
  return CONTENT_TYPE_DEFINITIONS[type] as ContentTypeDefinition<K>;
}
