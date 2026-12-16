import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import {
  BotanicalFrame,
  GameButton,
  GameScreen,
  IllustratedBadge,
  PaperPanel,
} from '@/components/game-ui';
import { mapErrorToFriendlyMessage, popupApi } from '@/components/popup';
import {
  AppHeader,
  EmptyState,
  SectionHeader,
  StatusBadge,
  Text,
} from '@/components/ui';
import { getBotanicalCategoryForPlant } from '@/constants/botanical-categories';
import { resolvePlantDetailById } from '@/features/collection/plant-assets';
import { secondsToWholeMinutes } from '@/features/focus/duration-utils';
import { unlockPlantSpecies } from '@/features/shop/shop-service';
import { useTranslation, type TranslationKey } from '@/locales';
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
      <GameScreen
        scene="notebook"
        contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}
      >
        <AppHeader title={t('plantDetail.title')} showBack />
        <PaperPanel>
          <EmptyState
            title={t('plantDetail.notFoundTitle')}
            description={t('plantDetail.notFoundBody')}
            actionLabel={t('common.back')}
            onAction={() => router.back()}
          />
        </PaperPanel>
      </GameScreen>
    );
  }

  const displayName = locale === 'vi' ? detail.nameVi : detail.nameEn;
  const displayDesc = locale === 'vi' ? detail.descVi : detail.descEn;
  const matureStage = detail.stages[detail.stages.length - 1];
  const botanicalCat = getBotanicalCategoryForPlant(detail.slug);

  const handleUnlock = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await unlockPlantSpecies(detail.id);
      await Promise.all([reloadGarden(), reloadWallet()]);
      popupApi.celebrate({
        kind: 'plant_unlock',
        title: displayName,
        subtitle: t('shop.unlockSuccess', { name: displayName }),
        badgeText: t('common.unlocked'),
        imageSource: matureStage.source,
      });
    } catch (error) {
      popupApi.error(mapErrorToFriendlyMessage(error, locale));
    } finally {
      setBusy(false);
    }
  };

  return (
    <GameScreen
      scene="notebook"
      contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}
    >
      <AppHeader title={displayName} showBack />

      <BotanicalFrame padding="lg" style={[styles.heroCard, { gap: theme.spacing.sm }]}>
        <Image
          source={matureStage.source}
          resizeMode="contain"
          accessibilityLabel={displayName}
          style={styles.heroImage}
        />

        <View style={[styles.badgeRow, { gap: theme.spacing.xs }]}>
          <IllustratedBadge
            label={t(`botanical.${botanicalCat}` as TranslationKey)}
            tone="leaf"
          />
          <StatusBadge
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
      </BotanicalFrame>

      <PaperPanel style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('plantDetail.growthStages')} />
        <View style={[styles.stageRow, { gap: theme.spacing.xs }]}>
          {detail.stages.map((stage) => (
            <View key={stage.stage} style={styles.stageCell}>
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
      </PaperPanel>

      <PaperPanel style={{ gap: theme.spacing.sm }}>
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
          <GameButton
            label={`${t('plantDetail.unlockNow')} (${detail.unlockCostLeaf} ${t('currency.leaf')}${detail.unlockCostDew > 0 ? ` · ${detail.unlockCostDew} ${t('currency.dew')}` : ''})`}
            loading={busy}
            fullWidth
            onPress={() => {
              void handleUnlock();
            }}
          />
        ) : null}
      </PaperPanel>
    </GameScreen>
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
  heroImage: {
    width: 120,
    height: 120,
    alignSelf: 'center',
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
    paddingVertical: 6,
    gap: 4,
  },
  stageImage: {
    width: 54,
    height: 54,
  },
});
