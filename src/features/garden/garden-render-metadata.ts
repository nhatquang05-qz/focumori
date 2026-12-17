export type GardenRenderLayer =
  | 'terrain_overlay'
  | 'plant'
  | 'prop'
  | 'structure';

export interface GardenSpriteRenderMeta {
  id: string;
  footprintWidth: number;
  footprintHeight: number;
  spriteWidth: number;
  spriteHeight: number;
  /** Horizontal anchor ratio (0.5 = centered horizontally over footprint). */
  anchorX: number;
  /** Vertical anchor ratio matching Artwork V2 manifest ground anchor (0.88). */
  anchorY: number;
  visualScale: number;
  renderLayer: GardenRenderLayer;
  /** Offset added to painter's depth key so terrain overlays always stay beneath objects. */
  layerDepthOffset: number;
}

/**
 * Artboard plants share a uniform 336×304 bottom-aligned canvas (bottom margin 8px,
 * anchorY ≈ 0.97) so seedlings stay naturally smaller than mature plants without
 * per-stage alpha cropping.
 */
const DEFAULT_PLANT_META: Omit<GardenSpriteRenderMeta, 'id'> = {
  footprintWidth: 1,
  footprintHeight: 1,
  spriteWidth: 66,
  spriteHeight: 60,
  anchorX: 0.5,
  anchorY: 0.94,
  visualScale: 1,
  renderLayer: 'plant',
  layerDepthOffset: 0,
};

/**
 * Calibrated against Artwork V2 asset-manifest.json (384×384 normalized canvases
 * with ground anchor [0.5, 0.88]) so small props, medium fixtures, and 2×2
 * buildings have natural relative visual proportions.
 */
const ITEM_RENDER_META_MAP: Record<string, GardenSpriteRenderMeta> = {
  'item-stone-path': {
    id: 'item-stone-path',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 64,
    spriteHeight: 32,
    anchorX: 0.5,
    anchorY: 1,
    visualScale: 1,
    renderLayer: 'terrain_overlay',
    layerDepthOffset: -50,
  },
  'item-water-tile': {
    id: 'item-water-tile',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 64,
    spriteHeight: 32,
    anchorX: 0.5,
    anchorY: 1,
    visualScale: 1,
    renderLayer: 'terrain_overlay',
    layerDepthOffset: -50,
  },
  'item-wood-path': {
    id: 'item-wood-path',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 64,
    spriteHeight: 32,
    anchorX: 0.5,
    anchorY: 1,
    visualScale: 1,
    renderLayer: 'terrain_overlay',
    layerDepthOffset: -50,
  },
  'item-potted-plant': {
    id: 'item-potted-plant',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 52,
    spriteHeight: 52,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'prop',
    layerDepthOffset: 1,
  },
  'item-fence': {
    id: 'item-fence',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 58,
    spriteHeight: 58,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'prop',
    layerDepthOffset: 1,
  },
  'item-flower-planter': {
    id: 'item-flower-planter',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 62,
    spriteHeight: 62,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'prop',
    layerDepthOffset: 2,
  },
  'item-lantern': {
    id: 'item-lantern',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 64,
    spriteHeight: 64,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'prop',
    layerDepthOffset: 2,
  },
  'item-bench': {
    id: 'item-bench',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 66,
    spriteHeight: 66,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'prop',
    layerDepthOffset: 2,
  },
  'item-well': {
    id: 'item-well',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 78,
    spriteHeight: 78,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'prop',
    layerDepthOffset: 4,
  },
  'item-flower-arch': {
    id: 'item-flower-arch',
    footprintWidth: 2,
    footprintHeight: 1,
    spriteWidth: 112,
    spriteHeight: 112,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'structure',
    layerDepthOffset: 6,
  },
  'item-fountain': {
    id: 'item-fountain',
    footprintWidth: 2,
    footprintHeight: 2,
    spriteWidth: 124,
    spriteHeight: 124,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'structure',
    layerDepthOffset: 8,
  },
  'item-cottage': {
    id: 'item-cottage',
    footprintWidth: 2,
    footprintHeight: 2,
    spriteWidth: 146,
    spriteHeight: 146,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'structure',
    layerDepthOffset: 10,
  },
  'item-greenhouse': {
    id: 'item-greenhouse',
    footprintWidth: 2,
    footprintHeight: 2,
    spriteWidth: 144,
    spriteHeight: 144,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'structure',
    layerDepthOffset: 10,
  },
  'item-windmill': {
    id: 'item-windmill',
    footprintWidth: 2,
    footprintHeight: 2,
    spriteWidth: 158,
    spriteHeight: 158,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'structure',
    layerDepthOffset: 12,
  },
};

export function getGardenItemRenderMeta(
  itemKind: 'plant' | 'item',
  referenceId: string,
  footprintWidth: number = 1,
  footprintHeight: number = 1,
): GardenSpriteRenderMeta {
  if (itemKind === 'plant') {
    return {
      id: referenceId,
      ...DEFAULT_PLANT_META,
    };
  }

  const found = ITEM_RENDER_META_MAP[referenceId];
  if (found) {
    return found;
  }

  const isMulti = footprintWidth > 1 || footprintHeight > 1;
  return {
    id: referenceId,
    footprintWidth,
    footprintHeight,
    spriteWidth: isMulti ? 128 : 60,
    spriteHeight: isMulti ? 128 : 60,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: isMulti ? 'structure' : 'prop',
    layerDepthOffset: isMulti ? 8 : 2,
  };
}
