export type NonAuthoritativePreferenceKey =
  | 'diagnostics_expanded'
  | 'onboarding_completed';

export interface PreferencesStorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

const PREF_KEY_PREFIX = 'focumori:pref:';

let storageAdapter: PreferencesStorageAdapter | null = null;

async function getStorageAdapter(): Promise<PreferencesStorageAdapter> {
  if (storageAdapter) {
    return storageAdapter;
  }
  const AsyncStorage = (
    await import('@react-native-async-storage/async-storage')
  ).default;
  return AsyncStorage;
}

/**
 * Allows injecting an in-memory adapter in automated Node tests.
 */
export function setPreferencesStorageAdapter(
  adapter: PreferencesStorageAdapter | null,
): void {
  storageAdapter = adapter;
}

/**
 * Lightweight, non-authoritative UI preference storage backed by AsyncStorage.
 * Authoritative gameplay, economy, focus, and garden data MUST live in SQLite.
 */
export async function getPreference<T>(
  key: NonAuthoritativePreferenceKey,
  fallback: T,
): Promise<T> {
  try {
    const adapter = await getStorageAdapter();
    const raw = await adapter.getItem(`${PREF_KEY_PREFIX}${key}`);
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
    const adapter = await getStorageAdapter();
    await adapter.setItem(`${PREF_KEY_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Non-authoritative UI preferences should never block core workflows.
  }
}

export async function getOnboardingCompleted(): Promise<boolean> {
  return getPreference<boolean>('onboarding_completed', false);
}

export async function setOnboardingCompleted(completed: boolean): Promise<void> {
  await setPreference<boolean>('onboarding_completed', completed);
}
