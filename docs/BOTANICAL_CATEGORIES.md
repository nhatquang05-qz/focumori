# Focumori — Botanical Categories (Replacing Rarity UX)

In Phase 3.6, all visible RPG rarity tiers (`Common`, `Uncommon`, `Rare`, `Epic`, `Legendary` / `Phổ thông`, `Khá hiếm`, `Hiếm`, `Sử thi`, `Huyền thoại`) were removed from the user experience and replaced with six natural botanical groups defined in `src/constants/botanical-categories.ts`.

## Species Mapping (All 20 Catalog Plants)

| Botanical Category | English | Vietnamese | Assigned Species |
| --- | --- | --- | --- |
| `flowers` | Flowers | Các loài hoa | Sunflower, Daisy, Tulip, Lavender, Hydrangea, Rose, Lily, Poppy, Honeysuckle (9) |
| `herbs` | Herbs | Thảo mộc | Mint, Basil, Green Tea, Licorice (4) |
| `succulents` | Succulents & Cacti | Sen đá & Xương rồng | Succulent, Cactus (2) |
| `fruit` | Fruit Plants | Cây ăn quả | Strawberry, Blueberry (2) |
| `trees` | Trees | Cây thân gỗ | Magnolia, Cherry Blossom (2) |
| `ornamental` | Ornamental Plants | Cây cảnh lá | Clover (1) |

## Legacy Database Compatibility

The `plant_catalog.rarity` and `item_catalog.rarity` columns remain intact in SQLite as deprecated legacy fields so existing databases, backups, and migrations continue working without destructive schema changes, while all UI cards, filters, shop shelves, plant details, and session summaries use natural botanical categories only.
