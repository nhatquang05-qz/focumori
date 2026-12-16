import {
  getActiveFocusSession,
  getDatabase,
  getFocusCategories,
  getFocusSessionCount,
  getFocusSessions,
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

async function hydrateAllStoresFromDatabase(): Promise<void> {
  const db = getDatabase();

  const [
    profile,
    settings,
    wallet,
    recentTransactions,
    categories,
    sessions,
    activeSession,
    sessionCount,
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
    getFocusSessions(db, 50),
    getActiveFocusSession(db),
    getFocusSessionCount(db),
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
    activeSession,
    sessionCount,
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
 * 1. Initialize SQLite
 * 2. Apply pending migrations
 * 3. Seed missing default data
 * 4. Load user profile, settings, wallet, and domain data
 * 5. Hydrate Zustand stores
 * 6. Read onboarding preference
 * 7. Mark application as ready
 */
export async function bootstrapApplication(): Promise<boolean> {
  if (bootstrapPromise) {
    return bootstrapPromise;
  }

  const appStore = useAppStore.getState();
  appStore.setInitializing();

  bootstrapPromise = (async () => {
    try {
      const { schemaVersion } = await initializeDatabase();
      await hydrateAllStoresFromDatabase();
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
export async function reloadPersistedData(): Promise<void> {
  await hydrateAllStoresFromDatabase();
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
