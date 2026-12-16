# Focumori — Isometric Garden Engine (Phase 3.5 Overhaul)

## 1. Architecture

- **Coordinate, Hit-Testing & Depth Math (`src/features/garden/isometric-math.ts`):**
  - Clean 2:1 isometric tile geometry: `ISO_TILE_WIDTH = 64`, `ISO_TILE_HEIGHT = 32`, outer soil cliff depth `ISO_SOIL_WALL_DEPTH = 22`.
  - `gridToIso(x, y)` projects logical grid coordinates to isometric world space; `isoToGrid(wx, wy)` performs inverse mapping.
  - `screenPointToGrid(sx, sy, camera, viewport, origin)` accurately inverts React Native's center-anchored camera transform (`translateX`, `translateY`, `scale`) for exact single-tap tile picking without overlapping rectangular `Pressable` boxes.
  - `computeCameraFit(w, h, vw, vh)` dynamically fits every garden size from `6×6` through `16×16` inside mobile portrait viewports (`minScale` down to `0.22`).
  - `isFootprintPlacementValid(...)` mirrors SQLite boundary and multi-tile collision checks for instant green/red preview feedback.
  - `computeIsoDepthKey(x, y, w, h, layerOffset)` sorts terrain overlays beneath plants/props/structures and sorts multi-tile structures by their front-most occupied corner.
- **Typed Render Metadata (`src/features/garden/garden-render-metadata.ts`):**
  - `getGardenItemRenderMeta` is calibrated against Artwork V2 `asset-manifest.json` (`384×384` normalized canvases, ground anchor `[0.5, 0.88]`) so potted plants (`52dp`), benches (`66dp`), wells (`78dp`), arches (`112dp`), fountains (`124dp`), cottages/greenhouses (`144–146dp`), and windmills (`158dp`) scale with natural relative proportions.
- **Continuous Procedural Terrain & Flat Overlays (`src/features/garden/isometric-garden-canvas.tsx`):**
  - Renders ONE continuous isometric grass diamond surface with soft meadow tufts and outer perimeter soil cliff walls only — never alternating grass blocks or raised-block tiles.
  - Renders placed paths (`item-stone-path`, `item-wood-path`) and water (`item-water-tile`) directly as **flat 64:32 isometric SVG terrain overlays** instead of raised 3D tile blocks.
  - Logical grid lines are hidden in View Mode and appear subtly only in Edit Mode.
  - Camera gestures (`Pan` with `minDistance(8)`, `Pinch`, `DoubleTap` reset, and `Exclusive` `SingleTap` with `maxDistance(8)`) run cleanly without accidental placement during pan/zoom; camera fit resets run inside `useEffect` (never mutating Reanimated shared values during render).
- **Two-Step Preview-Confirm Editor (`src/features/garden/garden-screen-view.tsx`):**
  - Selecting an item from Inventory or choosing Move enters a transient preview state showing a translucent ghost sprite and a green (valid) or red (invalid) multi-tile diamond footprint.
  - Tapping tiles repositions the preview without touching SQLite; persistence occurs only upon tapping Confirm, and Cancel restores the prior state with zero inventory loss.
  - Raw `(x, y)` coordinates are hidden from normal users.
- **Atomic Persistence (`src/features/garden/garden-engine-service.ts`):**
  - `placeOwnedItemInGarden`, `movePlacedItemInGarden`, `rotatePlacedItemInGarden` (symmetric items only), `storePlacedItemToInventory`, and `expandGarden` all remain strictly transactional in SQLite.

## 2. Garden Expansion Tiers

| Grid Size | Required Level | Cost (Leaf) |
| --- | --- | --- |
| `6 × 6` | Level 1 | Free (default) |
| `8 × 8` | Level 5 | 300 Leaf |
| `10 × 10` | Level 10 | 750 Leaf |
| `12 × 12` | Level 15 | 1,500 Leaf |
| `14 × 14` | Level 20 | 3,000 Leaf |
| `16 × 16` | Level 30 | 5,000 Leaf |
