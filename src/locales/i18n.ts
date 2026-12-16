import { useCallback } from 'react';

import { selectLanguagePreference, useSettingsStore } from '../stores';
import { enTranslations } from './en';
import { viTranslations } from './vi';

export type SupportedLocale = 'en' | 'vi';

const dictionaries = {
  en: enTranslations,
  vi: viTranslations,
} as const;

type Join<K, P> = K extends string
  ? P extends string
    ? `${K}.${P}`
    : never
  : never;

type NestedKeys<T> = {
  [K in keyof T]: T[K] extends Record<string, unknown>
    ? Join<K & string, NestedKeys<T[K]>>
    : K & string;
}[keyof T];

export type TranslationKey = NestedKeys<typeof enTranslations>;

export function resolveSupportedLocale(code: string | null | undefined): SupportedLocale {
  if (!code) {
    return 'en';
  }
  const normalized = code.split(/[-_]/)[0]?.toLowerCase();
  return normalized === 'vi' ? 'vi' : 'en';
}

function lookupPath(
  source: Record<string, unknown>,
  key: string,
): string | undefined {
  const segments = key.split('.');
  let current: unknown = source;
  for (const segment of segments) {
    if (
      typeof current !== 'object' ||
      current === null ||
      !(segment in current)
    ) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return typeof current === 'string' ? current : undefined;
}

export function translate(
  locale: SupportedLocale,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  const raw =
    lookupPath(dictionaries[locale] as unknown as Record<string, unknown>, key) ??
    lookupPath(dictionaries.en as unknown as Record<string, unknown>, key) ??
    key;

  if (!params) {
    return raw;
  }

  return raw.replace(/\{\{(\w+)\}\}/g, (_, token: string) => {
    const value = params[token];
    return value === undefined ? `{{${token}}}` : String(value);
  });
}

export function useTranslation() {
  const languageCode = useSettingsStore(selectLanguagePreference);
  const locale = resolveSupportedLocale(languageCode);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(locale, key, params),
    [locale],
  );

  return { locale, t };
}
