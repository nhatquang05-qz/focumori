export const ISO_TILE_WIDTH = 64;
export const ISO_TILE_HEIGHT = 34;

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface GridPoint {
  gridX: number;
  gridY: number;
}

/**
 * Converts logical garden grid coordinates (gridX, gridY) to isometric
 * world-space pixel coordinates centered at the top corner of (0, 0).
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

export function computeCameraFit(
  gardenWidth: number,
  gardenHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): { scale: number; translateX: number; translateY: number; bounds: CameraBounds } {
  const boardWidth = (gardenWidth + gardenHeight) * (ISO_TILE_WIDTH / 2) + 80;
  const boardHeight = (gardenWidth + gardenHeight) * (ISO_TILE_HEIGHT / 2) + 120;
  const fitScale = Math.min(
    viewportWidth / Math.max(1, boardWidth),
    viewportHeight / Math.max(1, boardHeight),
  );
  const scale = Math.max(0.55, Math.min(1.25, fitScale));
  const maxPanX = Math.max(120, boardWidth * 0.55);
  const maxPanY = Math.max(120, boardHeight * 0.55);

  return {
    scale,
    translateX: 0,
    translateY: 0,
    bounds: {
      minX: -maxPanX,
      maxX: maxPanX,
      minY: -maxPanY,
      maxY: maxPanY,
      minScale: 0.45,
      maxScale: 2.2,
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
