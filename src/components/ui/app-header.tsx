import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

import { Text } from './app-text';
import { IconButton } from './icon-button';

export interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  showLogo?: boolean;
  showBack?: boolean;
  onBack?: () => void;
  rightSlot?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function AppHeader({
  title,
  subtitle,
  showLogo = false,
  showBack = false,
  onBack,
  rightSlot,
  style,
}: AppHeaderProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <View
      style={[
        styles.container,
        {
          gap: theme.spacing.sm,
          paddingBottom: theme.spacing.xs,
        },
        style,
      ]}
    >
      <View style={[styles.leftGroup, { gap: theme.spacing.sm }]}>
        {showBack ? (
          <IconButton
            accessibilityLabel={t('common.back')}
            variant="subtle"
            onPress={onBack ?? (() => router.back())}
          >
            <Text variant="heading">‹</Text>
          </IconButton>
        ) : null}

        {showLogo ? (
          <View style={styles.brandMarkRow}>
            <Image
              source={focumoriAssets.ui_icons_leaf}
              resizeMode="contain"
              accessibilityLabel={t('app.logoAlt')}
              style={styles.brandIcon}
            />
            <Text variant="heading" color="primary" numberOfLines={1}>
              {title ?? t('app.name')}
            </Text>
          </View>
        ) : (
          <View style={styles.titleBlock}>
            {title ? (
              <Text variant="heading" numberOfLines={1}>
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text variant="caption" color="textSecondary" numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        )}
      </View>

      {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandMarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandIcon: {
    width: 24,
    height: 24,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  rightSlot: {
    flexShrink: 0,
  },
});
