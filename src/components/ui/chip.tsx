import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/theme';

import { Text, type TextColorToken } from './app-text';

export type ChipTone = 'neutral' | 'primary' | 'warning' | 'success';

export interface ChipProps {
  label: string;
  selected?: boolean;
  tone?: ChipTone;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Chip({
  label,
  selected = false,
  tone = 'neutral',
  onPress,
  accessibilityLabel,
  style,
}: ChipProps) {
  const theme = useAppTheme();

  const backgroundColor = selected
    ? theme.colors.primary
    : tone === 'warning'
      ? theme.colors.warningSurface
      : tone === 'success'
        ? theme.colors.successSurface
        : tone === 'primary'
          ? theme.colors.leafSurface
          : theme.colors.surfaceMuted;

  const borderColor = selected
    ? theme.colors.primary
    : tone === 'warning'
      ? theme.colors.warning
      : tone === 'success'
        ? theme.colors.success
        : theme.colors.border;

  const textColor: TextColorToken = selected
    ? 'textOnPrimary'
    : tone === 'warning'
      ? 'warning'
      : tone === 'success'
        ? 'success'
        : 'textPrimary';

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ selected }}
        onPress={onPress}
        style={({ pressed }) => [
          styles.interactive,
          {
            minHeight: theme.touchTarget.minHeight,
            minWidth: theme.touchTarget.minWidth,
            borderRadius: theme.radii.full,
            paddingHorizontal: theme.spacing.md,
            backgroundColor,
            borderColor,
            opacity: pressed ? 0.8 : 1,
          },
          style,
        ]}
      >
        <Text variant="label" color={textColor}>
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.static,
        {
          borderRadius: theme.radii.full,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xxs + 2,
          backgroundColor,
          borderColor,
        },
        style,
      ]}
    >
      <Text variant="label" color={textColor}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  interactive: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  static: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
