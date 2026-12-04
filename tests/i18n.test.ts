import { describe, expect, it } from "vitest";
import { LOCALES, MESSAGES, matchLocale } from "@/lib/i18n/config";
import { interpolate, translate, translatePlural } from "@/lib/i18n/translate";

function flatten(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === "object" && v !== null ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("locale files", () => {
  const reference = flatten(MESSAGES.en).sort();
  for (const locale of LOCALES) {
    it(`${locale} has exactly the same keys as English`, () => {
      expect(flatten(MESSAGES[locale]).sort()).toEqual(reference);
    });
    it(`${locale} keeps every placeholder`, () => {
      for (const key of reference) {
        const en = translate("en", key).match(/\{\w+\}/g) ?? [];
        const other = (key.split(".").reduce<unknown>((n, p) => (n as Record<string, unknown>)[p], MESSAGES[locale]) as string).match(/\{\w+\}/g) ?? [];
        // Arabic dual/singular plural forms may spell the number out.
        if (key.startsWith("dashboard.count.")) continue;
        expect(new Set(other), `${locale}:${key}`).toEqual(new Set(en));
      }
    });
  }
});

describe("translate", () => {
  it("interpolates values", () => {
    expect(interpolate("Hi {name}", { name: "Ana" })).toBe("Hi Ana");
    expect(interpolate("Keep {missing}", {})).toBe("Keep {missing}");
  });
  it("resolves nested keys per locale", () => {
    expect(translate("fr", "common.save")).toBe("Enregistrer");
    expect(translate("ar", "common.save")).toBe("حفظ");
  });
  it("returns the key when it does not exist", () => {
    expect(translate("en", "nope.missing")).toBe("nope.missing");
  });
  it("selects plural categories", () => {
    expect(translatePlural("en", "dashboard.count", 1)).toBe("1 saved design");
    expect(translatePlural("en", "dashboard.count", 3)).toBe("3 saved designs");
    expect(translatePlural("en", "dashboard.count", 0)).toBe("No saved designs");
    expect(translatePlural("ar", "dashboard.count", 2)).toBe("تصميمان محفوظان");
    expect(translatePlural("ar", "dashboard.count", 5)).toBe("5 تصاميم محفوظة");
  });
  it("matches browser languages", () => {
    expect(matchLocale(["fr-CA", "en"])).toBe("fr");
    expect(matchLocale(["de-DE"])).toBe("en");
    expect(matchLocale(["ar-EG"])).toBe("ar");
  });
});

describe("server locale resolution", () => {
  it("prefers the cookie, then Accept-Language by quality", async () => {
    const { resolveLocale, parseAcceptLanguage } = await import("@/lib/i18n/config");
    expect(parseAcceptLanguage("en;q=0.5, ar-SA, fr;q=0.8")).toEqual(["ar-SA", "fr", "en"]);
    expect(resolveLocale("fr", "ar")).toBe("fr");
    expect(resolveLocale(undefined, "de, ar;q=0.9")).toBe("ar");
    expect(resolveLocale("xx", null)).toBe("en");
  });
});
