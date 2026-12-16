import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/theme';

export type CardVariant = 'default' | 'elevated' | 'muted';

export interface CardProps extends ViewProps {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}

export function Card({
  variant = 'default',
  padding = 'md',
  style,
  children,
  ...rest
}: CardProps) {
  const theme = useAppTheme();

  const backgroundColor =
    variant === 'elevated'
      ? theme.colors.surfaceElevated
      : variant === 'muted'
        ? theme.colors.surfaceMuted
        : theme.colors.surface;

  const paddingValue =
    padding === 'none'
      ? 0
      : padding === 'sm'
        ? theme.spacing.sm
        : padding === 'lg'
          ? theme.spacing.lg
          : theme.spacing.md;

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor,
          borderColor:
            variant === 'muted' ? 'transparent' : theme.colors.divider,
          borderWidth: variant === 'muted' ? 0 : StyleSheet.hairlineWidth,
          borderRadius: theme.radii.lg,
          padding: paddingValue,
        },
        variant === 'elevated' ? theme.shadows.sm : undefined,
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    width: '100%',
  },
});
