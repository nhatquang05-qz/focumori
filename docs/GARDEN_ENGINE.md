# Focumori — Isometric Garden Engine (Milestones F & G)

## 1. Architecture

- **Coordinate & Depth Math (`src/features/garden/isometric-math.ts`):**
  - Tile geometry: `ISO_TILE_WIDTH = 64`, `ISO_TILE_HEIGHT = 34`.
  - `gridToIso(x, y)` projects logical grid coordinates to isometric screen space; `isoToGrid(wx, wy)` performs inverse mapping.
  - `computeIsoDepthKey(x, y, w, h)` sorts sprites by front-most occupied corner `(x + w - 1) + (y + h - 1)` so multi-tile structures (`2×2` Cottage, Fountain, Greenhouse, Windmill) occlude cleanly.
- **Interactive Viewport (`src/features/garden/isometric-garden-canvas.tsx`):**
  - Built with `react-native-gesture-handler` (`Gesture.Pan`, `Gesture.Pinch`, `Gesture.Tap(2)`) and `react-native-reanimated` (`useSharedValue`, `useAnimatedStyle`) so camera transforms run smoothly on the UI thread without triggering React state updates or SQLite writes during gestures.
  - Supports 1-finger pan, pinch-to-zoom (`0.45x` to `2.2x`), double-tap or button Reset View, and automatic fit-to-viewport scaling.
- **Atomic Persistence (`src/features/garden/garden-engine-service.ts`):**
  - `placeOwnedItemInGarden`: validates ownership/inventory, grid bounds, unique `user_plant_id` placement, and multi-tile footprint collisions inside one SQLite transaction.
  - `movePlacedItemInGarden`: moves placed items with full multi-tile collision checking.
  - `rotatePlacedItemInGarden`: allows 90° rotation **only** on symmetric items (`is_symmetric = 1`) and rejects non-symmetric isometric sprites (`UnsupportedRotationError`).
  - `storePlacedItemToInventory`: removes item from `garden_items` and restores stackable inventory quantity (or frees owned `user_plants` instance without deleting ownership).
  - `expandGarden`: atomically verifies level requirement + Leaf balance, logs a `garden_expansion` ledger debit, and expands `user_profile.garden_width`/`garden_height` while preserving all placed items.

## 2. Garden Expansion Tiers

| Grid Size | Required Level | Cost (Leaf) |
| --- | --- | --- |
| `6 × 6` | Level 1 | Free (default) |
| `8 × 8` | Level 5 | 300 Leaf |
| `10 × 10` | Level 10 | 750 Leaf |
| `12 × 12` | Level 15 | 1,500 Leaf |
| `14 × 14` | Level 20 | 3,000 Leaf |
| `16 × 16` | Level 30 | 5,000 Leaf |
