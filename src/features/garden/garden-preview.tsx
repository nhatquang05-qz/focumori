import { Image, StyleSheet, View } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { Chip, Text } from '@/components/ui';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

const PREVIEW_GRID = [
  ['grass', 'grass', 'soil', 'grass'],
  ['grass', 'soil', 'soil', 'grass'],
  ['grass', 'grass', 'grass', 'stone'],
] as const;

const TILE_SOURCE_MAP = {
  grass: focumoriAssets.garden_tiles_grass,
  soil: focumoriAssets.garden_tiles_soil,
  stone: focumoriAssets.garden_tiles_stone,
} as const;

export interface GardenPreviewProps {
  gardenWidth: number;
  gardenHeight: number;
}

/**
 * Lightweight static isometric garden preview built from existing prototype art.
 * Strictly separated from persistent garden_items placement data (Phase 3).
 */
export function GardenPreview({
  gardenWidth,
  gardenHeight,
}: GardenPreviewProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <View
      style={[
        styles.viewport,
        {
          backgroundColor: theme.colors.leafSurface,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.radii.xl,
          padding: theme.spacing.md,
          gap: theme.spacing.sm,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Chip label={t('garden.previewLabel')} tone="warning" />
        <Chip
          label={t('garden.sizeLabel', {
            width: gardenWidth,
            height: gardenHeight,
          })}
          tone="primary"
        />
      </View>

      <View style={styles.sceneStage}>
        <Image
          source={focumoriAssets.garden_environment_oak}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.treeLeft}
        />
        <Image
          source={focumoriAssets.garden_decorations_cottage}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.cottage}
        />
        <Image
          source={focumoriAssets.garden_environment_sakura}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.treeRight}
        />

        <View style={styles.tileGrid}>
          {PREVIEW_GRID.map((row, rowIndex) => (
            <View key={`row-${rowIndex}`} style={styles.tileRow}>
              {row.map((tile, colIndex) => (
                <Image
                  key={`tile-${rowIndex}-${colIndex}`}
                  source={TILE_SOURCE_MAP[tile]}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                  style={styles.tile}
                />
              ))}
            </View>
          ))}
        </View>

        <Image
          source={focumoriAssets.garden_decorations_lantern}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.lantern}
        />
        <Image
          source={focumoriAssets.mascot_idle}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.mascot}
        />
      </View>

      <Text variant="caption" color="textSecondary" align="center">
        {t('garden.previewCaption')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    width: '100%',
    borderWidth: 1,
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  sceneStage: {
    width: '100%',
    height: 224,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
    paddingBottom: 8,
  },
  treeLeft: {
    position: 'absolute',
    top: 4,
    left: 6,
    width: 74,
    height: 82,
  },
  cottage: {
    position: 'absolute',
    top: 2,
    width: 96,
    height: 96,
  },
  treeRight: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 74,
    height: 82,
  },
  tileGrid: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileRow: {
    flexDirection: 'row',
    marginTop: -12,
  },
  tile: {
    width: 64,
    height: 44,
    marginHorizontal: -4,
  },
  lantern: {
    position: 'absolute',
    bottom: 26,
    left: 22,
    width: 38,
    height: 48,
  },
  mascot: {
    position: 'absolute',
    bottom: 18,
    right: 26,
    width: 58,
    height: 58,
  },
});
