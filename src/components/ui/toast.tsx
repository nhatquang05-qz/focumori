import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

import { Text, type TextColorToken } from './app-text';
import { IconButton } from './icon-button';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastProps {
  message: string;
  tone?: ToastTone;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function Toast({
  message,
  tone = 'info',
  onDismiss,
  style,
}: ToastProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const backgroundColor =
    tone === 'success'
      ? theme.colors.successSurface
      : tone === 'warning'
        ? theme.colors.warningSurface
        : tone === 'error'
          ? theme.colors.errorSurface
          : theme.colors.infoSurface;

  const borderColor =
    tone === 'success'
      ? theme.colors.success
      : tone === 'warning'
        ? theme.colors.warning
        : tone === 'error'
          ? theme.colors.error
          : theme.colors.info;

  const textColor: TextColorToken =
    tone === 'success'
      ? 'success'
      : tone === 'warning'
        ? 'warning'
        : tone === 'error'
          ? 'error'
          : 'info';

  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[
        styles.container,
        theme.shadows.sm,
        {
          backgroundColor,
          borderColor,
          borderRadius: theme.radii.md,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          gap: theme.spacing.xs,
        },
        style,
      ]}
    >
      <Text variant="caption" color={textColor} style={styles.message}>
        {message}
      </Text>
      {onDismiss ? (
        <IconButton
          accessibilityLabel={t('common.close')}
          variant="ghost"
          onPress={onDismiss}
        >
          <Text variant="label" color={textColor}>
            ✕
          </Text>
        </IconButton>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  message: {
    flex: 1,
  },
});
