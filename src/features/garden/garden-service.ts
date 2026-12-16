import {
  adjustInventoryQuantity,
  createUserPlant,
  GardenTileOccupiedError,
  getDatabase,
  getGardenItems,
  getInventory,
  getItemCatalog,
  getPlantCatalog,
  getUserPlants,
  InvalidGardenCoordinateError,
  InvalidGardenRotationError,
  InvalidInventoryQuantityError,
  moveGardenItem,
  placeGardenItem,
  removeGardenItem,
  updateUserPlantGrowth,
  type DatabaseClient,
  type PlaceGardenItemInput,
} from '../../database';
import type {
  GardenItem,
  GardenRotation,
  InventoryItem,
  InventoryItemKind,
  ItemCatalogEntry,
  PlantDefinition,
  UserPlant,
} from '../../types';

export {
  GardenTileOccupiedError,
  InvalidGardenCoordinateError,
  InvalidGardenRotationError,
  InvalidInventoryQuantityError,
};

export async function readPlantCatalog(
  db: DatabaseClient = getDatabase(),
): Promise<PlantDefinition[]> {
  return getPlantCatalog(db);
}

export async function readItemCatalog(
  db: DatabaseClient = getDatabase(),
): Promise<ItemCatalogEntry[]> {
  return getItemCatalog(db);
}

export async function readUserPlants(
  db: DatabaseClient = getDatabase(),
): Promise<UserPlant[]> {
  return getUserPlants(db);
}

export async function acquirePlant(
  plantCatalogId: string,
  nickname: string | null = null,
  db: DatabaseClient = getDatabase(),
): Promise<UserPlant> {
  return createUserPlant(db, plantCatalogId, nickname);
}

export async function recordPlantGrowth(
  userPlantId: string,
  growthStage: number,
  totalFocusedSeconds: number,
  isMature: boolean,
  db: DatabaseClient = getDatabase(),
): Promise<UserPlant> {
  return updateUserPlantGrowth(
    db,
    userPlantId,
    growthStage,
    totalFocusedSeconds,
    isMature,
  );
}

export async function readInventory(
  db: DatabaseClient = getDatabase(),
): Promise<InventoryItem[]> {
  return getInventory(db);
}

export async function updateInventoryQuantity(
  itemKind: InventoryItemKind,
  referenceId: string,
  delta: number,
  db: DatabaseClient = getDatabase(),
): Promise<InventoryItem> {
  return adjustInventoryQuantity(db, itemKind, referenceId, delta);
}

export async function readGardenItems(
  db: DatabaseClient = getDatabase(),
): Promise<GardenItem[]> {
  return getGardenItems(db);
}

export async function placeItemInGarden(
  input: PlaceGardenItemInput,
  db: DatabaseClient = getDatabase(),
): Promise<GardenItem> {
  return placeGardenItem(db, input);
}

export async function moveItemInGarden(
  gardenItemId: string,
  gridX: number,
  gridY: number,
  rotation?: GardenRotation,
  db: DatabaseClient = getDatabase(),
): Promise<GardenItem> {
  return moveGardenItem(db, gardenItemId, gridX, gridY, rotation);
}

export async function removeItemFromGarden(
  gardenItemId: string,
  db: DatabaseClient = getDatabase(),
): Promise<void> {
  return removeGardenItem(db, gardenItemId);
}
