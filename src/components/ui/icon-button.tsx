import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/theme';

export type IconButtonVariant = 'subtle' | 'outline' | 'ghost';

export interface IconButtonProps extends Omit<PressableProps, 'style'> {
  accessibilityLabel: string;
  children: ReactNode;
  variant?: IconButtonVariant;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  accessibilityLabel,
  children,
  variant = 'subtle',
  disabled = false,
  style,
  ...rest
}: IconButtonProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        {
          minWidth: theme.touchTarget.minWidth,
          minHeight: theme.touchTarget.minHeight,
          borderRadius: theme.radii.full,
          backgroundColor:
            variant === 'subtle'
              ? theme.colors.surfaceMuted
              : pressed
                ? theme.colors.surfaceMuted
                : 'transparent',
          borderColor:
            variant === 'outline' ? theme.colors.border : 'transparent',
          opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
