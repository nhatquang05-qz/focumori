import type { ReactNode } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/theme';

import { Text } from './app-text';

export interface SettingsRowProps {
  title: string;
  subtitle?: string;
  iconSource?: ImageSourcePropType;
  rightSlot?: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SettingsRow({
  title,
  subtitle,
  iconSource,
  rightSlot,
  onPress,
  style,
}: SettingsRowProps) {
  const theme = useAppTheme();

  const content = (
    <View
      style={[
        styles.row,
        {
          minHeight: theme.touchTarget.minHeight + 8,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          gap: theme.spacing.sm,
        },
      ]}
    >
      {iconSource ? (
        <Image
          source={iconSource}
          resizeMode="contain"
          style={styles.icon}
          accessibilityIgnoresInvertColors
        />
      ) : null}
      <View style={styles.textGroup}>
        <Text variant="bodyStrong">{title}</Text>
        {subtitle ? (
          <Text variant="caption" color="textSecondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightSlot ? (
        <View style={styles.rightSlot}>{rightSlot}</View>
      ) : onPress ? (
        <Text variant="heading" color="textMuted">
          ›
        </Text>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        style={({ pressed }) => [
          styles.container,
          {
            backgroundColor: pressed
              ? theme.colors.surfaceMuted
              : theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.md,
          },
          style,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.md,
        },
        style,
      ]}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 24,
    height: 24,
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
  rightSlot: {
    flexShrink: 0,
  },
});
