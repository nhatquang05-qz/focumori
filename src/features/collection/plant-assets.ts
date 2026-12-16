import type { ImageSourcePropType } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import type { TranslationKey } from '@/locales';
import type { PlantDefinition, PlantRarity, UserPlant } from '@/types';

export interface PlantStageAsset {
  stage: 1 | 2 | 3 | 4;
  labelKey: TranslationKey;
  source: ImageSourcePropType;
}

export interface PreviewPlantEntry {
  id: string;
  slug: string;
  nameKey: TranslationKey;
  descriptionKey: TranslationKey;
  rarity: PlantRarity;
  baseGrowthSeconds: number;
  isCatalogEntry: false;
  stages: readonly PlantStageAsset[];
}

export interface ResolvedPlantDetail {
  id: string;
  slug: string;
  nameKey: TranslationKey;
  descriptionKey: TranslationKey;
  rarity: PlantRarity;
  baseGrowthSeconds: number;
  isCatalogEntry: boolean;
  ownedCount: number;
  stages: readonly PlantStageAsset[];
}

const STARTER_PLANT_STAGES: Record<string, readonly PlantStageAsset[]> = {
  clover: [
    {
      stage: 1,
      labelKey: 'plants.stages.seedling',
      source: focumoriAssets.plants_clover_1_seedling,
    },
    {
      stage: 2,
      labelKey: 'plants.stages.sprout',
      source: focumoriAssets.plants_clover_2_sprout,
    },
    {
      stage: 3,
      labelKey: 'plants.stages.young',
      source: focumoriAssets.plants_clover_3_young,
    },
    {
      stage: 4,
      labelKey: 'plants.stages.mature',
      source: focumoriAssets.plants_clover_4_mature,
    },
  ],
  sunflower: [
    {
      stage: 1,
      labelKey: 'plants.stages.seedling',
      source: focumoriAssets.plants_sunflower_1_seedling,
    },
    {
      stage: 2,
      labelKey: 'plants.stages.sprout',
      source: focumoriAssets.plants_sunflower_2_sprout,
    },
    {
      stage: 3,
      labelKey: 'plants.stages.young',
      source: focumoriAssets.plants_sunflower_3_young,
    },
    {
      stage: 4,
      labelKey: 'plants.stages.mature',
      source: focumoriAssets.plants_sunflower_4_mature,
    },
  ],
  daisy: [
    {
      stage: 1,
      labelKey: 'plants.stages.seedling',
      source: focumoriAssets.plants_daisy_1_seedling,
    },
    {
      stage: 2,
      labelKey: 'plants.stages.sprout',
      source: focumoriAssets.plants_daisy_2_sprout,
    },
    {
      stage: 3,
      labelKey: 'plants.stages.young',
      source: focumoriAssets.plants_daisy_3_young,
    },
    {
      stage: 4,
      labelKey: 'plants.stages.mature',
      source: focumoriAssets.plants_daisy_4_mature,
    },
  ],
};

/**
 * Read-only preview species from the prototype art pack.
 * These are NEVER inserted into SQLite plant_catalog during Phase 1.4.
 */
export const UPCOMING_PREVIEW_PLANTS: readonly PreviewPlantEntry[] = [
  {
    id: 'preview-lavender',
    slug: 'lavender',
    nameKey: 'plants.lavender.name',
    descriptionKey: 'plants.lavender.description',
    rarity: 'rare',
    baseGrowthSeconds: 1800,
    isCatalogEntry: false,
    stages: [
      {
        stage: 1,
        labelKey: 'plants.stages.seedling',
        source: focumoriAssets.plants_lavender_1_seedling,
      },
      {
        stage: 2,
        labelKey: 'plants.stages.sprout',
        source: focumoriAssets.plants_lavender_2_sprout,
      },
      {
        stage: 3,
        labelKey: 'plants.stages.young',
        source: focumoriAssets.plants_lavender_3_young,
      },
      {
        stage: 4,
        labelKey: 'plants.stages.mature',
        source: focumoriAssets.plants_lavender_4_mature,
      },
    ],
  },
  {
    id: 'preview-tulip',
    slug: 'tulip',
    nameKey: 'plants.tulip.name',
    descriptionKey: 'plants.tulip.description',
    rarity: 'uncommon',
    baseGrowthSeconds: 1500,
    isCatalogEntry: false,
    stages: [
      {
        stage: 1,
        labelKey: 'plants.stages.seedling',
        source: focumoriAssets.plants_tulip_1_seedling,
      },
      {
        stage: 2,
        labelKey: 'plants.stages.sprout',
        source: focumoriAssets.plants_tulip_2_sprout,
      },
      {
        stage: 3,
        labelKey: 'plants.stages.young',
        source: focumoriAssets.plants_tulip_3_young,
      },
      {
        stage: 4,
        labelKey: 'plants.stages.mature',
        source: focumoriAssets.plants_tulip_4_mature,
      },
    ],
  },
  {
    id: 'preview-sakura',
    slug: 'cherry-blossom',
    nameKey: 'plants.sakura.name',
    descriptionKey: 'plants.sakura.description',
    rarity: 'epic',
    baseGrowthSeconds: 3000,
    isCatalogEntry: false,
    stages: [
      {
        stage: 1,
        labelKey: 'plants.stages.seedling',
        source: focumoriAssets.plants_cherry_blossom_1_seedling,
      },
      {
        stage: 2,
        labelKey: 'plants.stages.sprout',
        source: focumoriAssets.plants_cherry_blossom_2_sprout,
      },
      {
        stage: 3,
        labelKey: 'plants.stages.young',
        source: focumoriAssets.plants_cherry_blossom_3_young,
      },
      {
        stage: 4,
        labelKey: 'plants.stages.mature',
        source: focumoriAssets.plants_cherry_blossom_4_mature,
      },
    ],
  },
  {
    id: 'preview-mint',
    slug: 'mint',
    nameKey: 'plants.mint.name',
    descriptionKey: 'plants.mint.description',
    rarity: 'common',
    baseGrowthSeconds: 1200,
    isCatalogEntry: false,
    stages: [
      {
        stage: 1,
        labelKey: 'plants.stages.seedling',
        source: focumoriAssets.plants_mint_1_seedling,
      },
      {
        stage: 2,
        labelKey: 'plants.stages.sprout',
        source: focumoriAssets.plants_mint_2_sprout,
      },
      {
        stage: 3,
        labelKey: 'plants.stages.young',
        source: focumoriAssets.plants_mint_3_young,
      },
      {
        stage: 4,
        labelKey: 'plants.stages.mature',
        source: focumoriAssets.plants_mint_4_mature,
      },
    ],
  },
];

export const UPCOMING_PREVIEW_DECORATIONS: readonly {
  id: string;
  nameKey: TranslationKey;
  rarity: PlantRarity;
  source: ImageSourcePropType;
}[] = [
  {
    id: 'deco-cottage',
    nameKey: 'collection.decoCottage',
    rarity: 'rare',
    source: focumoriAssets.garden_decorations_cottage,
  },
  {
    id: 'deco-lantern',
    nameKey: 'collection.decoLantern',
    rarity: 'uncommon',
    source: focumoriAssets.garden_decorations_lantern,
  },
  {
    id: 'deco-bench',
    nameKey: 'collection.decoBench',
    rarity: 'common',
    source: focumoriAssets.garden_decorations_bench,
  },
  {
    id: 'deco-fountain',
    nameKey: 'collection.decoFountain',
    rarity: 'epic',
    source: focumoriAssets.garden_decorations_fountain,
  },
];

export function getPlantStagesForSlug(slug: string): readonly PlantStageAsset[] {
  const starter = STARTER_PLANT_STAGES[slug];
  if (starter) {
    return starter;
  }
  const preview = UPCOMING_PREVIEW_PLANTS.find((p) => p.slug === slug);
  if (preview) {
    return preview.stages;
  }
  return STARTER_PLANT_STAGES.clover;
}

export function getPlantPreviewImage(slug: string): ImageSourcePropType {
  const stages = getPlantStagesForSlug(slug);
  return stages[stages.length - 1].source;
}

/**
 * Resolves a plant detail entry by catalog ID, slug, or preview ID.
 * Returns null for invalid/unknown IDs so the UI can render a recoverable not-found state.
 */
export function resolvePlantDetailById(
  id: string | null | undefined,
  catalog: readonly PlantDefinition[],
  userPlants: readonly UserPlant[],
): ResolvedPlantDetail | null {
  if (!id || !id.trim()) {
    return null;
  }

  const catalogMatch = catalog.find(
    (entry) => entry.id === id || entry.slug === id,
  );
  if (catalogMatch) {
    const ownedCount = userPlants.filter(
      (owned) => owned.plantCatalogId === catalogMatch.id,
    ).length;

    return {
      id: catalogMatch.id,
      slug: catalogMatch.slug,
      nameKey: catalogMatch.nameKey as TranslationKey,
      descriptionKey: catalogMatch.descriptionKey as TranslationKey,
      rarity: catalogMatch.rarity,
      baseGrowthSeconds: catalogMatch.baseGrowthSeconds,
      isCatalogEntry: true,
      ownedCount,
      stages: getPlantStagesForSlug(catalogMatch.slug),
    };
  }

  const previewMatch = UPCOMING_PREVIEW_PLANTS.find(
    (entry) => entry.id === id || entry.slug === id,
  );
  if (previewMatch) {
    return {
      ...previewMatch,
      ownedCount: 0,
    };
  }

  return null;
}
