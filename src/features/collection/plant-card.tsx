import {
  Image,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { RarityBadge, StatusBadge, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { PlantRarity } from '@/types';

export interface PlantCardProps {
  name: string;
  rarity: PlantRarity;
  imageSource: ImageSourcePropType;
  statusLabel: string;
  isUnlocked: boolean;
  isOwned?: boolean;
  onPress?: () => void;
}

/**
 * Clean, spacious botanical card with full-opacity artwork (no nested grey box
 * or blurry opacity washes) and clear status/rarity hierarchy.
 */
export function PlantCard({
  name,
  rarity,
  imageSource,
  statusLabel,
  isUnlocked,
  isOwned = false,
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
          borderColor: isOwned
            ? theme.colors.primary
            : isUnlocked
              ? theme.colors.borderStrong
              : theme.colors.divider,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.sm,
          gap: theme.spacing.xs,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.artStage}>
        <Image
          source={imageSource}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.image}
        />
      </View>

      <View style={styles.metaBlock}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {name}
        </Text>
        <View style={styles.badgeRow}>
          <RarityBadge rarity={rarity} />
        </View>
        <StatusBadge
          label={statusLabel}
          tone={isOwned ? 'success' : isUnlocked ? 'info' : 'neutral'}
          icon={!isUnlocked ? '🔒' : undefined}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderWidth: 1,
  },
  artStage: {
    width: '100%',
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  image: {
    width: 92,
    height: 92,
  },
  metaBlock: {
    gap: 5,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
