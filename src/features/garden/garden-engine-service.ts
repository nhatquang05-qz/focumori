import {
  GARDEN_ITEM_CATALOG_SPECS,
  getNextGardenExpansionTier,
} from '../../constants/balancing';
import {
  adjustInventoryQuantityInTransaction,
  checkFootprintCollision,
  DEFAULT_USER_ID,
  GardenTileOccupiedError,
  getDatabase,
  getGardenItems,
  getUserPlants,
  getUserProfile,
  InsufficientBalanceError,
  InvalidGardenCoordinateError,
  InvalidGardenRotationError,
  InvalidInventoryQuantityError,
  PlantAlreadyPlacedError,
  runInTransaction,
  type DatabaseClient,
} from '../../database';
import type {
  GardenItem,
  GardenRotation,
  InventoryItemKind,
  UserProfile,
  Wallet,
} from '../../types';
import { createId, nowIso } from '../../utils/id';

export class GardenExpansionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GardenExpansionError';
  }
}

export class UnsupportedRotationError extends Error {
  constructor(referenceId: string) {
    super(
      `Item "${referenceId}" does not support isometric rotation without distortion.`,
    );
    this.name = 'UnsupportedRotationError';
  }
}

export interface PlaceOwnedItemInput {
  itemKind: InventoryItemKind;
  referenceId: string;
  userPlantId?: string | null;
  gridX: number;
  gridY: number;
  rotation?: GardenRotation;
  userId?: string;
}

/**
 * Atomically validates ownership/inventory, grid bounds, multi-tile collisions,
 * and unique plant instance placement, then inserts into `garden_items` and
 * decrements stackable `inventory` (for non-plant items).
 */
export async function placeOwnedItemInGarden(
  input: PlaceOwnedItemInput,
  db: DatabaseClient = getDatabase(),
): Promise<GardenItem> {
  const userId = input.userId ?? DEFAULT_USER_ID;
  const rotation = input.rotation ?? 0;
  if (rotation !== 0 && rotation !== 90 && rotation !== 180 && rotation !== 270) {
    throw new InvalidGardenRotationError(rotation);
  }

  return runInTransaction(db, async () => {
    const profile = await getUserProfile(db, userId);
    let footprintWidth = 1;
    let footprintHeight = 1;
    let isSymmetric = true;
    let itemCatalogId: string | null = null;
    let userPlantId: string | null = input.userPlantId ?? null;

    if (input.itemKind === 'plant') {
      if (!userPlantId) {
        throw new Error('Placing a plant requires a valid owned userPlantId.');
      }
      const ownedPlants = await getUserPlants(db, userId);
      const owned = ownedPlants.find((p) => p.id === userPlantId);
      if (!owned) {
        throw new Error(`Owned plant instance "${userPlantId}" not found.`);
      }
      const alreadyPlaced = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM garden_items WHERE user_id = ? AND user_plant_id = ?',
        userId,
        userPlantId,
      );
      if (alreadyPlaced) {
        throw new PlantAlreadyPlacedError(userPlantId);
      }
    } else {
      const spec = GARDEN_ITEM_CATALOG_SPECS.find(
        (s) => s.id === input.referenceId,
      );
      if (!spec) {
        throw new Error(`Unknown garden item "${input.referenceId}".`);
      }
      footprintWidth = spec.gridWidth;
      footprintHeight = spec.gridHeight;
      isSymmetric = spec.isSymmetric;
      itemCatalogId = spec.id;

      if (!isSymmetric && rotation !== 0) {
        throw new UnsupportedRotationError(spec.id);
      }

      // Decrement stackable inventory quantity atomically
      await adjustInventoryQuantityInTransaction(
        db,
        'item',
        spec.id,
        -1,
        userId,
      );
    }

    if (
      !Number.isInteger(input.gridX) ||
      !Number.isInteger(input.gridY) ||
      input.gridX < 0 ||
      input.gridY < 0 ||
      input.gridX + footprintWidth > profile.gardenWidth ||
      input.gridY + footprintHeight > profile.gardenHeight
    ) {
      throw new InvalidGardenCoordinateError(
        input.gridX,
        input.gridY,
        profile.gardenWidth,
        profile.gardenHeight,
      );
    }

    const existingItems = await getGardenItems(db, userId);
    const collision = checkFootprintCollision(
      existingItems,
      input.gridX,
      input.gridY,
      footprintWidth,
      footprintHeight,
    );
    if (collision) {
      throw new GardenTileOccupiedError(collision.x, collision.y);
    }

    const id = createId('gitem');
    const timestamp = nowIso();
    await db.runAsync(
      `INSERT INTO garden_items (
        id, user_id, item_kind, reference_id, user_plant_id, item_catalog_id,
        grid_x, grid_y, footprint_width, footprint_height, rotation, is_symmetric,
        placed_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      userId,
      input.itemKind,
      input.referenceId,
      userPlantId,
      itemCatalogId,
      input.gridX,
      input.gridY,
      footprintWidth,
      footprintHeight,
      rotation,
      isSymmetric ? 1 : 0,
      timestamp,
      timestamp,
    );

    return {
      id,
      userId,
      itemKind: input.itemKind,
      referenceId: input.referenceId,
      userPlantId,
      itemCatalogId,
      gridX: input.gridX,
      gridY: input.gridY,
      footprintWidth,
      footprintHeight,
      rotation,
      isSymmetric,
      placedAt: timestamp,
      updatedAt: timestamp,
    };
  });
}

/**
 * Moves a placed garden item to a new valid non-overlapping coordinate.
 */
export async function movePlacedItemInGarden(
  gardenItemId: string,
  gridX: number,
  gridY: number,
  db: DatabaseClient = getDatabase(),
): Promise<GardenItem> {
  return runInTransaction(db, async () => {
    const items = await getGardenItems(db);
    const target = items.find((i) => i.id === gardenItemId);
    if (!target) {
      throw new Error(`Garden item "${gardenItemId}" not found.`);
    }
    const profile = await getUserProfile(db, target.userId);
    if (
      !Number.isInteger(gridX) ||
      !Number.isInteger(gridY) ||
      gridX < 0 ||
      gridY < 0 ||
      gridX + target.footprintWidth > profile.gardenWidth ||
      gridY + target.footprintHeight > profile.gardenHeight
    ) {
      throw new InvalidGardenCoordinateError(
        gridX,
        gridY,
        profile.gardenWidth,
        profile.gardenHeight,
      );
    }

    const collision = checkFootprintCollision(
      items,
      gridX,
      gridY,
      target.footprintWidth,
      target.footprintHeight,
      gardenItemId,
    );
    if (collision) {
      throw new GardenTileOccupiedError(collision.x, collision.y);
    }

    const timestamp = nowIso();
    await db.runAsync(
      'UPDATE garden_items SET grid_x = ?, grid_y = ?, updated_at = ? WHERE id = ?',
      gridX,
      gridY,
      timestamp,
      gardenItemId,
    );

    return {
      ...target,
      gridX,
      gridY,
      updatedAt: timestamp,
    };
  });
}

/**
 * Rotates a placed symmetric garden item by 90 degrees.
 * Rejects non-symmetric isometric art so sprites are never distorted.
 */
export async function rotatePlacedItemInGarden(
  gardenItemId: string,
  db: DatabaseClient = getDatabase(),
): Promise<GardenItem> {
  return runInTransaction(db, async () => {
    const items = await getGardenItems(db);
    const target = items.find((i) => i.id === gardenItemId);
    if (!target) {
      throw new Error(`Garden item "${gardenItemId}" not found.`);
    }
    if (!target.isSymmetric) {
      throw new UnsupportedRotationError(target.referenceId);
    }
    const nextRotation = (((target.rotation + 90) % 360) as GardenRotation);
    const timestamp = nowIso();
    await db.runAsync(
      'UPDATE garden_items SET rotation = ?, updated_at = ? WHERE id = ?',
      nextRotation,
      timestamp,
      gardenItemId,
    );
    return {
      ...target,
      rotation: nextRotation,
      updatedAt: timestamp,
    };
  });
}

/**
 * Stores a placed garden item back into inventory (or unplaces a plant instance
 * while preserving ownership in `user_plants`).
 */
export async function storePlacedItemToInventory(
  gardenItemId: string,
  db: DatabaseClient = getDatabase(),
): Promise<void> {
  return runInTransaction(db, async () => {
    const items = await getGardenItems(db);
    const target = items.find((i) => i.id === gardenItemId);
    if (!target) {
      return;
    }

    await db.runAsync('DELETE FROM garden_items WHERE id = ?', gardenItemId);

    if (target.itemKind === 'item') {
      await adjustInventoryQuantityInTransaction(
        db,
        'item',
        target.referenceId,
        1,
        target.userId,
      );
    }
  });
}

/**
 * Atomically pays Leaf and expands the garden grid to the next tier while
 * preserving all existing placed items.
 */
export async function expandGarden(
  db: DatabaseClient = getDatabase(),
  userId: string = DEFAULT_USER_ID,
): Promise<{ profile: UserProfile; wallet: Wallet }> {
  return runInTransaction(db, async () => {
    const profile = await getUserProfile(db, userId);
    const nextTier = getNextGardenExpansionTier(profile.gardenWidth);
    if (!nextTier) {
      throw new GardenExpansionError('Garden is already at maximum size.');
    }
    if (profile.level < nextTier.requiredLevel) {
      throw new GardenExpansionError(
        `Level ${nextTier.requiredLevel} required to expand to ${nextTier.size}×${nextTier.size}.`,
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
    if (walletRow.leaf_balance < nextTier.costLeaf) {
      throw new InsufficientBalanceError(
        'leaf',
        walletRow.leaf_balance,
        nextTier.costLeaf,
      );
    }

    const timestamp = nowIso();
    const nextLeaf = walletRow.leaf_balance - nextTier.costLeaf;
    await db.runAsync(
      'UPDATE wallet SET leaf_balance = ?, updated_at = ? WHERE id = ?',
      nextLeaf,
      timestamp,
      walletRow.id,
    );

    const txId = createId('wtx');
    await db.runAsync(
      `INSERT INTO wallet_transactions (
        id, wallet_id, currency, direction, amount, balance_after,
        reason, reference_type, reference_id, idempotency_key,
        metadata_json, created_at
      ) VALUES (?, ?, 'leaf', 'debit', ?, ?, 'garden_expansion', 'garden_expansion', ?, ?, NULL, ?)`,
      txId,
      walletRow.id,
      nextTier.costLeaf,
      nextLeaf,
      `size_${nextTier.size}`,
      `garden_expand:${userId}:${nextTier.size}`,
      timestamp,
    );

    await db.runAsync(
      'UPDATE user_profile SET garden_width = ?, garden_height = ?, updated_at = ? WHERE id = ?',
      nextTier.size,
      nextTier.size,
      timestamp,
      userId,
    );

    return {
      profile: {
        ...profile,
        gardenWidth: nextTier.size,
        gardenHeight: nextTier.size,
        updatedAt: timestamp,
      },
      wallet: {
        id: walletRow.id,
        userId: walletRow.user_id,
        leafBalance: nextLeaf,
        dewBalance: walletRow.dew_balance,
        updatedAt: timestamp,
      },
    };
  });
}

export { InvalidInventoryQuantityError };
