"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { INTL_LOCALE, LOCALE_COOKIE, LOCALE_DIRECTION, type Locale } from "./config";
import { translate, translatePlural, type TranslationValues } from "./translate";

interface I18nContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: TranslationValues) => string;
  tp: (key: string, count: number, values?: TranslationValues) => string;
  formatDate: (timestamp: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = LOCALE_DIRECTION[locale];
    document.title = translate(locale, "meta.title");
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    // Persist for a year so the server renders the chosen language on the next visit.
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const dateFormat = new Intl.DateTimeFormat(INTL_LOCALE[locale], { dateStyle: "medium", timeStyle: "short" });
    return {
      locale,
      dir: LOCALE_DIRECTION[locale],
      setLocale,
      t: (key, values) => translate(locale, key, values),
      tp: (key, count, values) => translatePlural(locale, key, count, values),
      formatDate: (timestamp) => dateFormat.format(timestamp),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
