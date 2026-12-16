import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme';

import { Text } from './app-text';
import { Button } from './button';

export interface EmptyStateProps {
  title: string;
  description?: string;
  visual?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({
  title,
  description,
  visual,
  actionLabel,
  onAction,
  style,
}: EmptyStateProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          padding: theme.spacing.xl,
          gap: theme.spacing.sm,
        },
        style,
      ]}
    >
      {visual ? <View style={styles.visual}>{visual}</View> : null}
      <Text variant="heading" align="center">
        {title}
      </Text>
      {description ? (
        <Text variant="body" color="textSecondary" align="center">
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: theme.spacing.xs }}>
          <Button label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  visual: {
    marginBottom: 4,
  },
});
