import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Ellipse, Line, Polygon } from 'react-native-svg';

import { gardenArt } from '@/assets/focumori';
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

export interface GardenZoomRequest {
  id: number;
  factor: number;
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
  zoomRequest?: GardenZoomRequest | null;
}

const DEFAULT_VIEWPORT_HEIGHT = 420;

function isFlatTerrainOverlay(itemKind: 'plant' | 'item', referenceId: string): boolean {
  return (
    itemKind === 'item' &&
    (referenceId === 'item-stone-path' ||
      referenceId === 'item-water-tile' ||
      referenceId === 'item-wood-path')
  );
}

/**
 * Interactive isometric garden canvas:
 * - Continuous procedural SVG grass surface + outer perimeter soil cliff walls only.
 * - Flat 64:32 SVG overlays for stone paths, wood decking, and pond water tiles.
 * - Non-interactive artboard scenery (trees, stump, mushrooms) strictly outside the logical grid.
 * - Focal-point pinch zoom, bounded pan, +/- zoom controls, and single-finger drag-snap during preview.
 * - Never resets camera when selecting items, closing popups, or updating store state.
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
  zoomRequest,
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

  const lastFitKeyRef = useRef<string | null>(null);
  const lastResetSignalRef = useRef(resetSignal);
  const lastZoomIdRef = useRef<number>(zoomRequest?.id ?? 0);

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

  const flatTerrainItems = useMemo(
    () =>
      sortedGardenItems.filter((item) =>
        isFlatTerrainOverlay(item.itemKind, item.referenceId),
      ),
    [sortedGardenItems],
  );

  const standingSpriteItems = useMemo(
    () =>
      sortedGardenItems.filter(
        (item) => !isFlatTerrainOverlay(item.itemKind, item.referenceId),
      ),
    [sortedGardenItems],
  );

  const resolveGridAtPoint = (screenX: number, screenY: number) =>
    screenPointToGrid(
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

  const handleCanvasTap = (screenX: number, screenY: number) => {
    const tapped = resolveGridAtPoint(screenX, screenY);

    if (
      tapped.gridX < 0 ||
      tapped.gridY < 0 ||
      tapped.gridX >= gardenWidth ||
      tapped.gridY >= gardenHeight
    ) {
      return;
    }

    if (isEditMode && placementPreview) {
      onTapTile(tapped.gridX, tapped.gridY);
      return;
    }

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

  const handlePreviewDrag = (screenX: number, screenY: number) => {
    if (!isEditMode || !placementPreview) return;
    const snapped = resolveGridAtPoint(screenX, screenY);
    if (
      snapped.gridX !== placementPreview.gridX ||
      snapped.gridY !== placementPreview.gridY
    ) {
      onTapTile(snapped.gridX, snapped.gridY);
    }
  };

  const isPreviewDraggingActive = isEditMode && placementPreview !== null;

  // Single-finger drag snaps the preview ghost onto grid tiles without writing to SQLite;
  // two-finger pinch always controls the camera and never accidentally places items.
  const previewDragGesture = Gesture.Pan()
    .enabled(isPreviewDraggingActive)
    .maxPointers(1)
    .minDistance(4)
    .runOnJS(true)
    .onUpdate((e) => {
      handlePreviewDrag(e.x, e.y);
    });

  const panGesture = Gesture.Pan()
    .enabled(!isPreviewDraggingActive)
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

  // Focal-point pinch keeps the world point beneath the two fingers anchored on screen.
  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const safeStart = Math.max(0.05, savedScale.value);
      const nextScale = Math.max(
        fit.bounds.minScale,
        Math.min(fit.bounds.maxScale, safeStart * e.scale),
      );
      const cx = viewportWidth / 2;
      const cy = viewportHeight / 2;
      const dx = e.focalX - cx;
      const dy = e.focalY - cy;
      const localOffsetX = (dx - savedX.value) / safeStart;
      const localOffsetY = (dy - savedY.value) / safeStart;
      const nextX = dx - localOffsetX * nextScale;
      const nextY = dy - localOffsetY * nextScale;

      scale.value = nextScale;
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
      savedScale.value = scale.value;
      savedX.value = translateX.value;
      savedY.value = translateY.value;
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
    previewDragGesture,
    pinchGesture,
    tapGroup,
  );

  // Single camera effect: handles initial fit, garden expansion, explicit reset, and +/- zoom without unwanted resets.
  useEffect(() => {
    const fitKey = `${gardenWidth}x${gardenHeight}:${viewportWidth}x${viewportHeight}`;
    const resetTriggered = lastResetSignalRef.current !== resetSignal;
    const boardOrViewportChanged = lastFitKeyRef.current !== fitKey;

    if (resetTriggered || boardOrViewportChanged) {
      lastFitKeyRef.current = fitKey;
      lastResetSignalRef.current = resetSignal;
      translateX.value = withTiming(0, { duration: 220 });
      translateY.value = withTiming(0, { duration: 220 });
      scale.value = withTiming(fit.scale, { duration: 220 });
      savedX.value = 0;
      savedY.value = 0;
      savedScale.value = fit.scale;
      return;
    }

    if (zoomRequest && zoomRequest.id !== lastZoomIdRef.current) {
      lastZoomIdRef.current = zoomRequest.id;
      const nextScale = Math.max(
        fit.bounds.minScale,
        Math.min(fit.bounds.maxScale, savedScale.value * zoomRequest.factor),
      );
      scale.value = withTiming(nextScale, { duration: 160 });
      savedScale.value = nextScale;
    }
  }, [
    resetSignal,
    zoomRequest,
    fit.scale,
    fit.bounds.minScale,
    fit.bounds.maxScale,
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

    const tufts: { cx: number; cy: number; rx: number; ry: number }[] = [];
    for (let gx = 0; gx < gardenWidth; gx += 2) {
      for (let gy = 0; gy < gardenHeight; gy += 2) {
        const pt = gridToIso(gx + 0.5, gy + 0.5);
        tufts.push({
          cx: originX + pt.x,
          cy: originY + pt.y,
          rx: 10,
          ry: 5,
        });
      }
    }

    return {
      top,
      right,
      bottom,
      left,
      grassTopPoints: pointsToSvgPolygon([top, right, bottom, left]),
      leftWallPoints: pointsToSvgPolygon(leftWall),
      rightWallPoints: pointsToSvgPolygon(rightWall),
      leftLipPoints: pointsToSvgPolygon(leftLip),
      rightLipPoints: pointsToSvgPolygon(rightLip),
      gridLines,
      tufts,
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
        sky: 'rgba(20, 36, 51, 0.52)',
        grassTop: '#3C6947',
        grassTuft: 'rgba(168, 195, 160, 0.14)',
        grassStroke: '#50825B',
        leftLip: '#2E5438',
        rightLip: '#274830',
        leftSoil: '#6B4F3B',
        rightSoil: '#553E2E',
        gridLine: 'rgba(248, 245, 233, 0.24)',
        stoneBase: '#8C887D',
        stoneHighlight: '#B4B0A4',
        waterFill: '#3D89A8',
        waterRipple: '#9AD4E8',
        woodFill: '#8B6244',
        woodGrain: '#6A472F',
      }
    : {
        sky: 'rgba(231, 239, 227, 0.55)',
        grassTop: '#92BC7F',
        grassTuft: 'rgba(248, 245, 233, 0.24)',
        grassStroke: '#6D9A5E',
        leftLip: '#6E9A5D',
        rightLip: '#5B844C',
        leftSoil: '#967259',
        rightSoil: '#7D5C46',
        gridLine: 'rgba(36, 61, 43, 0.24)',
        stoneBase: '#C8C2B2',
        stoneHighlight: '#E3DEC8',
        waterFill: '#67B8D6',
        waterRipple: '#C9EDF9',
        woodFill: '#B6895E',
        woodGrain: '#8D6441',
      };

  const renderFlatTerrainSvg = (
    key: string,
    referenceId: string,
    gridX: number,
    gridY: number,
    opacity: number = 1,
  ) => {
    const [top, right, bottom, left] = getFootprintDiamondPoints(
      gridX,
      gridY,
      1,
      1,
      originX,
      originY,
    );
    const diamond = pointsToSvgPolygon([top, right, bottom, left]);

    if (referenceId === 'item-water-tile') {
      return (
        <Polygon
          key={key}
          points={diamond}
          fill={terrainPalette.waterFill}
          stroke={terrainPalette.waterRipple}
          strokeWidth={1}
          opacity={opacity}
        />
      );
    }

    if (referenceId === 'item-wood-path') {
      return (
        <Polygon
          key={key}
          points={diamond}
          fill={terrainPalette.woodFill}
          stroke={terrainPalette.woodGrain}
          strokeWidth={1}
          opacity={opacity}
        />
      );
    }

    return (
      <Polygon
        key={key}
        points={diamond}
        fill={terrainPalette.stoneBase}
        stroke={terrainPalette.stoneHighlight}
        strokeWidth={1.2}
        opacity={opacity}
      />
    );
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
    const centerIso = gridToIso(
      gridX + footprintWidth / 2,
      gridY + footprintHeight / 2,
    );

    const w = meta.spriteWidth * meta.visualScale;
    const h = meta.spriteHeight * meta.visualScale;
    const left = originX + centerIso.x - w * meta.anchorX;
    const groundY =
      originY +
      centerIso.y +
      ISO_TILE_HEIGHT * (footprintWidth > 1 || footprintHeight > 1 ? 0.52 : 0.35);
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
          {/* Non-interactive scenic artboard trees strictly outside the logical grid */}
          <Image
            source={gardenArt.garden_environment_oak}
            resizeMode="contain"
            pointerEvents="none"
            style={[
              styles.sceneryTree,
              {
                left: terrainGeometry.top.x - 118,
                top: terrainGeometry.top.y - 42,
              },
            ]}
          />
          <Image
            source={gardenArt.garden_environment_sakura}
            resizeMode="contain"
            pointerEvents="none"
            style={[
              styles.sceneryTree,
              {
                left: terrainGeometry.top.x + 38,
                top: terrainGeometry.top.y - 38,
              },
            ]}
          />
          <Image
            source={gardenArt.garden_decorations_stump}
            resizeMode="contain"
            pointerEvents="none"
            style={[
              styles.sceneryProp,
              {
                left: terrainGeometry.left.x - 42,
                top: terrainGeometry.left.y - 10,
              },
            ]}
          />
          <Image
            source={gardenArt.garden_environment_mushrooms}
            resizeMode="contain"
            pointerEvents="none"
            style={[
              styles.sceneryProp,
              {
                left: terrainGeometry.right.x + 4,
                top: terrainGeometry.right.y - 6,
              },
            ]}
          />

          {/* Continuous procedural isometric terrain & flat 64:32 overlays */}
          <Svg
            width={viewportWidth}
            height={viewportHeight}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <Polygon
              points={terrainGeometry.leftWallPoints}
              fill={terrainPalette.leftSoil}
            />
            <Polygon
              points={terrainGeometry.rightWallPoints}
              fill={terrainPalette.rightSoil}
            />
            <Polygon
              points={terrainGeometry.grassTopPoints}
              fill={terrainPalette.grassTop}
              stroke={terrainPalette.grassStroke}
              strokeWidth={1.5}
            />
            {terrainGeometry.tufts.map((tuft, idx) => (
              <Ellipse
                key={`tuft-${idx}`}
                cx={tuft.cx}
                cy={tuft.cy}
                rx={tuft.rx}
                ry={tuft.ry}
                fill={terrainPalette.grassTuft}
              />
            ))}
            <Polygon
              points={terrainGeometry.leftLipPoints}
              fill={terrainPalette.leftLip}
            />
            <Polygon
              points={terrainGeometry.rightLipPoints}
              fill={terrainPalette.rightLip}
            />

            {flatTerrainItems.map((item) =>
              renderFlatTerrainSvg(
                `flat-${item.id}`,
                item.referenceId,
                item.gridX,
                item.gridY,
                1,
              ),
            )}

            {placementPreview &&
            isFlatTerrainOverlay(
              placementPreview.itemKind,
              placementPreview.referenceId,
            )
              ? renderFlatTerrainSvg(
                  'flat-preview',
                  placementPreview.referenceId,
                  placementPreview.gridX,
                  placementPreview.gridY,
                  0.7,
                )
              : null}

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

            {selectedFootprintPoints ? (
              <Polygon
                points={selectedFootprintPoints}
                fill="rgba(244, 213, 141, 0.32)"
                stroke={theme.colors.accent}
                strokeWidth={2}
              />
            ) : null}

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

          {/* Depth-sorted placed plants, props & buildings */}
          {standingSpriteItems.map((item) =>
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

          {/* Translucent ghost preview sprite for standing objects */}
          {placementPreview &&
          !isFlatTerrainOverlay(
            placementPreview.itemKind,
            placementPreview.referenceId,
          )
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
  sceneryTree: {
    position: 'absolute',
    width: 82,
    height: 82,
    opacity: 0.92,
  },
  sceneryProp: {
    position: 'absolute',
    width: 44,
    height: 44,
    opacity: 0.9,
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
