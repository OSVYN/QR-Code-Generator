import { DEFAULT_LOCALE, INTL_LOCALE, MESSAGES, type Locale } from "./config";

export type TranslationValues = Record<string, string | number>;

type Tree = { [key: string]: string | Tree };

function lookup(tree: Tree, path: string): string | Tree | undefined {
  let node: string | Tree | undefined = tree;
  for (const part of path.split(".")) {
    if (node === undefined || typeof node === "string") return undefined;
    node = node[part];
  }
  return node;
}

export function interpolate(template: string, values?: TranslationValues, locale: Locale = DEFAULT_LOCALE): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values[name];
    if (value === undefined) return match;
    return typeof value === "number" ? new Intl.NumberFormat(INTL_LOCALE[locale]).format(value) : value;
  });
}

/** Resolves a dotted key, falling back to English and finally to the key itself. */
export function translate(locale: Locale, key: string, values?: TranslationValues): string {
  const found = lookup(MESSAGES[locale] as unknown as Tree, key);
  const message = typeof found === "string" ? found : lookup(MESSAGES[DEFAULT_LOCALE] as unknown as Tree, key);
  if (typeof message !== "string") {
    if (process.env.NODE_ENV !== "production") console.warn(`[i18n] Missing translation: ${key}`);
    return key;
  }
  return interpolate(message, values, locale);
}

/** Plural-aware translation using Intl.PluralRules categories (zero, one, two, few, many, other). */
export function translatePlural(locale: Locale, key: string, count: number, values?: TranslationValues): string {
  const category = count === 0 ? "zero" : new Intl.PluralRules(INTL_LOCALE[locale]).select(count);
  const tree = lookup(MESSAGES[locale] as unknown as Tree, key);
  const exists = (c: string) => tree !== undefined && typeof tree !== "string" && typeof tree[c] === "string";
  const resolved = exists(category) ? category : "other";
  return translate(locale, `${key}.${resolved}`, { count, ...values });
}

export function hasTranslation(locale: Locale, key: string): boolean {
  return typeof lookup(MESSAGES[locale] as unknown as Tree, key) === "string";
}
