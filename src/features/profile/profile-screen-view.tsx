import { useState } from 'react';
import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { DevDiagnosticsPanel } from '@/components/dev-diagnostics-panel';
import {
  AppHeader,
  Card,
  CurrencyDisplay,
  ModalSheet,
  ProgressBar,
  Screen,
  SectionHeader,
  SettingsRow,
  StatCard,
  Text,
} from '@/components/ui';
import { requiredExpForNextLevel } from '@/constants/balancing';
import { useTranslation } from '@/locales';
import {
  selectCompletedSummary,
  selectGardenItems,
  selectUserProfile,
  useFocusStore,
  useGardenStore,
  useUserStore,
  useWalletStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

export function ProfileScreenView() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const completedSummary = useFocusStore(selectCompletedSummary);
  const gardenItems = useGardenStore(selectGardenItems);
  const recentTransactions = useWalletStore((s) => s.recentTransactions);
  const [walletOpen, setWalletOpen] = useState(false);
  const [devModalOpen, setDevModalOpen] = useState(false);

  const displayName = profile?.displayName ?? 'Gardener';
  const level = profile?.level ?? 1;
  const experience = profile?.experience ?? 0;
  const requiredExp = requiredExpForNextLevel(level);

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader title={t('profile.title')} rightSlot={<CurrencyDisplay />} />

      <Card variant="elevated" style={{ gap: theme.spacing.sm }}>
        <View style={[styles.profileRow, { gap: theme.spacing.md }]}>
          <View
            style={[
              styles.avatarFrame,
              {
                backgroundColor: theme.colors.surfaceMuted,
                borderColor: theme.colors.borderStrong,
                borderRadius: theme.radii.full,
              },
            ]}
          >
            <Image
              source={focumoriAssets.mascot_portrait}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
              style={styles.avatar}
            />
          </View>
          <View style={styles.identityBlock}>
            <Text variant="title" numberOfLines={1}>
              {displayName}
            </Text>
            <Text variant="subheading" color="primary">
              {t('profile.levelLabel', { level })}
            </Text>
            <Text variant="caption" color="textSecondary">
              {t('profile.expLabel', { exp: experience, required: requiredExp })}
            </Text>
          </View>
        </View>

        <ProgressBar
          progress={Math.min(1, experience / Math.max(1, requiredExp))}
          tone="primary"
          accessibilityLabel={t('profile.expLabel', {
            exp: experience,
            required: requiredExp,
          })}
        />
      </Card>

      <View style={[styles.summaryRow, { gap: theme.spacing.sm }]}>
        <StatCard
          label={t('profile.focusSummary')}
          value={String(completedSummary.totalCompletedCount)}
        />
        <StatCard
          label={t('profile.gardenSummary')}
          value={String(gardenItems.length)}
        />
      </View>

      <View style={[styles.shortcuts, { gap: theme.spacing.xs }]}>
        <SectionHeader title={t('profile.shortcutsTitle')} />

        <SettingsRow
          title={t('profile.walletTitle')}
          subtitle={t('profile.walletSubtitle')}
          iconSource={focumoriAssets.ui_icons_leaf}
          onPress={() => setWalletOpen(true)}
        />
        <SettingsRow
          title={t('profile.historyTitle')}
          subtitle={t('profile.historySubtitle')}
          iconSource={focumoriAssets.ui_icons_stats}
          onPress={() => router.push('/history')}
        />
        <SettingsRow
          title={t('profile.rewardsTitle')}
          subtitle={t('profile.rewardsSubtitle')}
          iconSource={focumoriAssets.ui_icons_daily}
          onPress={() => router.push('/rewards')}
        />
        <SettingsRow
          title={t('profile.achievementsTitle')}
          subtitle={t('profile.achievementsSubtitle')}
          iconSource={focumoriAssets.ui_icons_trophy}
          onPress={() => router.push('/achievements')}
        />
        <SettingsRow
          title={t('profile.settingsTitle')}
          subtitle={t('profile.settingsSubtitle')}
          iconSource={focumoriAssets.ui_icons_settings}
          onPress={() => router.push('/settings')}
        />

        {__DEV__ ? (
          <SettingsRow
            title={t('profile.devToolsTitle')}
            subtitle={t('profile.devToolsSubtitle')}
            iconSource={focumoriAssets.ui_icons_star}
            onPress={() => setDevModalOpen(true)}
          />
        ) : null}
      </View>

      {/* Wallet & Transaction Ledger Sheet */}
      <ModalSheet
        visible={walletOpen}
        title={t('currency.walletTitle')}
        onClose={() => setWalletOpen(false)}
      >
        <CurrencyDisplay />
        <Text variant="caption" color="textSecondary">
          {t('currency.leaf')}: {t('currency.leafDesc')}
        </Text>
        <Text variant="caption" color="textSecondary">
          {t('currency.dew')}: {t('currency.dewDesc')}
        </Text>
        <SectionHeader title={t('currency.recentTransactions')} />
        <ScrollView style={styles.ledgerScroll} showsVerticalScrollIndicator={false}>
          {recentTransactions.length === 0 ? (
            <Text variant="caption" color="textMuted">
              {t('currency.noTransactions')}
            </Text>
          ) : (
            <View style={{ gap: 6 }}>
              {recentTransactions.map((tx) => (
                <View key={tx.id} style={styles.txRow}>
                  <View style={styles.txInfo}>
                    <Text variant="caption" color="textPrimary">
                      {tx.reason.replace(/_/g, ' ')}
                    </Text>
                    <Text variant="label" color="textMuted">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text
                    variant="mono"
                    color={tx.direction === 'credit' ? 'success' : 'error'}
                  >
                    {tx.direction === 'credit' ? '+' : '-'}
                    {tx.amount}{' '}
                    {tx.currency === 'leaf'
                      ? t('currency.leaf')
                      : t('currency.dew')}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </ModalSheet>

      {__DEV__ ? (
        <ModalSheet
          visible={devModalOpen}
          title={t('profile.devToolsTitle')}
          onClose={() => setDevModalOpen(false)}
        >
          <DevDiagnosticsPanel />
        </ModalSheet>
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
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarFrame: {
    width: 76,
    height: 76,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: 68,
    height: 68,
  },
  identityBlock: {
    flex: 1,
    gap: 2,
  },
  summaryRow: {
    width: '100%',
    flexDirection: 'row',
  },
  shortcuts: {
    width: '100%',
  },
  ledgerScroll: {
    maxHeight: 240,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  txInfo: {
    flex: 1,
  },
});
