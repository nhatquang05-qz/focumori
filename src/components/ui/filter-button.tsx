import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/theme';

import { Text } from './app-text';

export interface FilterButtonProps {
  label: string;
  activeCount?: number;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Dedicated trigger for opening a FilterSheet, showing an active filter badge
 * when non-default filters are applied.
 */
export function FilterButton({
  label,
  activeCount = 0,
  onPress,
  style,
}: FilterButtonProps) {
  const theme = useAppTheme();
  const hasActive = activeCount > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        hasActive ? `${label} (${activeCount})` : label
      }
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: hasActive
            ? theme.colors.leafSurface
            : theme.colors.surface,
          borderColor: hasActive
            ? theme.colors.primary
            : theme.colors.border,
          borderRadius: theme.radii.md,
          paddingHorizontal: theme.spacing.sm,
          gap: theme.spacing.xs,
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      <Text variant="bodyStrong" color={hasActive ? 'primary' : 'textPrimary'}>
        ≡
      </Text>
      <Text variant="bodyStrong" color={hasActive ? 'primary' : 'textPrimary'}>
        {label}
      </Text>
      {hasActive ? (
        <View
          style={[
            styles.badge,
            { backgroundColor: theme.colors.primary },
          ]}
        >
          <Text variant="label" color="textOnPrimary">
            {activeCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
});
