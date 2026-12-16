# Focumori — Final Artwork Replacement Specification

> **Purpose:** The current `assets/focumori/` pack is a prototype integration pack and is **rejected as final commercial release artwork**. This specification defines exact technical requirements so a final high-resolution art pack can drop in cleanly without rewriting any rendering or catalog code.

## 1. Stable Asset Registry Contract
- All runtime references go through static `require(...)` entries in `assets/focumori/index.ts`.
- **Never rename exported keys** (`plants_clover_4_mature`, `garden_decorations_cottage`, `mascot_animations_read_01`, etc.) when replacing files.
- Format: **PNG (32-bit RGBA)** with clean premultiplied/straight alpha (zero white edge halos, zero checkerboard residue, zero adjacent sprite fragments, zero embedded UI text).

## 2. Branding & Launcher Icons

| Path | Required Source Size | Safe Zone / Notes |
| --- | --- | --- |
| `assets/focumori/branding/app-icon.png` | `1024 × 1024` RGB | **Full-bleed square** — zero pre-baked rounded corners; OS applies mask. |
| `assets/focumori/branding/play-store-icon.png` | `512 × 512` RGB | Full-bleed square matching `app-icon.png`. |
| `assets/focumori/branding/android-icon-foreground.png` | `1024 × 1024` RGBA | Centered mascot/sprout strictly inside center `66%` (`676 × 676`) safe circle. |
| `assets/focumori/branding/android-icon-background.png` | `1024 × 1024` RGB | Solid warm cream `#F8F5E9` or subtle vignette. |
| `assets/focumori/branding/android-icon-monochrome.png` | `1024 × 1024` RGBA | Pure white `#FFFFFF` vector-derived silhouette on transparent background inside `66%` safe circle (replace current geometric circles). |
| `assets/focumori/branding/splash-icon.png` | `1024 × 1024` RGBA | Centered emblem inside `66%` circle for Android 12+ circular splash mask. |
| `assets/focumori/branding/logo-horizontal.png` | `1024 × 512` RGBA | Approved Focumori horizontal logo (optimize to `<= 180 KB`). |

## 3. Isometric Garden Projection & Terrain

- **Projection Angle:** Standard 2:1 dimetric isometric (`~26.565°`, tile ratio `width : height = 64 : 34`).
- **Continuous Terrain Texture (Future Swap):**
  - Seamless tileable top grass pattern (`512 × 512` PNG) or full perimeter land slices with consistent perspective.
  - External perimeter soil cliff edge texture only (never internal soil walls between grass cells).
- **Paths & Terrain Overlays (`1×1` footprint):**
  - `assets/focumori/garden/tiles/{stone,water,wood-flat}.png`: `256 × 140` RGBA flat isometric diamonds with clean transparent outer corners matching exact `2:1` diamond geometry.

## 4. Plant Sprites (20 Species × 4 Stages = 80 Files)

- **Paths:** `assets/focumori/plants/<slug>/{1-seedling,2-sprout,3-young,4-mature}.png`
- **Minimum Source Resolution:** `512 × 512` RGBA (displayed at `56–116dp` @ 3x–4x density).
- **Padding & Ground Anchor:**
  - Consistent `8%` transparent margin around widest sprite bounds.
  - Ground contact point (pot base / stem base) anchored horizontally at `50%` (`anchorX = 0.5`) and vertically at `88%` (`anchorY = 0.88`) across all 4 stages so stage transitions never jump vertically.
- **Logical Footprint:** `1 × 1` tile.

## 5. Garden Decorations & Structures (14 Items)

| Footprint | Items | Min Source Size | Ground Anchor `(ax, ay)` | Rotation Policy |
| --- | --- | --- | --- | --- |
| `1 × 1` | `bench`, `lantern`, `fence`, `potted-plant`, `flower-planter`, `well` | `512 × 512` RGBA | `(0.5, 0.86)` | Symmetric items (`lantern`, `potted-plant`, `well`) support 90° rotation; asymmetric items stay fixed unless dedicated directional sprites are supplied. |
| `2 × 1` | `flower-arch` | `768 × 640` RGBA | `(0.5, 0.88)` | Fixed perspective (no fake screen rotation). |
| `2 × 2` | `fountain`, `cottage`, `greenhouse`, `windmill` | `1024 × 1024` RGBA | `(0.5, 0.86)` | `fountain` symmetric; buildings fixed perspective. |

## 6. Mascot Poses & 4-Frame Animations

- **Poses (`idle`, `focus`, `break`, `sad`, `welcome`, `portrait`):** `512 × 512` RGBA, clean alpha, no cream pixels lost to background removal.
- **4-Frame Sequences (`walk`, `water`, `read`, `celebrate` — `01.png`..`04.png`):**
  - Identical canvas dimensions (`512 × 512` RGBA) for all 4 frames in a sequence.
  - Identical foot/shadow baseline at `y = 88%` across frames `01–04` to eliminate vertical jitter.

## 7. Asset Validation Checklist Before Acceptance
1. Inspect every PNG over both `#192C3D` (dark night blue) and `#F8F5E9` (cream) to confirm zero white halos or dark fringe.
2. Confirm no cropped neighboring sprites or stray pixels in transparent margins.
3. Optimize PNGs losslessly (`pngquant` / `oxipng`) so total bundle assets stay lean for Android APK/AAB size.
4. Verify launcher icon, monochrome icon, and splash icon in a real Android development/preview build.


## Phase 3.5C Selective Integration Audit (`Focumori_Artwork_V2_Approved_Style`)

- **Branding Lock Verified (SHA-256 unchanged before/after):**
  - `assets/focumori/branding/logo-horizontal.png`: `E8289A9257968863DD0D7D4EF84ED5CC1C65F10E3B37208E75930EFFCFFFCFE9`
  - `assets/focumori/branding/logo.png`: `7CC57F369252B434C947FFC0801879E6A616AB936C08BF91D3E77099EF2856D3`
  - `assets/focumori/branding/app-icon.png`: `D7EBBD1FE2FCC762D94CC73D6C0CF2BDA4318B64245147A0EF2EC201FF94082D`
  - `assets/focumori/branding/splash-icon.png`: `48938A307424A1DA1FCAD3C848C3CACB736CF8A121FB296CB4137D11D5AF246E`
  - All 9 files in `assets/focumori/branding/` remained byte-for-byte untouched.
- **Accepted & Integrated (52 files):**
  - 11 Mori static poses (`mascot/idle`, `welcome`, `focus`, `growing`, `success`, `break`, `sleep`, `reward`, `sad`, `celebrate`, `portrait`; native crops `82×94`–`249×304`, normalized `384×384`, anchor `[0.5, 0.88]`).
  - 4 Mori walk frames (`mascot/animations/walk/01..04.png`; native crops `81×117`–`87×117`, normalized `256×256`, anchor `[0.5, 0.88]`).
  - 17 Garden decorations & environment trees (`cottage`, `greenhouse`, `windmill`, `well`, `bench`, `lantern`, `fence`, `flower-arch`, `fountain`, `wood-crate`, `potted-plant`, `flower-planter`, `grass-planter`, `patio`, `oak`, `sakura`, `pine`; native crops `64×111`–`152×159`, normalized `384×384`, anchor `[0.5, 0.88]`).
  - 14 UI icons & 6 effects (`garden`, `inventory`, `home`, `stats`, `trophy`, `daily`, `settings`, `leaf`, `dew`, `star`, `seed`, `flower`, `pot`, `collection`, `heart`, `sparkle`, `leaf-swirl`, `growth`, `water-drop`, `coin`; native crops `27×23`–`63×70`, normalized `128×128`).
- **Skipped / Not Integrated:**
  - `review-candidates/` (85 files: low-detail plant stage crops & raised-block terrain tiles with side walls).
  - `rejected-candidates/` (5 files: retained for audit only, never copied to runtime).
- **Unresolved Visual Backlog:**
  - 12 legacy animation frames (`read/01..04`, `water/01..04`, `celebrate/01..04`) were not regenerated; `MoriAnimator` uses crisp static V2 poses (`mascot_focus`, `mascot_celebrate`) until clean sequences are supplied.
  - 80 plant growth stage sprites (20 species × 4 stages) remain prototype-grade pending true HD replacement.
  - `ui/icons/collection.png` has clean transparency (corner residue removed) but low native crop detail (`27×23px`).
  - `app-icon.png` (pre-baked rounded corners) and `android-icon-monochrome.png` remain pending final branding art.
