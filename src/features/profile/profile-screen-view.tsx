import { useState } from 'react';
import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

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
import { useTranslation } from '@/locales';
import {
  selectFocusSessionCount,
  selectGardenItems,
  selectUserProfile,
  useFocusStore,
  useGardenStore,
  useUserStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

export function ProfileScreenView() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const focusSessionCount = useFocusStore(selectFocusSessionCount);
  const gardenItems = useGardenStore(selectGardenItems);
  const [devModalOpen, setDevModalOpen] = useState(false);

  const displayName = profile?.displayName ?? 'Gardener';
  const level = profile?.level ?? 1;
  const experience = profile?.experience ?? 0;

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
              {t('profile.levelLabel', { level })} ·{' '}
              {t('profile.expLabel', { exp: experience })}
            </Text>
            <Text variant="caption" color="textMuted">
              {t('profile.expNote')}
            </Text>
          </View>
        </View>

        <ProgressBar
          progress={experience > 0 ? Math.min(1, (experience % 100) / 100) : 0}
          tone="primary"
          accessibilityLabel={t('profile.expLabel', { exp: experience })}
        />
      </Card>

      <View style={[styles.summaryRow, { gap: theme.spacing.sm }]}>
        <StatCard
          label={t('profile.focusSummary')}
          value={String(focusSessionCount)}
        />
        <StatCard
          label={t('profile.gardenSummary')}
          value={String(gardenItems.length)}
        />
      </View>

      <View style={[styles.shortcuts, { gap: theme.spacing.xs }]}>
        <SectionHeader title={t('profile.shortcutsTitle')} />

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
});
