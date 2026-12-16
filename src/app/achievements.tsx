import { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { mapErrorToFriendlyMessage, popupApi } from '@/components/popup';
import {
  AppHeader,
  Button,
  Card,
  CurrencyDisplay,
  ProgressBar,
  Screen,
  StatusBadge,
  Text,
} from '@/components/ui';
import {
  claimAchievementReward,
  evaluateRewardsDashboard,
  type EvaluatedAchievement,
} from '@/features/rewards/rewards-service';
import { useTranslation } from '@/locales';
import { useWalletStore } from '@/stores';
import { useAppTheme } from '@/theme';

export default function AchievementsScreen() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();
  const reloadWallet = useWalletStore((s) => s.reloadWallet);

  const [achievements, setAchievements] = useState<EvaluatedAchievement[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const dash = await evaluateRewardsDashboard();
    setAchievements(dash.achievements);
  }, []);

  useEffect(() => {
    let active = true;
    void evaluateRewardsDashboard().then((dash) => {
      if (active) setAchievements(dash.achievements);
    });
    return () => {
      active = false;
    };
  }, []);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const handleClaim = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await claimAchievementReward(id);
      await Promise.all([reloadWallet(), load()]);
      popupApi.success(t('achievements.claimSuccess'));
    } catch (error) {
      popupApi.error(mapErrorToFriendlyMessage(error, locale));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader
        title={t('achievements.title')}
        subtitle={t('achievements.progressSummary', {
          unlocked: unlockedCount,
          total: achievements.length,
        })}
        showBack
        rightSlot={<CurrencyDisplay />}
      />

      <View style={[styles.list, { gap: theme.spacing.sm }]}>
        {achievements.map((item) => {
          const title = locale === 'vi' ? item.spec.titleVi : item.spec.titleEn;
          const desc = locale === 'vi' ? item.spec.descVi : item.spec.descEn;
          const rewardParts: string[] = [];
          if (item.spec.rewardLeaf > 0) {
            rewardParts.push(`+${item.spec.rewardLeaf} ${t('currency.leaf')}`);
          }
          if (item.spec.rewardDew > 0) {
            rewardParts.push(`+${item.spec.rewardDew} ${t('currency.dew')}`);
          }

          return (
            <Card key={item.spec.id} padding="sm" style={{ gap: 8 }}>
              <View style={[styles.row, { gap: theme.spacing.sm }]}>
                <Image
                  source={focumoriAssets.ui_icons_trophy}
                  resizeMode="contain"
                  style={[styles.icon, { opacity: item.unlocked ? 1 : 0.45 }]}
                />
                <View style={styles.textBlock}>
                  <Text variant="bodyStrong">{title}</Text>
                  <Text variant="caption" color="textSecondary">
                    {desc}
                  </Text>
                  <Text variant="caption" color="primary">
                    {Math.min(item.currentValue, item.spec.target)} /{' '}
                    {item.spec.target} · {rewardParts.join(' · ')}
                  </Text>
                </View>
                {item.claimed ? (
                  <StatusBadge label={t('common.claimed')} tone="success" />
                ) : item.unlocked ? (
                  <Button
                    label={t('common.claim')}
                    loading={busyId === item.spec.id}
                    onPress={() => {
                      void handleClaim(item.spec.id);
                    }}
                  />
                ) : (
                  <StatusBadge label={t('common.locked')} tone="neutral" />
                )}
              </View>
              <ProgressBar
                progress={item.currentValue / item.spec.target}
                tone={item.unlocked ? 'success' : 'primary'}
                accessibilityLabel={title}
              />
            </Card>
          );
        })}
      </View>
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
  list: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 30,
    height: 30,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
});
