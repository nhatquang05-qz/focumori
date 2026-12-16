import { create } from 'zustand';

import { readInventory } from '../features/garden/garden-service';
import type { InventoryItem } from '../types';

export interface InventoryStoreState {
  items: InventoryItem[];
  hydrateInventory: (items: InventoryItem[]) => void;
  reloadInventory: () => Promise<InventoryItem[]>;
  reset: () => void;
}

export const useInventoryStore = create<InventoryStoreState>((set) => ({
  items: [],
  hydrateInventory: (items) => set({ items }),
  reloadInventory: async () => {
    const items = await readInventory();
    set({ items });
    return items;
  },
  reset: () => set({ items: [] }),
}));

export const selectInventoryItems = (state: InventoryStoreState) => state.items;
