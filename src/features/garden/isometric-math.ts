import type { GardenItem } from '@/types';

export const ISO_TILE_WIDTH = 64;
export const ISO_TILE_HEIGHT = 32;
export const ISO_SOIL_WALL_DEPTH = 22;

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface GridPoint {
  gridX: number;
  gridY: number;
}

export interface CameraTransform {
  translateX: number;
  translateY: number;
  scale: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export type PlacementBlockReason = 'ok' | 'out_of_bounds' | 'occupied';

/**
 * Converts logical garden grid coordinates (gridX, gridY) to isometric
 * world-space pixel coordinates where (0, 0) is the top corner of tile (0, 0).
 */
export function gridToIso(
  gridX: number,
  gridY: number,
  tileWidth: number = ISO_TILE_WIDTH,
  tileHeight: number = ISO_TILE_HEIGHT,
): ScreenPoint {
  return {
    x: (gridX - gridY) * (tileWidth / 2),
    y: (gridX + gridY) * (tileHeight / 2),
  };
}

/**
 * Converts isometric world-space pixel coordinates back into integer tile coordinates.
 */
export function isoToGrid(
  worldX: number,
  worldY: number,
  tileWidth: number = ISO_TILE_WIDTH,
  tileHeight: number = ISO_TILE_HEIGHT,
): GridPoint {
  const halfW = tileWidth / 2;
  const halfH = tileHeight / 2;
  const gx = (worldX / halfW + worldY / halfH) / 2;
  const gy = (worldY / halfH - worldX / halfW) / 2;
  return {
    gridX: Math.floor(gx),
    gridY: Math.floor(gy),
  };
}

/**
 * Forward transform: converts logical grid coordinates (may be fractional, e.g. tile
 * center gx + 0.5, gy + 0.5) into viewport screen coordinates using the exact same
 * center-anchored camera transform as React Native and screenPointToGrid.
 */
export function gridToScreen(
  gridX: number,
  gridY: number,
  camera: CameraTransform,
  viewport: ViewportSize,
  origin: ScreenPoint,
  tileWidth: number = ISO_TILE_WIDTH,
  tileHeight: number = ISO_TILE_HEIGHT,
): ScreenPoint {
  const iso = gridToIso(gridX, gridY, tileWidth, tileHeight);
  const localX = origin.x + iso.x;
  const localY = origin.y + iso.y;
  const cx = viewport.width / 2;
  const cy = viewport.height / 2;
  return {
    x: cx + camera.translateX + (localX - cx) * camera.scale,
    y: cy + camera.translateY + (localY - cy) * camera.scale,
  };
}

/**
 * Inverse transform: converts a touch point in viewport coordinates into exact
 * isometric grid coordinates, inverting gridToScreen.
 */
export function screenPointToGrid(
  screenX: number,
  screenY: number,
  camera: CameraTransform,
  viewport: ViewportSize,
  origin: ScreenPoint,
  tileWidth: number = ISO_TILE_WIDTH,
  tileHeight: number = ISO_TILE_HEIGHT,
): GridPoint {
  const safeScale = Math.max(0.05, camera.scale);
  const cx = viewport.width / 2;
  const cy = viewport.height / 2;
  const localX = cx + (screenX - cx - camera.translateX) / safeScale;
  const localY = cy + (screenY - cy - camera.translateY) / safeScale;
  const worldX = localX - origin.x;
  const worldY = localY - origin.y;
  return isoToGrid(worldX, worldY, tileWidth, tileHeight);
}

/**
 * Keeps the world point directly beneath the two-finger pinch focal point fixed
 * on screen while zooming, then clamps to camera bounds.
 */
export function computePinchFocalCamera(
  focalX: number,
  focalY: number,
  startCamera: CameraTransform,
  scaleFactor: number,
  viewport: ViewportSize,
  bounds: CameraBounds,
): CameraTransform {
  const safeStartScale = Math.max(0.05, startCamera.scale);
  const nextScale = Math.max(
    bounds.minScale,
    Math.min(bounds.maxScale, safeStartScale * scaleFactor),
  );
  const cx = viewport.width / 2;
  const cy = viewport.height / 2;
  const dx = focalX - cx;
  const dy = focalY - cy;
  const localOffsetX = (dx - startCamera.translateX) / safeStartScale;
  const localOffsetY = (dy - startCamera.translateY) / safeStartScale;
  const rawX = dx - localOffsetX * nextScale;
  const rawY = dy - localOffsetY * nextScale;

  return {
    translateX: Math.max(bounds.minX, Math.min(bounds.maxX, rawX)),
    translateY: Math.max(bounds.minY, Math.min(bounds.maxY, rawY)),
    scale: nextScale,
  };
}

/**
 * Returns the 4 diamond vertices [top, right, bottom, left] for a rectangular grid
 * footprint in canvas coordinates (origin-offset).
 */
export function getFootprintDiamondPoints(
  gridX: number,
  gridY: number,
  footprintWidth: number,
  footprintHeight: number,
  originX: number,
  originY: number,
  tileWidth: number = ISO_TILE_WIDTH,
  tileHeight: number = ISO_TILE_HEIGHT,
): [ScreenPoint, ScreenPoint, ScreenPoint, ScreenPoint] {
  const top = gridToIso(gridX, gridY, tileWidth, tileHeight);
  const right = gridToIso(gridX + footprintWidth, gridY, tileWidth, tileHeight);
  const bottom = gridToIso(
    gridX + footprintWidth,
    gridY + footprintHeight,
    tileWidth,
    tileHeight,
  );
  const left = gridToIso(gridX, gridY + footprintHeight, tileWidth, tileHeight);

  return [
    { x: originX + top.x, y: originY + top.y },
    { x: originX + right.x, y: originY + right.y },
    { x: originX + bottom.x, y: originY + bottom.y },
    { x: originX + left.x, y: originY + left.y },
  ];
}

export function pointsToSvgPolygon(points: readonly ScreenPoint[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

/**
 * Computes painter's algorithm depth sort key so objects further back render first
 * and multi-tile structures sort cleanly by their front-most occupied corner.
 */
export function computeIsoDepthKey(
  gridX: number,
  gridY: number,
  footprintWidth: number = 1,
  footprintHeight: number = 1,
  layerOffset: number = 0,
): number {
  const frontX = gridX + Math.max(1, footprintWidth) - 1;
  const frontY = gridY + Math.max(1, footprintHeight) - 1;
  return (frontX + frontY) * 100 + frontX + layerOffset;
}

export interface CameraBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minScale: number;
  maxScale: number;
}

/**
 * Computes an automatic camera fit supporting the full 6x6 through 16x16 garden range
 * while capping max zoom before sprites soften noticeably.
 */
export function computeCameraFit(
  gardenWidth: number,
  gardenHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): { scale: number; translateX: number; translateY: number; bounds: CameraBounds } {
  const boardWidth = (gardenWidth + gardenHeight) * (ISO_TILE_WIDTH / 2) + 48;
  const boardHeight =
    (gardenWidth + gardenHeight) * (ISO_TILE_HEIGHT / 2) +
    ISO_SOIL_WALL_DEPTH +
    84;

  const rawFitScale = Math.min(
    (viewportWidth * 0.92) / Math.max(1, boardWidth),
    (viewportHeight * 0.88) / Math.max(1, boardHeight),
  );
  const scale = Math.max(0.22, Math.min(1.25, rawFitScale));
  const maxPanX = Math.max(140, boardWidth * 0.65);
  const maxPanY = Math.max(140, boardHeight * 0.65);

  return {
    scale,
    translateX: 0,
    translateY: 0,
    bounds: {
      minX: -maxPanX,
      maxX: maxPanX,
      minY: -maxPanY,
      maxY: maxPanY,
      minScale: Math.min(0.22, scale * 0.8),
      maxScale: 2.0,
    },
  };
}

export function clampCamera(
  x: number,
  y: number,
  scale: number,
  bounds: CameraBounds,
): { x: number; y: number; scale: number } {
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, x)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, y)),
    scale: Math.max(bounds.minScale, Math.min(bounds.maxScale, scale)),
  };
}

/**
 * Detailed footprint validator returning both validity and exact block reason
 * so the Garden editor can tell the user why a tile cannot be used.
 */
export function validateFootprintPlacement(
  gridX: number,
  gridY: number,
  footprintWidth: number,
  footprintHeight: number,
  gardenWidth: number,
  gardenHeight: number,
  gardenItems: readonly GardenItem[],
  ignoreGardenItemId?: string | null,
): { valid: boolean; reason: PlacementBlockReason } {
  if (
    gridX < 0 ||
    gridY < 0 ||
    gridX + footprintWidth > gardenWidth ||
    gridY + footprintHeight > gardenHeight
  ) {
    return { valid: false, reason: 'out_of_bounds' };
  }

  for (const item of gardenItems) {
    if (ignoreGardenItemId && item.id === ignoreGardenItemId) {
      continue;
    }
    const overlapsX =
      gridX < item.gridX + item.footprintWidth &&
      gridX + footprintWidth > item.gridX;
    const overlapsY =
      gridY < item.gridY + item.footprintHeight &&
      gridY + footprintHeight > item.gridY;
    if (overlapsX && overlapsY) {
      return { valid: false, reason: 'occupied' };
    }
  }

  return { valid: true, reason: 'ok' };
}

export function isFootprintPlacementValid(
  gridX: number,
  gridY: number,
  footprintWidth: number,
  footprintHeight: number,
  gardenWidth: number,
  gardenHeight: number,
  gardenItems: readonly GardenItem[],
  ignoreGardenItemId?: string | null,
): boolean {
  return validateFootprintPlacement(
    gridX,
    gridY,
    footprintWidth,
    footprintHeight,
    gardenWidth,
    gardenHeight,
    gardenItems,
    ignoreGardenItemId,
  ).valid;
}
