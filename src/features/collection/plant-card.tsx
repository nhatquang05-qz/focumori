import {
  Image,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { RarityBadge, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { PlantRarity } from '@/types';

export interface PlantCardProps {
  name: string;
  rarity: PlantRarity;
  imageSource: ImageSourcePropType;
  statusLabel: string;
  isUnlocked: boolean;
  isPreview?: boolean;
  onPress?: () => void;
}

export function PlantCard({
  name,
  rarity,
  imageSource,
  statusLabel,
  isUnlocked,
  isPreview = false,
  onPress,
}: PlantCardProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${statusLabel}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: isUnlocked
            ? theme.colors.primary
            : theme.colors.border,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.sm,
          gap: theme.spacing.xs,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.imageBox,
          {
            backgroundColor: theme.colors.surfaceMuted,
            borderRadius: theme.radii.md,
          },
        ]}
      >
        <Image
          source={imageSource}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={[
            styles.image,
            { opacity: isUnlocked ? 1 : isPreview ? 0.65 : 0.78 },
          ]}
        />
      </View>

      <Text variant="bodyStrong" numberOfLines={1}>
        {name}
      </Text>
      <RarityBadge rarity={rarity} />
      <Text variant="caption" color="textSecondary" numberOfLines={1}>
        {statusLabel}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderWidth: 1,
  },
  imageBox: {
    width: '100%',
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 72,
    height: 72,
  },
});
