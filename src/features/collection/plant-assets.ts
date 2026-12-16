import type { ImageSourcePropType } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import {
  FULL_PLANT_CATALOG_SPECS,
  GARDEN_ITEM_CATALOG_SPECS,
  type GardenItemCatalogSpec,
  type PlantSeedSpec,
} from '@/constants/balancing';
import type { SupportedLocale, TranslationKey } from '@/locales';
import type { PlantDefinition, PlantRarity, UserPlant } from '@/types';

export interface PlantStageAsset {
  stage: 1 | 2 | 3 | 4;
  labelKey: TranslationKey;
  source: ImageSourcePropType;
}

export interface ResolvedPlantDetail {
  id: string;
  slug: string;
  nameEn: string;
  nameVi: string;
  descEn: string;
  descVi: string;
  rarity: PlantRarity;
  baseGrowthSeconds: number;
  requiredLevel: number;
  unlockCostLeaf: number;
  unlockCostDew: number;
  minFocusSeconds: number;
  isStarter: boolean;
  isUnlocked: boolean;
  ownedCount: number;
  placedCount: number;
  stages: readonly PlantStageAsset[];
}

function buildStages(
  s1: ImageSourcePropType,
  s2: ImageSourcePropType,
  s3: ImageSourcePropType,
  s4: ImageSourcePropType,
): readonly PlantStageAsset[] {
  return [
    { stage: 1, labelKey: 'plants.stages.seedling', source: s1 },
    { stage: 2, labelKey: 'plants.stages.sprout', source: s2 },
    { stage: 3, labelKey: 'plants.stages.young', source: s3 },
    { stage: 4, labelKey: 'plants.stages.mature', source: s4 },
  ];
}

export const ALL_PLANT_STAGES: Record<string, readonly PlantStageAsset[]> = {
  clover: buildStages(
    focumoriAssets.plants_clover_1_seedling,
    focumoriAssets.plants_clover_2_sprout,
    focumoriAssets.plants_clover_3_young,
    focumoriAssets.plants_clover_4_mature,
  ),
  sunflower: buildStages(
    focumoriAssets.plants_sunflower_1_seedling,
    focumoriAssets.plants_sunflower_2_sprout,
    focumoriAssets.plants_sunflower_3_young,
    focumoriAssets.plants_sunflower_4_mature,
  ),
  daisy: buildStages(
    focumoriAssets.plants_daisy_1_seedling,
    focumoriAssets.plants_daisy_2_sprout,
    focumoriAssets.plants_daisy_3_young,
    focumoriAssets.plants_daisy_4_mature,
  ),
  lavender: buildStages(
    focumoriAssets.plants_lavender_1_seedling,
    focumoriAssets.plants_lavender_2_sprout,
    focumoriAssets.plants_lavender_3_young,
    focumoriAssets.plants_lavender_4_mature,
  ),
  tulip: buildStages(
    focumoriAssets.plants_tulip_1_seedling,
    focumoriAssets.plants_tulip_2_sprout,
    focumoriAssets.plants_tulip_3_young,
    focumoriAssets.plants_tulip_4_mature,
  ),
  hydrangea: buildStages(
    focumoriAssets.plants_hydrangea_1_seedling,
    focumoriAssets.plants_hydrangea_2_sprout,
    focumoriAssets.plants_hydrangea_3_young,
    focumoriAssets.plants_hydrangea_4_mature,
  ),
  rose: buildStages(
    focumoriAssets.plants_rose_1_seedling,
    focumoriAssets.plants_rose_2_sprout,
    focumoriAssets.plants_rose_3_young,
    focumoriAssets.plants_rose_4_mature,
  ),
  magnolia: buildStages(
    focumoriAssets.plants_magnolia_1_seedling,
    focumoriAssets.plants_magnolia_2_sprout,
    focumoriAssets.plants_magnolia_3_young,
    focumoriAssets.plants_magnolia_4_mature,
  ),
  'cherry-blossom': buildStages(
    focumoriAssets.plants_cherry_blossom_1_seedling,
    focumoriAssets.plants_cherry_blossom_2_sprout,
    focumoriAssets.plants_cherry_blossom_3_young,
    focumoriAssets.plants_cherry_blossom_4_mature,
  ),
  lily: buildStages(
    focumoriAssets.plants_lily_1_seedling,
    focumoriAssets.plants_lily_2_sprout,
    focumoriAssets.plants_lily_3_young,
    focumoriAssets.plants_lily_4_mature,
  ),
  succulent: buildStages(
    focumoriAssets.plants_succulent_1_seedling,
    focumoriAssets.plants_succulent_2_sprout,
    focumoriAssets.plants_succulent_3_young,
    focumoriAssets.plants_succulent_4_mature,
  ),
  cactus: buildStages(
    focumoriAssets.plants_cactus_1_seedling,
    focumoriAssets.plants_cactus_2_sprout,
    focumoriAssets.plants_cactus_3_young,
    focumoriAssets.plants_cactus_4_mature,
  ),
  mint: buildStages(
    focumoriAssets.plants_mint_1_seedling,
    focumoriAssets.plants_mint_2_sprout,
    focumoriAssets.plants_mint_3_young,
    focumoriAssets.plants_mint_4_mature,
  ),
  basil: buildStages(
    focumoriAssets.plants_basil_1_seedling,
    focumoriAssets.plants_basil_2_sprout,
    focumoriAssets.plants_basil_3_young,
    focumoriAssets.plants_basil_4_mature,
  ),
  strawberry: buildStages(
    focumoriAssets.plants_strawberry_1_seedling,
    focumoriAssets.plants_strawberry_2_sprout,
    focumoriAssets.plants_strawberry_3_young,
    focumoriAssets.plants_strawberry_4_mature,
  ),
  blueberry: buildStages(
    focumoriAssets.plants_blueberry_1_seedling,
    focumoriAssets.plants_blueberry_2_sprout,
    focumoriAssets.plants_blueberry_3_young,
    focumoriAssets.plants_blueberry_4_mature,
  ),
  licorice: buildStages(
    focumoriAssets.plants_licorice_1_seedling,
    focumoriAssets.plants_licorice_2_sprout,
    focumoriAssets.plants_licorice_3_young,
    focumoriAssets.plants_licorice_4_mature,
  ),
  'green-tea': buildStages(
    focumoriAssets.plants_green_tea_1_seedling,
    focumoriAssets.plants_green_tea_2_sprout,
    focumoriAssets.plants_green_tea_3_young,
    focumoriAssets.plants_green_tea_4_mature,
  ),
  poppy: buildStages(
    focumoriAssets.plants_poppy_1_seedling,
    focumoriAssets.plants_poppy_2_sprout,
    focumoriAssets.plants_poppy_3_young,
    focumoriAssets.plants_poppy_4_mature,
  ),
  honeysuckle: buildStages(
    focumoriAssets.plants_honeysuckle_1_seedling,
    focumoriAssets.plants_honeysuckle_2_sprout,
    focumoriAssets.plants_honeysuckle_3_young,
    focumoriAssets.plants_honeysuckle_4_mature,
  ),
};

export const GARDEN_ITEM_ASSET_MAP: Record<string, ImageSourcePropType> = {
  'item-stone-path': focumoriAssets.garden_tiles_stone,
  'item-water-tile': focumoriAssets.garden_tiles_water,
  'item-wood-path': focumoriAssets.garden_tiles_wood_flat,
  'item-bench': focumoriAssets.garden_decorations_bench,
  'item-lantern': focumoriAssets.garden_decorations_lantern,
  'item-fence': focumoriAssets.garden_decorations_fence,
  'item-potted-plant': focumoriAssets.garden_decorations_potted_plant,
  'item-flower-planter': focumoriAssets.garden_decorations_flower_planter,
  'item-flower-arch': focumoriAssets.garden_decorations_flower_arch,
  'item-well': focumoriAssets.garden_decorations_well,
  'item-fountain': focumoriAssets.garden_decorations_fountain,
  'item-cottage': focumoriAssets.garden_decorations_cottage,
  'item-greenhouse': focumoriAssets.garden_decorations_greenhouse,
  'item-windmill': focumoriAssets.garden_decorations_windmill,
};

export function getPlantStagesForSlug(slug: string): readonly PlantStageAsset[] {
  return ALL_PLANT_STAGES[slug] ?? ALL_PLANT_STAGES.clover;
}

export function getPlantPreviewImage(slug: string): ImageSourcePropType {
  const stages = getPlantStagesForSlug(slug);
  return stages[stages.length - 1].source;
}

export function getGardenItemImage(itemId: string): ImageSourcePropType {
  return (
    GARDEN_ITEM_ASSET_MAP[itemId] ?? focumoriAssets.garden_decorations_potted_plant
  );
}

export function getLocalizedPlantName(
  slugOrId: string,
  locale: SupportedLocale,
): string {
  const spec = FULL_PLANT_CATALOG_SPECS.find(
    (p) => p.slug === slugOrId || p.id === slugOrId,
  );
  if (!spec) return slugOrId;
  return locale === 'vi' ? spec.nameVi : spec.nameEn;
}

export function getLocalizedPlantDescription(
  slugOrId: string,
  locale: SupportedLocale,
): string {
  const spec = FULL_PLANT_CATALOG_SPECS.find(
    (p) => p.slug === slugOrId || p.id === slugOrId,
  );
  if (!spec) return '';
  return locale === 'vi' ? spec.descVi : spec.descEn;
}

export function getLocalizedItemName(
  itemId: string,
  locale: SupportedLocale,
): string {
  const spec = GARDEN_ITEM_CATALOG_SPECS.find(
    (i) => i.id === itemId || i.slug === itemId,
  );
  if (!spec) return itemId;
  return locale === 'vi' ? spec.nameVi : spec.nameEn;
}

export function getLocalizedItemDescription(
  itemId: string,
  locale: SupportedLocale,
): string {
  const spec = GARDEN_ITEM_CATALOG_SPECS.find(
    (i) => i.id === itemId || i.slug === itemId,
  );
  if (!spec) return '';
  return locale === 'vi' ? spec.descVi : spec.descEn;
}

export function getPlantSpec(slugOrId: string): PlantSeedSpec | undefined {
  return FULL_PLANT_CATALOG_SPECS.find(
    (p) => p.id === slugOrId || p.slug === slugOrId,
  );
}

export function getItemSpec(itemId: string): GardenItemCatalogSpec | undefined {
  return GARDEN_ITEM_CATALOG_SPECS.find(
    (i) => i.id === itemId || i.slug === itemId,
  );
}

/**
 * Resolves a plant detail entry by catalog ID or slug.
 * Returns null for invalid/unknown IDs so the UI can render a recoverable not-found state.
 */
export function resolvePlantDetailById(
  id: string | null | undefined,
  catalog: readonly PlantDefinition[],
  userPlants: readonly UserPlant[],
  unlockedIds: readonly string[] = [],
  placedPlantIds: readonly string[] = [],
): ResolvedPlantDetail | null {
  if (!id || !id.trim()) {
    return null;
  }

  const catalogMatch = catalog.find(
    (entry) => entry.id === id || entry.slug === id,
  );
  if (!catalogMatch) {
    return null;
  }

  const spec = getPlantSpec(catalogMatch.slug);
  const ownedInstances = userPlants.filter(
    (owned) => owned.plantCatalogId === catalogMatch.id,
  );
  const placedSet = new Set(placedPlantIds);
  const placedCount = ownedInstances.filter((inst) => placedSet.has(inst.id)).length;
  const isUnlocked =
    catalogMatch.isStarter || unlockedIds.includes(catalogMatch.id);

  return {
    id: catalogMatch.id,
    slug: catalogMatch.slug,
    nameEn: spec?.nameEn ?? catalogMatch.slug,
    nameVi: spec?.nameVi ?? catalogMatch.slug,
    descEn: spec?.descEn ?? '',
    descVi: spec?.descVi ?? '',
    rarity: catalogMatch.rarity,
    baseGrowthSeconds: catalogMatch.baseGrowthSeconds,
    requiredLevel: catalogMatch.requiredLevel,
    unlockCostLeaf: catalogMatch.unlockCostLeaf,
    unlockCostDew: catalogMatch.unlockCostDew,
    minFocusSeconds: catalogMatch.minFocusSeconds,
    isStarter: catalogMatch.isStarter,
    isUnlocked,
    ownedCount: ownedInstances.length,
    placedCount,
    stages: getPlantStagesForSlug(catalogMatch.slug),
  };
}
