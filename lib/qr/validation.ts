import type { ErrorCorrectionLevel, QrContentMap, QrContentState, QrContentType } from "@/types/qr";
import { buildQrData, normalizePhone, normalizeUrl } from "./content";

/** A validation message expressed as a translation key plus interpolation values. */
export interface ValidationIssue {
  key: string;
  values?: Record<string, string | number>;
}

export type ValidationErrors = Record<string, ValidationIssue>;

export type QrDataResult =
  | { ok: true; data: string; bytes: number }
  | { ok: false; errors: ValidationErrors; empty: boolean };

/** Maximum payload in bytes for byte-mode QR codes at version 40. */
export const QR_BYTE_CAPACITY: Record<ErrorCorrectionLevel, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  if (/[^\d\s()+.\-]/.test(value.trim())) return false;
  const digits = normalizePhone(value).replace("+", "");
  return digits.length >= 3 && digits.length <= 15;
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(normalizeUrl(value));
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    return url.hostname === "localhost" || /\.[a-z\d-]{2,}$/i.test(url.hostname) || /^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname);
  } catch {
    return false;
  }
}

export function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

const required = (): ValidationIssue => ({ key: "validation.required" });

type Validators = { [K in QrContentType]: (values: QrContentMap[K]) => ValidationErrors };

const validators: Validators = {
  url({ url }): ValidationErrors {
    if (!url.trim()) return { url: required() };
    if (/^[a-z][a-z\d+.-]*:/i.test(url.trim()) && !/^https?:\/\//i.test(url.trim())) {
      return { url: { key: "validation.urlProtocol" } };
    }
    return isValidHttpUrl(url) ? {} : { url: { key: "validation.url" } };
  },
  text({ text }): ValidationErrors {
    return text.trim() ? {} : { text: required() };
  },
  wifi({ ssid, password, encryption }): ValidationErrors {
    const errors: ValidationErrors = {};
    if (!ssid.trim()) errors.ssid = required();
    else if (utf8ByteLength(ssid) > 32) errors.ssid = { key: "validation.ssidLength" };
    if (encryption === "WPA") {
      if (!password) errors.password = required();
      else if (password.length < 8 || password.length > 63) errors.password = { key: "validation.wpaLength" };
    } else if (encryption === "WEP") {
      if (!password) errors.password = required();
      else if (![5, 10, 13, 26].includes(password.length)) errors.password = { key: "validation.wepLength" };
    }
    return errors;
  },
  email({ to }): ValidationErrors {
    if (!to.trim()) return { to: required() };
    return isValidEmail(to) ? {} : { to: { key: "validation.email" } };
  },
  phone({ phone }): ValidationErrors {
    if (!phone.trim()) return { phone: required() };
    return isValidPhone(phone) ? {} : { phone: { key: "validation.phone" } };
  },
  sms({ phone }): ValidationErrors {
    if (!phone.trim()) return { phone: required() };
    return isValidPhone(phone) ? {} : { phone: { key: "validation.phone" } };
  },
  vcard(c): ValidationErrors {
    const errors: ValidationErrors = {};
    if (!c.firstName.trim() && !c.lastName.trim() && !c.organization.trim()) {
      errors.firstName = { key: "validation.vcardName" };
    }
    if (c.mobile.trim() && !isValidPhone(c.mobile)) errors.mobile = { key: "validation.phone" };
    if (c.workPhone.trim() && !isValidPhone(c.workPhone)) errors.workPhone = { key: "validation.phone" };
    if (c.email.trim() && !isValidEmail(c.email)) errors.email = { key: "validation.email" };
    if (c.website.trim() && !isValidHttpUrl(c.website)) errors.website = { key: "validation.url" };
    return errors;
  },
  whatsapp({ phone }): ValidationErrors {
    if (!phone.trim()) return { phone: required() };
    if (/[^\d\s()+.\-]/.test(phone.trim())) return { phone: { key: "validation.phone" } };
    const digits = phone.replace(/[^\d]/g, "");
    return digits.length >= 7 && digits.length <= 15 ? {} : { phone: { key: "validation.whatsappPhone" } };
  },
  location(c): ValidationErrors {
    if (c.mode === "url") {
      if (!c.mapsUrl.trim()) return { mapsUrl: required() };
      return isValidHttpUrl(c.mapsUrl) ? {} : { mapsUrl: { key: "validation.url" } };
    }
    const errors: ValidationErrors = {};
    const lat = c.latitude.trim();
    const lng = c.longitude.trim();
    const isNumber = (v: string) => /^-?\d+(\.\d+)?$/.test(v);
    if (!lat) errors.latitude = required();
    else if (!isNumber(lat) || Math.abs(Number(lat)) > 90) errors.latitude = { key: "validation.latitude" };
    if (!lng) errors.longitude = required();
    else if (!isNumber(lng) || Math.abs(Number(lng)) > 180) errors.longitude = { key: "validation.longitude" };
    return errors;
  },
};

export function validateContent<K extends QrContentType>(type: K, values: QrContentMap[K]): ValidationErrors {
  return validators[type](values);
}

/** True when the user has not typed anything meaningful for the type yet. */
export function isContentEmpty<K extends QrContentType>(type: K, values: QrContentMap[K]): boolean {
  const ignored = new Set(["encryption", "hidden", "mode", "format"]);
  return Object.entries(values).every(([k, v]) => ignored.has(k) || typeof v !== "string" || v.trim() === "");
}

/** Validates the content and builds the final payload, including a QR capacity check. */
export function generateQrData(content: QrContentState, level: ErrorCorrectionLevel): QrDataResult {
  const values = content.values[content.type];
  const empty = isContentEmpty(content.type, values);
  const errors = validateContent(content.type, values);
  if (Object.keys(errors).length > 0) return { ok: false, errors, empty };
  const data = buildQrData(content.type, values);
  const bytes = utf8ByteLength(data);
  const max = QR_BYTE_CAPACITY[level];
  if (bytes > max) {
    return { ok: false, empty, errors: { _form: { key: "validation.tooLong", values: { bytes, max, level } } } };
  }
  return { ok: true, data, bytes };
}
