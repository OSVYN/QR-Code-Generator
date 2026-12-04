import type {
  EmailContent,
  LocationContent,
  PhoneContent,
  QrContentMap,
  QrContentType,
  SmsContent,
  TextContent,
  UrlContent,
  VCardContent,
  WhatsAppContent,
  WifiContent,
} from "@/types/qr";

/** Removes formatting characters from a phone number while keeping a leading "+". */
export function normalizePhone(value: string): string {
  const trimmed = value.trim();
  const plus = trimmed.startsWith("+") ? "+" : "";
  return plus + trimmed.replace(/[^\d]/g, "");
}

/** Adds https:// when the user typed a bare domain such as "example.com". */
export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** Escapes the characters reserved by the MECARD-style Wi-Fi syntax. */
export function escapeWifiValue(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

/** Escapes text values according to RFC 6350 (vCard). */
export function escapeVCardValue(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function buildUrl({ url }: UrlContent): string {
  return normalizeUrl(url);
}

export function buildText({ text }: TextContent): string {
  return text;
}

export function buildWifi({ ssid, password, encryption, hidden }: WifiContent): string {
  const parts = [`T:${encryption}`, `S:${escapeWifiValue(ssid)}`];
  if (encryption !== "nopass") parts.push(`P:${escapeWifiValue(password)}`);
  if (hidden) parts.push("H:true");
  return `WIFI:${parts.join(";")};;`;
}

export function buildEmail({ to, subject, body }: EmailContent): string {
  const params: string[] = [];
  if (subject.trim()) params.push(`subject=${encodeURIComponent(subject.trim())}`);
  if (body.trim()) params.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${to.trim()}${params.length ? `?${params.join("&")}` : ""}`;
}

export function buildPhone({ phone }: PhoneContent): string {
  return `tel:${normalizePhone(phone)}`;
}

export function buildSms({ phone, message }: SmsContent): string {
  const number = normalizePhone(phone);
  return message.trim() ? `SMSTO:${number}:${message}` : `SMSTO:${number}`;
}

export function buildVCard(c: VCardContent): string {
  const e = escapeVCardValue;
  const fullName = [c.firstName.trim(), c.lastName.trim()].filter(Boolean).join(" ") || c.organization.trim();
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${e(c.lastName.trim())};${e(c.firstName.trim())};;;`, `FN:${e(fullName)}`];
  if (c.organization.trim()) lines.push(`ORG:${e(c.organization.trim())}`);
  if (c.title.trim()) lines.push(`TITLE:${e(c.title.trim())}`);
  if (c.mobile.trim()) lines.push(`TEL;TYPE=CELL:${normalizePhone(c.mobile)}`);
  if (c.workPhone.trim()) lines.push(`TEL;TYPE=WORK,VOICE:${normalizePhone(c.workPhone)}`);
  if (c.email.trim()) lines.push(`EMAIL;TYPE=INTERNET:${c.email.trim()}`);
  if (c.website.trim()) lines.push(`URL:${normalizeUrl(c.website)}`);
  const address = [c.street, c.city, c.region, c.postalCode, c.country].map((v) => e(v.trim()));
  if (address.some(Boolean)) lines.push(`ADR;TYPE=WORK:;;${address.join(";")}`);
  if (c.note.trim()) lines.push(`NOTE:${e(c.note.trim())}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

export function buildWhatsApp({ phone, message }: WhatsAppContent): string {
  const digits = phone.replace(/[^\d]/g, "");
  const text = message.trim() ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${text}`;
}

export function buildLocation(c: LocationContent): string {
  if (c.mode === "url") return normalizeUrl(c.mapsUrl);
  const lat = Number(c.latitude.trim());
  const lng = Number(c.longitude.trim());
  if (c.format === "geo") {
    const label = c.label.trim() ? `?q=${lat},${lng}(${encodeURIComponent(c.label.trim())})` : "";
    return `geo:${lat},${lng}${label}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}

type Builders = { [K in QrContentType]: (values: QrContentMap[K]) => string };

const builders: Builders = {
  url: buildUrl,
  text: buildText,
  wifi: buildWifi,
  email: buildEmail,
  phone: buildPhone,
  sms: buildSms,
  vcard: buildVCard,
  whatsapp: buildWhatsApp,
  location: buildLocation,
};

/** Formats the raw payload encoded into the QR code. Assumes the values passed validation. */
export function buildQrData<K extends QrContentType>(type: K, values: QrContentMap[K]): string {
  return builders[type](values);
}
