import type { PlantRarity } from '@/types';

export type CollectionCategory = 'plants' | 'decorations';
export type OwnershipFilter = 'all' | 'owned' | 'unlocked';
export type RarityFilter = 'all' | PlantRarity;
export type CollectionSortBy = 'default' | 'name' | 'rarity' | 'owned';

export interface FilterableCollectionEntry {
  id: string;
  name: string;
  rarity: PlantRarity;
  ownedCount: number;
  isUnlocked: boolean;
  defaultOrder: number;
}

const RARITY_RANK: Record<PlantRarity, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  epic: 4,
  legendary: 5,
};

export interface CollectionFilterState {
  category: CollectionCategory;
  ownership: OwnershipFilter;
  rarity: RarityFilter;
  sortBy: CollectionSortBy;
  searchQuery: string;
}

export function normalizeOwnershipForCategory(
  category: CollectionCategory,
  ownership: OwnershipFilter,
): OwnershipFilter {
  if (category === 'decorations' && ownership === 'unlocked') {
    return 'all';
  }
  return ownership;
}

export function countActiveCollectionFilters(
  rarity: RarityFilter,
  sortBy: CollectionSortBy,
): number {
  let count = 0;
  if (rarity !== 'all') count += 1;
  if (sortBy !== 'default') count += 1;
  return count;
}

export function filterAndSortCollectionItems<T extends FilterableCollectionEntry>(
  items: readonly T[],
  state: CollectionFilterState,
): T[] {
  const query = state.searchQuery.trim().toLowerCase();
  const effectiveOwnership = normalizeOwnershipForCategory(
    state.category,
    state.ownership,
  );

  const filtered = items.filter((item) => {
    if (effectiveOwnership === 'owned' && item.ownedCount <= 0) {
      return false;
    }
    if (effectiveOwnership === 'unlocked' && !item.isUnlocked) {
      return false;
    }
    if (state.rarity !== 'all' && item.rarity !== state.rarity) {
      return false;
    }
    if (query && !item.name.toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (state.sortBy) {
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'rarity':
      sorted.sort(
        (a, b) =>
          RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] ||
          a.defaultOrder - b.defaultOrder,
      );
      break;
    case 'owned':
      sorted.sort(
        (a, b) => b.ownedCount - a.ownedCount || a.defaultOrder - b.defaultOrder,
      );
      break;
    case 'default':
    default:
      sorted.sort((a, b) => a.defaultOrder - b.defaultOrder);
      break;
  }

  return sorted;
}
