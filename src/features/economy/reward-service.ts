import {
  applyExperienceGain,
  calculateSessionRewardAmounts,
} from '../../constants/balancing';
import {
  DEFAULT_USER_ID,
  getDatabase,
  getFocusSessionById,
  getPendingRewardCompletedSessions,
  getRewardReceiptBySessionId,
  getUserProfile,
  runInTransaction,
  type DatabaseClient,
} from '../../database';
import type { RewardReceipt, UserPlant, UserProfile, Wallet } from '../../types';
import { createId, nowIso } from '../../utils/id';

export interface FinalizedSessionReward {
  receipt: RewardReceipt;
  wallet: Wallet;
  profile: UserProfile;
  earnedPlant: UserPlant | null;
  alreadyGranted: boolean;
}

/**
 * Atomically finalizes all rewards for a completed focus session inside a single
 * SQLite transaction:
 * - Validates session status and idempotency (`reward_receipts.session_id` +
 *   `wallet_transactions.idempotency_key`).
 * - Credits Leaf and inserts wallet ledger transaction.
 * - Adds EXP and applies multi-level-up progression without discarding overflow.
 * - Creates one mature owned plant instance linked to the session.
 * - Updates `focus_sessions.user_plant_id` and `reward_status = 'granted'`.
 * - Persists a `reward_receipts` row.
 */
export async function finalizeCompletedSessionReward(
  sessionId: string,
  db: DatabaseClient = getDatabase(),
): Promise<FinalizedSessionReward | null> {
  return runInTransaction(db, async () => {
    const session = await getFocusSessionById(db, sessionId);
    if (!session || session.status !== 'completed') {
      return null;
    }

    // Idempotent check: if already granted, return existing receipt & state.
    const existingReceipt = await getRewardReceiptBySessionId(db, sessionId);
    if (existingReceipt || session.rewardStatus === 'granted') {
      const profile = await getUserProfile(db, session.userId);
      const walletRow = await db.getFirstAsync<{
        id: string;
        user_id: string;
        leaf_balance: number;
        dew_balance: number;
        updated_at: string;
      }>('SELECT * FROM wallet WHERE user_id = ?', session.userId);
      if (!walletRow) {
        throw new Error(`Wallet not found for user "${session.userId}".`);
      }
      const wallet: Wallet = {
        id: walletRow.id,
        userId: walletRow.user_id,
        leafBalance: walletRow.leaf_balance,
        dewBalance: walletRow.dew_balance,
        updatedAt: walletRow.updated_at,
      };
      if (existingReceipt) {
        return {
          receipt: existingReceipt,
          wallet,
          profile,
          earnedPlant: null,
          alreadyGranted: true,
        };
      }
      return null;
    }

    if (
      session.rewardStatus === 'forfeited' ||
      session.rewardStatus === 'not_applicable'
    ) {
      return null;
    }

    const { eligible, leafEarned, expEarned } = calculateSessionRewardAmounts(
      session.actualDurationSeconds,
      session.focusMode === 'stopwatch',
    );

    const timestamp = nowIso();

    if (!eligible) {
      await db.runAsync(
        "UPDATE focus_sessions SET reward_status = 'not_applicable', updated_at = ? WHERE id = ?",
        timestamp,
        sessionId,
      );
      return null;
    }

    const walletRow = await db.getFirstAsync<{
      id: string;
      user_id: string;
      leaf_balance: number;
      dew_balance: number;
      updated_at: string;
    }>('SELECT * FROM wallet WHERE user_id = ?', session.userId);
    if (!walletRow) {
      throw new Error(`Wallet not found for user "${session.userId}".`);
    }

    const idempotencyKey = `focus_reward:${session.id}`;
    const existingTx = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM wallet_transactions WHERE idempotency_key = ?',
      idempotencyKey,
    );
    if (existingTx) {
      return null;
    }

    // 1. Credit Leaf & insert wallet transaction atomically
    const nextLeafBalance = walletRow.leaf_balance + leafEarned;
    await db.runAsync(
      'UPDATE wallet SET leaf_balance = ?, updated_at = ? WHERE id = ?',
      nextLeafBalance,
      timestamp,
      walletRow.id,
    );

    const txId = createId('wtx');
    await db.runAsync(
      `INSERT INTO wallet_transactions (
        id, wallet_id, currency, direction, amount, balance_after,
        reason, reference_type, reference_id, idempotency_key,
        metadata_json, created_at
      ) VALUES (?, ?, 'leaf', 'credit', ?, ?, 'focus_session_reward', 'focus_session', ?, ?, ?, ?)`,
      txId,
      walletRow.id,
      leafEarned,
      nextLeafBalance,
      session.id,
      idempotencyKey,
      JSON.stringify({
        durationSeconds: session.actualDurationSeconds,
        focusMode: session.focusMode,
      }),
      timestamp,
    );

    // 2. Add EXP & handle multi-level-up progression
    const profile = await getUserProfile(db, session.userId);
    const levelBefore = profile.level;
    const progressed = applyExperienceGain(
      profile.level,
      profile.experience,
      expEarned,
    );

    await db.runAsync(
      'UPDATE user_profile SET level = ?, experience = ?, updated_at = ? WHERE id = ?',
      progressed.level,
      progressed.experience,
      timestamp,
      profile.id,
    );

    // 3. Award 1 mature plant instance of the selected eligible species
    let earnedPlant: UserPlant | null = null;
    const targetPlantCatalogId = session.plantCatalogId ?? 'plant-clover';
    const plantDef = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM plant_catalog WHERE id = ?',
      targetPlantCatalogId,
    );
    if (plantDef) {
      const userPlantId = createId('uplant');
      await db.runAsync(
        `INSERT INTO user_plants (
          id, user_id, plant_catalog_id, focus_session_id, focus_duration_seconds,
          nickname, growth_stage, total_focused_seconds, is_mature, acquired_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, NULL, 4, ?, 1, ?, ?)`,
        userPlantId,
        session.userId,
        plantDef.id,
        session.id,
        session.actualDurationSeconds,
        session.actualDurationSeconds,
        timestamp,
        timestamp,
      );

      earnedPlant = {
        id: userPlantId,
        userId: session.userId,
        plantCatalogId: plantDef.id,
        focusSessionId: session.id,
        focusDurationSeconds: session.actualDurationSeconds,
        nickname: null,
        growthStage: 4,
        totalFocusedSeconds: session.actualDurationSeconds,
        isMature: true,
        acquiredAt: timestamp,
        updatedAt: timestamp,
      };
    }

    // 4. Mark session reward_status = 'granted' & link earned plant
    await db.runAsync(
      `UPDATE focus_sessions
       SET reward_status = 'granted', user_plant_id = ?, updated_at = ?
       WHERE id = ?`,
      earnedPlant?.id ?? null,
      timestamp,
      session.id,
    );

    // 5. Persist reward receipt
    const receiptId = createId('rcpt');
    await db.runAsync(
      `INSERT INTO reward_receipts (
        id, session_id, user_id, leaf_earned, dew_earned, exp_earned,
        user_plant_id, plant_catalog_id, level_before, level_after, created_at
      ) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
      receiptId,
      session.id,
      session.userId,
      leafEarned,
      expEarned,
      earnedPlant?.id ?? null,
      earnedPlant?.plantCatalogId ?? null,
      levelBefore,
      progressed.level,
      timestamp,
    );

    const receipt: RewardReceipt = {
      id: receiptId,
      sessionId: session.id,
      userId: session.userId,
      leafEarned,
      dewEarned: 0,
      expEarned,
      userPlantId: earnedPlant?.id ?? null,
      plantCatalogId: earnedPlant?.plantCatalogId ?? null,
      levelBefore,
      levelAfter: progressed.level,
      createdAt: timestamp,
    };

    const updatedWallet: Wallet = {
      id: walletRow.id,
      userId: walletRow.user_id,
      leafBalance: nextLeafBalance,
      dewBalance: walletRow.dew_balance,
      updatedAt: timestamp,
    };

    const updatedProfile: UserProfile = {
      ...profile,
      level: progressed.level,
      experience: progressed.experience,
      updatedAt: timestamp,
    };

    return {
      receipt,
      wallet: updatedWallet,
      profile: updatedProfile,
      earnedPlant,
      alreadyGranted: false,
    };
  });
}

/**
 * Recovers and atomically grants rewards for any completed focus sessions whose
 * reward_status is still 'pending' (including Phase 2.1 sessions or interrupted completions).
 */
export async function recoverPendingSessionRewards(
  db: DatabaseClient = getDatabase(),
  userId: string = DEFAULT_USER_ID,
): Promise<FinalizedSessionReward[]> {
  const pendingSessions = await getPendingRewardCompletedSessions(db, userId);
  const finalized: FinalizedSessionReward[] = [];

  for (const session of pendingSessions) {
    const result = await finalizeCompletedSessionReward(session.id, db);
    if (result && !result.alreadyGranted) {
      finalized.push(result);
    }
  }

  return finalized;
}
