import type {
  AchievementRecord,
  DailyLoginState,
  RewardClaim,
  RewardClaimType,
  RewardReceipt,
} from '../../types';
import { DEFAULT_USER_ID } from '../seed';
import type { DatabaseClient } from '../types';

interface RewardReceiptRow {
  id: string;
  session_id: string;
  user_id: string;
  leaf_earned: number;
  dew_earned: number;
  exp_earned: number;
  user_plant_id: string | null;
  plant_catalog_id: string | null;
  level_before: number;
  level_after: number;
  created_at: string;
}

interface RewardClaimRow {
  id: string;
  user_id: string;
  claim_type: RewardClaimType;
  claim_key: string;
  leaf_awarded: number;
  dew_awarded: number;
  claimed_at: string;
}

interface DailyLoginRow {
  id: 'current';
  user_id: string;
  current_day: number;
  last_claim_date: string | null;
  updated_at: string;
}

interface AchievementRow {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
  claimed_at: string | null;
}

function mapReceipt(row: RewardReceiptRow): RewardReceipt {
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id,
    leafEarned: row.leaf_earned,
    dewEarned: row.dew_earned,
    expEarned: row.exp_earned,
    userPlantId: row.user_plant_id,
    plantCatalogId: row.plant_catalog_id,
    levelBefore: row.level_before,
    levelAfter: row.level_after,
    createdAt: row.created_at,
  };
}

function mapClaim(row: RewardClaimRow): RewardClaim {
  return {
    id: row.id,
    userId: row.user_id,
    claimType: row.claim_type,
    claimKey: row.claim_key,
    leafAwarded: row.leaf_awarded,
    dewAwarded: row.dew_awarded,
    claimedAt: row.claimed_at,
  };
}

export async function getRewardReceiptBySessionId(
  db: DatabaseClient,
  sessionId: string,
): Promise<RewardReceipt | null> {
  const row = await db.getFirstAsync<RewardReceiptRow>(
    'SELECT * FROM reward_receipts WHERE session_id = ?',
    sessionId,
  );
  return row ? mapReceipt(row) : null;
}

export async function getRewardReceipts(
  db: DatabaseClient,
  limit: number = 50,
  userId: string = DEFAULT_USER_ID,
): Promise<RewardReceipt[]> {
  const rows = await db.getAllAsync<RewardReceiptRow>(
    `SELECT * FROM reward_receipts
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    userId,
    limit,
  );
  return rows.map(mapReceipt);
}

export async function getRewardClaims(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<RewardClaim[]> {
  const rows = await db.getAllAsync<RewardClaimRow>(
    'SELECT * FROM reward_claims WHERE user_id = ? ORDER BY claimed_at DESC',
    userId,
  );
  return rows.map(mapClaim);
}

export async function getDailyLoginState(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<DailyLoginState> {
  const row = await db.getFirstAsync<DailyLoginRow>(
    "SELECT * FROM daily_login_state WHERE id = 'current' AND user_id = ?",
    userId,
  );
  if (!row) {
    return {
      id: 'current',
      userId,
      currentDay: 0,
      lastClaimDate: null,
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    id: row.id,
    userId: row.user_id,
    currentDay: row.current_day,
    lastClaimDate: row.last_claim_date,
    updatedAt: row.updated_at,
  };
}

export async function getAchievementRecords(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<AchievementRecord[]> {
  const rows = await db.getAllAsync<AchievementRow>(
    'SELECT * FROM achievements_state WHERE user_id = ? ORDER BY unlocked_at DESC',
    userId,
  );
  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    achievementId: row.achievement_id,
    unlockedAt: row.unlocked_at,
    claimedAt: row.claimed_at,
  }));
}
