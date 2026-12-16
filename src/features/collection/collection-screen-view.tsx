import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Chip,
  CurrencyDisplay,
  EmptyState,
  ProgressBar,
  Screen,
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
  getGardenItemImage,
  getLocalizedItemName,
  getLocalizedPlantName,
  getPlantPreviewImage,
} from './plant-assets';
import { PlantCard } from './plant-card';

type CollectionCategory = 'plants' | 'decorations';
type OwnershipFilter = 'all' | 'owned' | 'unlocked';
type RarityFilter = 'all' | PlantRarity;

interface CollectionGridItem {
  id: string;
  name: string;
  rarity: PlantRarity;
  imageSource: ReturnType<typeof getPlantPreviewImage>;
  statusLabel: string;
  isUnlocked: boolean;
  isPreview: boolean;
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
  const [filter, setFilter] = useState<OwnershipFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');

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
    if (category === 'decorations') {
      const list = GARDEN_ITEM_CATALOG_SPECS.map((spec) => {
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
          imageSource: getGardenItemImage(spec.id),
          statusLabel:
            totalOwned > 0
              ? t('collection.ownedCount', { count: totalOwned })
              : `${spec.costLeaf} ${t('currency.leaf')}`,
          isUnlocked: totalOwned > 0,
          isPreview: totalOwned === 0,
          navigable: false,
        };
      });

      return list.filter((item) => {
        if (filter === 'owned' && !item.isUnlocked) return false;
        if (rarityFilter !== 'all' && item.rarity !== rarityFilter) return false;
        return true;
      });
    }

    const plantItems: CollectionGridItem[] = plantCatalog.map((plant) => {
      const count = ownedByCatalogId.get(plant.id) ?? 0;
      const isUnlocked = plant.isStarter || unlockedSet.has(plant.id);
      return {
        id: plant.id,
        name: getLocalizedPlantName(plant.slug, locale),
        rarity: plant.rarity,
        imageSource: getPlantPreviewImage(plant.slug),
        statusLabel:
          count > 0
            ? t('collection.ownedCount', { count })
            : isUnlocked
              ? t('collection.unlockedNotGrown')
              : t('collection.lockedLabel'),
        isUnlocked,
        isPreview: !isUnlocked,
        navigable: true,
      };
    });

    return plantItems.filter((item) => {
      if (filter === 'owned' && (ownedByCatalogId.get(item.id) ?? 0) === 0) {
        return false;
      }
      if (filter === 'unlocked' && !item.isUnlocked) {
        return false;
      }
      if (rarityFilter !== 'all' && item.rarity !== rarityFilter) {
        return false;
      }
      return true;
    });
  }, [
    category,
    filter,
    rarityFilter,
    plantCatalog,
    ownedByCatalogId,
    unlockedSet,
    inventoryItems,
    gardenItems,
    locale,
    t,
  ]);

  const progressRatio =
    plantCatalog.length > 0 ? discoveredSpeciesCount / plantCatalog.length : 0;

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

            <View style={[styles.filterRow, { gap: theme.spacing.xs }]}>
              <Chip
                label={t('collection.tabPlants')}
                selected={category === 'plants'}
                onPress={() => setCategory('plants')}
              />
              <Chip
                label={t('collection.tabDecorations')}
                selected={category === 'decorations'}
                onPress={() => setCategory('decorations')}
              />
            </View>

            <View style={[styles.filterRow, { gap: theme.spacing.xs }]}>
              <Chip
                label={t('collection.filterAll')}
                selected={filter === 'all'}
                onPress={() => setFilter('all')}
              />
              <Chip
                label={t('collection.filterOwned')}
                selected={filter === 'owned'}
                onPress={() => setFilter('owned')}
              />
              {category === 'plants' ? (
                <Chip
                  label={t('collection.filterUnlocked')}
                  selected={filter === 'unlocked'}
                  onPress={() => setFilter('unlocked')}
                />
              ) : null}
            </View>

            <View style={[styles.filterRow, { gap: theme.spacing.xs }]}>
              {RARITY_FILTERS.map((rf) => (
                <Chip
                  key={rf}
                  label={
                    rf === 'all'
                      ? t('collection.filterAll')
                      : t(`rarity.${rf}` as 'rarity.common')
                  }
                  selected={rarityFilter === rf}
                  onPress={() => setRarityFilter(rf)}
                />
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <PlantCard
            name={item.name}
            rarity={item.rarity}
            imageSource={item.imageSource}
            statusLabel={item.statusLabel}
            isUnlocked={item.isUnlocked}
            isPreview={item.isPreview}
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
    paddingVertical: 20,
    paddingBottom: 32,
  },
  headerBlock: {
    width: '100%',
    marginBottom: 4,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  row: {
    justifyContent: 'space-between',
  },
});
