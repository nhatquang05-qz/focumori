import { useState } from 'react';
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
  Toast,
} from '@/components/ui';
import {
  getPlantPreviewImage,
  getPlantStagesForSlug,
} from '@/features/collection/plant-assets';
import { useTranslation, type TranslationKey } from '@/locales';
import {
  selectActiveBreak,
  selectActiveFocusSession,
  selectCompletedSummary,
  selectFocusCategories,
  selectFocusIsOperating,
  selectFocusOperationError,
  selectLastCancelledSession,
  selectLastCompletedSession,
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
import { FocusSessionSummary } from './focus-session-summary';
import type { BreakKind } from './focus-timer-types';
import { MascotPanel } from './mascot-panel';
import type { MoriAnimationMode } from './mori-animator';
import { TimerRing } from './timer-ring';
import { useFocusTimer } from './use-focus-timer';

const STAGE_LABEL_KEYS: Record<1 | 2 | 3 | 4, TranslationKey> = {
  1: 'plants.stages.seedling',
  2: 'plants.stages.sprout',
  3: 'plants.stages.young',
  4: 'plants.stages.mature',
};

export function FocusScreenView() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const settings = useSettingsStore(selectSettings);
  const categories = useFocusStore(selectFocusCategories);
  const activeSession = useFocusStore(selectActiveFocusSession);
  const completedSummary = useFocusStore(selectCompletedSummary);
  const lastCompletedSession = useFocusStore(selectLastCompletedSession);
  const lastCancelledSession = useFocusStore(selectLastCancelledSession);
  const activeBreak = useFocusStore(selectActiveBreak);
  const isOperating = useFocusStore(selectFocusIsOperating);
  const operationError = useFocusStore(selectFocusOperationError);
  const startSession = useFocusStore((state) => state.startSession);
  const pauseSession = useFocusStore((state) => state.pauseSession);
  const resumeSession = useFocusStore((state) => state.resumeSession);
  const cancelSession = useFocusStore((state) => state.cancelSession);
  const startBreak = useFocusStore((state) => state.startBreak);
  const skipOrCancelBreak = useFocusStore((state) => state.skipOrCancelBreak);
  const dismissCompletedSummary = useFocusStore(
    (state) => state.dismissCompletedSummary,
  );
  const dismissCancelledNotice = useFocusStore(
    (state) => state.dismissCancelledNotice,
  );
  const clearError = useFocusStore((state) => state.clearError);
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
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const { focusSnapshot, breakSnapshot } = useFocusTimer(selectedMinutes * 60);

  const isSessionActive =
    activeSession !== null &&
    (activeSession.status === 'running' || activeSession.status === 'paused');
  const isRunning = activeSession?.status === 'running';
  const isPaused = activeSession?.status === 'paused';
  const isBreakActive = activeBreak !== null && !isSessionActive;

  const effectiveCategoryId = isSessionActive
    ? activeSession.categoryId
    : selectedCategoryId;
  const effectivePlantId = isSessionActive
    ? activeSession.plantCatalogId
    : selectedPlantId;

  const activeCategory =
    categories.find((c) => c.id === effectiveCategoryId) ??
    categories[0] ??
    null;
  const activePlant =
    plantCatalog.find((p) => p.id === effectivePlantId) ??
    plantCatalog[0] ??
    null;

  const activeCategoryLabel = activeCategory
    ? t(activeCategory.labelKey as TranslationKey)
    : t('categories.study');
  const activePlantName = activePlant
    ? t(activePlant.nameKey as TranslationKey)
    : t('plants.clover.name');
  const activePlantSlug = activePlant?.slug ?? 'clover';
  const activePlantStages = getPlantStagesForSlug(activePlantSlug);

  const dailyGoalSeconds = settings?.dailyFocusGoalSeconds ?? 3600;
  const dailyGoalProgress = Math.min(
    1,
    completedSummary.todayCompletedSeconds / Math.max(1, dailyGoalSeconds),
  );

  const shortBreakSeconds = settings?.shortBreakSeconds ?? 300;
  const longBreakSeconds = settings?.longBreakSeconds ?? 900;

  const moriMode: MoriAnimationMode = isRunning
    ? 'running'
    : isPaused || isBreakActive
      ? 'paused'
      : lastCancelledSession
        ? 'cancelled'
        : 'idle';

  const mascotHint = isRunning
    ? t('focus.encouragingRunning')
    : isPaused
      ? t('focus.encouragingPaused')
      : isBreakActive
        ? t('focus.encouragingBreak')
        : lastCancelledSession
          ? t('focus.encouragingCancelled')
          : t('focus.mascotHint');

  const handleStartFocus = async () => {
    try {
      await startSession({
        durationMinutes: selectedMinutes,
        categoryId: activeCategory?.id ?? null,
        plantCatalogId: activePlant?.id ?? null,
        title: activeCategoryLabel,
      });
    } catch {
      // Error surfaced via useFocusStore.operationError toast.
    }
  };

  const handlePause = async () => {
    try {
      await pauseSession();
    } catch {
      // Error surfaced via toast.
    }
  };

  const handleResume = async () => {
    try {
      await resumeSession();
    } catch {
      // Error surfaced via toast.
    }
  };

  const handleConfirmCancel = async () => {
    setCancelConfirmOpen(false);
    try {
      await cancelSession();
    } catch {
      // Error surfaced via toast.
    }
  };

  const handleStartBreak = (kind: BreakKind) => {
    const duration = kind === 'short' ? shortBreakSeconds : longBreakSeconds;
    startBreak(kind, duration);
  };

  const summaryCategory = lastCompletedSession
    ? categories.find((c) => c.id === lastCompletedSession.categoryId)
    : null;
  const summaryPlant = lastCompletedSession
    ? plantCatalog.find((p) => p.id === lastCompletedSession.plantCatalogId)
    : null;

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader showLogo rightSlot={<CurrencyDisplay />} />

      {operationError ? (
        <Toast
          message={operationError}
          tone="error"
          onDismiss={clearError}
        />
      ) : null}

      {lastCancelledSession && !isSessionActive && !isBreakActive ? (
        <Toast
          message={t('focus.encouragingCancelled')}
          tone="info"
          onDismiss={dismissCancelledNotice}
        />
      ) : null}

      <MascotPanel
        greeting={t('focus.greeting', {
          name: profile?.displayName ?? 'Gardener',
        })}
        hint={mascotHint}
        mode={moriMode}
      />

      {isSessionActive || isBreakActive ? (
        <View style={styles.statusPillRow}>
          <Chip
            label={
              isRunning
                ? t('focus.statusRunning')
                : isPaused
                  ? t('focus.statusPaused')
                  : activeBreak?.kind === 'long'
                    ? t('focus.statusBreakLong')
                    : t('focus.statusBreakShort')
            }
            tone={isRunning ? 'success' : isPaused ? 'warning' : 'primary'}
          />
        </View>
      ) : null}

      <View style={styles.ringSection}>
        {isBreakActive && breakSnapshot ? (
          <TimerRing
            remainingSeconds={breakSnapshot.remainingSeconds}
            progress={breakSnapshot.progress}
            fallbackImageSource={focumoriAssets.mascot_break}
            subtitle={
              activeBreak.kind === 'long'
                ? t('focus.statusBreakLong')
                : t('focus.statusBreakShort')
            }
            tone="break"
          />
        ) : (
          <TimerRing
            remainingSeconds={focusSnapshot.remainingSeconds}
            progress={focusSnapshot.progress}
            plantStages={activePlantStages}
            growthStage={isSessionActive ? focusSnapshot.growthStage : 4}
            subtitle={`${activePlantName} · ${activeCategoryLabel}`}
            stageLabel={
              isSessionActive
                ? t('focus.stageBadge', {
                    stage: focusSnapshot.growthStage,
                    label: t(STAGE_LABEL_KEYS[focusSnapshot.growthStage]),
                  })
                : undefined
            }
            tone={isPaused ? 'paused' : 'focus'}
          />
        )}
      </View>

      {isSessionActive ? (
        <View style={[styles.controlRow, { gap: theme.spacing.sm }]}>
          {isRunning ? (
            <Button
              label={t('focus.pause')}
              variant="secondary"
              loading={isOperating}
              onPress={() => {
                void handlePause();
              }}
              style={styles.controlButton}
            />
          ) : (
            <Button
              label={t('focus.resume')}
              variant="primary"
              loading={isOperating}
              onPress={() => {
                void handleResume();
              }}
              style={styles.controlButton}
            />
          )}
          <Button
            label={t('focus.cancelSession')}
            variant="outline"
            disabled={isOperating}
            onPress={() => setCancelConfirmOpen(true)}
            style={styles.controlButton}
          />
        </View>
      ) : isBreakActive ? (
        <Button
          label={t('focus.skipBreak')}
          variant="outline"
          fullWidth
          onPress={skipOrCancelBreak}
        />
      ) : (
        <>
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
                source={getPlantPreviewImage(activePlantSlug)}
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
                  completed: secondsToWholeMinutes(
                    completedSummary.todayCompletedSeconds,
                  ),
                  target: secondsToWholeMinutes(dailyGoalSeconds),
                })}
              </Text>
            </View>
            <ProgressBar
              progress={dailyGoalProgress}
              tone="focus"
              accessibilityLabel={t('focus.dailyGoalTitle')}
            />
          </View>

          <Button
            label={t('focus.startFocus')}
            variant="primary"
            loading={isOperating}
            fullWidth
            onPress={() => {
              void handleStartFocus();
            }}
          />
        </>
      )}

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
        visible={cancelConfirmOpen}
        title={t('focus.cancelConfirmTitle')}
        onClose={() => setCancelConfirmOpen(false)}
      >
        <Text variant="body" color="textSecondary">
          {t('focus.cancelConfirmBody')}
        </Text>
        <View style={[styles.controlRow, { gap: theme.spacing.xs }]}>
          <Button
            label={t('focus.keepFocusing')}
            variant="outline"
            onPress={() => setCancelConfirmOpen(false)}
            style={styles.controlButton}
          />
          <Button
            label={t('focus.cancelConfirmAction')}
            variant="danger"
            onPress={() => {
              void handleConfirmCancel();
            }}
            style={styles.controlButton}
          />
        </View>
      </ModalSheet>

      <FocusSessionSummary
        session={lastCompletedSession}
        categoryLabel={
          summaryCategory
            ? t(summaryCategory.labelKey as TranslationKey)
            : activeCategoryLabel
        }
        plantName={
          summaryPlant
            ? t(summaryPlant.nameKey as TranslationKey)
            : activePlantName
        }
        plantSlug={summaryPlant?.slug ?? activePlantSlug}
        shortBreakMinutes={secondsToWholeMinutes(shortBreakSeconds)}
        longBreakMinutes={secondsToWholeMinutes(longBreakSeconds)}
        onFinish={dismissCompletedSummary}
        onStartBreak={handleStartBreak}
      />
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
  statusPillRow: {
    width: '100%',
    alignItems: 'center',
  },
  ringSection: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  controlRow: {
    width: '100%',
    flexDirection: 'row',
  },
  controlButton: {
    flex: 1,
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
