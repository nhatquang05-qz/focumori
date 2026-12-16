import {
  Image,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { IllustratedBadge, PaperPanel } from '@/components/game-ui';
import { StatusBadge, Text } from '@/components/ui';

export interface PlantCardProps {
  name: string;
  categoryLabel: string;
  imageSource: ImageSourcePropType;
  statusLabel: string;
  isUnlocked: boolean;
  isOwned?: boolean;
  onPress?: () => void;
}

/**
 * Illustrated botanical notebook card (parchment paper frame, natural
 * botanical category badge, full-opacity artwork, zero RPG rarity).
 */
export function PlantCard({
  name,
  categoryLabel,
  imageSource,
  statusLabel,
  isUnlocked,
  isOwned = false,
  onPress,
}: PlantCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${categoryLabel}, ${statusLabel}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pressable,
        { opacity: pressed ? 0.86 : 1 },
      ]}
    >
      <PaperPanel padding="sm" selected={isOwned} style={styles.panel}>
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
          <IllustratedBadge label={categoryLabel} tone="leaf" />
          <StatusBadge
            label={statusLabel}
            tone={isOwned ? 'success' : isUnlocked ? 'info' : 'neutral'}
            icon={!isUnlocked ? '🔒' : undefined}
          />
        </View>
      </PaperPanel>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    flex: 1,
  },
  panel: {
    flex: 1,
  },
  artStage: {
    width: '100%',
    height: 102,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 92,
    height: 92,
  },
  metaBlock: {
    gap: 5,
    marginTop: 4,
  },
});
