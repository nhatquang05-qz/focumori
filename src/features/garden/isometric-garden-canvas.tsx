import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { focumoriAssets } from '@/assets/focumori';
import {
  getGardenItemImage,
  getPlantPreviewImage,
} from '@/features/collection/plant-assets';
import { useAppTheme } from '@/theme';
import type { GardenItem, PlantDefinition } from '@/types';

import {
  computeCameraFit,
  computeIsoDepthKey,
  gridToIso,
  ISO_TILE_HEIGHT,
  ISO_TILE_WIDTH,
} from './isometric-math';

export interface IsometricGardenCanvasProps {
  gardenWidth: number;
  gardenHeight: number;
  gardenItems: readonly GardenItem[];
  plantCatalog: readonly PlantDefinition[];
  isEditMode: boolean;
  selectedGardenItemId: string | null;
  pendingPlacementFootprint: { width: number; height: number } | null;
  onTapTile: (gridX: number, gridY: number) => void;
  onSelectGardenItem: (item: GardenItem) => void;
  resetSignal: number;
}

const VIEWPORT_HEIGHT = 340;

/**
 * Interactive isometric garden viewport with smooth Reanimated pan/pinch/double-tap
 * camera controls, painter's depth sorting, tile highlights, and object selection.
 */
export function IsometricGardenCanvas({
  gardenWidth,
  gardenHeight,
  gardenItems,
  plantCatalog,
  isEditMode,
  selectedGardenItemId,
  pendingPlacementFootprint,
  onTapTile,
  onSelectGardenItem,
  resetSignal,
}: IsometricGardenCanvasProps) {
  const theme = useAppTheme();
  const [viewportWidth, setViewportWidth] = useState(340);

  const fit = useMemo(
    () =>
      computeCameraFit(
        gardenWidth,
        gardenHeight,
        viewportWidth,
        VIEWPORT_HEIGHT,
      ),
    [gardenWidth, gardenHeight, viewportWidth],
  );

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(fit.scale);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const savedScale = useSharedValue(fit.scale);
  const lastResetRef = useSharedValue(0);

  if (lastResetRef.value !== resetSignal) {
    lastResetRef.value = resetSignal;
    translateX.value = withTiming(0, { duration: 220 });
    translateY.value = withTiming(0, { duration: 220 });
    scale.value = withTiming(fit.scale, { duration: 220 });
    savedX.value = 0;
    savedY.value = 0;
    savedScale.value = fit.scale;
  }

  const panGesture = Gesture.Pan()
    .minDistance(6)
    .onUpdate((e) => {
      const nextX = savedX.value + e.translationX;
      const nextY = savedY.value + e.translationY;
      translateX.value = Math.max(
        fit.bounds.minX,
        Math.min(fit.bounds.maxX, nextX),
      );
      translateY.value = Math.max(
        fit.bounds.minY,
        Math.min(fit.bounds.maxY, nextY),
      );
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const nextScale = savedScale.value * e.scale;
      scale.value = Math.max(
        fit.bounds.minScale,
        Math.min(fit.bounds.maxScale, nextScale),
      );
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      translateX.value = withTiming(0, { duration: 220 });
      translateY.value = withTiming(0, { duration: 220 });
      scale.value = withTiming(fit.scale, { duration: 220 });
      savedX.value = 0;
      savedY.value = 0;
      savedScale.value = fit.scale;
    });

  const composedGesture = Gesture.Simultaneous(
    panGesture,
    pinchGesture,
    doubleTapGesture,
  );

  const animatedCameraStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const plantSlugById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of plantCatalog) {
      map.set(p.id, p.slug);
    }
    return map;
  }, [plantCatalog]);

  const occupiedCells = useMemo(() => {
    const set = new Set<string>();
    for (const item of gardenItems) {
      for (let dx = 0; dx < item.footprintWidth; dx += 1) {
        for (let dy = 0; dy < item.footprintHeight; dy += 1) {
          set.add(`${item.gridX + dx},${item.gridY + dy}`);
        }
      }
    }
    return set;
  }, [gardenItems]);

  const tiles = useMemo(() => {
    const list: { x: number; y: number; left: number; top: number }[] = [];
    for (let y = 0; y < gardenHeight; y += 1) {
      for (let x = 0; x < gardenWidth; x += 1) {
        const iso = gridToIso(x, y);
        list.push({ x, y, left: iso.x, top: iso.y });
      }
    }
    return list;
  }, [gardenWidth, gardenHeight]);

  const sortedGardenItems = useMemo(() => {
    return [...gardenItems].sort(
      (a, b) =>
        computeIsoDepthKey(a.gridX, a.gridY, a.footprintWidth, a.footprintHeight) -
        computeIsoDepthKey(b.gridX, b.gridY, b.footprintWidth, b.footprintHeight),
    );
  }, [gardenItems]);

  const originX = viewportWidth / 2;
  const originY = 42;

  return (
    <View
      onLayout={(e) => setViewportWidth(e.nativeEvent.layout.width)}
      style={[
        styles.viewport,
        {
          backgroundColor: theme.colors.leafSurface,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.radii.xl,
        },
      ]}
    >
      <GestureDetector gesture={composedGesture}>
        <Animated.View style={[styles.canvasLayer, animatedCameraStyle]}>
          {/* Background perimeter foliage */}
          <Image
            source={focumoriAssets.garden_environment_oak}
            resizeMode="contain"
            style={[
              styles.envTree,
              { left: originX - gardenWidth * 28 - 44, top: originY - 20 },
            ]}
          />
          <Image
            source={focumoriAssets.garden_environment_sakura}
            resizeMode="contain"
            style={[
              styles.envTree,
              { left: originX + gardenWidth * 24 - 16, top: originY - 14 },
            ]}
          />

          {/* Isometric terrain tiles */}
          {tiles.map((tile) => {
            const occupied = occupiedCells.has(`${tile.x},${tile.y}`);
            const showHighlight =
              isEditMode && pendingPlacementFootprint !== null;
            const isValidHint = showHighlight && !occupied;

            return (
              <Pressable
                key={`tile-${tile.x}-${tile.y}`}
                onPress={() => onTapTile(tile.x, tile.y)}
                accessibilityLabel={`Garden tile ${tile.x}, ${tile.y}`}
                style={[
                  styles.tileButton,
                  {
                    left: originX + tile.left - ISO_TILE_WIDTH / 2,
                    top: originY + tile.top,
                  },
                ]}
              >
                <Image
                  source={
                    (tile.x + tile.y) % 2 === 0
                      ? focumoriAssets.garden_tiles_grass
                      : focumoriAssets.garden_tiles_grass_flat
                  }
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                  style={[
                    styles.tileImage,
                    showHighlight && occupied ? styles.tileOccupied : undefined,
                  ]}
                />
                {isValidHint ? (
                  <View
                    pointerEvents="none"
                    style={[
                      styles.tileValidDot,
                      { backgroundColor: theme.colors.primary },
                    ]}
                  />
                ) : null}
              </Pressable>
            );
          })}

          {/* Depth-sorted placed plants & decorations */}
          {sortedGardenItems.map((item) => {
            const centerGridX = item.gridX + (item.footprintWidth - 1) / 2;
            const centerGridY = item.gridY + (item.footprintHeight - 1) / 2;
            const iso = gridToIso(centerGridX, centerGridY);
            const isSelected = item.id === selectedGardenItemId;
            const isLarge = item.footprintWidth > 1 || item.footprintHeight > 1;
            const spriteSize = isLarge ? 92 : 58;

            const source =
              item.itemKind === 'plant'
                ? getPlantPreviewImage(
                    plantSlugById.get(item.referenceId) ?? 'clover',
                  )
                : getGardenItemImage(item.referenceId);

            return (
              <Pressable
                key={item.id}
                onPress={() => onSelectGardenItem(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.referenceId} at ${item.gridX}, ${item.gridY}`}
                style={[
                  styles.itemAnchor,
                  {
                    left: originX + iso.x - spriteSize / 2,
                    top: originY + iso.y + ISO_TILE_HEIGHT - spriteSize + 8,
                    width: spriteSize,
                    height: spriteSize,
                    borderColor: isSelected
                      ? theme.colors.accent
                      : 'transparent',
                    borderWidth: isSelected ? 2 : 0,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <Image
                  source={source}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                  style={{ width: spriteSize - 4, height: spriteSize - 4 }}
                />
              </Pressable>
            );
          })}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    width: '100%',
    height: VIEWPORT_HEIGHT,
    borderWidth: 1,
    overflow: 'hidden',
  },
  canvasLayer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  envTree: {
    position: 'absolute',
    width: 68,
    height: 76,
    opacity: 0.85,
  },
  tileButton: {
    position: 'absolute',
    width: ISO_TILE_WIDTH,
    height: ISO_TILE_HEIGHT + 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileImage: {
    width: ISO_TILE_WIDTH,
    height: ISO_TILE_HEIGHT + 8,
  },
  tileOccupied: {
    opacity: 0.72,
  },
  tileValidDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.65,
  },
  itemAnchor: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
