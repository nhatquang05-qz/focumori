export type BotanicalCategory =
  | 'flowers'
  | 'herbs'
  | 'succulents'
  | 'fruit'
  | 'trees'
  | 'ornamental';

export const BOTANICAL_CATEGORIES: readonly BotanicalCategory[] = [
  'flowers',
  'herbs',
  'succulents',
  'fruit',
  'trees',
  'ornamental',
] as const;

/**
 * Authoritative mapping from every Focumori plant slug to its natural
 * botanical category (replacing legacy RPG rarity classifications in the UX).
 */
export const PLANT_BOTANICAL_CATEGORY_BY_SLUG: Record<string, BotanicalCategory> = {
  // Ornamental plants
  clover: 'ornamental',
  // Flowers
  sunflower: 'flowers',
  daisy: 'flowers',
  tulip: 'flowers',
  lavender: 'flowers',
  hydrangea: 'flowers',
  rose: 'flowers',
  lily: 'flowers',
  poppy: 'flowers',
  honeysuckle: 'flowers',
  // Herbs
  mint: 'herbs',
  basil: 'herbs',
  'green-tea': 'herbs',
  licorice: 'herbs',
  // Succulents & Cacti
  succulent: 'succulents',
  cactus: 'succulents',
  // Fruit plants
  strawberry: 'fruit',
  blueberry: 'fruit',
  // Trees
  magnolia: 'trees',
  'cherry-blossom': 'trees',
};

export function getBotanicalCategoryForPlant(slugOrId: string): BotanicalCategory {
  const normalized = slugOrId.replace(/^plant-/, '').trim().toLowerCase();
  return PLANT_BOTANICAL_CATEGORY_BY_SLUG[normalized] ?? 'ornamental';
}
