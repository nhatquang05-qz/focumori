import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

import { Text } from './app-text';
import { Button } from './button';
import { Card } from './card';

export interface ErrorStateProps {
  title: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ErrorState({
  title,
  message,
  retryLabel,
  onRetry,
  style,
}: ErrorStateProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <Card
      variant="muted"
      style={[
        styles.card,
        {
          borderColor: theme.colors.error,
          backgroundColor: theme.colors.errorSurface,
        },
        style,
      ]}
    >
      <View style={[styles.content, { gap: theme.spacing.xs }]}>
        <Text variant="subheading" color="error" align="center">
          {title}
        </Text>
        <Text variant="caption" color="textPrimary" align="center">
          {message}
        </Text>
        {onRetry ? (
          <View style={{ marginTop: theme.spacing.xs }}>
            <Button
              label={retryLabel ?? t('common.retry')}
              variant="primary"
              onPress={onRetry}
            />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
  },
  content: {
    alignItems: 'center',
  },
});
