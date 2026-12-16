# Focumori — Plant Catalog (20 Species)

All 20 species map directly to verified static PNG sets under `assets/focumori/plants/<slug>/{1-seedling,2-sprout,3-young,4-mature}.png` and are seeded idempotently into SQLite `plant_catalog` in Migration `002_mega_phase_schema`.

## Unlock Policy

- **Starter Species (Free, Unlocked at Level 1):** `Clover`, `Sunflower`, `Daisy`. Can be selected repeatedly for focus sessions without buying consumable seeds.
- **Permanent Species Unlocks:** The remaining 17 species unlock permanently via a one-time Leaf/Dew purchase once the user reaches the required level. Once unlocked, they can be selected in any future focus session.
- **Clover Fix:** Migration `002` safely updates `plant-clover.max_growth_stage` from `3` to `4` so all 20 species consistently use 4 growth stages.

## Species Roster

| Slug | EN / VI | Rarity | Req Lv | Unlock Cost | Min Focus |
| --- | --- | --- | --- | --- | --- |
| `clover` | Clover / Cỏ ba lá | Common | 1 | Starter | 5m |
| `sunflower` | Sunflower / Hướng dương | Common | 1 | Starter | 5m |
| `daisy` | Daisy / Cúc họa mi | Common | 1 | Starter | 5m |
| `mint` | Mint / Bạc hà | Common | 1 | 60L | 5m |
| `basil` | Basil / Húng quế | Common | 2 | 80L | 5m |
| `succulent` | Succulent / Sen đá | Common | 2 | 90L | 10m |
| `tulip` | Tulip / Hoa tulip | Uncommon | 3 | 120L | 10m |
| `cactus` | Cactus / Xương rồng | Uncommon | 3 | 140L | 15m |
| `strawberry` | Strawberry / Dâu tây | Uncommon | 4 | 160L | 15m |
| `green-tea` | Green Tea / Trà xanh | Uncommon | 4 | 180L | 15m |
| `lavender` | Lavender / Oải hương | Rare | 5 | 220L · 1D | 20m |
| `blueberry` | Blueberry / Việt quất | Rare | 6 | 250L · 1D | 20m |
| `poppy` | Poppy / Hoa anh túc đỏ | Rare | 7 | 280L · 2D | 20m |
| `lily` | Lily / Hoa bách hợp | Rare | 8 | 320L · 2D | 25m |
| `licorice` | Licorice / Cam thảo | Rare | 9 | 350L · 3D | 25m |
| `hydrangea` | Hydrangea / Cẩm tú cầu | Epic | 10 | 420L · 4D | 25m |
| `rose` | Rose / Hoa hồng | Epic | 12 | 500L · 5D | 30m |
| `honeysuckle` | Honeysuckle / Kim ngân hoa | Epic | 14 | 580L · 6D | 30m |
| `magnolia` | Magnolia / Mộc lan | Legendary | 16 | 750L · 8D | 40m |
| `cherry-blossom` | Cherry Blossom / Hoa anh đào | Legendary | 20 | 1000L · 12D | 45m |
