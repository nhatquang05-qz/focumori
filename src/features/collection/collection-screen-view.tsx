import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import {
  AppHeader,
  CategoryTabs,
  CurrencyDisplay,
  EmptyState,
  FilterButton,
  FilterSheet,
  ProgressBar,
  RadioOption,
  Screen,
  SegmentedControl,
  SortSelector,
  Text,
} from '@/components/ui';
import { GARDEN_ITEM_CATALOG_SPECS } from '@/constants/balancing';
import { useTranslation } from '@/locales';
import {
  selectInventoryItems,
  selectPlantCatalog,
  selectUnlockedSpecies,
  selectUserPlants,
  useGardenStore,
  useInventoryStore,
} from '@/stores';
import { useAppTheme } from '@/theme';
import type { PlantRarity } from '@/types';

import {
  countActiveCollectionFilters,
  filterAndSortCollectionItems,
  normalizeOwnershipForCategory,
  type CollectionCategory,
  type CollectionSortBy,
  type FilterableCollectionEntry,
  type OwnershipFilter,
  type RarityFilter,
} from './collection-filter-utils';
import {
  getGardenItemImage,
  getLocalizedItemName,
  getLocalizedPlantName,
  getPlantPreviewImage,
} from './plant-assets';
import { PlantCard } from './plant-card';

interface CollectionGridItem extends FilterableCollectionEntry {
  imageSource: ReturnType<typeof getPlantPreviewImage>;
  statusLabel: string;
  navigable: boolean;
}

const RARITY_FILTERS: readonly RarityFilter[] = [
  'all',
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
];

export function CollectionScreenView() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();

  const plantCatalog = useGardenStore(selectPlantCatalog);
  const unlockedSpecies = useGardenStore(selectUnlockedSpecies);
  const userPlants = useGardenStore(selectUserPlants);
  const gardenItems = useGardenStore((s) => s.gardenItems);
  const inventoryItems = useInventoryStore(selectInventoryItems);

  const [category, setCategory] = useState<CollectionCategory>('plants');
  const [ownership, setOwnership] = useState<OwnershipFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [sortBy, setSortBy] = useState<CollectionSortBy>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const handleCategoryChange = (next: CollectionCategory) => {
    setCategory(next);
    setOwnership((prev) => normalizeOwnershipForCategory(next, prev));
  };

  const unlockedSet = useMemo(
    () => new Set(unlockedSpecies.map((u) => u.plantCatalogId)),
    [unlockedSpecies],
  );

  const ownedByCatalogId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const plant of userPlants) {
      counts.set(
        plant.plantCatalogId,
        (counts.get(plant.plantCatalogId) ?? 0) + 1,
      );
    }
    return counts;
  }, [userPlants]);

  const discoveredSpeciesCount = useMemo(
    () =>
      plantCatalog.filter((entry) => (ownedByCatalogId.get(entry.id) ?? 0) > 0)
        .length,
    [plantCatalog, ownedByCatalogId],
  );

  const unlockedSpeciesCount = useMemo(
    () =>
      plantCatalog.filter(
        (entry) => entry.isStarter || unlockedSet.has(entry.id),
      ).length,
    [plantCatalog, unlockedSet],
  );

  const items = useMemo<CollectionGridItem[]>(() => {
    const rawItems: CollectionGridItem[] =
      category === 'decorations'
        ? GARDEN_ITEM_CATALOG_SPECS.map((spec, index) => {
            const invQty =
              inventoryItems.find(
                (i) => i.itemKind === 'item' && i.referenceId === spec.id,
              )?.quantity ?? 0;
            const placedQty = gardenItems.filter(
              (g) => g.itemKind === 'item' && g.referenceId === spec.id,
            ).length;
            const totalOwned = invQty + placedQty;
            return {
              id: spec.id,
              name: getLocalizedItemName(spec.id, locale),
              rarity: spec.rarity,
              ownedCount: totalOwned,
              isUnlocked: totalOwned > 0,
              defaultOrder: index,
              imageSource: getGardenItemImage(spec.id),
              statusLabel:
                totalOwned > 0
                  ? t('collection.ownedCount', { count: totalOwned })
                  : `${spec.costLeaf} ${t('currency.leaf')}`,
              navigable: false,
            };
          })
        : plantCatalog.map((plant, index) => {
            const count = ownedByCatalogId.get(plant.id) ?? 0;
            const isUnlocked = plant.isStarter || unlockedSet.has(plant.id);
            return {
              id: plant.id,
              name: getLocalizedPlantName(plant.slug, locale),
              rarity: plant.rarity,
              ownedCount: count,
              isUnlocked,
              defaultOrder: index,
              imageSource: getPlantPreviewImage(plant.slug),
              statusLabel:
                count > 0
                  ? t('collection.ownedCount', { count })
                  : isUnlocked
                    ? t('collection.unlockedNotGrown')
                    : t('collection.lockedLabel'),
              navigable: true,
            };
          });

    return filterAndSortCollectionItems(rawItems, {
      category,
      ownership,
      rarity: rarityFilter,
      sortBy,
      searchQuery,
    });
  }, [
    category,
    ownership,
    rarityFilter,
    sortBy,
    searchQuery,
    plantCatalog,
    ownedByCatalogId,
    unlockedSet,
    inventoryItems,
    gardenItems,
    locale,
    t,
  ]);

  const activeFilterCount = countActiveCollectionFilters(rarityFilter, sortBy);
  const progressRatio =
    plantCatalog.length > 0 ? discoveredSpeciesCount / plantCatalog.length : 0;

  const ownershipOptions =
    category === 'plants'
      ? [
          { value: 'all' as const, label: t('collection.filterAll') },
          { value: 'owned' as const, label: t('collection.filterOwned') },
          { value: 'unlocked' as const, label: t('collection.filterUnlocked') },
        ]
      : [
          { value: 'all' as const, label: t('collection.filterAll') },
          { value: 'owned' as const, label: t('collection.filterOwned') },
        ];

  return (
    <Screen scrollable={false} contentContainerStyle={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={2}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={[styles.row, { gap: theme.spacing.sm }]}
        contentContainerStyle={[
          styles.listContent,
          { gap: theme.spacing.sm },
        ]}
        ListHeaderComponent={
          <View style={[styles.headerBlock, { gap: theme.spacing.sm }]}>
            <AppHeader
              title={t('collection.title')}
              rightSlot={<CurrencyDisplay />}
            />

            <View style={{ gap: theme.spacing.xs }}>
              <Text variant="caption" color="textSecondary">
                {t('collection.progressLabel', {
                  discovered: discoveredSpeciesCount,
                  total: plantCatalog.length,
                  unlocked: unlockedSpeciesCount,
                })}
              </Text>
              <ProgressBar
                progress={progressRatio}
                tone="primary"
                accessibilityLabel={t('collection.title')}
              />
            </View>

            <CategoryTabs
              tabs={[
                { value: 'plants', label: t('collection.tabPlants') },
                { value: 'decorations', label: t('collection.tabDecorations') },
              ]}
              value={category}
              onChange={handleCategoryChange}
            />

            <SegmentedControl
              options={ownershipOptions}
              value={ownership}
              onChange={setOwnership}
            />

            <View style={[styles.searchRow, { gap: theme.spacing.xs }]}>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('common.searchPlaceholder')}
                placeholderTextColor={theme.colors.textMuted}
                style={[
                  styles.searchInput,
                  theme.typography.body,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    color: theme.colors.textPrimary,
                    borderRadius: theme.radii.md,
                    paddingHorizontal: theme.spacing.sm,
                  },
                ]}
              />
              <FilterButton
                label={t('common.filter')}
                activeCount={activeFilterCount}
                onPress={() => setFilterSheetOpen(true)}
              />
            </View>

            <Text variant="caption" color="textMuted">
              {t('common.resultsCount', { count: items.length })}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <PlantCard
            name={item.name}
            rarity={item.rarity}
            imageSource={item.imageSource}
            statusLabel={item.statusLabel}
            isUnlocked={item.isUnlocked}
            isOwned={item.ownedCount > 0}
            onPress={
              item.navigable
                ? () =>
                    router.push({
                      pathname: '/plant/[id]',
                      params: { id: item.id },
                    })
                : undefined
            }
          />
        )}
        ListEmptyComponent={
          <EmptyState
            title={t('collection.emptyOwnedTitle')}
            description={t('collection.emptyOwnedBody')}
          />
        }
      />

      <FilterSheet
        visible={filterSheetOpen}
        title={t('collection.filterSheetTitle')}
        onClose={() => setFilterSheetOpen(false)}
        canReset={activeFilterCount > 0}
        onReset={() => {
          setRarityFilter('all');
          setSortBy('default');
        }}
      >
        <View style={{ gap: theme.spacing.xs }}>
          <Text variant="label" color="textSecondary">
            {t('collection.raritySection').toUpperCase()}
          </Text>
          {RARITY_FILTERS.map((rf) => (
            <RadioOption
              key={rf}
              label={
                rf === 'all'
                  ? t('collection.allRarities')
                  : t(`rarity.${rf as PlantRarity}` as 'rarity.common')
              }
              selected={rarityFilter === rf}
              onPress={() => setRarityFilter(rf)}
            />
          ))}
        </View>

        <SortSelector
          title={t('collection.sortSection')}
          value={sortBy}
          onChange={setSortBy}
          options={[
            { value: 'default', label: t('collection.sortDefault') },
            { value: 'name', label: t('collection.sortName') },
            { value: 'rarity', label: t('collection.sortRarity') },
            { value: 'owned', label: t('collection.sortOwned') },
          ]}
        />
      </FilterSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingVertical: 0,
  },
  listContent: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingVertical: 16,
    paddingBottom: 32,
  },
  headerBlock: {
    width: '100%',
    marginBottom: 4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
  },
  row: {
    justifyContent: 'space-between',
  },
});
