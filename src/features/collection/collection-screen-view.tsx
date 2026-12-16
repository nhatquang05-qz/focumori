import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import {
  GameCurrencyHUD,
  GameFilterSheet,
  GameProgressBar,
  GameRadio,
  GameScreen,
  PaperPanel,
} from '@/components/game-ui';
import {
  AppHeader,
  CategoryTabs,
  EmptyState,
  FilterButton,
  SegmentedControl,
  SortSelector,
  Text,
} from '@/components/ui';
import { GARDEN_ITEM_CATALOG_SPECS } from '@/constants/balancing';
import {
  BOTANICAL_CATEGORIES,
  getBotanicalCategoryForPlant,
} from '@/constants/botanical-categories';
import { useTranslation, type TranslationKey } from '@/locales';
import {
  selectInventoryItems,
  selectPlantCatalog,
  selectUnlockedSpecies,
  selectUserPlants,
  useGardenStore,
  useInventoryStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

import {
  countActiveCollectionFilters,
  filterAndSortCollectionItems,
  normalizeAvailabilityForTab,
  type BotanicalCategoryFilter,
  type CollectionAvailabilityFilter,
  type CollectionSortBy,
  type CollectionTab,
  type FilterableCollectionEntry,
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
  categoryLabel: string;
  statusLabel: string;
  navigable: boolean;
}

const BOTANICAL_FILTERS: readonly BotanicalCategoryFilter[] = [
  'all',
  ...BOTANICAL_CATEGORIES,
];

export function CollectionScreenView() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();

  const plantCatalog = useGardenStore(selectPlantCatalog);
  const unlockedSpecies = useGardenStore(selectUnlockedSpecies);
  const userPlants = useGardenStore(selectUserPlants);
  const gardenItems = useGardenStore((s) => s.gardenItems);
  const inventoryItems = useInventoryStore(selectInventoryItems);

  const [tab, setTab] = useState<CollectionTab>('plants');
  const [availability, setAvailability] =
    useState<CollectionAvailabilityFilter>('all');
  const [botanicalFilter, setBotanicalFilter] =
    useState<BotanicalCategoryFilter>('all');
  const [sortBy, setSortBy] = useState<CollectionSortBy>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const handleTabChange = (next: CollectionTab) => {
    setTab(next);
    setAvailability((prev) => normalizeAvailabilityForTab(next, prev));
    if (next === 'decorations') {
      setBotanicalFilter('all');
    }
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
      tab === 'decorations'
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
              botanicalCategory: 'ornamental',
              categoryLabel:
                spec.itemType === 'decoration'
                  ? t('garden.invTabDecorations')
                  : t('garden.invTabTerrain'),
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
            const botanicalCat = getBotanicalCategoryForPlant(plant.slug);
            return {
              id: plant.id,
              name: getLocalizedPlantName(plant.slug, locale),
              botanicalCategory: botanicalCat,
              categoryLabel: t(`botanical.${botanicalCat}` as TranslationKey),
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
      category: tab,
      availability,
      botanicalCategory: botanicalFilter,
      sortBy,
      searchQuery,
    });
  }, [
    tab,
    availability,
    botanicalFilter,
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

  const activeFilterCount = countActiveCollectionFilters(
    tab === 'plants' ? botanicalFilter : 'all',
    sortBy,
  );
  const progressRatio =
    plantCatalog.length > 0 ? discoveredSpeciesCount / plantCatalog.length : 0;

  const availabilityOptions =
    tab === 'plants'
      ? [
          { value: 'all' as const, label: t('collection.filterAll') },
          { value: 'grown' as const, label: t('collection.filterOwned') },
          { value: 'available' as const, label: t('collection.filterUnlocked') },
          { value: 'locked' as const, label: t('collection.filterLocked') },
        ]
      : [
          { value: 'all' as const, label: t('collection.filterAll') },
          { value: 'grown' as const, label: t('collection.filterOwned') },
          { value: 'locked' as const, label: t('collection.filterLocked') },
        ];

  return (
    <GameScreen
      scene="notebook"
      scrollable={false}
      contentContainerStyle={styles.screen}
    >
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
              rightSlot={<GameCurrencyHUD />}
            />

            <PaperPanel padding="sm" style={{ gap: theme.spacing.xs }}>
              <Text variant="caption" color="textSecondary">
                {t('collection.progressLabel', {
                  discovered: discoveredSpeciesCount,
                  total: plantCatalog.length,
                  unlocked: unlockedSpeciesCount,
                })}
              </Text>
              <GameProgressBar
                progress={progressRatio}
                tone="leaf"
                accessibilityLabel={t('collection.title')}
              />
            </PaperPanel>

            <CategoryTabs
              tabs={[
                { value: 'plants', label: t('collection.tabPlants') },
                { value: 'decorations', label: t('collection.tabDecorations') },
              ]}
              value={tab}
              onChange={handleTabChange}
            />

            <SegmentedControl
              options={availabilityOptions}
              value={availability}
              onChange={setAvailability}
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
            categoryLabel={item.categoryLabel}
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

      <GameFilterSheet
        visible={filterSheetOpen}
        title={t('collection.filterSheetTitle')}
        onClose={() => setFilterSheetOpen(false)}
        canReset={activeFilterCount > 0}
        onReset={() => {
          setBotanicalFilter('all');
          setSortBy('default');
        }}
      >
        {tab === 'plants' ? (
          <View style={{ gap: theme.spacing.xs }}>
            <Text variant="label" color="textSecondary">
              {t('collection.categorySection').toUpperCase()}
            </Text>
            {BOTANICAL_FILTERS.map((cat) => (
              <GameRadio
                key={cat}
                label={
                  cat === 'all'
                    ? t('botanical.all')
                    : t(`botanical.${cat}` as TranslationKey)
                }
                selected={botanicalFilter === cat}
                onPress={() => setBotanicalFilter(cat)}
              />
            ))}
          </View>
        ) : null}

        <SortSelector
          title={t('collection.sortSection')}
          value={sortBy}
          onChange={setSortBy}
          options={[
            { value: 'default', label: t('collection.sortDefault') },
            { value: 'name', label: t('collection.sortName') },
            { value: 'owned', label: t('collection.sortOwned') },
          ]}
        />
      </GameFilterSheet>
    </GameScreen>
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
    paddingVertical: 14,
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
