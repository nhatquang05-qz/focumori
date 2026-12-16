import {
  getAllCompletedFocusSessions,
  getCompletedFocusSummary,
  getDatabase,
  getFocusCategories,
  getFocusSessionCount,
  getFocusSessionsSince,
  getGardenItems,
  getInventory,
  getItemCatalog,
  getPlantCatalog,
  getUnlockedSpecies,
  getUserPlants,
  getUserProfile,
  getUserSettings,
  getWallet,
  getWalletTransactions,
  initializeDatabase,
} from '../database';
import { recoverPendingSessionRewards } from '../features/economy/reward-service';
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

  // 1. Reconcile any persisted active or expired focus session exactly once.
  const reconciled = await reconcileActiveFocusSession(clock, db);

  // 2. Recover any pending rewards from prior completed sessions (including Phase 2.1).
  await recoverPendingSessionRewards(db);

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
    allCompletedSessions,
    sessionCount,
    completedSummary,
    plantCatalog,
    itemCatalog,
    unlockedSpecies,
    userPlants,
    gardenItems,
    inventoryItems,
  ] = await Promise.all([
    getUserProfile(db),
    getUserSettings(db),
    getWallet(db),
    getWalletTransactions(db, 30),
    getFocusCategories(db),
    getFocusSessionsSince(db, historySince),
    getAllCompletedFocusSessions(db),
    getFocusSessionCount(db),
    getCompletedFocusSummary(db, todayStart, undefined, now.toISOString()),
    getPlantCatalog(db),
    getItemCatalog(db),
    getUnlockedSpecies(db),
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
    allCompletedSessions,
    activeSession: reconciled.activeSession,
    sessionCount,
    completedSummary,
    lastCompletedSession: reconciled.completedSession,
    lastRewardReceipt: reconciled.rewardReceipt,
  });
  useGardenStore.getState().hydrateGarden({
    plantCatalog,
    itemCatalog,
    unlockedSpecies,
    userPlants,
    gardenItems,
  });
  useInventoryStore.getState().hydrateInventory(inventoryItems);
}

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

export async function reloadPersistedData(
  clock: Clock = systemClock,
): Promise<void> {
  await hydrateAllStoresFromDatabase(clock);
}

export function resetAllStores(): void {
  useAppStore.getState().reset();
  useUserStore.getState().reset();
  useWalletStore.getState().reset();
  useSettingsStore.getState().reset();
  useFocusStore.getState().reset();
  useGardenStore.getState().reset();
  useInventoryStore.getState().reset();
}
