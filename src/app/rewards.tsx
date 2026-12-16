import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  Chip,
  CurrencyDisplay,
  ProgressBar,
  Screen,
  SectionHeader,
  Text,
  Toast,
} from '@/components/ui';
import { DAILY_LOGIN_REWARDS } from '@/constants/balancing';
import {
  claimDailyLoginReward,
  claimDailyMission,
  claimStreakMilestone,
  evaluateRewardsDashboard,
  type RewardsDashboardState,
} from '@/features/rewards/rewards-service';
import { useTranslation } from '@/locales';
import { useWalletStore } from '@/stores';
import { useAppTheme } from '@/theme';

export default function RewardsScreen() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();
  const reloadWallet = useWalletStore((s) => s.reloadWallet);

  const [dashboard, setDashboard] = useState<RewardsDashboardState | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    const next = await evaluateRewardsDashboard();
    setDashboard(next);
  }, []);

  useEffect(() => {
    let active = true;
    void evaluateRewardsDashboard().then((next) => {
      if (active) setDashboard(next);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleClaimLogin = async () => {
    if (busyKey) return;
    setBusyKey('login');
    try {
      await claimDailyLoginReward();
      await Promise.all([reloadWallet(), loadDashboard()]);
      setToast({ message: t('rewards.claimSuccess'), tone: 'success' });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : 'Unable to claim.',
        tone: 'error',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimMission = async (missionId: string) => {
    if (busyKey) return;
    setBusyKey(missionId);
    try {
      await claimDailyMission(missionId);
      await Promise.all([reloadWallet(), loadDashboard()]);
      setToast({ message: t('rewards.claimSuccess'), tone: 'success' });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : 'Unable to claim.',
        tone: 'error',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimStreak = async (milestoneId: string) => {
    if (busyKey) return;
    setBusyKey(milestoneId);
    try {
      await claimStreakMilestone(milestoneId);
      await Promise.all([reloadWallet(), loadDashboard()]);
      setToast({ message: t('rewards.claimSuccess'), tone: 'success' });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : 'Unable to claim.',
        tone: 'error',
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader
        title={t('rewards.title')}
        showBack
        rightSlot={<CurrencyDisplay />}
      />

      {toast ? (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onDismiss={() => setToast(null)}
        />
      ) : null}

      {dashboard ? (
        <>
          {/* 7-Day Login Rewards */}
          <Card variant="elevated" style={{ gap: theme.spacing.sm }}>
            <SectionHeader
              title={t('rewards.dailyLoginTitle')}
              subtitle={t('rewards.dailyLoginSubtitle')}
            />
            <View style={[styles.daysGrid, { gap: theme.spacing.xs }]}>
              {DAILY_LOGIN_REWARDS.map((reward) => {
                const isClaimedDay =
                  !dashboard.dailyLogin.canClaimToday &&
                  reward.day <= dashboard.dailyLogin.currentDay;
                const isNextDay =
                  dashboard.dailyLogin.canClaimToday &&
                  reward.day === dashboard.dailyLogin.nextClaimDay;

                return (
                  <View
                    key={reward.day}
                    style={[
                      styles.dayTile,
                      {
                        backgroundColor: isNextDay
                          ? theme.colors.leafSurface
                          : theme.colors.surfaceMuted,
                        borderColor: isNextDay
                          ? theme.colors.primary
                          : theme.colors.border,
                        borderRadius: theme.radii.sm,
                      },
                    ]}
                  >
                    <Text variant="label" color="textSecondary">
                      {t('rewards.dayLabel', { day: reward.day })}
                    </Text>
                    <Text variant="caption" color="textPrimary">
                      {reward.leaf > 0 ? `${reward.leaf}L` : ''}
                      {reward.leaf > 0 && reward.dew > 0 ? ' ' : ''}
                      {reward.dew > 0 ? `${reward.dew}D` : ''}
                    </Text>
                    {isClaimedDay ? (
                      <Text variant="label" color="success">
                        ✓
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
            <Button
              label={
                dashboard.dailyLogin.canClaimToday
                  ? `${t('common.claim')} (${t('rewards.dayLabel', { day: dashboard.dailyLogin.nextClaimDay })})`
                  : t('common.claimed')
              }
              disabled={!dashboard.dailyLogin.canClaimToday}
              loading={busyKey === 'login'}
              fullWidth
              onPress={() => {
                void handleClaimLogin();
              }}
            />
          </Card>

          {/* Daily Missions */}
          <View style={{ width: '100%', gap: theme.spacing.xs }}>
            <SectionHeader title={t('rewards.dailyMissionsTitle')} />
            {dashboard.dailyMissions.map((mission) => {
              const title =
                locale === 'vi' ? mission.spec.titleVi : mission.spec.titleEn;
              const rewardText =
                mission.spec.rewardLeaf > 0
                  ? `+${mission.spec.rewardLeaf} ${t('currency.leaf')}`
                  : `+${mission.spec.rewardDew} ${t('currency.dew')}`;

              return (
                <Card key={mission.spec.id} padding="sm" style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <View style={styles.missionInfo}>
                      <Text variant="bodyStrong">{title}</Text>
                      <Text variant="caption" color="textSecondary">
                        {Math.min(mission.currentValue, mission.spec.target)} /{' '}
                        {mission.spec.target} · {rewardText}
                      </Text>
                    </View>
                    {mission.claimed ? (
                      <Chip label={t('common.claimed')} tone="success" />
                    ) : (
                      <Button
                        label={t('common.claim')}
                        disabled={!mission.completed}
                        loading={busyKey === mission.spec.id}
                        onPress={() => {
                          void handleClaimMission(mission.spec.id);
                        }}
                      />
                    )}
                  </View>
                  <ProgressBar
                    progress={mission.currentValue / mission.spec.target}
                    tone={mission.completed ? 'success' : 'focus'}
                    accessibilityLabel={title}
                  />
                </Card>
              );
            })}
          </View>

          {/* Streaks */}
          <Card style={{ gap: theme.spacing.sm }}>
            <SectionHeader
              title={t('rewards.streakTitle')}
              subtitle={t('rewards.streakCurrent', {
                current: dashboard.currentStreak,
                best: dashboard.longestStreak,
              })}
            />
            {dashboard.streakMilestones.map((m) => (
              <View key={m.id} style={styles.rowBetween}>
                <View style={styles.missionInfo}>
                  <Text variant="bodyStrong">
                    {t('common.daysCount', { count: m.days })}
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    +{m.rewardLeaf} {t('currency.leaf')} · +{m.rewardDew}{' '}
                    {t('currency.dew')}
                  </Text>
                </View>
                {m.claimed ? (
                  <Chip label={t('common.claimed')} tone="success" />
                ) : (
                  <Button
                    label={t('common.claim')}
                    disabled={!m.unlocked}
                    loading={busyKey === m.id}
                    onPress={() => {
                      void handleClaimStreak(m.id);
                    }}
                  />
                )}
              </View>
            ))}
          </Card>
        </>
      ) : null}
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
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayTile: {
    minWidth: 68,
    flexGrow: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  missionInfo: {
    flex: 1,
    gap: 2,
  },
});
