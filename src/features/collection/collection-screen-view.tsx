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
import { useTranslation, type TranslationKey } from '@/locales';
import { selectPlantCatalog, useGardenStore } from '@/stores';
import { useAppTheme } from '@/theme';
import type { PlantRarity } from '@/types';

import {
  getPlantPreviewImage,
  UPCOMING_PREVIEW_DECORATIONS,
  UPCOMING_PREVIEW_PLANTS,
} from './plant-assets';
import { PlantCard } from './plant-card';

type CollectionCategory = 'plants' | 'decorations';
type OwnershipFilter = 'all' | 'owned';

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

export function CollectionScreenView() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const plantCatalog = useGardenStore(selectPlantCatalog);
  const userPlants = useGardenStore((state) => state.userPlants);

  const [category, setCategory] = useState<CollectionCategory>('plants');
  const [filter, setFilter] = useState<OwnershipFilter>('all');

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

  const ownedCatalogSpeciesCount = useMemo(
    () =>
      plantCatalog.filter((entry) => (ownedByCatalogId.get(entry.id) ?? 0) > 0)
        .length,
    [plantCatalog, ownedByCatalogId],
  );

  const items = useMemo<CollectionGridItem[]>(() => {
    if (category === 'decorations') {
      if (filter === 'owned') {
        return [];
      }
      return UPCOMING_PREVIEW_DECORATIONS.map((deco) => ({
        id: deco.id,
        name: t(deco.nameKey),
        rarity: deco.rarity,
        imageSource: deco.source,
        statusLabel: t('collection.upcomingTag'),
        isUnlocked: false,
        isPreview: true,
        navigable: false,
      }));
    }

    const starterItems: CollectionGridItem[] = plantCatalog.map((plant) => {
      const count = ownedByCatalogId.get(plant.id) ?? 0;
      return {
        id: plant.id,
        name: t(plant.nameKey as TranslationKey),
        rarity: plant.rarity,
        imageSource: getPlantPreviewImage(plant.slug),
        statusLabel:
          count > 0
            ? t('collection.ownedCount', { count })
            : t('collection.lockedLabel'),
        isUnlocked: count > 0,
        isPreview: false,
        navigable: true,
      };
    });

    if (filter === 'owned') {
      return starterItems.filter((item) => item.isUnlocked);
    }

    const previewItems: CollectionGridItem[] = UPCOMING_PREVIEW_PLANTS.map(
      (preview) => ({
        id: preview.id,
        name: t(preview.nameKey),
        rarity: preview.rarity,
        imageSource: getPlantPreviewImage(preview.slug),
        statusLabel: t('collection.upcomingTag'),
        isUnlocked: false,
        isPreview: true,
        navigable: true,
      }),
    );

    return [...starterItems, ...previewItems];
  }, [category, filter, plantCatalog, ownedByCatalogId, t]);

  const progressRatio =
    plantCatalog.length > 0
      ? ownedCatalogSpeciesCount / plantCatalog.length
      : 0;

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
          <View style={[styles.headerBlock, { gap: theme.spacing.md }]}>
            <AppHeader
              title={t('collection.title')}
              rightSlot={<CurrencyDisplay />}
            />

            <View style={{ gap: theme.spacing.xs }}>
              <Text variant="caption" color="textSecondary">
                {t('collection.progressLabel', {
                  owned: ownedCatalogSpeciesCount,
                  total: plantCatalog.length,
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
            title={
              category === 'decorations'
                ? t('collection.decorationsEmptyTitle')
                : t('collection.emptyOwnedTitle')
            }
            description={
              category === 'decorations'
                ? t('collection.decorationsEmptyBody')
                : t('collection.emptyOwnedBody')
            }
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
