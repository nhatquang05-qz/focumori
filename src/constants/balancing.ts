import type { ItemType, PlantRarity } from '../types';

/**
 * Centralized economy, progression, garden, mission, and achievement balancing.
 */

export const FOCUS_REWARD_RULES = {
  minEligibleSeconds: 5 * 60,
  maxStopwatchRewardSeconds: 180 * 60,
  leafPerMinute: 1,
  expPerMinute: 1,
} as const;

export function calculateSessionRewardAmounts(
  actualFocusedSeconds: number,
  isStopwatch: boolean = false,
): { eligible: boolean; leafEarned: number; expEarned: number } {
  const safeSeconds = Math.max(0, Math.floor(actualFocusedSeconds));
  if (safeSeconds < FOCUS_REWARD_RULES.minEligibleSeconds) {
    return { eligible: false, leafEarned: 0, expEarned: 0 };
  }
  const cappedSeconds = isStopwatch
    ? Math.min(safeSeconds, FOCUS_REWARD_RULES.maxStopwatchRewardSeconds)
    : safeSeconds;
  const wholeMinutes = Math.floor(cappedSeconds / 60);
  return {
    eligible: wholeMinutes >= 5,
    leafEarned: wholeMinutes * FOCUS_REWARD_RULES.leafPerMinute,
    expEarned: wholeMinutes * FOCUS_REWARD_RULES.expPerMinute,
  };
}

/**
 * Level-local EXP model:
 * - `user_profile.experience` stores EXP earned toward the next level.
 * - `requiredExpForNextLevel(level) = 100 + (level - 1) * 50`.
 * - Overflow EXP is carried across multiple level-ups and never discarded.
 */
export function requiredExpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 + (safeLevel - 1) * 50;
}

export function applyExperienceGain(
  currentLevel: number,
  currentExp: number,
  gainedExp: number,
): { level: number; experience: number; levelsGained: number } {
  let level = Math.max(1, Math.floor(currentLevel));
  let exp = Math.max(0, Math.floor(currentExp)) + Math.max(0, Math.floor(gainedExp));
  let levelsGained = 0;

  while (exp >= requiredExpForNextLevel(level)) {
    exp -= requiredExpForNextLevel(level);
    level += 1;
    levelsGained += 1;
  }

  return { level, experience: exp, levelsGained };
}

export interface GardenExpansionTier {
  size: number;
  requiredLevel: number;
  costLeaf: number;
}

export const GARDEN_EXPANSION_TIERS: readonly GardenExpansionTier[] = [
  { size: 6, requiredLevel: 1, costLeaf: 0 },
  { size: 8, requiredLevel: 5, costLeaf: 300 },
  { size: 10, requiredLevel: 10, costLeaf: 750 },
  { size: 12, requiredLevel: 15, costLeaf: 1500 },
  { size: 14, requiredLevel: 20, costLeaf: 3000 },
  { size: 16, requiredLevel: 30, costLeaf: 5000 },
] as const;

export function getNextGardenExpansionTier(
  currentSize: number,
): GardenExpansionTier | null {
  return (
    GARDEN_EXPANSION_TIERS.find((tier) => tier.size > currentSize) ?? null
  );
}

export interface PlantSeedSpec {
  id: string;
  slug: string;
  nameEn: string;
  nameVi: string;
  descEn: string;
  descVi: string;
  rarity: PlantRarity;
  requiredLevel: number;
  unlockCostLeaf: number;
  unlockCostDew: number;
  minFocusSeconds: number;
  baseGrowthSeconds: number;
  isStarter: boolean;
}

/**
 * All 20 valid plant species matching assets/focumori/plants/*.
 * Clover, Sunflower, and Daisy are free starter species.
 */
export const FULL_PLANT_CATALOG_SPECS: readonly PlantSeedSpec[] = [
  {
    id: 'plant-clover',
    slug: 'clover',
    nameEn: 'Clover',
    nameVi: 'Cỏ ba lá',
    descEn: 'A hardy little sprout that thrives on steady focus.',
    descVi: 'Mầm xanh bền bỉ lớn lên từ những phiên tập trung đều đặn.',
    rarity: 'common',
    requiredLevel: 1,
    unlockCostLeaf: 0,
    unlockCostDew: 0,
    minFocusSeconds: 300,
    baseGrowthSeconds: 1500,
    isStarter: true,
  },
  {
    id: 'plant-sunflower',
    slug: 'sunflower',
    nameEn: 'Sunflower',
    nameVi: 'Hướng dương',
    descEn: 'A bright bloom that follows calm, consistent effort.',
    descVi: 'Bông hoa rạng rỡ nở từ sự kiên trì nhẹ nhàng.',
    rarity: 'common',
    requiredLevel: 1,
    unlockCostLeaf: 0,
    unlockCostDew: 0,
    minFocusSeconds: 300,
    baseGrowthSeconds: 1500,
    isStarter: true,
  },
  {
    id: 'plant-daisy',
    slug: 'daisy',
    nameEn: 'Daisy',
    nameVi: 'Cúc họa mi',
    descEn: 'A gentle meadow flower grown from peaceful sessions.',
    descVi: 'Đóa hoa đồng nội dịu dàng lớn lên từ những giờ yên tĩnh.',
    rarity: 'common',
    requiredLevel: 1,
    unlockCostLeaf: 0,
    unlockCostDew: 0,
    minFocusSeconds: 300,
    baseGrowthSeconds: 1500,
    isStarter: true,
  },
  {
    id: 'plant-mint',
    slug: 'mint',
    nameEn: 'Mint',
    nameVi: 'Bạc hà',
    descEn: 'Crisp aromatic leaves that refresh quiet study corners.',
    descVi: 'Tán lá thơm mát mang lại sự tỉnh táo cho góc học tập.',
    rarity: 'common',
    requiredLevel: 1,
    unlockCostLeaf: 60,
    unlockCostDew: 0,
    minFocusSeconds: 300,
    baseGrowthSeconds: 1200,
    isStarter: false,
  },
  {
    id: 'plant-basil',
    slug: 'basil',
    nameEn: 'Basil',
    nameVi: 'Húng quế',
    descEn: 'Warm kitchen herb flourishing under sunlit focus blocks.',
    descVi: 'Loài thảo mộc ấm áp lớn nhanh dưới những giờ tập trung.',
    rarity: 'common',
    requiredLevel: 2,
    unlockCostLeaf: 80,
    unlockCostDew: 0,
    minFocusSeconds: 300,
    baseGrowthSeconds: 1200,
    isStarter: false,
  },
  {
    id: 'plant-succulent',
    slug: 'succulent',
    nameEn: 'Succulent',
    nameVi: 'Sen đá',
    descEn: 'Patient rosette that stores every quiet minute of effort.',
    descVi: 'Đóa sen đá bền bỉ lưu giữ từng phút tập trung điềm tĩnh.',
    rarity: 'common',
    requiredLevel: 2,
    unlockCostLeaf: 90,
    unlockCostDew: 0,
    minFocusSeconds: 600,
    baseGrowthSeconds: 1500,
    isStarter: false,
  },
  {
    id: 'plant-tulip',
    slug: 'tulip',
    nameEn: 'Tulip',
    nameVi: 'Hoa tulip',
    descEn: 'Velvet spring petals symbolizing renewed daily rhythm.',
    descVi: 'Cánh hoa mùa xuân tượng trưng cho nhịp sống mới mẻ.',
    rarity: 'uncommon',
    requiredLevel: 3,
    unlockCostLeaf: 120,
    unlockCostDew: 0,
    minFocusSeconds: 600,
    baseGrowthSeconds: 1500,
    isStarter: false,
  },
  {
    id: 'plant-cactus',
    slug: 'cactus',
    nameEn: 'Cactus',
    nameVi: 'Xương rồng',
    descEn: 'Resilient desert companion built for long deep-work streaks.',
    descVi: 'Người bạn kiên cường dành cho chuỗi tập trung dài hơi.',
    rarity: 'uncommon',
    requiredLevel: 3,
    unlockCostLeaf: 140,
    unlockCostDew: 0,
    minFocusSeconds: 900,
    baseGrowthSeconds: 1800,
    isStarter: false,
  },
  {
    id: 'plant-strawberry',
    slug: 'strawberry',
    nameEn: 'Strawberry',
    nameVi: 'Dâu tây',
    descEn: 'Sweet ruby berries ripened through steady afternoon focus.',
    descVi: 'Trái dâu đỏ mọng chín dần qua những buổi chiều chăm chỉ.',
    rarity: 'uncommon',
    requiredLevel: 4,
    unlockCostLeaf: 160,
    unlockCostDew: 0,
    minFocusSeconds: 900,
    baseGrowthSeconds: 1800,
    isStarter: false,
  },
  {
    id: 'plant-green-tea',
    slug: 'green-tea',
    nameEn: 'Green Tea',
    nameVi: 'Trà xanh',
    descEn: 'Serene hillside tea leaves steeped in mindful clarity.',
    descVi: 'Lá trà xanh thanh tịnh nuôi dưỡng tâm trí sáng suốt.',
    rarity: 'uncommon',
    requiredLevel: 4,
    unlockCostLeaf: 180,
    unlockCostDew: 0,
    minFocusSeconds: 900,
    baseGrowthSeconds: 1800,
    isStarter: false,
  },
  {
    id: 'plant-lavender',
    slug: 'lavender',
    nameEn: 'Lavender',
    nameVi: 'Oải hương',
    descEn: 'Fragrant violet spikes that bring calm to evening sessions.',
    descVi: 'Sắc tím thơm dịu mang lại bình yên cho buổi tối tập trung.',
    rarity: 'rare',
    requiredLevel: 5,
    unlockCostLeaf: 220,
    unlockCostDew: 1,
    minFocusSeconds: 1200,
    baseGrowthSeconds: 1800,
    isStarter: false,
  },
  {
    id: 'plant-blueberry',
    slug: 'blueberry',
    nameEn: 'Blueberry',
    nameVi: 'Việt quất',
    descEn: 'Frosty blue clusters harvested from disciplined study weeks.',
    descVi: 'Chùm việt quất xanh mát thu hoạch từ những tuần kỷ luật.',
    rarity: 'rare',
    requiredLevel: 6,
    unlockCostLeaf: 250,
    unlockCostDew: 1,
    minFocusSeconds: 1200,
    baseGrowthSeconds: 2100,
    isStarter: false,
  },
  {
    id: 'plant-poppy',
    slug: 'poppy',
    nameEn: 'Poppy',
    nameVi: 'Hoa anh túc đỏ',
    descEn: 'Vivid scarlet petals swaying in a sunlit meadow breeze.',
    descVi: 'Cánh hoa đỏ thắm đung đưa nhẹ trong nắng sớm.',
    rarity: 'rare',
    requiredLevel: 7,
    unlockCostLeaf: 280,
    unlockCostDew: 2,
    minFocusSeconds: 1200,
    baseGrowthSeconds: 2100,
    isStarter: false,
  },
  {
    id: 'plant-lily',
    slug: 'lily',
    nameEn: 'Lily',
    nameVi: 'Hoa bách hợp',
    descEn: 'Graceful ivory trumpets blooming after undisturbed deep work.',
    descVi: 'Đóa bách hợp thanh tao nở rộ sau giờ làm việc sâu.',
    rarity: 'rare',
    requiredLevel: 8,
    unlockCostLeaf: 320,
    unlockCostDew: 2,
    minFocusSeconds: 1500,
    baseGrowthSeconds: 2400,
    isStarter: false,
  },
  {
    id: 'plant-licorice',
    slug: 'licorice',
    nameEn: 'Licorice',
    nameVi: 'Cam thảo',
    descEn: 'Delicate botanical herb prized by dedicated apothecaries.',
    descVi: 'Loài thảo dược quý dành cho những người làm vườn bền bỉ.',
    rarity: 'rare',
    requiredLevel: 9,
    unlockCostLeaf: 350,
    unlockCostDew: 3,
    minFocusSeconds: 1500,
    baseGrowthSeconds: 2400,
    isStarter: false,
  },
  {
    id: 'plant-hydrangea',
    slug: 'hydrangea',
    nameEn: 'Hydrangea',
    nameVi: 'Cẩm tú cầu',
    descEn: 'Lush cloud-like blossoms nourished by patient rainy days.',
    descVi: 'Chùm hoa tròn đầy lớn lên trong những ngày mưa yên ả.',
    rarity: 'epic',
    requiredLevel: 10,
    unlockCostLeaf: 420,
    unlockCostDew: 4,
    minFocusSeconds: 1500,
    baseGrowthSeconds: 2700,
    isStarter: false,
  },
  {
    id: 'plant-rose',
    slug: 'rose',
    nameEn: 'Rose',
    nameVi: 'Hoa hồng',
    descEn: 'Classic crimson bloom earned through enduring devotion.',
    descVi: 'Đóa hồng kiêu sa kết tinh từ sự tận tâm mỗi ngày.',
    rarity: 'epic',
    requiredLevel: 12,
    unlockCostLeaf: 500,
    unlockCostDew: 5,
    minFocusSeconds: 1800,
    baseGrowthSeconds: 2700,
    isStarter: false,
  },
  {
    id: 'plant-honeysuckle',
    slug: 'honeysuckle',
    nameEn: 'Honeysuckle',
    nameVi: 'Kim ngân hoa',
    descEn: 'Golden-white climbing blossoms scented with summer warmth.',
    descVi: 'Sắc hoa vàng trắng dịu ngọt hương nắng mùa hạ.',
    rarity: 'epic',
    requiredLevel: 14,
    unlockCostLeaf: 580,
    unlockCostDew: 6,
    minFocusSeconds: 1800,
    baseGrowthSeconds: 3000,
    isStarter: false,
  },
  {
    id: 'plant-magnolia',
    slug: 'magnolia',
    nameEn: 'Magnolia',
    nameVi: 'Mộc lan',
    descEn: 'Timeless sculpted petals celebrating mastery of deep focus.',
    descVi: 'Cánh mộc lan tinh khôi tôn vinh sự làm chủ tập trung.',
    rarity: 'legendary',
    requiredLevel: 16,
    unlockCostLeaf: 750,
    unlockCostDew: 8,
    minFocusSeconds: 2400,
    baseGrowthSeconds: 3000,
    isStarter: false,
  },
  {
    id: 'plant-cherry-blossom',
    slug: 'cherry-blossom',
    nameEn: 'Cherry Blossom',
    nameVi: 'Hoa anh đào',
    descEn: 'A luminous sakura tree crowning a master gardener’s sanctuary.',
    descVi: 'Cây anh đào rực rỡ điểm tô cho khu vườn của bậc thầy.',
    rarity: 'legendary',
    requiredLevel: 20,
    unlockCostLeaf: 1000,
    unlockCostDew: 12,
    minFocusSeconds: 2700,
    baseGrowthSeconds: 3600,
    isStarter: false,
  },
] as const;

export interface GardenItemCatalogSpec {
  id: string;
  slug: string;
  nameEn: string;
  nameVi: string;
  descEn: string;
  descVi: string;
  itemType: ItemType;
  rarity: PlantRarity;
  gridWidth: number;
  gridHeight: number;
  costLeaf: number;
  costDew: number;
  requiredLevel: number;
  assetKey: string;
  isSymmetric: boolean;
}

export const GARDEN_ITEM_CATALOG_SPECS: readonly GardenItemCatalogSpec[] = [
  {
    id: 'item-stone-path',
    slug: 'stone-path',
    nameEn: 'Stone Path',
    nameVi: 'Lối đá',
    descEn: 'Smooth stepping stones linking garden corners.',
    descVi: 'Những phiến đá mịn nối liền các góc vườn.',
    itemType: 'path',
    rarity: 'common',
    gridWidth: 1,
    gridHeight: 1,
    costLeaf: 25,
    costDew: 0,
    requiredLevel: 1,
    assetKey: 'garden_tiles_stone',
    isSymmetric: true,
  },
  {
    id: 'item-water-tile',
    slug: 'water-tile',
    nameEn: 'Pond Tile',
    nameVi: 'Ô mặt nước',
    descEn: 'Clear reflective water for tranquil garden ponds.',
    descVi: 'Làn nước trong xanh tạo hồ nhỏ thanh bình.',
    itemType: 'tile',
    rarity: 'common',
    gridWidth: 1,
    gridHeight: 1,
    costLeaf: 40,
    costDew: 0,
    requiredLevel: 1,
    assetKey: 'garden_tiles_water',
    isSymmetric: true,
  },
  {
    id: 'item-wood-path',
    slug: 'wood-path',
    nameEn: 'Wood Decking',
    nameVi: 'Sàn gỗ',
    descEn: 'Warm timber tiles for cozy sitting nooks.',
    descVi: 'Tấm sàn gỗ ấm áp cho góc nghỉ chân.',
    itemType: 'path',
    rarity: 'common',
    gridWidth: 1,
    gridHeight: 1,
    costLeaf: 35,
    costDew: 0,
    requiredLevel: 1,
    assetKey: 'garden_tiles_wood_flat',
    isSymmetric: true,
  },
  {
    id: 'item-bench',
    slug: 'bench',
    nameEn: 'Wood Bench',
    nameVi: 'Ghế gỗ vườn',
    descEn: 'A peaceful bench for Mori to rest between sessions.',
    descVi: 'Chiếc ghế gỗ êm ái cho Mori nghỉ ngơi giữa các phiên.',
    itemType: 'decoration',
    rarity: 'common',
    gridWidth: 1,
    gridHeight: 1,
    costLeaf: 60,
    costDew: 0,
    requiredLevel: 1,
    assetKey: 'garden_decorations_bench',
    isSymmetric: false,
  },
  {
    id: 'item-lantern',
    slug: 'lantern',
    nameEn: 'Warm Lantern',
    nameVi: 'Đèn lồng ấm',
    descEn: 'Soft golden light guiding evening study walks.',
    descVi: 'Ánh đèn vàng dịu soi sáng khu vườn buổi tối.',
    itemType: 'decoration',
    rarity: 'common',
    gridWidth: 1,
    gridHeight: 1,
    costLeaf: 70,
    costDew: 0,
    requiredLevel: 1,
    assetKey: 'garden_decorations_lantern',
    isSymmetric: true,
  },
  {
    id: 'item-fence',
    slug: 'fence',
    nameEn: 'Garden Fence',
    nameVi: 'Hàng rào gỗ',
    descEn: 'Charming timber border framing flower beds.',
    descVi: 'Hàng rào gỗ mộc mạc viền quanh luống hoa.',
    itemType: 'decoration',
    rarity: 'common',
    gridWidth: 1,
    gridHeight: 1,
    costLeaf: 45,
    costDew: 0,
    requiredLevel: 1,
    assetKey: 'garden_decorations_fence',
    isSymmetric: false,
  },
  {
    id: 'item-potted-plant',
    slug: 'potted-plant',
    nameEn: 'Potted Fern',
    nameVi: 'Chậu cây cảnh',
    descEn: 'Terracotta pot adding lush greenery anywhere.',
    descVi: 'Chậu đất nung điểm xuyết sắc xanh cho mọi góc vườn.',
    itemType: 'decoration',
    rarity: 'common',
    gridWidth: 1,
    gridHeight: 1,
    costLeaf: 55,
    costDew: 0,
    requiredLevel: 2,
    assetKey: 'garden_decorations_potted_plant',
    isSymmetric: true,
  },
  {
    id: 'item-flower-planter',
    slug: 'flower-planter',
    nameEn: 'Flower Planter',
    nameVi: 'Bồn hoa gỗ',
    descEn: 'Raised wooden planter overflowing with blossoms.',
    descVi: 'Bồn gỗ rực rỡ sắc hoa tươi tắn.',
    itemType: 'decoration',
    rarity: 'uncommon',
    gridWidth: 1,
    gridHeight: 1,
    costLeaf: 95,
    costDew: 0,
    requiredLevel: 2,
    assetKey: 'garden_decorations_flower_planter',
    isSymmetric: false,
  },
  {
    id: 'item-flower-arch',
    slug: 'flower-arch',
    nameEn: 'Flower Arch',
    nameVi: 'Cổng vòm hoa',
    descEn: 'Blooming archway welcoming every focus ritual.',
    descVi: 'Vòm hoa nở rộ chào đón mỗi phiên tập trung.',
    itemType: 'decoration',
    rarity: 'uncommon',
    gridWidth: 2,
    gridHeight: 1,
    costLeaf: 180,
    costDew: 0,
    requiredLevel: 3,
    assetKey: 'garden_decorations_flower_arch',
    isSymmetric: false,
  },
  {
    id: 'item-well',
    slug: 'well',
    nameEn: 'Wishing Well',
    nameVi: 'Giếng nước cổ',
    descEn: 'Mossy stone well drawing cool spring water.',
    descVi: 'Chiếc giếng đá phủ rêu giữ nguồn nước mát lành.',
    itemType: 'decoration',
    rarity: 'rare',
    gridWidth: 1,
    gridHeight: 1,
    costLeaf: 220,
    costDew: 1,
    requiredLevel: 4,
    assetKey: 'garden_decorations_well',
    isSymmetric: true,
  },
  {
    id: 'item-fountain',
    slug: 'fountain',
    nameEn: 'Stone Fountain',
    nameVi: 'Đài phun nước',
    descEn: 'Gentle tiered fountain anchoring the garden square.',
    descVi: 'Đài phun nước đá tạo điểm nhấn thanh bình giữa vườn.',
    itemType: 'decoration',
    rarity: 'rare',
    gridWidth: 2,
    gridHeight: 2,
    costLeaf: 340,
    costDew: 2,
    requiredLevel: 5,
    assetKey: 'garden_decorations_fountain',
    isSymmetric: true,
  },
  {
    id: 'item-cottage',
    slug: 'cottage',
    nameEn: 'Garden Cottage',
    nameVi: 'Nhà gỗ nhỏ',
    descEn: 'Mori’s cozy storybook study cottage.',
    descVi: 'Ngôi nhà gỗ ấm cúng nơi Mori đọc sách mỗi ngày.',
    itemType: 'decoration',
    rarity: 'epic',
    gridWidth: 2,
    gridHeight: 2,
    costLeaf: 480,
    costDew: 3,
    requiredLevel: 6,
    assetKey: 'garden_decorations_cottage',
    isSymmetric: false,
  },
  {
    id: 'item-greenhouse',
    slug: 'greenhouse',
    nameEn: 'Glass Greenhouse',
    nameVi: 'Nhà kính thực vật',
    descEn: 'Sun-drenched conservatory for rare botanical species.',
    descVi: 'Nhà kính tràn nắng ươm dưỡng các loài hoa quý.',
    itemType: 'decoration',
    rarity: 'epic',
    gridWidth: 2,
    gridHeight: 2,
    costLeaf: 600,
    costDew: 4,
    requiredLevel: 8,
    assetKey: 'garden_decorations_greenhouse',
    isSymmetric: false,
  },
  {
    id: 'item-windmill',
    slug: 'windmill',
    nameEn: 'Meadow Windmill',
    nameVi: 'Cối xay gió',
    descEn: 'Breezy countryside landmark overlooking your sanctuary.',
    descVi: 'Cối xay gió yên bình vươn cao giữa khu vườn xanh.',
    itemType: 'decoration',
    rarity: 'legendary',
    gridWidth: 2,
    gridHeight: 2,
    costLeaf: 800,
    costDew: 6,
    requiredLevel: 10,
    assetKey: 'garden_decorations_windmill',
    isSymmetric: false,
  },
] as const;

export const STARTER_DECORATION_INVENTORY: readonly {
  referenceId: string;
  quantity: number;
}[] = [
  { referenceId: 'item-bench', quantity: 1 },
  { referenceId: 'item-lantern', quantity: 1 },
  { referenceId: 'item-stone-path', quantity: 2 },
] as const;

export interface DailyMissionSpec {
  id: string;
  titleEn: string;
  titleVi: string;
  metric: 'sessions' | 'minutes';
  target: number;
  rewardLeaf: number;
  rewardDew: number;
}

export const DAILY_MISSION_SPECS: readonly DailyMissionSpec[] = [
  {
    id: 'mission-1-session',
    titleEn: 'Complete 1 focus session',
    titleVi: 'Hoàn thành 1 phiên tập trung',
    metric: 'sessions',
    target: 1,
    rewardLeaf: 10,
    rewardDew: 0,
  },
  {
    id: 'mission-3-sessions',
    titleEn: 'Complete 3 focus sessions',
    titleVi: 'Hoàn thành 3 phiên tập trung',
    metric: 'sessions',
    target: 3,
    rewardLeaf: 30,
    rewardDew: 0,
  },
  {
    id: 'mission-60-minutes',
    titleEn: 'Focus for 60 minutes today',
    titleVi: 'Tập trung 60 phút hôm nay',
    metric: 'minutes',
    target: 60,
    rewardLeaf: 50,
    rewardDew: 0,
  },
  {
    id: 'mission-120-minutes',
    titleEn: 'Focus for 120 minutes today',
    titleVi: 'Tập trung 120 phút hôm nay',
    metric: 'minutes',
    target: 120,
    rewardLeaf: 0,
    rewardDew: 3,
  },
] as const;

export interface DailyLoginRewardSpec {
  day: number;
  leaf: number;
  dew: number;
}

export const DAILY_LOGIN_REWARDS: readonly DailyLoginRewardSpec[] = [
  { day: 1, leaf: 20, dew: 0 },
  { day: 2, leaf: 30, dew: 0 },
  { day: 3, leaf: 40, dew: 0 },
  { day: 4, leaf: 50, dew: 0 },
  { day: 5, leaf: 0, dew: 2 },
  { day: 6, leaf: 80, dew: 0 },
  { day: 7, leaf: 150, dew: 5 },
] as const;

export interface StreakMilestoneSpec {
  id: string;
  days: number;
  rewardLeaf: number;
  rewardDew: number;
}

export const STREAK_MILESTONES: readonly StreakMilestoneSpec[] = [
  { id: 'streak-7d', days: 7, rewardLeaf: 100, rewardDew: 3 },
  { id: 'streak-30d', days: 30, rewardLeaf: 400, rewardDew: 10 },
] as const;

export type AchievementMetric =
  | 'completed_sessions'
  | 'total_minutes'
  | 'longest_session_minutes'
  | 'daily_goals_met'
  | 'longest_streak'
  | 'discovered_species'
  | 'total_plants_owned'
  | 'garden_items_placed'
  | 'garden_size'
  | 'user_level';

export interface AchievementSpec {
  id: string;
  titleEn: string;
  titleVi: string;
  descEn: string;
  descVi: string;
  metric: AchievementMetric;
  target: number;
  rewardLeaf: number;
  rewardDew: number;
}

/**
 * 26 meaningful offline achievements covering focus, streaks, collection,
 * garden building, and level progression.
 */
export const ACHIEVEMENT_SPECS: readonly AchievementSpec[] = [
  { id: 'ach-first-session', titleEn: 'First Sprout', titleVi: 'Mầm xanh đầu tiên', descEn: 'Complete your first focus session.', descVi: 'Hoàn thành phiên tập trung đầu tiên.', metric: 'completed_sessions', target: 1, rewardLeaf: 20, rewardDew: 0 },
  { id: 'ach-sessions-5', titleEn: 'Growing Habit', titleVi: 'Thói quen nảy mầm', descEn: 'Complete 5 focus sessions.', descVi: 'Hoàn thành 5 phiên tập trung.', metric: 'completed_sessions', target: 5, rewardLeaf: 35, rewardDew: 0 },
  { id: 'ach-sessions-20', titleEn: 'Dedicated Gardener', titleVi: 'Người làm vườn chăm chỉ', descEn: 'Complete 20 focus sessions.', descVi: 'Hoàn thành 20 phiên tập trung.', metric: 'completed_sessions', target: 20, rewardLeaf: 80, rewardDew: 1 },
  { id: 'ach-sessions-50', titleEn: 'Seasoned Keeper', titleVi: 'Người giữ vườn dày dạn', descEn: 'Complete 50 focus sessions.', descVi: 'Hoàn thành 50 phiên tập trung.', metric: 'completed_sessions', target: 50, rewardLeaf: 150, rewardDew: 3 },
  { id: 'ach-sessions-100', titleEn: 'Centurion of Calm', titleVi: 'Trăm phiên tĩnh lặng', descEn: 'Complete 100 focus sessions.', descVi: 'Hoàn thành 100 phiên tập trung.', metric: 'completed_sessions', target: 100, rewardLeaf: 300, rewardDew: 6 },

  { id: 'ach-hours-1', titleEn: 'First Hour', titleVi: 'Giờ đầu tiên', descEn: 'Accumulate 1 hour of focused time.', descVi: 'Tích lũy 1 giờ tập trung.', metric: 'total_minutes', target: 60, rewardLeaf: 25, rewardDew: 0 },
  { id: 'ach-hours-5', titleEn: 'Quiet Afternoon', titleVi: 'Buổi chiều yên ả', descEn: 'Accumulate 5 hours of focused time.', descVi: 'Tích lũy 5 giờ tập trung.', metric: 'total_minutes', target: 300, rewardLeaf: 60, rewardDew: 1 },
  { id: 'ach-hours-20', titleEn: 'Deep Roots', titleVi: 'Rễ sâu bền chặt', descEn: 'Accumulate 20 hours of focused time.', descVi: 'Tích lũy 20 giờ tập trung.', metric: 'total_minutes', target: 1200, rewardLeaf: 150, rewardDew: 3 },
  { id: 'ach-hours-50', titleEn: 'Botanical Scholar', titleVi: 'Học giả thực vật', descEn: 'Accumulate 50 hours of focused time.', descVi: 'Tích lũy 50 giờ tập trung.', metric: 'total_minutes', target: 3000, rewardLeaf: 300, rewardDew: 6 },
  { id: 'ach-hours-100', titleEn: 'Sanctuary Master', titleVi: 'Bậc thầy khu vườn', descEn: 'Accumulate 100 hours of focused time.', descVi: 'Tích lũy 100 giờ tập trung.', metric: 'total_minutes', target: 6000, rewardLeaf: 600, rewardDew: 12 },

  { id: 'ach-long-50', titleEn: 'Deep Diver', titleVi: 'Tập trung sâu', descEn: 'Complete a 50-minute focus session.', descVi: 'Hoàn thành phiên tập trung 50 phút.', metric: 'longest_session_minutes', target: 50, rewardLeaf: 40, rewardDew: 1 },
  { id: 'ach-long-90', titleEn: 'Marathon Mind', titleVi: 'Tâm trí bền bỉ', descEn: 'Complete a 90-minute focus session.', descVi: 'Hoàn thành phiên tập trung 90 phút.', metric: 'longest_session_minutes', target: 90, rewardLeaf: 90, rewardDew: 2 },

  { id: 'ach-goal-1', titleEn: 'Daily Promise', titleVi: 'Lời hứa mỗi ngày', descEn: 'Reach your daily focus goal once.', descVi: 'Đạt mục tiêu tập trung hàng ngày 1 lần.', metric: 'daily_goals_met', target: 1, rewardLeaf: 30, rewardDew: 0 },
  { id: 'ach-goal-7', titleEn: 'Balanced Week', titleVi: 'Tuần lễ cân bằng', descEn: 'Reach your daily focus goal on 7 days.', descVi: 'Đạt mục tiêu hàng ngày trong 7 ngày.', metric: 'daily_goals_met', target: 7, rewardLeaf: 120, rewardDew: 3 },

  { id: 'ach-streak-3', titleEn: 'Three-Day Rhythm', titleVi: 'Nhịp ba ngày', descEn: 'Maintain a 3-day focus streak.', descVi: 'Duy trì chuỗi 3 ngày tập trung.', metric: 'longest_streak', target: 3, rewardLeaf: 40, rewardDew: 1 },
  { id: 'ach-streak-7', titleEn: 'Steady Gardener', titleVi: 'Người làm vườn bền bỉ', descEn: 'Maintain a 7-day focus streak.', descVi: 'Duy trì chuỗi 7 ngày tập trung.', metric: 'longest_streak', target: 7, rewardLeaf: 100, rewardDew: 3 },
  { id: 'ach-streak-30', titleEn: 'Moon Cycle Keeper', titleVi: 'Chu kỳ trăng tròn', descEn: 'Maintain a 30-day focus streak.', descVi: 'Duy trì chuỗi 30 ngày tập trung.', metric: 'longest_streak', target: 30, rewardLeaf: 400, rewardDew: 10 },

  { id: 'ach-species-3', titleEn: 'Starter Botanist', titleVi: 'Nhà thực vật tập sự', descEn: 'Grow 3 different plant species.', descVi: 'Trồng 3 loài cây khác nhau.', metric: 'discovered_species', target: 3, rewardLeaf: 60, rewardDew: 1 },
  { id: 'ach-species-10', titleEn: 'Flora Collector', titleVi: 'Nhà sưu tầm hoa cỏ', descEn: 'Grow 10 different plant species.', descVi: 'Trồng 10 loài cây khác nhau.', metric: 'discovered_species', target: 10, rewardLeaf: 200, rewardDew: 4 },
  { id: 'ach-species-20', titleEn: 'Complete Herbarium', titleVi: 'Bộ sưu tập trọn vẹn', descEn: 'Grow all 20 botanical species.', descVi: 'Trồng đủ cả 20 loài thực vật.', metric: 'discovered_species', target: 20, rewardLeaf: 500, rewardDew: 12 },

  { id: 'ach-plants-10', titleEn: 'Lush Nursery', titleVi: 'Vườn ươm xanh tốt', descEn: 'Own 10 grown plants in total.', descVi: 'Sở hữu tổng cộng 10 cây đã trồng.', metric: 'total_plants_owned', target: 10, rewardLeaf: 75, rewardDew: 1 },

  { id: 'ach-garden-1', titleEn: 'First Planting', titleVi: 'Đặt mầm đầu tiên', descEn: 'Place your first item in the garden.', descVi: 'Đặt vật phẩm đầu tiên vào khu vườn.', metric: 'garden_items_placed', target: 1, rewardLeaf: 25, rewardDew: 0 },
  { id: 'ach-garden-10', titleEn: 'Cozy Sanctuary', titleVi: 'Góc vườn ấm cúng', descEn: 'Place 10 items in your garden.', descVi: 'Đặt 10 vật phẩm trong khu vườn.', metric: 'garden_items_placed', target: 10, rewardLeaf: 100, rewardDew: 2 },
  { id: 'ach-expand-8', titleEn: 'Wider Horizons', titleVi: 'Mở rộng khu vườn', descEn: 'Expand your garden to 8 × 8.', descVi: 'Mở rộng khu vườn lên 8 × 8.', metric: 'garden_size', target: 8, rewardLeaf: 80, rewardDew: 2 },

  { id: 'ach-level-5', titleEn: 'Budding Caretaker', titleVi: 'Người chăm vườn trẻ', descEn: 'Reach Gardener Level 5.', descVi: 'Đạt Cấp độ 5.', metric: 'user_level', target: 5, rewardLeaf: 100, rewardDew: 2 },
  { id: 'ach-level-10', titleEn: 'Master Botanist', titleVi: 'Bậc thầy thực vật', descEn: 'Reach Gardener Level 10.', descVi: 'Đạt Cấp độ 10.', metric: 'user_level', target: 10, rewardLeaf: 250, rewardDew: 5 },
] as const;
