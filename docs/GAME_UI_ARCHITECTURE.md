# Focumori — Asset-Driven Cozy Game UI Architecture (Phase 3.6)

## 1. Philosophy

Focumori is a Japanese cozy botanical game with integrated focus tools—not a generic white-card productivity dashboard. Primary visual surfaces are rendered by reusable illustrated game UI primitives under `src/components/game-ui/`, backed by typed skin specs in `src/components/game-ui/ui-skin-manifest.ts`.

## 2. Reusable Game UI Component Library (`src/components/game-ui/`)

| Component | Role |
| --- | --- |
| `GameScreen` / `IllustratedBackground` | Layered sunlit meadow / botanical notebook / cozy night-meadow SVG backdrops |
| `NineSlicePanel` / `PaperPanel` / `WoodenPanel` / `BotanicalFrame` | Illustrated parchment paper, carved oak wood signs, and sage botanical frames with soft brown ink outlines and corner ornaments |
| `GameButton` / `GameIconButton` | Tactile 3D-lipped illustrated game buttons (`primary`, `wood`, `parchment`, `danger`) with pressed depth depression, loading & disabled states |
| `BotanicalTimer` | Illustrated parchment medallion & woven botanical wreath ring with preloaded 4-stage plant stack and live tabular countdown |
| `GameCurrencyHUD` | Illustrated parchment ribbons for Green Leaf (`Lá xanh`) and Morning Dew (`Giọt sương`) |
| `GameProgressBar` | Recessed wooden-trough progress bar with glossy botanical fill |
| `GamePriceTag` | Hanging parchment shop price tag with Leaf/Dew icons |
| `IllustratedBadge` | Botanical group ribbon tag (e.g. Flowers, Herbs, Trees) |
| `GameInventorySlot` | Recessed satchel slot with quantity badge and active selection glow |
| `GameTabBar` / `GameTab` | Custom illustrated wooden-plank bottom navigation bar preserving Expo Router tab state and safe areas |
| `GameDialog` / `RewardDialog` / `GameFilterSheet` | Carved wooden title plaque over warm parchment body for confirmations, rewards, and notebook filters |
| `GameCheckbox` / `GameRadio` / `GameSwitch` / `GameSlider` | Tactile illustrated brown-ink controls with `48dp` minimum touch targets |

## 3. Nine-Slice Scaling & Future PNG Swap

`computeNineSliceRects(width, height, insets)` computes non-stretched corner geometry and clamps insets safely on compact viewports. All components currently render clean provisional vector SVG skins matching the three authoritative Focumori brand boards and are ready to swap in hand-painted PNG skins placed under `assets/focumori/ui-skin/` (see `docs/GAME_UI_ASSET_REQUIREMENTS.md`).
