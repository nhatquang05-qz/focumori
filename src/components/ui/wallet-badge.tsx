import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

import { Text } from './app-text';

export interface WalletBadgeProps {
  currency: 'leaf' | 'dew';
  amount: number;
  style?: StyleProp<ViewStyle>;
}

export function WalletBadge({ currency, amount, style }: WalletBadgeProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const isLeaf = currency === 'leaf';
  const iconSource = isLeaf
    ? focumoriAssets.ui_icons_leaf
    : focumoriAssets.ui_icons_dew;
  const surfaceColor = isLeaf
    ? theme.colors.leafSurface
    : theme.colors.dewSurface;
  const accentColor = isLeaf ? theme.colors.leaf : theme.colors.dew;
  const accessibilityLabel = isLeaf
    ? t('currency.leafBalanceA11y', { amount })
    : t('currency.dewBalanceA11y', { amount });

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.badge,
        {
          backgroundColor: surfaceColor,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.full,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xxs + 2,
          gap: theme.spacing.xs,
        },
        style,
      ]}
    >
      <Image
        source={iconSource}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        style={styles.icon}
      />
      <Text variant="bodyStrong" style={{ color: accentColor }}>
        {amount}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  icon: {
    width: 18,
    height: 18,
  },
});
