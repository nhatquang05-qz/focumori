import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import {
  GameProgressBar,
  GameScreen,
  PaperPanel,
} from '@/components/game-ui';
import {
  AppHeader,
  Button,
  EmptyState,
  ProgressBar,
  SectionHeader,
  SegmentedControl,
  StatCard,
  Text,
} from '@/components/ui';
import { secondsToWholeMinutes } from '@/features/focus/duration-utils';
import { useTranslation, type TranslationKey } from '@/locales';
import {
  selectAllCompletedSessions,
  selectFocusCategories,
  selectSettings,
  useFocusStore,
  useSettingsStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

import { computeStatistics, type StatsPeriod } from './stats-calculator';

export function StatisticsScreenView() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const allCompletedSessions = useFocusStore(selectAllCompletedSessions);
  const categories = useFocusStore(selectFocusCategories);
  const settings = useSettingsStore(selectSettings);

  const [period, setPeriod] = useState<StatsPeriod>('today');
  const dailyGoalSeconds = settings?.dailyFocusGoalSeconds ?? 3600;

  const stats = useMemo(
    () => computeStatistics(allCompletedSessions, period, dailyGoalSeconds),
    [allCompletedSessions, period, dailyGoalSeconds],
  );

  const formatDuration = (seconds: number) => {
    const mins = secondsToWholeMinutes(seconds);
    return mins >= 60
      ? t('common.hoursMinutes', {
          hours: Math.floor(mins / 60),
          minutes: mins % 60,
        })
      : t('common.minutesShort', { count: mins });
  };

  const resolveCategoryName = (categoryId: string) => {
    const found = categories.find((c) => c.id === categoryId);
    if (!found) return t('categories.other');
    return found.isDefault
      ? t(found.labelKey as TranslationKey)
      : found.labelKey;
  };

  return (
    <GameScreen
      scene="notebook"
      contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}
    >
      <AppHeader title={t('statistics.title')} />

      <SegmentedControl
        value={period}
        onChange={setPeriod}
        options={[
          { value: 'today', label: t('statistics.periodToday') },
          { value: 'week', label: t('statistics.periodWeek') },
          { value: 'month', label: t('statistics.periodMonth') },
          { value: 'all', label: t('statistics.periodAll') },
        ]}
      />

      <View style={[styles.statGrid, { gap: theme.spacing.sm }]}>
        <StatCard
          label={t('statistics.totalFocused')}
          value={formatDuration(stats.totalFocusedSeconds)}
        />
        <StatCard
          label={t('statistics.completedSessions')}
          value={String(stats.completedSessionCount)}
        />
        <StatCard
          label={t('statistics.averageSession')}
          value={formatDuration(stats.averageSessionSeconds)}
        />
        <StatCard
          label={t('statistics.longestSession')}
          value={formatDuration(stats.longestSessionSeconds)}
        />
        <StatCard
          label={t('statistics.streak')}
          value={t('common.daysCount', { count: stats.streakDays })}
        />
        <StatCard
          label={t('statistics.longestStreak')}
          value={t('common.daysCount', { count: stats.longestStreakDays })}
        />
      </View>

      <PaperPanel style={{ gap: theme.spacing.sm }}>
        <SectionHeader
          title={t('statistics.dailyGoal')}
          rightSlot={
            <Text variant="label" color="primary">
              {Math.round(stats.dailyGoalProgress * 100)}%
            </Text>
          }
        />
        <GameProgressBar
          progress={stats.dailyGoalProgress}
          tone="leaf"
          accessibilityLabel={t('statistics.dailyGoal')}
        />
      </PaperPanel>

      <PaperPanel style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('statistics.chartTitle')} />
        <View style={styles.chartRow}>
          {stats.buckets.map((bucket) => (
            <View key={bucket.key} style={styles.chartCol}>
              <View
                style={[
                  styles.barTrack,
                  {
                    backgroundColor: theme.colors.focusTrack,
                    borderRadius: theme.radii.xs,
                  },
                ]}
              >
                <View
                  style={[
                    styles.barFill,
                    {
                      height: `${Math.max(bucket.seconds > 0 ? 12 : 4, Math.round(bucket.ratio * 100))}%`,
                      backgroundColor:
                        bucket.seconds > 0
                          ? theme.colors.focusActive
                          : theme.colors.border,
                      borderRadius: theme.radii.xs,
                    },
                  ]}
                />
              </View>
              <Text variant="label" color="textMuted" numberOfLines={1}>
                {bucket.label}
              </Text>
            </View>
          ))}
        </View>
      </PaperPanel>

      {/* 28-Day Activity Heatmap */}
      <PaperPanel style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('statistics.heatmapTitle')} />
        <View style={styles.heatmapGrid}>
          {stats.heatmap28Days.map((cell) => {
            const bg =
              cell.intensity === 0
                ? theme.colors.surfaceMuted
                : cell.intensity === 1
                  ? theme.colors.leafSurface
                  : cell.intensity === 2
                    ? theme.colors.borderStrong
                    : theme.colors.primary;
            return (
              <View
                key={cell.dateKey}
                accessibilityLabel={`${cell.dateKey}: ${secondsToWholeMinutes(cell.seconds)}m`}
                style={[
                  styles.heatCell,
                  { backgroundColor: bg, borderRadius: 4 },
                ]}
              />
            );
          })}
        </View>
      </PaperPanel>

      {/* Category Breakdown */}
      {stats.categoryDistribution.length > 0 ? (
        <PaperPanel style={{ gap: theme.spacing.sm }}>
          <SectionHeader title={t('statistics.categoriesTitle')} />
          {stats.categoryDistribution.map((entry) => (
            <View key={entry.categoryId} style={{ gap: 4 }}>
              <View style={styles.historyRow}>
                <Text variant="caption" color="textPrimary">
                  {resolveCategoryName(entry.categoryId)}
                </Text>
                <Text variant="caption" color="textSecondary">
                  {formatDuration(entry.totalSeconds)} ({entry.sessionCount})
                </Text>
              </View>
              <ProgressBar
                progress={entry.ratio}
                tone="primary"
                height={6}
                accessibilityLabel={resolveCategoryName(entry.categoryId)}
              />
            </View>
          ))}
        </PaperPanel>
      ) : null}

      <View style={[styles.historyBlock, { gap: theme.spacing.xs }]}>
        <SectionHeader
          title={t('statistics.historyTitle')}
          rightSlot={
            <Button
              label={t('statistics.viewFullHistory')}
              variant="ghost"
              onPress={() => router.push('/history')}
            />
          }
        />

        {stats.filteredSessions.length === 0 ? (
          <PaperPanel>
            <EmptyState
              visual={
                <Image
                  source={focumoriAssets.mascot_sleep}
                  resizeMode="contain"
                  style={styles.emptyMascot}
                />
              }
              title={t('statistics.emptyTitle')}
              description={t('statistics.emptyBody')}
            />
          </PaperPanel>
        ) : (
          stats.filteredSessions.slice(0, 8).map((session) => (
            <PaperPanel key={session.id} padding="sm">
              <View style={styles.historyRow}>
                <View style={styles.historyText}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {session.title ?? t('statistics.untitledSession')}
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    {new Date(session.startedAt).toLocaleDateString()}
                  </Text>
                </View>
                <Text variant="mono" color="primary">
                  {t('common.minutesShort', {
                    count: secondsToWholeMinutes(session.actualDurationSeconds),
                  })}
                </Text>
              </View>
            </PaperPanel>
          ))
        )}
      </View>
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
  periodRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chartRow: {
    width: '100%',
    height: 112,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  chartCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barTrack: {
    width: '100%',
    maxWidth: 26,
    flex: 1,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heatCell: {
    width: 22,
    height: 22,
  },
  historyBlock: {
    width: '100%',
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  historyText: {
    flex: 1,
    gap: 2,
  },
  emptyMascot: {
    width: 84,
    height: 84,
  },
});
