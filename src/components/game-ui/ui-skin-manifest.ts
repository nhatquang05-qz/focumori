export interface NineSliceInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface NineSliceLayoutRects {
  cornerTopLeft: { x: number; y: number; width: number; height: number };
  cornerTopRight: { x: number; y: number; width: number; height: number };
  cornerBottomLeft: { x: number; y: number; width: number; height: number };
  cornerBottomRight: { x: number; y: number; width: number; height: number };
  center: { x: number; y: number; width: number; height: number };
  contentPadding: NineSliceInsets;
}

export type UiSkinAssetStatus = 'provisional-svg' | 'approved-png' | 'missing';

export interface UiSkinAssetSpec {
  id: string;
  targetPath: string;
  category:
    | 'backgrounds'
    | 'buttons'
    | 'panels'
    | 'dialogs'
    | 'navigation'
    | 'tabs'
    | 'timer'
    | 'progress'
    | 'inventory'
    | 'shop'
    | 'collection'
    | 'currencies'
    | 'controls'
    | 'badges'
    | 'ornaments';
  intendedDimensions: { width: number; height: number };
  nineSliceInsets: NineSliceInsets | null;
  contentPadding: NineSliceInsets;
  states: readonly ('normal' | 'pressed' | 'selected' | 'disabled')[];
  supportsNightVariant: boolean;
  status: UiSkinAssetStatus;
}

/**
 * Computes responsive nine-slice layout geometry, clamping corner insets
 * cleanly when containers are compact so decorative corners never overlap or stretch.
 */
export function computeNineSliceRects(
  width: number,
  height: number,
  insets: NineSliceInsets,
): NineSliceLayoutRects {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const scaleX = Math.min(1, safeW / Math.max(1, insets.left + insets.right));
  const scaleY = Math.min(1, safeH / Math.max(1, insets.top + insets.bottom));

  const left = Math.floor(insets.left * scaleX);
  const right = Math.floor(insets.right * scaleX);
  const top = Math.floor(insets.top * scaleY);
  const bottom = Math.floor(insets.bottom * scaleY);

  const centerW = Math.max(0, safeW - left - right);
  const centerH = Math.max(0, safeH - top - bottom);

  return {
    cornerTopLeft: { x: 0, y: 0, width: left, height: top },
    cornerTopRight: { x: safeW - right, y: 0, width: right, height: top },
    cornerBottomLeft: { x: 0, y: safeH - bottom, width: left, height: bottom },
    cornerBottomRight: {
      x: safeW - right,
      y: safeH - bottom,
      width: right,
      height: bottom,
    },
    center: { x: left, y: top, width: centerW, height: centerH },
    contentPadding: { top, right, bottom, left },
  };
}

export const GAME_UI_SKIN_MANIFEST: readonly UiSkinAssetSpec[] = [
  {
    id: 'bg-meadow-day',
    targetPath: 'assets/focumori/ui-skin/backgrounds/meadow-day.png',
    category: 'backgrounds',
    intendedDimensions: { width: 1080, height: 2400 },
    nineSliceInsets: null,
    contentPadding: { top: 0, right: 0, bottom: 0, left: 0 },
    states: ['normal'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'btn-leaf-primary',
    targetPath: 'assets/focumori/ui-skin/buttons/btn-leaf-primary.png',
    category: 'buttons',
    intendedDimensions: { width: 320, height: 112 },
    nineSliceInsets: { top: 20, right: 28, bottom: 24, left: 28 },
    contentPadding: { top: 12, right: 20, bottom: 14, left: 20 },
    states: ['normal', 'pressed', 'disabled'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'btn-wood-secondary',
    targetPath: 'assets/focumori/ui-skin/buttons/btn-wood-secondary.png',
    category: 'buttons',
    intendedDimensions: { width: 320, height: 112 },
    nineSliceInsets: { top: 20, right: 28, bottom: 24, left: 28 },
    contentPadding: { top: 12, right: 20, bottom: 14, left: 20 },
    states: ['normal', 'pressed', 'disabled'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'panel-paper-card',
    targetPath: 'assets/focumori/ui-skin/panels/panel-paper.png',
    category: 'panels',
    intendedDimensions: { width: 384, height: 384 },
    nineSliceInsets: { top: 24, right: 24, bottom: 24, left: 24 },
    contentPadding: { top: 16, right: 16, bottom: 16, left: 16 },
    states: ['normal', 'selected'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'panel-wood-sign',
    targetPath: 'assets/focumori/ui-skin/panels/panel-wood.png',
    category: 'panels',
    intendedDimensions: { width: 384, height: 192 },
    nineSliceInsets: { top: 22, right: 26, bottom: 24, left: 26 },
    contentPadding: { top: 14, right: 18, bottom: 16, left: 18 },
    states: ['normal'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'dialog-botanical-frame',
    targetPath: 'assets/focumori/ui-skin/dialogs/dialog-frame.png',
    category: 'dialogs',
    intendedDimensions: { width: 512, height: 512 },
    nineSliceInsets: { top: 44, right: 32, bottom: 32, left: 32 },
    contentPadding: { top: 20, right: 20, bottom: 20, left: 20 },
    states: ['normal'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'nav-wooden-tabbar',
    targetPath: 'assets/focumori/ui-skin/navigation/wooden-tabbar.png',
    category: 'navigation',
    intendedDimensions: { width: 1080, height: 220 },
    nineSliceInsets: { top: 18, right: 24, bottom: 12, left: 24 },
    contentPadding: { top: 8, right: 8, bottom: 8, left: 8 },
    states: ['normal', 'selected'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'timer-botanical-wreath',
    targetPath: 'assets/focumori/ui-skin/timer/botanical-wreath.png',
    category: 'timer',
    intendedDimensions: { width: 512, height: 512 },
    nineSliceInsets: null,
    contentPadding: { top: 24, right: 24, bottom: 24, left: 24 },
    states: ['normal', 'selected'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'progress-wooden-bar',
    targetPath: 'assets/focumori/ui-skin/progress/wooden-bar.png',
    category: 'progress',
    intendedDimensions: { width: 420, height: 48 },
    nineSliceInsets: { top: 8, right: 16, bottom: 8, left: 16 },
    contentPadding: { top: 3, right: 4, bottom: 3, left: 4 },
    states: ['normal'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'inventory-satchel-slot',
    targetPath: 'assets/focumori/ui-skin/inventory/satchel-slot.png',
    category: 'inventory',
    intendedDimensions: { width: 192, height: 192 },
    nineSliceInsets: { top: 16, right: 16, bottom: 16, left: 16 },
    contentPadding: { top: 8, right: 8, bottom: 8, left: 8 },
    states: ['normal', 'selected', 'disabled'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'shop-price-tag',
    targetPath: 'assets/focumori/ui-skin/shop/price-tag.png',
    category: 'shop',
    intendedDimensions: { width: 220, height: 84 },
    nineSliceInsets: { top: 12, right: 18, bottom: 12, left: 24 },
    contentPadding: { top: 6, right: 12, bottom: 6, left: 18 },
    states: ['normal', 'disabled'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'currency-hud-ribbon',
    targetPath: 'assets/focumori/ui-skin/currencies/hud-ribbon.png',
    category: 'currencies',
    intendedDimensions: { width: 240, height: 80 },
    nineSliceInsets: { top: 12, right: 18, bottom: 12, left: 18 },
    contentPadding: { top: 6, right: 12, bottom: 6, left: 12 },
    states: ['normal'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'controls-tactile-set',
    targetPath: 'assets/focumori/ui-skin/controls/tactile-controls.png',
    category: 'controls',
    intendedDimensions: { width: 256, height: 256 },
    nineSliceInsets: null,
    contentPadding: { top: 4, right: 4, bottom: 4, left: 4 },
    states: ['normal', 'selected', 'disabled'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
  {
    id: 'badge-botanical-tag',
    targetPath: 'assets/focumori/ui-skin/badges/botanical-tag.png',
    category: 'badges',
    intendedDimensions: { width: 200, height: 64 },
    nineSliceInsets: { top: 8, right: 14, bottom: 8, left: 14 },
    contentPadding: { top: 4, right: 10, bottom: 4, left: 10 },
    states: ['normal'],
    supportsNightVariant: true,
    status: 'provisional-svg',
  },
];
