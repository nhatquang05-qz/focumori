# Focumori — Art Direction & Prototype Asset Integration

> **Status:** Phase 3.6 Asset-Driven Cozy Game UI Architecture Ready — **52 approved V2 assets integrated, provisional SVG cozy game UI skin active across all primary screens, visible rarity removed in favor of natural botanical categories, original branding locked (SHA-256 verified). Commercial PNG UI skin pack (`docs/GAME_UI_ASSET_REQUIREMENTS.md`), HD plant/animation art, and on-device review remain pending.**

## 1. Visual Direction

- **Mood:** Warm, calm, cozy botanical sanctuary — inviting deep focus without visual clutter or harsh gamification.
- **Core Palette:**
  - Forest Green: `#355E3B`
  - Sage Green: `#A8C3A0`
  - Cream: `#F8F5E9`
  - Earth Brown: `#967259`
  - Soft Yellow: `#F4D58D`
  - Dark Green: `#243D2B`
  - Night Blue: `#192C3D`
- **Typography Policy:** Uses platform system fonts (`sans-serif` on Android, `System` on iOS) until properly licensed custom font files with full Vietnamese diacritic coverage are procured and verified.
- **UI Asset Rules:**
  - Never use image buttons with baked-in text; all visible strings are rendered via localized `<Text>` components (EN/VI).
  - All interactive controls enforce a minimum `48dp × 48dp` touch target and explicit accessibility labels.
  - Never use concept-board screenshots as live UI.

## 2. Prototype Asset Pack Audit (`assets/focumori/`)

All 169 static `require(...)` entries in `assets/focumori/index.ts` were verified to exist on disk.

| Asset | Dimensions & Format | Prototype Role | Observed Quality Notes |
| --- | --- | --- | --- |
| `branding/logo-horizontal.png` | `1024×512` RGBA | Welcome screen & DEV asset review | Crisp 2:1 plaque; suitable for prototype integration. |
| `branding/logo.png` | `1774×887` RGBA | High-res brand mark | Large file (`1.66 MB`); compress/optimize before release. |
| `branding/app-icon.png` | `1024×1024` RGB | Expo `icon` (prototype) | **Has pre-baked rounded corners on cream edges**; must be full-bleed square for final iOS/Android icon masks. |
| `branding/android-icon-foreground.png` | `1024×1024` RGBA | Android adaptive foreground | Centered mascot with good safe-zone padding; verify on Android dev/release build. |
| `branding/android-icon-background.png` | `1024×1024` RGB | Android adaptive background | Solid cream `#F8F5E9`; clean. |
| `branding/android-icon-monochrome.png` | `1024×1024` RGBA | Android themed monochrome icon | **Crude geometric circles silhouette** (does not accurately represent sprout leaf shapes); must be replaced with vector-derived silhouette. |
| `branding/splash-icon.png` | `768×768` RGBA | Native `expo-splash-screen` icon | Centered logo plaque (distinct from `splash-art.png`); verify Android 12+ circular mask cropping in a real development/release build. |
| `branding/splash-art.png` | `1080×1920` RGB | Full-screen in-app illustration only | Intentionally NOT wired as native Android launch icon. |
| `mascot/animations/*` | 4 frames × 4 actions | DEV-only 4-frame sequence preview | Provisional prototype frames; preloaded in fixed-size frame stack without CSS stretching and paused when backgrounded. |
| `plants/*` (20 sets × 4 stages) | 80 PNGs | Only 3 starter plants (`clover`, `sunflower`, `daisy`) reviewed in Phase 1 | Remaining 17 provisional plant sets are NOT migrated into SQLite `plant_catalog` in Phase 1. |

## 3. Final-Art Replacement Backlog

Before Google Play release (Phase 7–8), the following prototype assets must be replaced or refined and visually approved on physical Android hardware:

1. **`app-icon.png` & `play-store-icon.png`:** Export full-bleed `1024×1024` and `512×512` artwork with zero pre-baked rounded corners so Android/iOS launcher masks clip cleanly.
2. **`android-icon-monochrome.png`:** Replace the placeholder geometric circle silhouette with a clean single-color vector-derived mascot/sprout silhouette centered in the 66% adaptive safe zone.
3. **`android-icon-foreground.png` & `splash-icon.png`:** Verify safe-zone framing and Android 12+ circular splash mask in an actual development or release build (cannot be verified in Expo Go).
4. **Mascot 4-frame animations (`walk`, `water`, `read`, `celebrate`):** Polish frame-to-frame alignment, consistent baseline anchoring, and smooth motion continuity; optimize PNG sizes/sprite strategy if needed.
5. **Starter & Catalog Plant Sprites:** Standardize perspective, pot/ground baseline, lighting consistency, and file sizes across all growth stages.
6. **Garden Tiles & Decorations:** Audit seamless tile edges (`grass`, `soil`, `stone`, `water`) and scale ratios before Phase 3 Garden Engine.
7. **Licensed Typography:** Select and bundle a properly licensed font family with verified Vietnamese glyph support (diacritics and kerning).
8. **Asset Optimization:** Losslessly compress oversized PNGs (e.g., `logo.png` at 1.66 MB, `splash-art.png` at 2.04 MB) or convert to WebP where appropriate for smaller Android App Bundle size.
