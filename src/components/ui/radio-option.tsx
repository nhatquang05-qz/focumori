import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/theme';

import { Text } from './app-text';

export interface RadioOptionProps {
  label: string;
  subtitle?: string;
  selected: boolean;
  disabled?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Accessible radio selection row with explicit visual ring + dot indicator,
 * ensuring selected states never rely on color alone.
 */
export function RadioOption({
  label,
  subtitle,
  selected,
  disabled = false,
  leading,
  trailing,
  onPress,
  style,
}: RadioOptionProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={subtitle ? `${label}, ${subtitle}` : label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: selected
            ? theme.colors.leafSurface
            : theme.colors.surface,
          borderColor: selected
            ? theme.colors.primary
            : theme.colors.border,
          borderRadius: theme.radii.md,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          gap: theme.spacing.sm,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.radioOuter,
          {
            borderColor: selected
              ? theme.colors.primary
              : theme.colors.borderStrong,
          },
        ]}
      >
        {selected ? (
          <View
            style={[
              styles.radioInner,
              { backgroundColor: theme.colors.primary },
            ]}
          />
        ) : null}
      </View>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.textBlock}>
        <Text
          variant={selected ? 'bodyStrong' : 'body'}
          color={selected ? 'primary' : 'textPrimary'}
          numberOfLines={1}
        >
          {label}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  leading: {
    flexShrink: 0,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  trailing: {
    flexShrink: 0,
  },
});
