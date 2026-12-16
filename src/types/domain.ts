export type ThemePreference = 'system' | 'light' | 'dark';

export type FocusMode =
  | 'quick'
  | 'pomodoro'
  | 'deep'
  | 'long'
  | 'custom'
  | 'stopwatch';

export interface UserProfile {
  id: string;
  displayName: string;
  level: number;
  experience: number;
  gardenWidth: number;
  gardenHeight: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  id: string;
  userId: string;
  dailyFocusGoalSeconds: number;
  focusDurationSeconds: number;
  shortBreakSeconds: number;
  longBreakSeconds: number;
  language: string;
  theme: ThemePreference;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  ambientSoundId: string | null;
  ambientVolume: number;
  keepAwakeEnabled: boolean;
  notificationsEnabled: boolean;
  dailyReminderTime: string | null;
  reduceMotionEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CurrencyType = 'leaf' | 'dew';
export type TransactionDirection = 'credit' | 'debit';

export interface Wallet {
  id: string;
  userId: string;
  leafBalance: number;
  dewBalance: number;
  updatedAt: string;
}

export interface WalletTransaction {
  id: string;
  walletId: string;
  currency: CurrencyType;
  direction: TransactionDirection;
  amount: number;
  balanceAfter: number;
  reason: string;
  referenceType: string | null;
  referenceId: string | null;
  idempotencyKey: string | null;
  metadataJson: string | null;
  createdAt: string;
}

export type FocusSessionStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'completed'
  | 'cancelled';

export type RewardStatus =
  | 'pending'
  | 'granted'
  | 'forfeited'
  | 'not_applicable';

export interface FocusCategory {
  id: string;
  slug: string;
  labelKey: string;
  colorHex: string | null;
  iconName: string | null;
  sortOrder: number;
  isDefault: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  userId: string;
  categoryId: string | null;
  title: string | null;
  focusMode: FocusMode;
  sessionNote: string | null;
  plannedDurationSeconds: number;
  actualDurationSeconds: number;
  startedAt: string;
  expectedEndAt: string;
  completedAt: string | null;
  status: FocusSessionStatus;
  rewardStatus: RewardStatus;
  plantCatalogId: string | null;
  userPlantId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActiveFocusSession {
  id: 'current';
  sessionId: string;
  userId: string;
  categoryId: string | null;
  title: string | null;
  focusMode: FocusMode;
  sessionNote: string | null;
  notificationId: string | null;
  plannedDurationSeconds: number;
  actualDurationSeconds: number;
  startedAt: string;
  expectedEndAt: string;
  pausedAt: string | null;
  status: FocusSessionStatus;
  rewardStatus: RewardStatus;
  plantCatalogId: string | null;
  userPlantId: string | null;
  updatedAt: string;
}

export interface DailyGoal {
  id: string;
  userId: string;
  goalDate: string;
  targetSeconds: number;
  completedSeconds: number;
  achievedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PlantRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type ItemType = 'plant' | 'decoration' | 'path' | 'tile';
export type InventoryItemKind = 'plant' | 'item';
export type GardenRotation = 0 | 90 | 180 | 270;

export interface PlantDefinition {
  id: string;
  slug: string;
  nameKey: string;
  descriptionKey: string;
  rarity: PlantRarity;
  maxGrowthStage: number;
  baseGrowthSeconds: number;
  seedCostLeaf: number;
  seedCostDew: number;
  requiredLevel: number;
  minFocusSeconds: number;
  unlockCostLeaf: number;
  unlockCostDew: number;
  isStarter: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPlant {
  id: string;
  userId: string;
  plantCatalogId: string;
  focusSessionId: string | null;
  focusDurationSeconds: number;
  nickname: string | null;
  growthStage: number;
  totalFocusedSeconds: number;
  isMature: boolean;
  acquiredAt: string;
  updatedAt: string;
}

export interface ItemCatalogEntry {
  id: string;
  slug: string;
  nameKey: string;
  descriptionKey: string;
  itemType: ItemType;
  rarity: PlantRarity;
  gridWidth: number;
  gridHeight: number;
  costLeaf: number;
  costDew: number;
  requiredLevel: number;
  assetKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  id: string;
  userId: string;
  itemKind: InventoryItemKind;
  referenceId: string;
  quantity: number;
  updatedAt: string;
}

export interface GardenItem {
  id: string;
  userId: string;
  itemKind: InventoryItemKind;
  referenceId: string;
  userPlantId: string | null;
  itemCatalogId: string | null;
  gridX: number;
  gridY: number;
  footprintWidth: number;
  footprintHeight: number;
  rotation: GardenRotation;
  isSymmetric: boolean;
  placedAt: string;
  updatedAt: string;
}

export interface RewardReceipt {
  id: string;
  sessionId: string;
  userId: string;
  leafEarned: number;
  dewEarned: number;
  expEarned: number;
  userPlantId: string | null;
  plantCatalogId: string | null;
  levelBefore: number;
  levelAfter: number;
  createdAt: string;
}

export interface UnlockedSpecies {
  id: string;
  userId: string;
  plantCatalogId: string;
  unlockedAt: string;
}

export type RewardClaimType =
  | 'daily_mission'
  | 'daily_login'
  | 'streak_milestone'
  | 'achievement';

export interface RewardClaim {
  id: string;
  userId: string;
  claimType: RewardClaimType;
  claimKey: string;
  leafAwarded: number;
  dewAwarded: number;
  claimedAt: string;
}

export interface DailyLoginState {
  id: 'current';
  userId: string;
  currentDay: number;
  lastClaimDate: string | null;
  updatedAt: string;
}

export interface AchievementRecord {
  id: string;
  userId: string;
  achievementId: string;
  unlockedAt: string;
  claimedAt: string | null;
}
