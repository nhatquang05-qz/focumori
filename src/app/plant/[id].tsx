import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  Chip,
  EmptyState,
  RarityBadge,
  Screen,
  SectionHeader,
  Text,
  Toast,
} from '@/components/ui';
import { resolvePlantDetailById } from '@/features/collection/plant-assets';
import { secondsToWholeMinutes } from '@/features/focus/duration-utils';
import { unlockPlantSpecies } from '@/features/shop/shop-service';
import { useTranslation } from '@/locales';
import {
  selectGardenItems,
  selectPlantCatalog,
  selectUnlockedSpecies,
  selectUserPlants,
  useGardenStore,
  useWalletStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

export default function PlantDetailScreen() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string | string[] }>();

  const plantId = Array.isArray(params.id) ? params.id[0] : params.id;
  const plantCatalog = useGardenStore(selectPlantCatalog);
  const userPlants = useGardenStore(selectUserPlants);
  const unlockedSpecies = useGardenStore(selectUnlockedSpecies);
  const gardenItems = useGardenStore(selectGardenItems);
  const reloadGarden = useGardenStore((s) => s.reloadGarden);
  const reloadWallet = useWalletStore((s) => s.reloadWallet);

  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);

  const unlockedIds = unlockedSpecies.map((u) => u.plantCatalogId);
  const placedPlantIds = gardenItems
    .map((g) => g.userPlantId)
    .filter((id): id is string => Boolean(id));

  const detail = resolvePlantDetailById(
    plantId,
    plantCatalog,
    userPlants,
    unlockedIds,
    placedPlantIds,
  );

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

  const displayName = locale === 'vi' ? detail.nameVi : detail.nameEn;
  const displayDesc = locale === 'vi' ? detail.descVi : detail.descEn;
  const matureStage = detail.stages[detail.stages.length - 1];

  const handleUnlock = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await unlockPlantSpecies(detail.id);
      await Promise.all([reloadGarden(), reloadWallet()]);
      setToast({
        message: t('shop.unlockSuccess', { name: displayName }),
        tone: 'success',
      });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : 'Unable to unlock.',
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader title={displayName} showBack />

      {toast ? (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onDismiss={() => setToast(null)}
        />
      ) : null}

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
            accessibilityLabel={displayName}
            style={styles.heroImage}
          />
        </View>

        <View style={[styles.badgeRow, { gap: theme.spacing.xs }]}>
          <RarityBadge rarity={detail.rarity} />
          <Chip
            label={
              detail.isStarter
                ? t('collection.starterTag')
                : detail.isUnlocked
                  ? t('common.unlocked')
                  : t('common.levelReq', { level: detail.requiredLevel })
            }
            tone={detail.isUnlocked ? 'success' : 'warning'}
          />
        </View>

        <Text variant="body" color="textSecondary" align="center">
          {displayDesc}
        </Text>
        <Text variant="caption" color="textMuted" align="center">
          {t('plantDetail.baseGrowth', {
            minutes: secondsToWholeMinutes(detail.baseGrowthSeconds),
            min: secondsToWholeMinutes(detail.minFocusSeconds),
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

      <Card variant="muted" style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('plantDetail.ownershipSection')} />
        <Text variant="body" color="textSecondary">
          {!detail.isUnlocked
            ? t('plantDetail.lockedSummary', { level: detail.requiredLevel })
            : detail.ownedCount > 0
              ? t('plantDetail.ownedSummary', {
                  owned: detail.ownedCount,
                  placed: detail.placedCount,
                })
              : t('plantDetail.notOwnedSummary')}
        </Text>

        {!detail.isUnlocked ? (
          <Button
            label={`${t('plantDetail.unlockNow')} (${detail.unlockCostLeaf} ${t('currency.leaf')}${detail.unlockCostDew > 0 ? ` · ${detail.unlockCostDew} ${t('currency.dew')}` : ''})`}
            loading={busy}
            fullWidth
            onPress={() => {
              void handleUnlock();
            }}
          />
        ) : null}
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
