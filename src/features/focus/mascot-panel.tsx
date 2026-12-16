import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

export interface MascotPanelProps {
  greeting: string;
  hint: string;
  imageSource: ImageSourcePropType;
}

export function MascotPanel({
  greeting,
  hint,
  imageSource,
}: MascotPanelProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceMuted,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.sm,
          gap: theme.spacing.sm,
        },
      ]}
    >
      <Image
        source={imageSource}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        style={styles.mascot}
      />
      <View style={styles.textBlock}>
        <Text variant="subheading" numberOfLines={1}>
          {greeting}
        </Text>
        <Text variant="caption" color="textSecondary" numberOfLines={2}>
          {hint}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  mascot: {
    width: 64,
    height: 64,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
});
