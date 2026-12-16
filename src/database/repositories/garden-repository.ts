import type {
  GardenItem,
  GardenRotation,
  InventoryItem,
  InventoryItemKind,
  ItemCatalogEntry,
  ItemType,
  PlantDefinition,
  PlantRarity,
  UnlockedSpecies,
  UserPlant,
} from '../../types';
import { createId, nowIso } from '../../utils/id';
import { runInTransaction } from '../client';
import { DEFAULT_USER_ID } from '../seed';
import type { DatabaseClient } from '../types';
import { getUserProfile } from './user-repository';

export class InvalidGardenCoordinateError extends Error {
  constructor(gridX: number, gridY: number, width: number, height: number) {
    super(
      `Invalid garden coordinate (${gridX}, ${gridY}) for ${width}x${height} garden.`,
    );
    this.name = 'InvalidGardenCoordinateError';
  }
}

export class GardenTileOccupiedError extends Error {
  constructor(gridX: number, gridY: number) {
    super(`Garden tile (${gridX}, ${gridY}) is already occupied.`);
    this.name = 'GardenTileOccupiedError';
  }
}

export class InvalidGardenRotationError extends Error {
  constructor(rotation: number) {
    super(`Invalid garden rotation ${rotation}. Must be 0, 90, 180, or 270.`);
    this.name = 'InvalidGardenRotationError';
  }
}

export class InvalidInventoryQuantityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidInventoryQuantityError';
  }
}

export class PlantAlreadyPlacedError extends Error {
  constructor(userPlantId: string) {
    super(`Plant instance "${userPlantId}" is already placed in the garden.`);
    this.name = 'PlantAlreadyPlacedError';
  }
}

interface PlantCatalogRow {
  id: string;
  slug: string;
  name_key: string;
  description_key: string;
  rarity: PlantRarity;
  max_growth_stage: number;
  base_growth_seconds: number;
  seed_cost_leaf: number;
  seed_cost_dew: number;
  required_level: number | null;
  min_focus_seconds: number | null;
  unlock_cost_leaf: number | null;
  unlock_cost_dew: number | null;
  is_starter: number;
  created_at: string;
  updated_at: string;
}

interface UserPlantRow {
  id: string;
  user_id: string;
  plant_catalog_id: string;
  focus_session_id: string | null;
  focus_duration_seconds: number | null;
  nickname: string | null;
  growth_stage: number;
  total_focused_seconds: number;
  is_mature: number;
  acquired_at: string;
  updated_at: string;
}

interface ItemCatalogRow {
  id: string;
  slug: string;
  name_key: string;
  description_key: string;
  item_type: ItemType;
  rarity: PlantRarity;
  grid_width: number;
  grid_height: number;
  cost_leaf: number;
  cost_dew: number;
  required_level: number | null;
  asset_key: string | null;
  created_at: string;
  updated_at: string;
}

interface InventoryRow {
  id: string;
  user_id: string;
  item_kind: InventoryItemKind;
  reference_id: string;
  quantity: number;
  updated_at: string;
}

interface GardenItemRow {
  id: string;
  user_id: string;
  item_kind: InventoryItemKind;
  reference_id: string;
  user_plant_id: string | null;
  item_catalog_id: string | null;
  grid_x: number;
  grid_y: number;
  footprint_width: number | null;
  footprint_height: number | null;
  rotation: GardenRotation;
  is_symmetric: number | null;
  placed_at: string;
  updated_at: string;
}

interface UnlockedSpeciesRow {
  id: string;
  user_id: string;
  plant_catalog_id: string;
  unlocked_at: string;
}

function mapPlantCatalog(row: PlantCatalogRow): PlantDefinition {
  return {
    id: row.id,
    slug: row.slug,
    nameKey: row.name_key,
    descriptionKey: row.description_key,
    rarity: row.rarity,
    maxGrowthStage: row.max_growth_stage,
    baseGrowthSeconds: row.base_growth_seconds,
    seedCostLeaf: row.seed_cost_leaf,
    seedCostDew: row.seed_cost_dew,
    requiredLevel: row.required_level ?? 1,
    minFocusSeconds: row.min_focus_seconds ?? 300,
    unlockCostLeaf: row.unlock_cost_leaf ?? row.seed_cost_leaf,
    unlockCostDew: row.unlock_cost_dew ?? row.seed_cost_dew,
    isStarter: row.is_starter === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapUserPlant(row: UserPlantRow): UserPlant {
  return {
    id: row.id,
    userId: row.user_id,
    plantCatalogId: row.plant_catalog_id,
    focusSessionId: row.focus_session_id ?? null,
    focusDurationSeconds: row.focus_duration_seconds ?? row.total_focused_seconds,
    nickname: row.nickname,
    growthStage: row.growth_stage,
    totalFocusedSeconds: row.total_focused_seconds,
    isMature: row.is_mature === 1,
    acquiredAt: row.acquired_at,
    updatedAt: row.updated_at,
  };
}

function mapItemCatalog(row: ItemCatalogRow): ItemCatalogEntry {
  return {
    id: row.id,
    slug: row.slug,
    nameKey: row.name_key,
    descriptionKey: row.description_key,
    itemType: row.item_type,
    rarity: row.rarity,
    gridWidth: row.grid_width,
    gridHeight: row.grid_height,
    costLeaf: row.cost_leaf,
    costDew: row.cost_dew,
    requiredLevel: row.required_level ?? 1,
    assetKey: row.asset_key ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapInventory(row: InventoryRow): InventoryItem {
  return {
    id: row.id,
    userId: row.user_id,
    itemKind: row.item_kind,
    referenceId: row.reference_id,
    quantity: row.quantity,
    updatedAt: row.updated_at,
  };
}

function mapGardenItem(row: GardenItemRow): GardenItem {
  return {
    id: row.id,
    userId: row.user_id,
    itemKind: row.item_kind,
    referenceId: row.reference_id,
    userPlantId: row.user_plant_id,
    itemCatalogId: row.item_catalog_id,
    gridX: row.grid_x,
    gridY: row.grid_y,
    footprintWidth: row.footprint_width ?? 1,
    footprintHeight: row.footprint_height ?? 1,
    rotation: row.rotation,
    isSymmetric: (row.is_symmetric ?? 1) === 1,
    placedAt: row.placed_at,
    updatedAt: row.updated_at,
  };
}

function assertValidRotation(rotation: number): asserts rotation is GardenRotation {
  if (
    rotation !== 0 &&
    rotation !== 90 &&
    rotation !== 180 &&
    rotation !== 270
  ) {
    throw new InvalidGardenRotationError(rotation);
  }
}

export function getOccupiedCells(
  gridX: number,
  gridY: number,
  footprintWidth: number = 1,
  footprintHeight: number = 1,
): { x: number; y: number }[] {
  const cells: { x: number; y: number }[] = [];
  for (let dx = 0; dx < footprintWidth; dx += 1) {
    for (let dy = 0; dy < footprintHeight; dy += 1) {
      cells.push({ x: gridX + dx, y: gridY + dy });
    }
  }
  return cells;
}

function assertFootprintInBounds(
  gridX: number,
  gridY: number,
  footprintWidth: number,
  footprintHeight: number,
  gardenWidth: number,
  gardenHeight: number,
): void {
  if (
    !Number.isInteger(gridX) ||
    !Number.isInteger(gridY) ||
    !Number.isInteger(footprintWidth) ||
    !Number.isInteger(footprintHeight) ||
    footprintWidth < 1 ||
    footprintHeight < 1 ||
    gridX < 0 ||
    gridY < 0 ||
    gridX + footprintWidth > gardenWidth ||
    gridY + footprintHeight > gardenHeight
  ) {
    throw new InvalidGardenCoordinateError(
      gridX,
      gridY,
      gardenWidth,
      gardenHeight,
    );
  }
}

export function checkFootprintCollision(
  existingItems: readonly GardenItem[],
  candidateX: number,
  candidateY: number,
  candidateW: number,
  candidateH: number,
  ignoreGardenItemId?: string,
): { x: number; y: number } | null {
  const candidateCells = getOccupiedCells(
    candidateX,
    candidateY,
    candidateW,
    candidateH,
  );
  const occupiedSet = new Set<string>();

  for (const item of existingItems) {
    if (ignoreGardenItemId && item.id === ignoreGardenItemId) {
      continue;
    }
    for (const cell of getOccupiedCells(
      item.gridX,
      item.gridY,
      item.footprintWidth,
      item.footprintHeight,
    )) {
      occupiedSet.add(`${cell.x},${cell.y}`);
    }
  }

  for (const cell of candidateCells) {
    if (occupiedSet.has(`${cell.x},${cell.y}`)) {
      return cell;
    }
  }
  return null;
}

export async function getPlantCatalog(
  db: DatabaseClient,
): Promise<PlantDefinition[]> {
  const rows = await db.getAllAsync<PlantCatalogRow>(
    'SELECT * FROM plant_catalog ORDER BY is_starter DESC, required_level ASC, unlock_cost_leaf ASC, slug ASC',
  );
  return rows.map(mapPlantCatalog);
}

export async function getUnlockedSpecies(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<UnlockedSpecies[]> {
  const rows = await db.getAllAsync<UnlockedSpeciesRow>(
    'SELECT * FROM unlocked_species WHERE user_id = ? ORDER BY unlocked_at ASC',
    userId,
  );
  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    plantCatalogId: row.plant_catalog_id,
    unlockedAt: row.unlocked_at,
  }));
}

export async function getItemCatalog(
  db: DatabaseClient,
): Promise<ItemCatalogEntry[]> {
  const rows = await db.getAllAsync<ItemCatalogRow>(
    'SELECT * FROM item_catalog ORDER BY required_level ASC, cost_leaf ASC, slug ASC',
  );
  return rows.map(mapItemCatalog);
}

export async function getUserPlants(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<UserPlant[]> {
  const rows = await db.getAllAsync<UserPlantRow>(
    'SELECT * FROM user_plants WHERE user_id = ? ORDER BY acquired_at DESC',
    userId,
  );
  return rows.map(mapUserPlant);
}

export async function createUserPlant(
  db: DatabaseClient,
  plantCatalogId: string,
  nickname: string | null = null,
  userId: string = DEFAULT_USER_ID,
  options: {
    focusSessionId?: string | null;
    focusDurationSeconds?: number;
    growthStage?: number;
    isMature?: boolean;
  } = {},
): Promise<UserPlant> {
  const timestamp = nowIso();
  const id = createId('uplant');
  const growthStage = options.growthStage ?? 0;
  const focusDurationSeconds = options.focusDurationSeconds ?? 0;
  const isMature = options.isMature ?? false;

  await db.runAsync(
    `INSERT INTO user_plants (
      id, user_id, plant_catalog_id, focus_session_id, focus_duration_seconds,
      nickname, growth_stage, total_focused_seconds, is_mature, acquired_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    userId,
    plantCatalogId,
    options.focusSessionId ?? null,
    focusDurationSeconds,
    nickname,
    growthStage,
    focusDurationSeconds,
    isMature ? 1 : 0,
    timestamp,
    timestamp,
  );

  return {
    id,
    userId,
    plantCatalogId,
    focusSessionId: options.focusSessionId ?? null,
    focusDurationSeconds,
    nickname,
    growthStage,
    totalFocusedSeconds: focusDurationSeconds,
    isMature,
    acquiredAt: timestamp,
    updatedAt: timestamp,
  };
}

export async function updateUserPlantGrowth(
  db: DatabaseClient,
  userPlantId: string,
  growthStage: number,
  totalFocusedSeconds: number,
  isMature: boolean,
): Promise<UserPlant> {
  if (!Number.isInteger(growthStage) || growthStage < 0) {
    throw new Error('growthStage must be a non-negative integer.');
  }
  if (!Number.isInteger(totalFocusedSeconds) || totalFocusedSeconds < 0) {
    throw new Error('totalFocusedSeconds must be a non-negative integer.');
  }

  const timestamp = nowIso();
  await db.runAsync(
    `UPDATE user_plants
     SET growth_stage = ?, total_focused_seconds = ?, is_mature = ?, updated_at = ?
     WHERE id = ?`,
    growthStage,
    totalFocusedSeconds,
    isMature ? 1 : 0,
    timestamp,
    userPlantId,
  );

  const row = await db.getFirstAsync<UserPlantRow>(
    'SELECT * FROM user_plants WHERE id = ?',
    userPlantId,
  );
  if (!row) {
    throw new Error(`User plant "${userPlantId}" not found.`);
  }
  return mapUserPlant(row);
}

export async function getInventory(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<InventoryItem[]> {
  const rows = await db.getAllAsync<InventoryRow>(
    'SELECT * FROM inventory WHERE user_id = ? ORDER BY item_kind ASC, reference_id ASC',
    userId,
  );
  return rows.map(mapInventory);
}

export async function adjustInventoryQuantityInTransaction(
  db: DatabaseClient,
  itemKind: InventoryItemKind,
  referenceId: string,
  delta: number,
  userId: string = DEFAULT_USER_ID,
): Promise<InventoryItem> {
  if (!Number.isSafeInteger(delta) || delta === 0) {
    throw new InvalidInventoryQuantityError(
      `Inventory delta must be a non-zero integer. Received: ${delta}`,
    );
  }

  const existing = await db.getFirstAsync<InventoryRow>(
    `SELECT * FROM inventory
     WHERE user_id = ? AND item_kind = ? AND reference_id = ?`,
    userId,
    itemKind,
    referenceId,
  );

  const timestamp = nowIso();
  const currentQuantity = existing?.quantity ?? 0;
  const nextQuantity = currentQuantity + delta;

  if (nextQuantity < 0) {
    throw new InvalidInventoryQuantityError(
      `Inventory quantity cannot become negative (current: ${currentQuantity}, delta: ${delta}).`,
    );
  }

  if (!existing) {
    const id = createId('inv');
    await db.runAsync(
      `INSERT INTO inventory (id, user_id, item_kind, reference_id, quantity, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      id,
      userId,
      itemKind,
      referenceId,
      nextQuantity,
      timestamp,
    );
    return {
      id,
      userId,
      itemKind,
      referenceId,
      quantity: nextQuantity,
      updatedAt: timestamp,
    };
  }

  await db.runAsync(
    'UPDATE inventory SET quantity = ?, updated_at = ? WHERE id = ?',
    nextQuantity,
    timestamp,
    existing.id,
  );

  return {
    ...mapInventory(existing),
    quantity: nextQuantity,
    updatedAt: timestamp,
  };
}

export async function adjustInventoryQuantity(
  db: DatabaseClient,
  itemKind: InventoryItemKind,
  referenceId: string,
  delta: number,
  userId: string = DEFAULT_USER_ID,
): Promise<InventoryItem> {
  return runInTransaction(db, () =>
    adjustInventoryQuantityInTransaction(db, itemKind, referenceId, delta, userId),
  );
}

export async function getGardenItems(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<GardenItem[]> {
  const rows = await db.getAllAsync<GardenItemRow>(
    'SELECT * FROM garden_items WHERE user_id = ? ORDER BY grid_y ASC, grid_x ASC',
    userId,
  );
  return rows.map(mapGardenItem);
}

export interface PlaceGardenItemInput {
  itemKind: InventoryItemKind;
  referenceId: string;
  userPlantId?: string | null;
  itemCatalogId?: string | null;
  gridX: number;
  gridY: number;
  footprintWidth?: number;
  footprintHeight?: number;
  rotation?: GardenRotation;
  isSymmetric?: boolean;
  userId?: string;
}

export async function placeGardenItem(
  db: DatabaseClient,
  input: PlaceGardenItemInput,
): Promise<GardenItem> {
  const userId = input.userId ?? DEFAULT_USER_ID;
  const rotation = input.rotation ?? 0;
  const footprintWidth = input.footprintWidth ?? 1;
  const footprintHeight = input.footprintHeight ?? 1;
  const isSymmetric = input.isSymmetric ?? true;
  assertValidRotation(rotation);

  return runInTransaction(db, async () => {
    const profile = await getUserProfile(db, userId);
    assertFootprintInBounds(
      input.gridX,
      input.gridY,
      footprintWidth,
      footprintHeight,
      profile.gardenWidth,
      profile.gardenHeight,
    );

    if (input.userPlantId) {
      const alreadyPlaced = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM garden_items WHERE user_id = ? AND user_plant_id = ?',
        userId,
        input.userPlantId,
      );
      if (alreadyPlaced) {
        throw new PlantAlreadyPlacedError(input.userPlantId);
      }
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
      input.userPlantId ?? null,
      input.itemCatalogId ?? null,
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
      userPlantId: input.userPlantId ?? null,
      itemCatalogId: input.itemCatalogId ?? null,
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

export async function moveGardenItem(
  db: DatabaseClient,
  gardenItemId: string,
  gridX: number,
  gridY: number,
  rotation?: GardenRotation,
): Promise<GardenItem> {
  if (rotation !== undefined) {
    assertValidRotation(rotation);
  }

  return runInTransaction(db, async () => {
    const existingRow = await db.getFirstAsync<GardenItemRow>(
      'SELECT * FROM garden_items WHERE id = ?',
      gardenItemId,
    );
    if (!existingRow) {
      throw new Error(`Garden item "${gardenItemId}" not found.`);
    }
    const existing = mapGardenItem(existingRow);

    const profile = await getUserProfile(db, existing.userId);
    assertFootprintInBounds(
      gridX,
      gridY,
      existing.footprintWidth,
      existing.footprintHeight,
      profile.gardenWidth,
      profile.gardenHeight,
    );

    const existingItems = await getGardenItems(db, existing.userId);
    const collision = checkFootprintCollision(
      existingItems,
      gridX,
      gridY,
      existing.footprintWidth,
      existing.footprintHeight,
      gardenItemId,
    );
    if (collision) {
      throw new GardenTileOccupiedError(collision.x, collision.y);
    }

    const nextRotation = rotation ?? existing.rotation;
    const timestamp = nowIso();

    await db.runAsync(
      `UPDATE garden_items
       SET grid_x = ?, grid_y = ?, rotation = ?, updated_at = ?
       WHERE id = ?`,
      gridX,
      gridY,
      nextRotation,
      timestamp,
      gardenItemId,
    );

    return {
      ...existing,
      gridX,
      gridY,
      rotation: nextRotation,
      updatedAt: timestamp,
    };
  });
}

export async function removeGardenItem(
  db: DatabaseClient,
  gardenItemId: string,
): Promise<void> {
  await db.runAsync('DELETE FROM garden_items WHERE id = ?', gardenItemId);
}
