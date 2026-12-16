import type { BotanicalCategory } from '@/constants/botanical-categories';

export type CollectionTab = 'plants' | 'decorations';
export type CollectionAvailabilityFilter = 'all' | 'grown' | 'available' | 'locked';
export type BotanicalCategoryFilter = 'all' | BotanicalCategory;
export type CollectionSortBy = 'default' | 'name' | 'owned';

export interface FilterableCollectionEntry {
  id: string;
  name: string;
  botanicalCategory: BotanicalCategory;
  ownedCount: number;
  isUnlocked: boolean;
  defaultOrder: number;
}

export interface CollectionFilterState {
  category: CollectionTab;
  availability: CollectionAvailabilityFilter;
  botanicalCategory: BotanicalCategoryFilter;
  sortBy: CollectionSortBy;
  searchQuery: string;
}

export function normalizeAvailabilityForTab(
  tab: CollectionTab,
  availability: CollectionAvailabilityFilter,
): CollectionAvailabilityFilter {
  if (tab === 'decorations' && availability === 'available') {
    return 'all';
  }
  return availability;
}

export function countActiveCollectionFilters(
  botanicalCategory: BotanicalCategoryFilter,
  sortBy: CollectionSortBy,
): number {
  let count = 0;
  if (botanicalCategory !== 'all') count += 1;
  if (sortBy !== 'default') count += 1;
  return count;
}

export function filterAndSortCollectionItems<T extends FilterableCollectionEntry>(
  items: readonly T[],
  state: CollectionFilterState,
): T[] {
  const query = state.searchQuery.trim().toLowerCase();
  const effectiveAvailability = normalizeAvailabilityForTab(
    state.category,
    state.availability,
  );

  const filtered = items.filter((item) => {
    if (effectiveAvailability === 'grown' && item.ownedCount <= 0) {
      return false;
    }
    if (
      effectiveAvailability === 'available' &&
      (!item.isUnlocked || item.ownedCount > 0)
    ) {
      return false;
    }
    if (effectiveAvailability === 'locked' && item.isUnlocked) {
      return false;
    }
    if (
      state.category === 'plants' &&
      state.botanicalCategory !== 'all' &&
      item.botanicalCategory !== state.botanicalCategory
    ) {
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
