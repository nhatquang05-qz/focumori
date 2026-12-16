import { create } from 'zustand';

import {
  getDatabase,
  getGardenItems,
  getItemCatalog,
  getPlantCatalog,
  getUnlockedSpecies,
  getUserPlants,
} from '../database';
import type {
  GardenItem,
  ItemCatalogEntry,
  PlantDefinition,
  UnlockedSpecies,
  UserPlant,
} from '../types';

export interface GardenStoreState {
  plantCatalog: PlantDefinition[];
  itemCatalog: ItemCatalogEntry[];
  unlockedSpecies: UnlockedSpecies[];
  userPlants: UserPlant[];
  gardenItems: GardenItem[];
  hydrateGarden: (payload: {
    plantCatalog: PlantDefinition[];
    itemCatalog?: ItemCatalogEntry[];
    unlockedSpecies?: UnlockedSpecies[];
    userPlants: UserPlant[];
    gardenItems: GardenItem[];
  }) => void;
  reloadGarden: () => Promise<void>;
  reset: () => void;
}

export const useGardenStore = create<GardenStoreState>((set) => ({
  plantCatalog: [],
  itemCatalog: [],
  unlockedSpecies: [],
  userPlants: [],
  gardenItems: [],
  hydrateGarden: ({
    plantCatalog,
    itemCatalog = [],
    unlockedSpecies = [],
    userPlants,
    gardenItems,
  }) =>
    set({
      plantCatalog,
      itemCatalog,
      unlockedSpecies,
      userPlants,
      gardenItems,
    }),
  reloadGarden: async () => {
    const db = getDatabase();
    const [plantCatalog, itemCatalog, unlockedSpecies, userPlants, gardenItems] =
      await Promise.all([
        getPlantCatalog(db),
        getItemCatalog(db),
        getUnlockedSpecies(db),
        getUserPlants(db),
        getGardenItems(db),
      ]);
    set({
      plantCatalog,
      itemCatalog,
      unlockedSpecies,
      userPlants,
      gardenItems,
    });
  },
  reset: () =>
    set({
      plantCatalog: [],
      itemCatalog: [],
      unlockedSpecies: [],
      userPlants: [],
      gardenItems: [],
    }),
}));

export const selectPlantCatalog = (state: GardenStoreState) =>
  state.plantCatalog;
export const selectItemCatalog = (state: GardenStoreState) => state.itemCatalog;
export const selectUnlockedSpecies = (state: GardenStoreState) =>
  state.unlockedSpecies;
export const selectPlantCatalogCount = (state: GardenStoreState) =>
  state.plantCatalog.length;
export const selectUserPlants = (state: GardenStoreState) => state.userPlants;
export const selectGardenItems = (state: GardenStoreState) => state.gardenItems;
