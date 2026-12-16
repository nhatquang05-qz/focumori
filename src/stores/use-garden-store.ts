import { create } from 'zustand';

import {
  readGardenItems,
  readPlantCatalog,
  readUserPlants,
} from '../features/garden/garden-service';
import type { GardenItem, PlantDefinition, UserPlant } from '../types';

export interface GardenStoreState {
  plantCatalog: PlantDefinition[];
  userPlants: UserPlant[];
  gardenItems: GardenItem[];
  hydrateGarden: (payload: {
    plantCatalog: PlantDefinition[];
    userPlants: UserPlant[];
    gardenItems: GardenItem[];
  }) => void;
  reloadGarden: () => Promise<void>;
  reset: () => void;
}

export const useGardenStore = create<GardenStoreState>((set) => ({
  plantCatalog: [],
  userPlants: [],
  gardenItems: [],
  hydrateGarden: ({ plantCatalog, userPlants, gardenItems }) =>
    set({ plantCatalog, userPlants, gardenItems }),
  reloadGarden: async () => {
    const [plantCatalog, userPlants, gardenItems] = await Promise.all([
      readPlantCatalog(),
      readUserPlants(),
      readGardenItems(),
    ]);
    set({ plantCatalog, userPlants, gardenItems });
  },
  reset: () =>
    set({
      plantCatalog: [],
      userPlants: [],
      gardenItems: [],
    }),
}));

export const selectPlantCatalog = (state: GardenStoreState) =>
  state.plantCatalog;
export const selectPlantCatalogCount = (state: GardenStoreState) =>
  state.plantCatalog.length;
export const selectGardenItems = (state: GardenStoreState) => state.gardenItems;
