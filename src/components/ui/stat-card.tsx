import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme';

import { Text } from './app-text';

export interface StatCardProps {
  label: string;
  value: string;
  caption?: string;
  style?: StyleProp<ViewStyle>;
}

export function StatCard({ label, value, caption, style }: StatCardProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.md,
          gap: theme.spacing.xxs,
        },
        style,
      ]}
    >
      <Text variant="caption" color="textSecondary" numberOfLines={1}>
        {label}
      </Text>
      <Text variant="title" color="textPrimary" numberOfLines={1}>
        {value}
      </Text>
      {caption ? (
        <Text variant="caption" color="textMuted" numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 136,
    borderWidth: 1,
  },
});
