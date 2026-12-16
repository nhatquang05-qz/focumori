import { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line, Polygon } from 'react-native-svg';

import {
  getGardenItemImage,
  getPlantPreviewImage,
} from '@/features/collection/plant-assets';
import { useAppTheme } from '@/theme';
import type { GardenItem, PlantDefinition } from '@/types';

import { getGardenItemRenderMeta } from './garden-render-metadata';
import {
  computeCameraFit,
  computeIsoDepthKey,
  getFootprintDiamondPoints,
  gridToIso,
  ISO_SOIL_WALL_DEPTH,
  ISO_TILE_HEIGHT,
  pointsToSvgPolygon,
  screenPointToGrid,
} from './isometric-math';

export interface GardenPlacementPreview {
  itemKind: 'plant' | 'item';
  referenceId: string;
  gridX: number;
  gridY: number;
  footprintWidth: number;
  footprintHeight: number;
  isValid: boolean;
  ignoreGardenItemId?: string | null;
}

export interface IsometricGardenCanvasProps {
  gardenWidth: number;
  gardenHeight: number;
  viewportHeight?: number;
  gardenItems: readonly GardenItem[];
  plantCatalog: readonly PlantDefinition[];
  isEditMode: boolean;
  selectedGardenItemId: string | null;
  placementPreview: GardenPlacementPreview | null;
  onTapTile: (gridX: number, gridY: number) => void;
  onSelectGardenItem: (item: GardenItem) => void;
  resetSignal: number;
}

const DEFAULT_VIEWPORT_HEIGHT = 400;

/**
 * Continuous procedural isometric garden canvas.
 * Renders a unified grass top surface with outer perimeter soil walls only
 * (zero internal soil walls, zero mixed-perspective tile seams), edit-only
 * grid lines, green/red multi-tile footprint previews, and ground-anchored
 * depth-sorted sprites.
 */
export function IsometricGardenCanvas({
  gardenWidth,
  gardenHeight,
  viewportHeight = DEFAULT_VIEWPORT_HEIGHT,
  gardenItems,
  plantCatalog,
  isEditMode,
  selectedGardenItemId,
  placementPreview,
  onTapTile,
  onSelectGardenItem,
  resetSignal,
}: IsometricGardenCanvasProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';
  const [viewportWidth, setViewportWidth] = useState(340);

  const fit = useMemo(
    () =>
      computeCameraFit(
        gardenWidth,
        gardenHeight,
        viewportWidth,
        viewportHeight,
      ),
    [gardenWidth, gardenHeight, viewportWidth, viewportHeight],
  );

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(fit.scale);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const savedScale = useSharedValue(fit.scale);

  const boardTotalHeight =
    (gardenWidth + gardenHeight) * (ISO_TILE_HEIGHT / 2) + ISO_SOIL_WALL_DEPTH;
  const originX = viewportWidth / 2;
  const originY = Math.round((viewportHeight - boardTotalHeight) / 2) + 10;

  const plantSlugById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of plantCatalog) {
      map.set(p.id, p.slug);
    }
    return map;
  }, [plantCatalog]);

  const sortedGardenItems = useMemo(() => {
    return [...gardenItems]
      .filter((item) => item.id !== placementPreview?.ignoreGardenItemId)
      .sort((a, b) => {
        const metaA = getGardenItemRenderMeta(
          a.itemKind,
          a.referenceId,
          a.footprintWidth,
          a.footprintHeight,
        );
        const metaB = getGardenItemRenderMeta(
          b.itemKind,
          b.referenceId,
          b.footprintWidth,
          b.footprintHeight,
        );
        return (
          computeIsoDepthKey(
            a.gridX,
            a.gridY,
            a.footprintWidth,
            a.footprintHeight,
            metaA.layerDepthOffset,
          ) -
          computeIsoDepthKey(
            b.gridX,
            b.gridY,
            b.footprintWidth,
            b.footprintHeight,
            metaB.layerDepthOffset,
          )
        );
      });
  }, [gardenItems, placementPreview?.ignoreGardenItemId]);

  const handleCanvasTap = (screenX: number, screenY: number) => {
    const tapped = screenPointToGrid(
      screenX,
      screenY,
      {
        translateX: translateX.value,
        translateY: translateY.value,
        scale: scale.value,
      },
      { width: viewportWidth, height: viewportHeight },
      { x: originX, y: originY },
    );

    if (
      tapped.gridX < 0 ||
      tapped.gridY < 0 ||
      tapped.gridX >= gardenWidth ||
      tapped.gridY >= gardenHeight
    ) {
      return;
    }

    // When previewing a placement/move, tapping always repositions the preview.
    if (isEditMode && placementPreview) {
      onTapTile(tapped.gridX, tapped.gridY);
      return;
    }

    // Check if an existing placed object occupies the tapped tile (front-most first).
    for (let i = sortedGardenItems.length - 1; i >= 0; i -= 1) {
      const item = sortedGardenItems[i];
      if (
        tapped.gridX >= item.gridX &&
        tapped.gridX < item.gridX + item.footprintWidth &&
        tapped.gridY >= item.gridY &&
        tapped.gridY < item.gridY + item.footprintHeight
      ) {
        onSelectGardenItem(item);
        return;
      }
    }

    onTapTile(tapped.gridX, tapped.gridY);
  };

  const panGesture = Gesture.Pan()
    .minDistance(8)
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
    .maxDistance(12)
    .onEnd(() => {
      translateX.value = withTiming(0, { duration: 220 });
      translateY.value = withTiming(0, { duration: 220 });
      scale.value = withTiming(fit.scale, { duration: 220 });
      savedX.value = 0;
      savedY.value = 0;
      savedScale.value = fit.scale;
    });

  const singleTapGesture = Gesture.Tap()
    .numberOfTaps(1)
    .maxDistance(8)
    .runOnJS(true)
    .onEnd((e, success) => {
      if (success) {
        handleCanvasTap(e.x, e.y);
      }
    });

  const tapGroup = Gesture.Exclusive(doubleTapGesture, singleTapGesture);
  const composedGesture = Gesture.Simultaneous(
    panGesture,
    pinchGesture,
    tapGroup,
  );

  // Sync camera fit safely inside an effect after gesture definitions.
  useEffect(() => {
    translateX.value = withTiming(0, { duration: 220 });
    translateY.value = withTiming(0, { duration: 220 });
    scale.value = withTiming(fit.scale, { duration: 220 });
    savedX.value = 0;
    savedY.value = 0;
    savedScale.value = fit.scale;
  }, [
    resetSignal,
    fit.scale,
    gardenWidth,
    gardenHeight,
    viewportWidth,
    viewportHeight,
    translateX,
    translateY,
    scale,
    savedX,
    savedY,
    savedScale,
  ]);

  const animatedCameraStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  // Continuous terrain geometry in canvas coordinates.
  const terrainGeometry = useMemo(() => {
    const [top, right, bottom, left] = getFootprintDiamondPoints(
      0,
      0,
      gardenWidth,
      gardenHeight,
      originX,
      originY,
    );

    const drop = ISO_SOIL_WALL_DEPTH;
    const lip = 5;

    const leftWall = [
      left,
      bottom,
      { x: bottom.x, y: bottom.y + drop },
      { x: left.x, y: left.y + drop },
    ];
    const rightWall = [
      bottom,
      right,
      { x: right.x, y: right.y + drop },
      { x: bottom.x, y: bottom.y + drop },
    ];
    const leftLip = [
      left,
      bottom,
      { x: bottom.x, y: bottom.y + lip },
      { x: left.x, y: left.y + lip },
    ];
    const rightLip = [
      bottom,
      right,
      { x: right.x, y: right.y + lip },
      { x: bottom.x, y: bottom.y + lip },
    ];

    const gridLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let x = 1; x < gardenWidth; x += 1) {
      const start = gridToIso(x, 0);
      const end = gridToIso(x, gardenHeight);
      gridLines.push({
        x1: originX + start.x,
        y1: originY + start.y,
        x2: originX + end.x,
        y2: originY + end.y,
      });
    }
    for (let y = 1; y < gardenHeight; y += 1) {
      const start = gridToIso(0, y);
      const end = gridToIso(gardenWidth, y);
      gridLines.push({
        x1: originX + start.x,
        y1: originY + start.y,
        x2: originX + end.x,
        y2: originY + end.y,
      });
    }

    return {
      grassTopPoints: pointsToSvgPolygon([top, right, bottom, left]),
      leftWallPoints: pointsToSvgPolygon(leftWall),
      rightWallPoints: pointsToSvgPolygon(rightWall),
      leftLipPoints: pointsToSvgPolygon(leftLip),
      rightLipPoints: pointsToSvgPolygon(rightLip),
      gridLines,
    };
  }, [gardenWidth, gardenHeight, originX, originY]);

  const selectedItem = useMemo(
    () => sortedGardenItems.find((i) => i.id === selectedGardenItemId) ?? null,
    [sortedGardenItems, selectedGardenItemId],
  );

  const selectedFootprintPoints = useMemo(() => {
    if (!selectedItem) return null;
    return pointsToSvgPolygon(
      getFootprintDiamondPoints(
        selectedItem.gridX,
        selectedItem.gridY,
        selectedItem.footprintWidth,
        selectedItem.footprintHeight,
        originX,
        originY,
      ),
    );
  }, [selectedItem, originX, originY]);

  const previewFootprintPoints = useMemo(() => {
    if (!placementPreview) return null;
    return pointsToSvgPolygon(
      getFootprintDiamondPoints(
        placementPreview.gridX,
        placementPreview.gridY,
        placementPreview.footprintWidth,
        placementPreview.footprintHeight,
        originX,
        originY,
      ),
    );
  }, [placementPreview, originX, originY]);

  const terrainPalette = isDark
    ? {
        sky: '#182A38',
        grassTop: '#3C6947',
        grassStroke: '#50825B',
        leftLip: '#2E5438',
        rightLip: '#274830',
        leftSoil: '#6B4F3B',
        rightSoil: '#553E2E',
        gridLine: 'rgba(248, 245, 233, 0.22)',
      }
    : {
        sky: '#E7EFE3',
        grassTop: '#8FB97E',
        grassStroke: '#6D9A5E',
        leftLip: '#6E9A5D',
        rightLip: '#5B844C',
        leftSoil: '#967259',
        rightSoil: '#7D5C46',
        gridLine: 'rgba(36, 61, 43, 0.22)',
      };

  const renderSprite = (
    key: string,
    itemKind: 'plant' | 'item',
    referenceId: string,
    gridX: number,
    gridY: number,
    footprintWidth: number,
    footprintHeight: number,
    isGhost: boolean,
  ) => {
    const meta = getGardenItemRenderMeta(
      itemKind,
      referenceId,
      footprintWidth,
      footprintHeight,
    );
    const frontCenterX = gridX + footprintWidth / 2;
    const frontCenterY = gridY + footprintHeight / 2;
    const centerIso = gridToIso(frontCenterX, frontCenterY);
    const bottomCornerIso = gridToIso(
      gridX + footprintWidth,
      gridY + footprintHeight,
    );

    const w = meta.spriteWidth * meta.visualScale;
    const h = meta.spriteHeight * meta.visualScale;
    const left = originX + centerIso.x - w * meta.anchorX;
    const groundY =
      meta.renderLayer === 'terrain_overlay'
        ? originY + bottomCornerIso.y
        : originY + centerIso.y + ISO_TILE_HEIGHT * 0.45;
    const top = groundY - h * meta.anchorY;

    const source =
      itemKind === 'plant'
        ? getPlantPreviewImage(plantSlugById.get(referenceId) ?? 'clover')
        : getGardenItemImage(referenceId);

    return (
      <View
        key={key}
        pointerEvents="none"
        style={[
          styles.spriteWrapper,
          {
            left,
            top,
            width: w,
            height: h,
            opacity: isGhost ? 0.72 : 1,
          },
        ]}
      >
        <Image
          source={source}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.spriteImage}
        />
      </View>
    );
  };

  return (
    <View
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        if (nextW > 0 && nextW !== viewportWidth) {
          setViewportWidth(nextW);
        }
      }}
      style={[
        styles.viewport,
        {
          height: viewportHeight,
          backgroundColor: terrainPalette.sky,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.xl,
        },
      ]}
    >
      <GestureDetector gesture={composedGesture}>
        <Animated.View style={[styles.canvasLayer, animatedCameraStyle]}>
          {/* Continuous procedural isometric terrain & overlays */}
          <Svg
            width={viewportWidth}
            height={viewportHeight}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            {/* Outer perimeter soil cliff walls only */}
            <Polygon
              points={terrainGeometry.leftWallPoints}
              fill={terrainPalette.leftSoil}
            />
            <Polygon
              points={terrainGeometry.rightWallPoints}
              fill={terrainPalette.rightSoil}
            />
            {/* Continuous grass top surface */}
            <Polygon
              points={terrainGeometry.grassTopPoints}
              fill={terrainPalette.grassTop}
              stroke={terrainPalette.grassStroke}
              strokeWidth={1.5}
            />
            {/* Subtle grass lip overhang along outer edge */}
            <Polygon
              points={terrainGeometry.leftLipPoints}
              fill={terrainPalette.leftLip}
            />
            <Polygon
              points={terrainGeometry.rightLipPoints}
              fill={terrainPalette.rightLip}
            />

            {/* Subtle logical grid lines — visible ONLY in Edit Mode */}
            {isEditMode
              ? terrainGeometry.gridLines.map((line, index) => (
                  <Line
                    key={`grid-${index}`}
                    x1={line.x1}
                    y1={line.y1}
                    x2={line.x2}
                    y2={line.y2}
                    stroke={terrainPalette.gridLine}
                    strokeWidth={1}
                  />
                ))
              : null}

            {/* Selected existing item footprint highlight */}
            {selectedFootprintPoints ? (
              <Polygon
                points={selectedFootprintPoints}
                fill="rgba(244, 213, 141, 0.32)"
                stroke={theme.colors.accent}
                strokeWidth={2}
              />
            ) : null}

            {/* Active placement / move preview footprint (Green = valid, Red = invalid) */}
            {previewFootprintPoints && placementPreview ? (
              <Polygon
                points={previewFootprintPoints}
                fill={
                  placementPreview.isValid
                    ? 'rgba(42, 107, 63, 0.36)'
                    : 'rgba(166, 52, 46, 0.38)'
                }
                stroke={
                  placementPreview.isValid
                    ? theme.colors.success
                    : theme.colors.error
                }
                strokeWidth={2}
              />
            ) : null}
          </Svg>

          {/* Depth-sorted placed plants & decorations */}
          {sortedGardenItems.map((item) =>
            renderSprite(
              item.id,
              item.itemKind,
              item.referenceId,
              item.gridX,
              item.gridY,
              item.footprintWidth,
              item.footprintHeight,
              false,
            ),
          )}

          {/* Translucent ghost preview sprite while positioning */}
          {placementPreview
            ? renderSprite(
                'placement-ghost-preview',
                placementPreview.itemKind,
                placementPreview.referenceId,
                placementPreview.gridX,
                placementPreview.gridY,
                placementPreview.footprintWidth,
                placementPreview.footprintHeight,
                true,
              )
            : null}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    width: '100%',
    borderWidth: 1,
    overflow: 'hidden',
  },
  canvasLayer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  spriteWrapper: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  spriteImage: {
    width: '100%',
    height: '100%',
  },
});
