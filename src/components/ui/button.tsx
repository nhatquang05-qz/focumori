import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/theme';

import { Text, type TextColorToken } from './app-text';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
  style,
  ...rest
}: ButtonProps) {
  const theme = useAppTheme();
  const isDisabled = disabled || loading;

  const getContainerColors = (pressed: boolean): ViewStyle => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: pressed
            ? theme.colors.primaryPressed
            : theme.colors.primary,
          borderColor: 'transparent',
        };
      case 'secondary':
        return {
          backgroundColor: theme.colors.secondary,
          borderColor: 'transparent',
          opacity: pressed ? 0.85 : 1,
        };
      case 'outline':
        return {
          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
          borderColor: theme.colors.borderStrong,
        };
      case 'ghost':
        return {
          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
          borderColor: 'transparent',
        };
      case 'danger':
        return {
          backgroundColor: theme.colors.error,
          borderColor: 'transparent',
          opacity: pressed ? 0.85 : 1,
        };
    }
  };

  const textColor: TextColorToken =
    variant === 'primary' || variant === 'secondary' || variant === 'danger'
      ? 'textOnPrimary'
      : 'textPrimary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: theme.touchTarget.minHeight,
          minWidth: theme.touchTarget.minWidth,
          borderRadius: theme.radii.md,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        fullWidth ? styles.fullWidth : undefined,
        getContainerColors(pressed),
        isDisabled ? styles.disabled : undefined,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={theme.colors[textColor]} />
      ) : (
        <Text variant="bodyStrong" color={textColor} align="center">
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
});
