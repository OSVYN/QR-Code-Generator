import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import fr from "@/locales/fr.json";

export const LOCALES = ["en", "ar", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "qr-studio-locale";

export type Messages = typeof en;

export const MESSAGES: Record<Locale, Messages> = { en, ar, fr };

export const LOCALE_DIRECTION: Record<Locale, "ltr" | "rtl"> = { en: "ltr", ar: "rtl", fr: "ltr" };

/** BCP 47 tags used for Intl formatting (dates, numbers, plurals). */
export const INTL_LOCALE: Record<Locale, string> = { en: "en-US", ar: "ar-u-nu-latn", fr: "fr-FR" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Picks the best supported locale from a list of browser language preferences. */
export function matchLocale(preferences: readonly string[]): Locale {
  for (const pref of preferences) {
    const base = pref.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

/** Parses an Accept-Language header into language tags ordered by quality. */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) return [];
  return header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { tag: tag.trim(), q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .filter((x) => x.tag && x.tag !== "*")
    .sort((a, b) => b.q - a.q)
    .map((x) => x.tag);
}

export function resolveLocale(cookieValue: string | undefined, acceptLanguage: string | null | undefined): Locale {
  if (isLocale(cookieValue)) return cookieValue;
  return matchLocale(parseAcceptLanguage(acceptLanguage));
}
