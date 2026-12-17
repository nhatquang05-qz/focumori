import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { focumoriAssets, gardenArt } from '@/assets/focumori';
import {
  BotanicalTimer,
  GameButton,
  GameCurrencyHUD,
  GameIconButton,
  GameProgressBar,
  GameScreen,
  IllustratedBackground,
  IllustratedBadge,
  PaperPanel,
} from '@/components/game-ui';
import { mapErrorToFriendlyMessage, popupApi } from '@/components/popup';
import {
  AppHeader,
  Button,
  ModalSheet,
  RadioOption,
  SelectionRow,
  StatusBadge,
  Text,
} from '@/components/ui';
import { getBotanicalCategoryForPlant } from '@/constants/botanical-categories';
import {
  getLocalizedPlantDescription,
  getLocalizedPlantName,
  getPlantPreviewImage,
  getPlantStagesForSlug,
} from '@/features/collection/plant-assets';
import { useTranslation, type TranslationKey } from '@/locales';
import {
  AMBIENT_SOUND_TRACKS,
  pauseAllAmbientSounds,
  playSoundCue,
  setAmbientTracksPlaying,
  setFocusKeepAwake,
  triggerHaptic,
  type AmbientSoundId,
} from '@/services/audio-service';
import {
  cancelBreakNotification,
  cancelScheduledNotification,
  scheduleBreakCompletionNotification,
  scheduleFocusCompletionNotification,
} from '@/services/notifications-service';
import {
  selectActiveBreak,
  selectActiveFocusSession,
  selectCompletedSummary,
  selectFocusCategories,
  selectFocusIsOperating,
  selectFocusOperationError,
  selectLastCancelledSession,
  selectLastCompletedSession,
  selectLastRewardReceipt,
  selectPlantCatalog,
  selectSettings,
  selectUnlockedSpecies,
  selectUserProfile,
  useFocusStore,
  useGardenStore,
  useSettingsStore,
  useUserStore,
} from '@/stores';
import { useAppTheme } from '@/theme';
import type { FocusMode } from '@/types';

import { DurationSelector } from './duration-selector';
import { secondsToWholeMinutes } from './duration-utils';
import { FocusSessionSummary } from './focus-session-summary';
import type { BreakKind } from './focus-timer-types';
import { MascotPanel } from './mascot-panel';
import type { MoriAnimationMode } from './mori-animator';
import { useFocusTimer } from './use-focus-timer';

const STAGE_LABEL_KEYS: Record<1 | 2 | 3 | 4, TranslationKey> = {
  1: 'plants.stages.seedling',
  2: 'plants.stages.sprout',
  3: 'plants.stages.young',
  4: 'plants.stages.mature',
};

const MODE_OPTIONS: readonly {
  mode: FocusMode;
  labelKey: TranslationKey;
  defaultMinutes: number | null;
}[] = [
  { mode: 'quick', labelKey: 'focus.modeQuick', defaultMinutes: 15 },
  { mode: 'pomodoro', labelKey: 'focus.modePomodoro', defaultMinutes: 25 },
  { mode: 'deep', labelKey: 'focus.modeDeep', defaultMinutes: 50 },
  { mode: 'long', labelKey: 'focus.modeLong', defaultMinutes: 90 },
  { mode: 'stopwatch', labelKey: 'focus.modeStopwatch', defaultMinutes: null },
];

type ActiveConfigSheet =
  | null
  | 'mode'
  | 'category'
  | 'plant'
  | 'details'
  | 'ambient';

export function FocusScreenView() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const settings = useSettingsStore(selectSettings);
  const categories = useFocusStore(selectFocusCategories);
  const activeSession = useFocusStore(selectActiveFocusSession);
  const completedSummary = useFocusStore(selectCompletedSummary);
  const lastCompletedSession = useFocusStore(selectLastCompletedSession);
  const lastRewardReceipt = useFocusStore(selectLastRewardReceipt);
  const lastCancelledSession = useFocusStore(selectLastCancelledSession);
  const activeBreak = useFocusStore(selectActiveBreak);
  const isOperating = useFocusStore(selectFocusIsOperating);
  const operationError = useFocusStore(selectFocusOperationError);
  const startSession = useFocusStore((state) => state.startSession);
  const pauseSession = useFocusStore((state) => state.pauseSession);
  const resumeSession = useFocusStore((state) => state.resumeSession);
  const finishStopwatch = useFocusStore((state) => state.finishStopwatch);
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
  const unlockedSpecies = useGardenStore(selectUnlockedSpecies);

  const unlockedSet = useMemo(
    () => new Set(unlockedSpecies.map((u) => u.plantCatalogId)),
    [unlockedSpecies],
  );
  const selectablePlants = useMemo(
    () => plantCatalog.filter((p) => p.isStarter || unlockedSet.has(p.id)),
    [plantCatalog, unlockedSet],
  );

  const defaultMinutes = secondsToWholeMinutes(
    settings?.focusDurationSeconds ?? 1500,
  );
  const [selectedMode, setSelectedMode] = useState<FocusMode>('pomodoro');
  const [overrideMinutes, setOverrideMinutes] = useState<number | null>(null);
  const selectedMinutes = overrideMinutes ?? defaultMinutes;

  const [taskTitle, setTaskTitle] = useState('');
  const [sessionNote, setSessionNote] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    categories[0]?.id ?? null,
  );
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(
    selectablePlants[0]?.id ?? null,
  );
  const [selectedAmbientIds, setSelectedAmbientIds] = useState<AmbientSoundId[]>(
    () =>
      settings?.ambientSoundId
        ? [settings.ambientSoundId as AmbientSoundId]
        : [],
  );
  const [activeSheet, setActiveSheet] = useState<ActiveConfigSheet>(null);
  const [fullscreenMode, setFullscreenMode] = useState(false);
  const [scheduledNotifId, setScheduledNotifId] = useState<string | null>(null);

  const { focusSnapshot, breakSnapshot } = useFocusTimer(selectedMinutes * 60);

  const isSessionActive =
    activeSession !== null &&
    (activeSession.status === 'running' || activeSession.status === 'paused');
  const isRunning = activeSession?.status === 'running';
  const isPaused = activeSession?.status === 'paused';
  const isStopwatchActive =
    isSessionActive && activeSession.focusMode === 'stopwatch';
  const isBreakActive = activeBreak !== null && !isSessionActive;

  const soundEnabled = settings?.soundEnabled ?? true;
  const hapticsEnabled = settings?.hapticsEnabled ?? true;
  const keepAwakeEnabled = settings?.keepAwakeEnabled ?? false;
  const notificationsEnabled = settings?.notificationsEnabled ?? true;
  const ambientVolume = settings?.ambientVolume ?? 0.5;
  const reduceMotionPref = settings?.reduceMotionEnabled ?? false;

  // Surface store errors via floating overlay popup instead of inline layout-shifting banners.
  useEffect(() => {
    if (operationError) {
      popupApi.error(mapErrorToFriendlyMessage(operationError, locale));
      clearError();
    }
  }, [operationError, locale, clearError]);

  useEffect(() => {
    if (lastCancelledSession && !isSessionActive && !isBreakActive) {
      popupApi.info(t('focus.encouragingCancelled'));
      dismissCancelledNotice();
    }
  }, [lastCancelledSession, isSessionActive, isBreakActive, dismissCancelledNotice, t]);

  useEffect(() => {
    void setFocusKeepAwake(isRunning && keepAwakeEnabled);
    return () => {
      void setFocusKeepAwake(false);
    };
  }, [isRunning, keepAwakeEnabled]);

  useEffect(() => {
    if (isRunning && selectedAmbientIds.length > 0) {
      void setAmbientTracksPlaying(selectedAmbientIds, ambientVolume, true);
    } else {
      pauseAllAmbientSounds();
    }
  }, [isRunning, selectedAmbientIds, ambientVolume]);

  useEffect(() => {
    if (lastCompletedSession) {
      void playSoundCue('complete', soundEnabled);
      void triggerHaptic('success', hapticsEnabled);
    }
  }, [lastCompletedSession, soundEnabled, hapticsEnabled]);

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
    selectablePlants[0] ??
    plantCatalog[0] ??
    null;

  const resolveCategoryLabel = (cat: typeof activeCategory): string => {
    if (!cat) return t('categories.study');
    return cat.isDefault
      ? t(cat.labelKey as TranslationKey)
      : cat.labelKey;
  };

  const activeCategoryLabel = resolveCategoryLabel(activeCategory);
  const activePlantSlug = activePlant?.slug ?? 'clover';
  const activePlantName = getLocalizedPlantName(activePlantSlug, locale);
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
      : 'idle';

  const mascotHint = isRunning
    ? t('focus.encouragingRunning')
    : isPaused
      ? t('focus.encouragingPaused')
      : isBreakActive
        ? t('focus.encouragingBreak')
        : t('focus.mascotHint');

  const modeSummaryLabel = (() => {
    if (selectedMode === 'stopwatch') {
      return t('focus.modeStopwatch');
    }
    const found = MODE_OPTIONS.find((m) => m.mode === selectedMode);
    const modeLabel = found ? t(found.labelKey) : t('focus.modeCustom');
    return `${modeLabel} · ${t('common.minutesShort', { count: selectedMinutes })}`;
  })();

  const ambientSummaryLabel =
    selectedAmbientIds.length > 0
      ? t('focus.ambientActive', { count: selectedAmbientIds.length })
      : t('focus.ambientOff');

  const handleSelectMode = (mode: FocusMode, mins: number | null) => {
    setSelectedMode(mode);
    if (mins !== null) {
      setOverrideMinutes(mins);
    }
  };

  const handleToggleAmbient = (id: AmbientSoundId) => {
    setSelectedAmbientIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleStartFocus = async () => {
    try {
      const result = await startSession({
        durationMinutes: selectedMinutes,
        focusMode: selectedMode,
        categoryId: activeCategory?.id ?? null,
        plantCatalogId: activePlant?.id ?? null,
        title: taskTitle.trim() || activeCategoryLabel,
        sessionNote: sessionNote.trim() || null,
      });

      void playSoundCue('start', soundEnabled);
      void triggerHaptic('medium', hapticsEnabled);

      if (selectedMode !== 'stopwatch') {
        const notifId = await scheduleFocusCompletionNotification({
          previousNotificationId: scheduledNotifId,
          remainingSeconds: result.session.plannedDurationSeconds,
          title: t('focus.notifCompleteTitle'),
          body: t('focus.notifCompleteBody'),
          enabled: notificationsEnabled,
        });
        setScheduledNotifId(notifId);
      }
    } catch {
      // Handled via operationError effect -> floating popup.
    }
  };

  const handlePause = async () => {
    try {
      await cancelScheduledNotification(scheduledNotifId);
      setScheduledNotifId(null);
      await pauseSession();
      void playSoundCue('pause', soundEnabled);
      void triggerHaptic('light', hapticsEnabled);
    } catch {
      // Handled via floating popup.
    }
  };

  const handleResume = async () => {
    try {
      const result = await resumeSession();
      void playSoundCue('start', soundEnabled);
      void triggerHaptic('light', hapticsEnabled);

      if (
        result?.activeSession &&
        result.activeSession.focusMode !== 'stopwatch'
      ) {
        const remaining =
          result.activeSession.plannedDurationSeconds -
          result.activeSession.actualDurationSeconds;
        const notifId = await scheduleFocusCompletionNotification({
          previousNotificationId: scheduledNotifId,
          remainingSeconds: remaining,
          title: t('focus.notifCompleteTitle'),
          body: t('focus.notifCompleteBody'),
          enabled: notificationsEnabled,
        });
        setScheduledNotifId(notifId);
      }
    } catch {
      // Handled via floating popup.
    }
  };

  const handleFinishStopwatch = async () => {
    try {
      setFullscreenMode(false);
      await finishStopwatch();
    } catch {
      // Handled via floating popup.
    }
  };

  const handlePromptCancel = () => {
    setFullscreenMode(false);
    popupApi.confirm({
      title: t('focus.cancelConfirmTitle'),
      message: t('focus.cancelConfirmBody'),
      cancelLabel: t('focus.keepFocusing'),
      confirmLabel: t('focus.cancelConfirmAction'),
      destructive: true,
      onConfirm: async () => {
        await cancelScheduledNotification(scheduledNotifId);
        setScheduledNotifId(null);
        await cancelSession();
        void triggerHaptic('warning', hapticsEnabled);
      },
    });
  };

  const handleStartBreak = (kind: BreakKind) => {
    const duration = kind === 'short' ? shortBreakSeconds : longBreakSeconds;
    startBreak(kind, duration);
    void playSoundCue('break', soundEnabled);
    void scheduleBreakCompletionNotification({
      remainingSeconds: duration,
      title: t('focus.notifBreakTitle'),
      body: t('focus.notifBreakBody'),
      enabled: notificationsEnabled,
    });
  };

  const handleSkipBreak = () => {
    void cancelBreakNotification();
    skipOrCancelBreak();
  };

  const summaryCategory = lastCompletedSession
    ? categories.find((c) => c.id === lastCompletedSession.categoryId)
    : null;
  const summaryPlant = lastCompletedSession
    ? plantCatalog.find((p) => p.id === lastCompletedSession.plantCatalogId)
    : null;

  const displayedTimerSeconds = isStopwatchActive
    ? focusSnapshot.elapsedSeconds
    : focusSnapshot.remainingSeconds;

  const inputStyle = [
    styles.input,
    theme.typography.body,
    {
      minHeight: 48,
      borderRadius: theme.radii.md,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      color: theme.colors.textPrimary,
      paddingHorizontal: theme.spacing.sm,
    },
  ];

  return (
    <GameScreen
      scene="meadow"
      contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}
    >
      {/* 1. Compact Header with Illustrated Currency HUD */}
      <AppHeader showLogo rightSlot={<GameCurrencyHUD />} />

      {/* 2. Hero Timer & Selected Plant */}
      <View style={[styles.heroBlock, { gap: theme.spacing.sm }]}>
        {isSessionActive || isBreakActive ? (
          <View style={[styles.statusRow, { gap: theme.spacing.xs }]}>
            <StatusBadge
              label={
                isStopwatchActive
                  ? t('focus.statusStopwatch')
                  : isRunning
                    ? t('focus.statusRunning')
                    : isPaused
                      ? t('focus.statusPaused')
                      : activeBreak?.kind === 'long'
                        ? t('focus.statusBreakLong')
                        : t('focus.statusBreakShort')
              }
              tone={isRunning ? 'success' : isPaused ? 'warning' : 'info'}
            />
            {isSessionActive ? (
              <GameIconButton
                accessibilityLabel={t('focus.fullscreenEnter')}
                iconSource={gardenArt.ui_controls_expand}
                onPress={() => setFullscreenMode(true)}
              />
            ) : null}
          </View>
        ) : null}

        {isBreakActive && breakSnapshot ? (
          <BotanicalTimer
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
          <BotanicalTimer
            remainingSeconds={displayedTimerSeconds}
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

        <MascotPanel
          greeting={t('focus.greeting', {
            name: profile?.displayName ?? 'Gardener',
          })}
          hint={mascotHint}
          mode={moriMode}
          active={!reduceMotionPref}
        />
      </View>

      {/* 3. Primary Action */}
      {isSessionActive ? (
        <View style={[styles.actionsBlock, { gap: theme.spacing.xs }]}>
          <View style={[styles.controlRow, { gap: theme.spacing.sm }]}>
            {isRunning ? (
              <GameButton
                label={t('focus.pause')}
                variant="wood"
                loading={isOperating}
                onPress={() => {
                  void handlePause();
                }}
                style={styles.controlButton}
              />
            ) : (
              <GameButton
                label={t('focus.resume')}
                variant="primary"
                loading={isOperating}
                onPress={() => {
                  void handleResume();
                }}
                style={styles.controlButton}
              />
            )}

            {isStopwatchActive ? (
              <GameButton
                label={t('focus.finishStopwatch')}
                variant="primary"
                loading={isOperating}
                onPress={() => {
                  void handleFinishStopwatch();
                }}
                style={styles.controlButton}
              />
            ) : (
              <GameButton
                label={t('focus.cancelSession')}
                variant="parchment"
                disabled={isOperating}
                onPress={handlePromptCancel}
                style={styles.controlButton}
              />
            )}
          </View>

          {isStopwatchActive ? (
            <Button
              label={t('focus.cancelSession')}
              variant="ghost"
              disabled={isOperating}
              onPress={handlePromptCancel}
            />
          ) : null}

          <SelectionRow
            label={t('focus.ambientLabel')}
            value={ambientSummaryLabel}
            onPress={() => setActiveSheet('ambient')}
          />
        </View>
      ) : isBreakActive ? (
        <GameButton
          label={t('focus.skipBreak')}
          variant="parchment"
          fullWidth
          onPress={handleSkipBreak}
        />
      ) : (
        <>
          <GameButton
            label={t('focus.startFocus')}
            variant="primary"
            loading={isOperating}
            fullWidth
            onPress={() => {
              void handleStartFocus();
            }}
          />

          {/* 4. Secondary Configuration Rows (Sheet-based, calm & uncluttered) */}
          <View style={[styles.configGroup, { gap: theme.spacing.xs }]}>
            <SelectionRow
              label={t('focus.modeAndDuration')}
              value={modeSummaryLabel}
              onPress={() => setActiveSheet('mode')}
            />
            <SelectionRow
              label={t('focus.plantLabel')}
              value={activePlantName}
              leading={
                <Image
                  source={getPlantPreviewImage(activePlantSlug)}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                  style={styles.rowThumb}
                />
              }
              onPress={() => setActiveSheet('plant')}
            />
            <SelectionRow
              label={t('focus.categoryLabel')}
              value={activeCategoryLabel}
              onPress={() => setActiveSheet('category')}
            />
            <SelectionRow
              label={t('focus.sessionDetails')}
              value={taskTitle.trim() || t('focus.noNote')}
              onPress={() => setActiveSheet('details')}
            />
            <SelectionRow
              label={t('focus.ambientLabel')}
              value={ambientSummaryLabel}
              onPress={() => setActiveSheet('ambient')}
            />
          </View>
        </>
      )}

      {/* 5. Compact Daily Goal Parchment Bar */}
      <PaperPanel padding="sm" style={{ gap: theme.spacing.xs }}>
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
        <GameProgressBar
          progress={dailyGoalProgress}
          tone="leaf"
          accessibilityLabel={t('focus.dailyGoalTitle')}
        />
      </PaperPanel>

      {/* Distraction-Free Full Screen Focus Modal (exiting never stops the session) */}
      <Modal
        visible={fullscreenMode && isSessionActive}
        animationType={reduceMotionPref ? 'none' : 'fade'}
        onRequestClose={() => setFullscreenMode(false)}
      >
        <IllustratedBackground variant="meadow">
          <SafeAreaView
            style={[
              styles.fullscreenContainer,
              { padding: theme.spacing.xl },
            ]}
          >
            <View style={styles.fullscreenTop}>
              <GameButton
                label={t('focus.fullscreenExit')}
                variant="parchment"
                onPress={() => setFullscreenMode(false)}
              />
            </View>
            <View style={[styles.fullscreenCenter, { gap: theme.spacing.lg }]}>
              <BotanicalTimer
                remainingSeconds={displayedTimerSeconds}
                progress={focusSnapshot.progress}
                plantStages={activePlantStages}
                growthStage={focusSnapshot.growthStage}
                subtitle={`${activePlantName} · ${activeCategoryLabel}`}
                stageLabel={t('focus.stageBadge', {
                  stage: focusSnapshot.growthStage,
                  label: t(STAGE_LABEL_KEYS[focusSnapshot.growthStage]),
                })}
                tone={isPaused ? 'paused' : 'focus'}
              />
              <Text variant="body" color="textSecondary" align="center">
                {mascotHint}
              </Text>
            </View>
            <View style={[styles.controlRow, { gap: theme.spacing.sm }]}>
              {isRunning ? (
                <GameButton
                  label={t('focus.pause')}
                  variant="wood"
                  onPress={() => {
                    void handlePause();
                  }}
                  style={styles.controlButton}
                />
              ) : (
                <GameButton
                  label={t('focus.resume')}
                  variant="primary"
                  onPress={() => {
                    void handleResume();
                  }}
                  style={styles.controlButton}
                />
              )}
              <GameButton
                label={
                  isStopwatchActive
                    ? t('focus.finishStopwatch')
                    : t('focus.cancelSession')
                }
                variant={isStopwatchActive ? 'primary' : 'parchment'}
                onPress={() => {
                  if (isStopwatchActive) {
                    void handleFinishStopwatch();
                  } else {
                    handlePromptCancel();
                  }
                }}
                style={styles.controlButton}
              />
            </View>
          </SafeAreaView>
        </IllustratedBackground>
      </Modal>

      {/* Sheet: Mode & Duration */}
      <ModalSheet
        visible={activeSheet === 'mode'}
        title={t('focus.modeAndDuration')}
        onClose={() => setActiveSheet(null)}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <View style={{ gap: theme.spacing.sm }}>
            <View style={{ gap: theme.spacing.xs }}>
              {MODE_OPTIONS.map((opt) => (
                <RadioOption
                  key={opt.mode}
                  label={t(opt.labelKey)}
                  subtitle={
                    opt.defaultMinutes !== null
                      ? t('common.minutesShort', { count: opt.defaultMinutes })
                      : t('focus.stopwatchHint')
                  }
                  selected={selectedMode === opt.mode}
                  onPress={() => handleSelectMode(opt.mode, opt.defaultMinutes)}
                />
              ))}
            </View>
            {selectedMode !== 'stopwatch' ? (
              <DurationSelector
                selectedMinutes={selectedMinutes}
                onSelectMinutes={(mins) => {
                  setOverrideMinutes(mins);
                  if (![15, 25, 50, 90].includes(mins)) {
                    setSelectedMode('custom');
                  }
                }}
              />
            ) : null}
          </View>
        </ScrollView>
        <Button label={t('common.done')} fullWidth onPress={() => setActiveSheet(null)} />
      </ModalSheet>

      {/* Sheet: Category */}
      <ModalSheet
        visible={activeSheet === 'category'}
        title={t('focus.categoryLabel')}
        onClose={() => setActiveSheet(null)}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <View style={{ gap: theme.spacing.xs }}>
            {categories.map((category) => (
              <RadioOption
                key={category.id}
                label={resolveCategoryLabel(category)}
                selected={category.id === activeCategory?.id}
                onPress={() => {
                  setSelectedCategoryId(category.id);
                  setActiveSheet(null);
                }}
              />
            ))}
          </View>
        </ScrollView>
      </ModalSheet>

      {/* Sheet: Plant Selection */}
      <ModalSheet
        visible={activeSheet === 'plant'}
        title={t('focus.choosePlant')}
        onClose={() => setActiveSheet(null)}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <View style={{ gap: theme.spacing.xs }}>
            {selectablePlants.map((plant) => {
              const isSelected = plant.id === activePlant?.id;
              return (
                <Pressable
                  key={plant.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  onPress={() => {
                    setSelectedPlantId(plant.id);
                    setActiveSheet(null);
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
                      {getLocalizedPlantName(plant.slug, locale)}
                    </Text>
                    <Text variant="caption" color="textSecondary" numberOfLines={2}>
                      {getLocalizedPlantDescription(plant.slug, locale)}
                    </Text>
                  </View>
                  <IllustratedBadge
                    label={t(
                      `botanical.${getBotanicalCategoryForPlant(plant.slug)}` as TranslationKey,
                    )}
                    tone="leaf"
                  />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </ModalSheet>

      {/* Sheet: Task Title & Note */}
      <ModalSheet
        visible={activeSheet === 'details'}
        title={t('focus.sessionDetails')}
        onClose={() => setActiveSheet(null)}
      >
        <View style={{ gap: theme.spacing.sm }}>
          <TextInput
            value={taskTitle}
            onChangeText={setTaskTitle}
            placeholder={t('focus.taskPlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            maxLength={60}
            style={inputStyle}
          />
          <TextInput
            value={sessionNote}
            onChangeText={setSessionNote}
            placeholder={t('focus.notePlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            maxLength={140}
            style={inputStyle}
          />
          <Button
            label={t('common.done')}
            fullWidth
            onPress={() => setActiveSheet(null)}
          />
        </View>
      </ModalSheet>

      {/* Sheet: Ambient Sound Mixer */}
      <ModalSheet
        visible={activeSheet === 'ambient'}
        title={t('focus.ambientLabel')}
        onClose={() => setActiveSheet(null)}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <View style={{ gap: theme.spacing.xs }}>
            {AMBIENT_SOUND_TRACKS.map((track) => {
              const selected = selectedAmbientIds.includes(track.id);
              return (
                <RadioOption
                  key={track.id}
                  label={locale === 'vi' ? track.nameVi : track.nameEn}
                  selected={selected}
                  onPress={() => handleToggleAmbient(track.id)}
                />
              );
            })}
          </View>
        </ScrollView>
        <Button
          label={t('common.done')}
          fullWidth
          onPress={() => setActiveSheet(null)}
        />
      </ModalSheet>

      {/* Completion Summary with Real Rewards */}
      <FocusSessionSummary
        session={lastCompletedSession}
        receipt={lastRewardReceipt}
        categoryLabel={resolveCategoryLabel(summaryCategory ?? activeCategory)}
        plantName={getLocalizedPlantName(
          summaryPlant?.slug ?? activePlantSlug,
          locale,
        )}
        plantSlug={summaryPlant?.slug ?? activePlantSlug}
        shortBreakMinutes={secondsToWholeMinutes(shortBreakSeconds)}
        longBreakMinutes={secondsToWholeMinutes(longBreakSeconds)}
        onAddToGarden={() => {
          dismissCompletedSummary();
          router.navigate('/(tabs)/garden');
        }}
        onFinish={dismissCompletedSummary}
        onStartBreak={handleStartBreak}
      />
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
  heroBlock: {
    width: '100%',
    alignItems: 'center',
  },
  statusRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  compactGhostBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
  },
  actionsBlock: {
    width: '100%',
  },
  controlRow: {
    width: '100%',
    flexDirection: 'row',
  },
  controlButton: {
    flex: 1,
  },
  configGroup: {
    width: '100%',
  },
  rowThumb: {
    width: 30,
    height: 30,
  },
  input: {
    width: '100%',
    borderWidth: 1,
  },
  selectorPlantImage: {
    width: 44,
    height: 44,
  },
  selectorText: {
    flex: 1,
    gap: 2,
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
  sheetScroll: {
    maxHeight: 340,
  },
  fullscreenContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  fullscreenTop: {
    alignItems: 'flex-end',
  },
  fullscreenCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
