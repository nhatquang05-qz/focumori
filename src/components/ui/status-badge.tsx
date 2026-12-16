import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme';

import { Text } from './app-text';

export type StatusBadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'accent';

export interface StatusBadgeProps {
  label: string;
  tone?: StatusBadgeTone;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Non-interactive status indicator. Visually distinct from tappable buttons,
 * segmented controls, and filter triggers (compact height, no shadow).
 */
export function StatusBadge({
  label,
  tone = 'neutral',
  icon,
  style,
}: StatusBadgeProps) {
  const theme = useAppTheme();

  const palette = (() => {
    switch (tone) {
      case 'success':
        return { bg: theme.colors.successSurface, text: 'success' as const };
      case 'warning':
        return { bg: theme.colors.warningSurface, text: 'warning' as const };
      case 'error':
        return { bg: theme.colors.errorSurface, text: 'error' as const };
      case 'info':
        return { bg: theme.colors.infoSurface, text: 'info' as const };
      case 'accent':
        return { bg: theme.colors.accent, text: 'textOnAccent' as const };
      case 'neutral':
      default:
        return { bg: theme.colors.surfaceMuted, text: 'textSecondary' as const };
    }
  })();

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderRadius: theme.radii.sm,
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: 3,
          gap: 4,
        },
        style,
      ]}
    >
      {icon ? (
        <Text variant="label" color={palette.text}>
          {icon}
        </Text>
      ) : null}
      <Text variant="label" color={palette.text} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
});
