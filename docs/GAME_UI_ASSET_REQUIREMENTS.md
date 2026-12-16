# Focumori — Game UI Skin Asset Requirements (`assets/focumori/ui-skin/`)

> **Status:** All 14 UI skin families are currently rendered via provisional hand-crafted SVG vector skins in `src/components/game-ui/` (`status: 'provisional-svg'` in `src/components/game-ui/ui-skin-manifest.ts`). Commercial visual sign-off requires replacing provisional skins with approved hand-painted PNG assets matching the three original Focumori brand boards.

## Missing Commercial PNG UI Skin Backlog

| ID | Target Path | Dimensions | Nine-Slice Insets (T/R/B/L) | States | Night Variant |
| --- | --- | --- | --- | --- | --- |
| `bg-meadow-day` | `assets/focumori/ui-skin/backgrounds/meadow-day.png` | `1080×2400` | Full bleed | normal | Yes (`meadow-night.png`) |
| `btn-leaf-primary` | `assets/focumori/ui-skin/buttons/btn-leaf-primary.png` | `320×112` | `20/28/24/28` | normal, pressed, disabled | Yes |
| `btn-wood-secondary` | `assets/focumori/ui-skin/buttons/btn-wood-secondary.png` | `320×112` | `20/28/24/28` | normal, pressed, disabled | Yes |
| `panel-paper-card` | `assets/focumori/ui-skin/panels/panel-paper.png` | `384×384` | `24/24/24/24` | normal, selected | Yes |
| `panel-wood-sign` | `assets/focumori/ui-skin/panels/panel-wood.png` | `384×192` | `22/26/24/26` | normal | Yes |
| `dialog-botanical-frame` | `assets/focumori/ui-skin/dialogs/dialog-frame.png` | `512×512` | `44/32/32/32` | normal | Yes |
| `nav-wooden-tabbar` | `assets/focumori/ui-skin/navigation/wooden-tabbar.png` | `1080×220` | `18/24/12/24` | normal, selected | Yes |
| `timer-botanical-wreath` | `assets/focumori/ui-skin/timer/botanical-wreath.png` | `512×512` | Centered | normal, selected | Yes |
| `progress-wooden-bar` | `assets/focumori/ui-skin/progress/wooden-bar.png` | `420×48` | `8/16/8/16` | normal | Yes |
| `inventory-satchel-slot` | `assets/focumori/ui-skin/inventory/satchel-slot.png` | `192×192` | `16/16/16/16` | normal, selected, disabled | Yes |
| `shop-price-tag` | `assets/focumori/ui-skin/shop/price-tag.png` | `220×84` | `12/18/12/24` | normal, disabled | Yes |
| `currency-hud-ribbon` | `assets/focumori/ui-skin/currencies/hud-ribbon.png` | `240×80` | `12/18/12/18` | normal | Yes |
| `controls-tactile-set` | `assets/focumori/ui-skin/controls/tactile-controls.png` | `256×256` | Fixed | normal, selected, disabled | Yes |
| `badge-botanical-tag` | `assets/focumori/ui-skin/badges/botanical-tag.png` | `200×64` | `8/14/8/14` | normal | Yes |

## Strict Rules for Supplied PNGs
- Transparent RGBA PNGs with zero baked-in text, prices, or timer numbers.
- Soft warm brown outlines (`#5E3C22` / `#8C6B4F`) matching the original Focumori branding boards.
- Zero white edge halos on both cream (`#F8F5E9`) and night-blue (`#192C3D`) backgrounds.
