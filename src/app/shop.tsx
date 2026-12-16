import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import {
  AppHeader,
  Card,
  Chip,
  CurrencyDisplay,
  EmptyState,
  Screen,
  Text,
} from '@/components/ui';
import {
  getPlantPreviewImage,
  UPCOMING_PREVIEW_DECORATIONS,
  UPCOMING_PREVIEW_PLANTS,
} from '@/features/collection/plant-assets';
import { PlantCard } from '@/features/collection/plant-card';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

type ShopTab = 'seeds' | 'plants' | 'decorations';

export default function ShopScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const [tab, setTab] = useState<ShopTab>('seeds');

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader
        title={t('shop.title')}
        showBack
        rightSlot={<CurrencyDisplay />}
      />

      <Card variant="muted">
        <Text variant="caption" color="textSecondary">
          {t('shop.upcomingBanner')}
        </Text>
      </Card>

      <View style={[styles.tabRow, { gap: theme.spacing.xs }]}>
        <Chip
          label={t('shop.tabSeeds')}
          selected={tab === 'seeds'}
          onPress={() => setTab('seeds')}
        />
        <Chip
          label={t('shop.tabPlants')}
          selected={tab === 'plants'}
          onPress={() => setTab('plants')}
        />
        <Chip
          label={t('shop.tabDecorations')}
          selected={tab === 'decorations'}
          onPress={() => setTab('decorations')}
        />
      </View>

      {tab === 'decorations' ? (
        <View style={[styles.grid, { gap: theme.spacing.sm }]}>
          {UPCOMING_PREVIEW_DECORATIONS.map((deco) => (
            <View key={deco.id} style={styles.gridItem}>
              <PlantCard
                name={t(deco.nameKey)}
                rarity={deco.rarity}
                imageSource={deco.source}
                statusLabel={t('common.comingSoon')}
                isUnlocked={false}
                isPreview
              />
            </View>
          ))}
        </View>
      ) : tab === 'plants' ? (
        <View style={[styles.grid, { gap: theme.spacing.sm }]}>
          {UPCOMING_PREVIEW_PLANTS.map((plant) => (
            <View key={plant.id} style={styles.gridItem}>
              <PlantCard
                name={t(plant.nameKey)}
                rarity={plant.rarity}
                imageSource={getPlantPreviewImage(plant.slug)}
                statusLabel={t('common.comingSoon')}
                isUnlocked={false}
                isPreview
              />
            </View>
          ))}
        </View>
      ) : (
        <Card variant="muted">
          <EmptyState
            visual={
              <Image
                source={focumoriAssets.ui_icons_seed}
                resizeMode="contain"
                style={styles.emptyIcon}
              />
            }
            title={t('shop.emptyTitle')}
            description={t('shop.emptyBody')}
          />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingBottom: 24,
  },
  tabRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  grid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    width: '48%',
  },
  emptyIcon: {
    width: 56,
    height: 56,
  },
});
