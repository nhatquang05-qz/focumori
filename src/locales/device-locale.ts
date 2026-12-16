const SUPPORTED_FALLBACK_LANGUAGE = 'en';

/**
 * Resolves the device's preferred primary language tag without requiring
 * an additional native localization dependency, falling back to English.
 */
export function getDefaultLanguageCode(): string {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale;
    if (!locale) {
      return SUPPORTED_FALLBACK_LANGUAGE;
    }
    const primary = locale.split(/[-_]/)[0]?.toLowerCase();
    return primary && /^[a-z]{2,3}$/.test(primary)
      ? primary
      : SUPPORTED_FALLBACK_LANGUAGE;
  } catch {
    return SUPPORTED_FALLBACK_LANGUAGE;
  }
}
