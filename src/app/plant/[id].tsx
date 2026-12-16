import { router, useLocalSearchParams } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Card,
  Chip,
  EmptyState,
  RarityBadge,
  Screen,
  SectionHeader,
  Text,
} from '@/components/ui';
import { resolvePlantDetailById } from '@/features/collection/plant-assets';
import { secondsToWholeMinutes } from '@/features/focus/duration-utils';
import { useTranslation } from '@/locales';
import { selectPlantCatalog, useGardenStore } from '@/stores';
import { useAppTheme } from '@/theme';

export default function PlantDetailScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string | string[] }>();

  const plantId = Array.isArray(params.id) ? params.id[0] : params.id;
  const plantCatalog = useGardenStore(selectPlantCatalog);
  const userPlants = useGardenStore((state) => state.userPlants);

  const detail = resolvePlantDetailById(plantId, plantCatalog, userPlants);

  if (!detail) {
    return (
      <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
        <AppHeader title={t('plantDetail.title')} showBack />
        <Card variant="muted">
          <EmptyState
            title={t('plantDetail.notFoundTitle')}
            description={t('plantDetail.notFoundBody')}
            actionLabel={t('common.back')}
            onAction={() => router.back()}
          />
        </Card>
      </Screen>
    );
  }

  const matureStage = detail.stages[detail.stages.length - 1];

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader title={t(detail.nameKey)} showBack />

      <Card variant="elevated" style={[styles.heroCard, { gap: theme.spacing.sm }]}>
        <View
          style={[
            styles.heroArtBox,
            {
              backgroundColor: theme.colors.surfaceMuted,
              borderRadius: theme.radii.lg,
            },
          ]}
        >
          <Image
            source={matureStage.source}
            resizeMode="contain"
            accessibilityLabel={t(detail.nameKey)}
            style={styles.heroImage}
          />
        </View>

        <View style={[styles.badgeRow, { gap: theme.spacing.xs }]}>
          <RarityBadge rarity={detail.rarity} />
          <Chip
            label={
              detail.isCatalogEntry
                ? t('collection.starterTag')
                : t('collection.upcomingTag')
            }
            tone={detail.isCatalogEntry ? 'primary' : 'warning'}
          />
        </View>

        <Text variant="body" color="textSecondary" align="center">
          {t(detail.descriptionKey)}
        </Text>
        <Text variant="caption" color="textMuted" align="center">
          {t('plantDetail.baseGrowth', {
            minutes: secondsToWholeMinutes(detail.baseGrowthSeconds),
          })}
        </Text>
      </Card>

      <Card style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('plantDetail.growthStages')} />
        <View style={[styles.stageRow, { gap: theme.spacing.xs }]}>
          {detail.stages.map((stage) => (
            <View
              key={stage.stage}
              style={[
                styles.stageCell,
                {
                  backgroundColor: theme.colors.surfaceMuted,
                  borderRadius: theme.radii.sm,
                },
              ]}
            >
              <Image
                source={stage.source}
                resizeMode="contain"
                accessibilityLabel={t(stage.labelKey)}
                style={styles.stageImage}
              />
              <Text variant="caption" color="textSecondary" align="center">
                {t(stage.labelKey)}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <Card variant="muted" style={{ gap: theme.spacing.xs }}>
        <SectionHeader title={t('plantDetail.ownershipSection')} />
        <Text variant="body" color="textSecondary">
          {!detail.isCatalogEntry
            ? t('plantDetail.upcomingSummary')
            : detail.ownedCount > 0
              ? t('plantDetail.ownedSummary', { count: detail.ownedCount })
              : t('plantDetail.notOwnedSummary')}
        </Text>
      </Card>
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
  heroCard: {
    alignItems: 'center',
  },
  heroArtBox: {
    width: 148,
    height: 148,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: 116,
    height: 116,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  stageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stageCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 4,
  },
  stageImage: {
    width: 54,
    height: 54,
  },
});
