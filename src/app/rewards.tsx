import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Card,
  Chip,
  CurrencyDisplay,
  ProgressBar,
  Screen,
  SectionHeader,
  Text,
} from '@/components/ui';
import { secondsToWholeMinutes } from '@/features/focus/duration-utils';
import { computeStatistics } from '@/features/statistics/stats-calculator';
import { useTranslation } from '@/locales';
import { selectSettings, useFocusStore, useSettingsStore } from '@/stores';
import { useAppTheme } from '@/theme';

export default function RewardsScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const sessions = useFocusStore((state) => state.sessions);
  const settings = useSettingsStore(selectSettings);

  const dailyGoalSeconds = settings?.dailyFocusGoalSeconds ?? 3600;
  const todayStats = useMemo(
    () => computeStatistics(sessions, 'today', dailyGoalSeconds),
    [sessions, dailyGoalSeconds],
  );

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader
        title={t('rewards.title')}
        showBack
        rightSlot={<CurrencyDisplay />}
      />

      <Card variant="elevated" style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('rewards.dailyGoalCardTitle')} />
        <Text variant="body" color="textSecondary">
          {t('rewards.dailyGoalCardBody', {
            completed: secondsToWholeMinutes(todayStats.totalFocusedSeconds),
            target: secondsToWholeMinutes(dailyGoalSeconds),
          })}
        </Text>
        <ProgressBar
          progress={todayStats.dailyGoalProgress}
          tone="focus"
          accessibilityLabel={t('rewards.dailyGoalCardTitle')}
        />
      </Card>

      <Card style={{ gap: theme.spacing.xs }}>
        <View style={styles.rowHeader}>
          <Text variant="heading">{t('rewards.dailyRewardsTitle')}</Text>
          <Chip label={t('common.comingSoon')} tone="warning" />
        </View>
        <Text variant="body" color="textSecondary">
          {t('rewards.dailyRewardsBody')}
        </Text>
      </Card>

      <Card style={{ gap: theme.spacing.xs }}>
        <View style={styles.rowHeader}>
          <Text variant="heading">{t('rewards.achievementRewardsTitle')}</Text>
          <Chip label={t('common.comingSoon')} tone="neutral" />
        </View>
        <Text variant="body" color="textSecondary">
          {t('rewards.achievementRewardsBody')}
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
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
});
