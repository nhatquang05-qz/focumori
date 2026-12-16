import AsyncStorage from '@react-native-async-storage/async-storage';

const PREF_KEY_PREFIX = 'focumori:pref:';

export type NonAuthoritativePreferenceKey = 'diagnostics_expanded';

/**
 * Lightweight, non-authoritative UI preference storage backed by AsyncStorage.
 * Authoritative gameplay, economy, focus, and garden data MUST live in SQLite.
 */
export async function getPreference<T>(
  key: NonAuthoritativePreferenceKey,
  fallback: T,
): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(`${PREF_KEY_PREFIX}${key}`);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function setPreference<T>(
  key: NonAuthoritativePreferenceKey,
  value: T,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `${PREF_KEY_PREFIX}${key}`,
      JSON.stringify(value),
    );
  } catch {
    // Non-authoritative UI preferences should never block core workflows.
  }
}
