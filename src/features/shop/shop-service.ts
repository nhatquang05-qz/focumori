import {
  FULL_PLANT_CATALOG_SPECS,
  GARDEN_ITEM_CATALOG_SPECS,
} from '../../constants/balancing';
import {
  adjustInventoryQuantityInTransaction,
  DEFAULT_USER_ID,
  getDatabase,
  getUserProfile,
  InsufficientBalanceError,
  runInTransaction,
  type DatabaseClient,
} from '../../database';
import type { InventoryItem, UnlockedSpecies, Wallet } from '../../types';
import { createId, nowIso } from '../../utils/id';

export class ShopValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShopValidationError';
  }
}

let purchaseQueue: Promise<unknown> = Promise.resolve();

function serializePurchase<T>(task: () => Promise<T>): Promise<T> {
  const next = purchaseQueue.then(task, task);
  purchaseQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

/**
 * Permanently unlocks a plant species atomically after validating level and
 * deducting Leaf/Dew balances. Protected against duplicate unlocks and rapid taps.
 */
export function unlockPlantSpecies(
  plantCatalogId: string,
  db: DatabaseClient = getDatabase(),
  userId: string = DEFAULT_USER_ID,
): Promise<{ unlocked: UnlockedSpecies; wallet: Wallet }> {
  return serializePurchase(() =>
    runInTransaction(db, async () => {
      const spec = FULL_PLANT_CATALOG_SPECS.find((p) => p.id === plantCatalogId);
      if (!spec) {
        throw new ShopValidationError(`Unknown plant species "${plantCatalogId}".`);
      }

      const existing = await db.getFirstAsync<{
        id: string;
        user_id: string;
        plant_catalog_id: string;
        unlocked_at: string;
      }>(
        'SELECT * FROM unlocked_species WHERE user_id = ? AND plant_catalog_id = ?',
        userId,
        plantCatalogId,
      );
      if (existing) {
        throw new ShopValidationError('This plant species is already unlocked.');
      }

      const profile = await getUserProfile(db, userId);
      if (profile.level < spec.requiredLevel) {
        throw new ShopValidationError(
          `Level ${spec.requiredLevel} required to unlock ${spec.nameEn}.`,
        );
      }

      const walletRow = await db.getFirstAsync<{
        id: string;
        user_id: string;
        leaf_balance: number;
        dew_balance: number;
        updated_at: string;
      }>('SELECT * FROM wallet WHERE user_id = ?', userId);
      if (!walletRow) {
        throw new Error(`Wallet not found for user "${userId}".`);
      }

      if (walletRow.leaf_balance < spec.unlockCostLeaf) {
        throw new InsufficientBalanceError(
          'leaf',
          walletRow.leaf_balance,
          spec.unlockCostLeaf,
        );
      }
      if (walletRow.dew_balance < spec.unlockCostDew) {
        throw new InsufficientBalanceError(
          'dew',
          walletRow.dew_balance,
          spec.unlockCostDew,
        );
      }

      const timestamp = nowIso();
      const nextLeaf = walletRow.leaf_balance - spec.unlockCostLeaf;
      const nextDew = walletRow.dew_balance - spec.unlockCostDew;

      await db.runAsync(
        'UPDATE wallet SET leaf_balance = ?, dew_balance = ?, updated_at = ? WHERE id = ?',
        nextLeaf,
        nextDew,
        timestamp,
        walletRow.id,
      );

      if (spec.unlockCostLeaf > 0) {
        await db.runAsync(
          `INSERT INTO wallet_transactions (
            id, wallet_id, currency, direction, amount, balance_after,
            reason, reference_type, reference_id, idempotency_key,
            metadata_json, created_at
          ) VALUES (?, ?, 'leaf', 'debit', ?, ?, 'plant_species_unlock', 'plant_catalog', ?, ?, NULL, ?)`,
          createId('wtx'),
          walletRow.id,
          spec.unlockCostLeaf,
          nextLeaf,
          spec.id,
          `unlock_species_leaf:${userId}:${spec.id}`,
          timestamp,
        );
      }

      if (spec.unlockCostDew > 0) {
        await db.runAsync(
          `INSERT INTO wallet_transactions (
            id, wallet_id, currency, direction, amount, balance_after,
            reason, reference_type, reference_id, idempotency_key,
            metadata_json, created_at
          ) VALUES (?, ?, 'dew', 'debit', ?, ?, 'plant_species_unlock', 'plant_catalog', ?, ?, NULL, ?)`,
          createId('wtx'),
          walletRow.id,
          spec.unlockCostDew,
          nextDew,
          spec.id,
          `unlock_species_dew:${userId}:${spec.id}`,
          timestamp,
        );
      }

      const unlockId = createId('unlock');
      await db.runAsync(
        `INSERT INTO unlocked_species (id, user_id, plant_catalog_id, unlocked_at)
         VALUES (?, ?, ?, ?)`,
        unlockId,
        userId,
        spec.id,
        timestamp,
      );

      return {
        unlocked: {
          id: unlockId,
          userId,
          plantCatalogId: spec.id,
          unlockedAt: timestamp,
        },
        wallet: {
          id: walletRow.id,
          userId: walletRow.user_id,
          leafBalance: nextLeaf,
          dewBalance: nextDew,
          updatedAt: timestamp,
        },
      };
    }),
  );
}

/**
 * Atomically purchases a garden decoration, path, or tile from the shop and
 * adds it to the user's inventory.
 */
export function purchaseGardenItem(
  itemCatalogId: string,
  db: DatabaseClient = getDatabase(),
  userId: string = DEFAULT_USER_ID,
): Promise<{ inventoryItem: InventoryItem; wallet: Wallet }> {
  return serializePurchase(() =>
    runInTransaction(db, async () => {
      const spec = GARDEN_ITEM_CATALOG_SPECS.find((i) => i.id === itemCatalogId);
      if (!spec) {
        throw new ShopValidationError(`Unknown shop item "${itemCatalogId}".`);
      }

      const profile = await getUserProfile(db, userId);
      if (profile.level < spec.requiredLevel) {
        throw new ShopValidationError(
          `Level ${spec.requiredLevel} required to buy ${spec.nameEn}.`,
        );
      }

      const walletRow = await db.getFirstAsync<{
        id: string;
        user_id: string;
        leaf_balance: number;
        dew_balance: number;
        updated_at: string;
      }>('SELECT * FROM wallet WHERE user_id = ?', userId);
      if (!walletRow) {
        throw new Error(`Wallet not found for user "${userId}".`);
      }

      if (walletRow.leaf_balance < spec.costLeaf) {
        throw new InsufficientBalanceError(
          'leaf',
          walletRow.leaf_balance,
          spec.costLeaf,
        );
      }
      if (walletRow.dew_balance < spec.costDew) {
        throw new InsufficientBalanceError(
          'dew',
          walletRow.dew_balance,
          spec.costDew,
        );
      }

      const timestamp = nowIso();
      const nextLeaf = walletRow.leaf_balance - spec.costLeaf;
      const nextDew = walletRow.dew_balance - spec.costDew;

      await db.runAsync(
        'UPDATE wallet SET leaf_balance = ?, dew_balance = ?, updated_at = ? WHERE id = ?',
        nextLeaf,
        nextDew,
        timestamp,
        walletRow.id,
      );

      if (spec.costLeaf > 0) {
        await db.runAsync(
          `INSERT INTO wallet_transactions (
            id, wallet_id, currency, direction, amount, balance_after,
            reason, reference_type, reference_id, idempotency_key,
            metadata_json, created_at
          ) VALUES (?, ?, 'leaf', 'debit', ?, ?, 'shop_purchase', 'item_catalog', ?, NULL, NULL, ?)`,
          createId('wtx'),
          walletRow.id,
          spec.costLeaf,
          nextLeaf,
          spec.id,
          timestamp,
        );
      }

      if (spec.costDew > 0) {
        await db.runAsync(
          `INSERT INTO wallet_transactions (
            id, wallet_id, currency, direction, amount, balance_after,
            reason, reference_type, reference_id, idempotency_key,
            metadata_json, created_at
          ) VALUES (?, ?, 'dew', 'debit', ?, ?, 'shop_purchase', 'item_catalog', ?, NULL, NULL, ?)`,
          createId('wtx'),
          walletRow.id,
          spec.costDew,
          nextDew,
          spec.id,
          timestamp,
        );
      }

      const inventoryItem = await adjustInventoryQuantityInTransaction(
        db,
        'item',
        spec.id,
        1,
        userId,
      );

      return {
        inventoryItem,
        wallet: {
          id: walletRow.id,
          userId: walletRow.user_id,
          leafBalance: nextLeaf,
          dewBalance: nextDew,
          updatedAt: timestamp,
        },
      };
    }),
  );
}
