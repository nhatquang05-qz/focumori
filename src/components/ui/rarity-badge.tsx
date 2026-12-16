import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';
import type { PlantRarity } from '@/types';

import { Text } from './app-text';

export interface RarityBadgeProps {
  rarity: PlantRarity;
  style?: StyleProp<ViewStyle>;
}

export function RarityBadge({ rarity, style }: RarityBadgeProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const colorMap: Record<PlantRarity, string> = {
    common: theme.colors.rarityCommon,
    uncommon: theme.colors.rarityUncommon,
    rare: theme.colors.rarityRare,
    epic: theme.colors.rarityEpic,
    legendary: theme.colors.rarityLegendary,
  };

  const labelKeyMap = {
    common: 'rarity.common',
    uncommon: 'rarity.uncommon',
    rare: 'rarity.rare',
    epic: 'rarity.epic',
    legendary: 'rarity.legendary',
  } as const;

  const badgeColor = colorMap[rarity];

  return (
    <View
      style={[
        styles.badge,
        {
          borderColor: badgeColor,
          backgroundColor: theme.colors.surfaceMuted,
          borderRadius: theme.radii.full,
          paddingHorizontal: theme.spacing.xs + 2,
          paddingVertical: 3,
        },
        style,
      ]}
    >
      <Text variant="label" style={{ color: badgeColor }}>
        {t(labelKeyMap[rarity])}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
});
