import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import {
  AppHeader,
  Button,
  Chip,
  CurrencyDisplay,
  ModalSheet,
  ProgressBar,
  RarityBadge,
  Screen,
  Text,
} from '@/components/ui';
import { getPlantPreviewImage } from '@/features/collection/plant-assets';
import { computeStatistics } from '@/features/statistics/stats-calculator';
import { useTranslation, type TranslationKey } from '@/locales';
import {
  selectFocusCategories,
  selectPlantCatalog,
  selectSettings,
  selectUserProfile,
  useFocusStore,
  useGardenStore,
  useSettingsStore,
  useUserStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

import { DurationSelector } from './duration-selector';
import { secondsToWholeMinutes } from './duration-utils';
import { MascotPanel } from './mascot-panel';
import { TimerRing } from './timer-ring';

export function FocusScreenView() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const settings = useSettingsStore(selectSettings);
  const categories = useFocusStore(selectFocusCategories);
  const sessions = useFocusStore((state) => state.sessions);
  const plantCatalog = useGardenStore(selectPlantCatalog);

  const defaultMinutes = secondsToWholeMinutes(
    settings?.focusDurationSeconds ?? 1500,
  );
  const [overrideMinutes, setOverrideMinutes] = useState<number | null>(null);
  const selectedMinutes = overrideMinutes ?? defaultMinutes;
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    categories[0]?.id ?? null,
  );
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(
    plantCatalog[0]?.id ?? null,
  );
  const [plantSheetOpen, setPlantSheetOpen] = useState(false);
  const [startPreviewOpen, setStartPreviewOpen] = useState(false);

  const activeCategory =
    categories.find((c) => c.id === selectedCategoryId) ?? categories[0] ?? null;
  const activePlant =
    plantCatalog.find((p) => p.id === selectedPlantId) ?? plantCatalog[0] ?? null;

  const dailyGoalSeconds = settings?.dailyFocusGoalSeconds ?? 3600;
  const todayStats = useMemo(
    () => computeStatistics(sessions, 'today', dailyGoalSeconds),
    [sessions, dailyGoalSeconds],
  );

  const activeCategoryLabel = activeCategory
    ? t(activeCategory.labelKey as TranslationKey)
    : t('categories.study');
  const activePlantName = activePlant
    ? t(activePlant.nameKey as TranslationKey)
    : t('plants.clover.name');
  const activePlantImage = getPlantPreviewImage(activePlant?.slug ?? 'clover');

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader showLogo rightSlot={<CurrencyDisplay />} />

      <MascotPanel
        greeting={t('focus.greeting', {
          name: profile?.displayName ?? 'Gardener',
        })}
        hint={t('focus.mascotHint')}
        imageSource={focumoriAssets.mascot_focus}
      />

      <View style={styles.ringSection}>
        <TimerRing
          durationSeconds={selectedMinutes * 60}
          plantImageSource={activePlantImage}
          plantName={activePlantName}
          categoryLabel={activeCategoryLabel}
        />
      </View>

      <DurationSelector
        selectedMinutes={selectedMinutes}
        onSelectMinutes={setOverrideMinutes}
      />

      <View style={[styles.section, { gap: theme.spacing.xs }]}>
        <Text variant="label" color="textSecondary">
          {t('focus.categoryLabel')}
        </Text>
        <View style={[styles.chipRow, { gap: theme.spacing.xs }]}>
          {categories.map((category) => (
            <Chip
              key={category.id}
              label={t(category.labelKey as TranslationKey)}
              selected={category.id === activeCategory?.id}
              onPress={() => setSelectedCategoryId(category.id)}
            />
          ))}
        </View>
      </View>

      <View style={[styles.section, { gap: theme.spacing.xs }]}>
        <Text variant="label" color="textSecondary">
          {t('focus.plantLabel')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('focus.choosePlant')}
          onPress={() => setPlantSheetOpen(true)}
          style={({ pressed }) => [
            styles.plantSelector,
            {
              minHeight: theme.touchTarget.minHeight + 8,
              backgroundColor: pressed
                ? theme.colors.surfaceMuted
                : theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.md,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.xs,
              gap: theme.spacing.sm,
            },
          ]}
        >
          <Image
            source={activePlantImage}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            style={styles.selectorPlantImage}
          />
          <View style={styles.selectorText}>
            <Text variant="bodyStrong">{activePlantName}</Text>
            {activePlant ? <RarityBadge rarity={activePlant.rarity} /> : null}
          </View>
          <Text variant="heading" color="textMuted">
            ›
          </Text>
        </Pressable>
      </View>

      <View style={[styles.goalSection, { gap: theme.spacing.xs }]}>
        <View style={styles.goalHeader}>
          <Text variant="label" color="textSecondary">
            {t('focus.dailyGoalTitle')}
          </Text>
          <Text variant="caption" color="textSecondary">
            {t('focus.dailyGoalProgress', {
              completed: secondsToWholeMinutes(todayStats.totalFocusedSeconds),
              target: secondsToWholeMinutes(dailyGoalSeconds),
            })}
          </Text>
        </View>
        <ProgressBar
          progress={todayStats.dailyGoalProgress}
          tone="focus"
          accessibilityLabel={t('focus.dailyGoalTitle')}
        />
      </View>

      <Button
        label={t('focus.startFocus')}
        variant="primary"
        fullWidth
        onPress={() => setStartPreviewOpen(true)}
      />

      <ModalSheet
        visible={plantSheetOpen}
        title={t('focus.choosePlant')}
        onClose={() => setPlantSheetOpen(false)}
      >
        <View style={{ gap: theme.spacing.xs }}>
          {plantCatalog.map((plant) => {
            const isSelected = plant.id === activePlant?.id;
            return (
              <Pressable
                key={plant.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  setSelectedPlantId(plant.id);
                  setPlantSheetOpen(false);
                }}
                style={({ pressed }) => [
                  styles.plantOption,
                  {
                    minHeight: theme.touchTarget.minHeight + 12,
                    borderRadius: theme.radii.md,
                    borderColor: isSelected
                      ? theme.colors.primary
                      : theme.colors.border,
                    backgroundColor: isSelected
                      ? theme.colors.leafSurface
                      : pressed
                        ? theme.colors.surfaceMuted
                        : theme.colors.surface,
                    padding: theme.spacing.sm,
                    gap: theme.spacing.sm,
                  },
                ]}
              >
                <Image
                  source={getPlantPreviewImage(plant.slug)}
                  resizeMode="contain"
                  style={styles.selectorPlantImage}
                />
                <View style={styles.selectorText}>
                  <Text variant="bodyStrong">
                    {t(plant.nameKey as TranslationKey)}
                  </Text>
                  <Text variant="caption" color="textSecondary" numberOfLines={2}>
                    {t(plant.descriptionKey as TranslationKey)}
                  </Text>
                </View>
                <RarityBadge rarity={plant.rarity} />
              </Pressable>
            );
          })}
        </View>
      </ModalSheet>

      <ModalSheet
        visible={startPreviewOpen}
        title={t('focus.phase2PreviewTitle')}
        onClose={() => setStartPreviewOpen(false)}
      >
        <Text variant="body" color="textSecondary">
          {t('focus.phase2PreviewBody', {
            minutes: selectedMinutes,
            category: activeCategoryLabel,
            plant: activePlantName,
          })}
        </Text>
        <Button
          label={t('common.close')}
          fullWidth
          onPress={() => setStartPreviewOpen(false)}
        />
      </ModalSheet>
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
  ringSection: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  section: {
    width: '100%',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  plantSelector: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  selectorPlantImage: {
    width: 44,
    height: 44,
  },
  selectorText: {
    flex: 1,
    gap: 4,
  },
  goalSection: {
    width: '100%',
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  plantOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
});
