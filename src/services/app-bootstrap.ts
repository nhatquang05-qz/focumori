import {
  getCompletedFocusSummary,
  getDatabase,
  getFocusCategories,
  getFocusSessionCount,
  getFocusSessionsSince,
  getGardenItems,
  getInventory,
  getPlantCatalog,
  getUserPlants,
  getUserProfile,
  getUserSettings,
  getWallet,
  getWalletTransactions,
  initializeDatabase,
} from '../database';
import { reconcileActiveFocusSession } from '../features/focus/focus-session-controller';
import { systemClock, type Clock } from '../features/focus/focus-timer-types';
import {
  useAppStore,
  useFocusStore,
  useGardenStore,
  useInventoryStore,
  useSettingsStore,
  useUserStore,
  useWalletStore,
  type AppLifecycleStatus,
} from '../stores';
import {
  getOnboardingCompleted,
  setOnboardingCompleted as persistOnboardingCompleted,
} from './preferences-storage';

let bootstrapPromise: Promise<boolean> | null = null;

export type InitialAppRoute = '/onboarding' | '/(tabs)/focus';

/**
 * Pure routing decision executed once app initialization completes.
 */
export function resolveInitialRoute(
  status: AppLifecycleStatus,
  onboardingCompleted: boolean,
): InitialAppRoute | null {
  if (status !== 'ready') {
    return null;
  }
  return onboardingCompleted ? '/(tabs)/focus' : '/onboarding';
}

async function hydrateAllStoresFromDatabase(
  clock: Clock = systemClock,
): Promise<void> {
  const db = getDatabase();
  const now = clock();

  // Reconcile any persisted active or expired focus session exactly once first.
  const reconciled = await reconcileActiveFocusSession(clock, db);

  const historySince = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 35,
  ).toISOString();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).toISOString();

  const [
    profile,
    settings,
    wallet,
    recentTransactions,
    categories,
    sessions,
    sessionCount,
    completedSummary,
    plantCatalog,
    userPlants,
    gardenItems,
    inventoryItems,
  ] = await Promise.all([
    getUserProfile(db),
    getUserSettings(db),
    getWallet(db),
    getWalletTransactions(db, 20),
    getFocusCategories(db),
    getFocusSessionsSince(db, historySince),
    getFocusSessionCount(db),
    getCompletedFocusSummary(db, todayStart),
    getPlantCatalog(db),
    getUserPlants(db),
    getGardenItems(db),
    getInventory(db),
  ]);

  useUserStore.getState().hydrateProfile(profile);
  useSettingsStore.getState().hydrateSettings(settings);
  useWalletStore.getState().hydrateWallet(wallet, recentTransactions);
  useFocusStore.getState().hydrateFocus({
    categories,
    sessions,
    activeSession: reconciled.activeSession,
    sessionCount,
    completedSummary,
    lastCompletedSession: reconciled.completedSession,
  });
  useGardenStore.getState().hydrateGarden({
    plantCatalog,
    userPlants,
    gardenItems,
  });
  useInventoryStore.getState().hydrateInventory(inventoryItems);
}

/**
 * Executes the full offline application startup sequence:
 * 1. Initialize SQLite & apply pending migrations & seed defaults
 * 2. Reconcile persisted active focus session (restoring or completing once)
 * 3. Load user profile, settings, wallet, focus, garden, and inventory data
 * 4. Hydrate Zustand stores
 * 5. Read onboarding preference
 * 6. Mark application as ready
 */
export async function bootstrapApplication(
  clock: Clock = systemClock,
): Promise<boolean> {
  if (bootstrapPromise) {
    return bootstrapPromise;
  }

  const appStore = useAppStore.getState();
  appStore.setInitializing();

  bootstrapPromise = (async () => {
    try {
      const { schemaVersion } = await initializeDatabase();
      await hydrateAllStoresFromDatabase(clock);
      const onboardingCompleted = await getOnboardingCompleted();
      useAppStore.getState().setReady(schemaVersion, onboardingCompleted);
      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to initialize local database.';
      useAppStore.getState().setError(message);
      return false;
    } finally {
      bootstrapPromise = null;
    }
  })();

  return bootstrapPromise;
}

export async function completeOnboarding(): Promise<void> {
  await persistOnboardingCompleted(true);
  useAppStore.getState().setOnboardingCompleted(true);
}

/**
 * Reloads authoritative data from SQLite and re-hydrates all Zustand stores.
 */
export async function reloadPersistedData(
  clock: Clock = systemClock,
): Promise<void> {
  await hydrateAllStoresFromDatabase(clock);
}

/**
 * Resets all runtime Zustand stores to their initial empty state (for tests).
 */
export function resetAllStores(): void {
  useAppStore.getState().reset();
  useUserStore.getState().reset();
  useWalletStore.getState().reset();
  useSettingsStore.getState().reset();
  useFocusStore.getState().reset();
  useGardenStore.getState().reset();
  useInventoryStore.getState().reset();
}
