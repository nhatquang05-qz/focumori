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
  /** Vertical anchor ratio (1.0 = sprite bottom touches footprint front-bottom baseline). */
  anchorY: number;
  visualScale: number;
  renderLayer: GardenRenderLayer;
  /** Offset added to painter's depth key so terrain overlays always stay beneath objects. */
  layerDepthOffset: number;
}

const DEFAULT_PLANT_META: Omit<GardenSpriteRenderMeta, 'id'> = {
  footprintWidth: 1,
  footprintHeight: 1,
  spriteWidth: 56,
  spriteHeight: 60,
  anchorX: 0.5,
  anchorY: 0.86,
  visualScale: 1,
  renderLayer: 'plant',
  layerDepthOffset: 0,
};

const ITEM_RENDER_META_MAP: Record<string, GardenSpriteRenderMeta> = {
  'item-stone-path': {
    id: 'item-stone-path',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 64,
    spriteHeight: 34,
    anchorX: 0.5,
    anchorY: 0.96,
    visualScale: 1,
    renderLayer: 'terrain_overlay',
    layerDepthOffset: -50,
  },
  'item-water-tile': {
    id: 'item-water-tile',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 64,
    spriteHeight: 34,
    anchorX: 0.5,
    anchorY: 0.96,
    visualScale: 1,
    renderLayer: 'terrain_overlay',
    layerDepthOffset: -50,
  },
  'item-wood-path': {
    id: 'item-wood-path',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 64,
    spriteHeight: 34,
    anchorX: 0.5,
    anchorY: 0.96,
    visualScale: 1,
    renderLayer: 'terrain_overlay',
    layerDepthOffset: -50,
  },
  'item-bench': {
    id: 'item-bench',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 60,
    spriteHeight: 54,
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
    spriteWidth: 48,
    spriteHeight: 66,
    anchorX: 0.5,
    anchorY: 0.9,
    visualScale: 1,
    renderLayer: 'prop',
    layerDepthOffset: 2,
  },
  'item-fence': {
    id: 'item-fence',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 60,
    spriteHeight: 52,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'prop',
    layerDepthOffset: 1,
  },
  'item-potted-plant': {
    id: 'item-potted-plant',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 50,
    spriteHeight: 58,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: 'prop',
    layerDepthOffset: 2,
  },
  'item-flower-planter': {
    id: 'item-flower-planter',
    footprintWidth: 1,
    footprintHeight: 1,
    spriteWidth: 60,
    spriteHeight: 54,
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
    spriteWidth: 68,
    spriteHeight: 74,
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
    spriteHeight: 96,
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
    spriteWidth: 118,
    spriteHeight: 108,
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
    spriteWidth: 132,
    spriteHeight: 128,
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
    spriteWidth: 134,
    spriteHeight: 126,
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
    spriteWidth: 134,
    spriteHeight: 156,
    anchorX: 0.5,
    anchorY: 0.89,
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
    spriteWidth: isMulti ? 120 : 58,
    spriteHeight: isMulti ? 116 : 60,
    anchorX: 0.5,
    anchorY: 0.88,
    visualScale: 1,
    renderLayer: isMulti ? 'structure' : 'prop',
    layerDepthOffset: isMulti ? 8 : 2,
  };
}
