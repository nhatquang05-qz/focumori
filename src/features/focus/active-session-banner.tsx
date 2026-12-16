import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui';
import { useTranslation } from '@/locales';
import {
  selectActiveBreak,
  selectActiveFocusSession,
  useFocusStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

import { formatCountdown } from './focus-timer-calculator';
import { useFocusTimer } from './use-focus-timer';

/**
 * Lightweight active-session indicator displayed when the user navigates away
 * from the Focus tab while a focus session or break timer is active.
 */
export function ActiveSessionBanner() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  const activeSession = useFocusStore(selectActiveFocusSession);
  const activeBreak = useFocusStore(selectActiveBreak);
  const { focusSnapshot, breakSnapshot } = useFocusTimer(
    activeSession?.plannedDurationSeconds ?? 1500,
  );

  const isOnFocusTab = pathname === '/focus' || pathname === '/(tabs)/focus';
  const hasActiveFocus =
    activeSession !== null &&
    (activeSession.status === 'running' || activeSession.status === 'paused');

  if (isOnFocusTab || (!hasActiveFocus && !activeBreak)) {
    return null;
  }

  const label = hasActiveFocus
    ? activeSession.status === 'paused'
      ? t('focus.bannerPaused')
      : t('focus.bannerRunning')
    : t('focus.bannerBreak');

  const timeText = hasActiveFocus
    ? formatCountdown(focusSnapshot.remainingSeconds)
    : formatCountdown(breakSnapshot?.remainingSeconds ?? 0);

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingTop: insets.top + 6,
          paddingHorizontal: theme.spacing.md,
          backgroundColor: theme.colors.background,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${timeText}`}
        onPress={() => router.navigate('/(tabs)/focus')}
        style={({ pressed }) => [
          styles.banner,
          {
            minHeight: 48,
            borderRadius: theme.radii.md,
            backgroundColor: hasActiveFocus
              ? theme.colors.primary
              : theme.colors.focusBreak,
            paddingHorizontal: theme.spacing.md,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text variant="bodyStrong" color="textOnPrimary" numberOfLines={1}>
          {label}
        </Text>
        <Text
          variant="mono"
          color="textOnPrimary"
          style={styles.timeText}
        >
          {timeText} ›
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingBottom: 4,
  },
  banner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeText: {
    fontVariant: ['tabular-nums'],
  },
});
