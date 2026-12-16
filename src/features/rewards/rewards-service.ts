import {
  ACHIEVEMENT_SPECS,
  DAILY_LOGIN_REWARDS,
  DAILY_MISSION_SPECS,
  STREAK_MILESTONES,
  type AchievementSpec,
  type DailyMissionSpec,
} from '../../constants/balancing';
import {
  DEFAULT_USER_ID,
  DuplicateRewardError,
  getAllCompletedFocusSessions,
  getDailyLoginState,
  getDatabase,
  getGardenItems,
  getRewardClaims,
  getUserPlants,
  getUserProfile,
  getUserSettings,
  runInTransaction,
  type DatabaseClient,
} from '../../database';
import type {
  FocusSession,
  RewardClaimType,
  Wallet,
} from '../../types';
import { createId, nowIso } from '../../utils/id';

export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addLocalDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

/**
 * Computes current and longest focus streaks from completed sessions using local
 * completion dates. Ignores future-dated or invalid timestamps.
 */
export function computeStreaks(
  completedSessions: readonly FocusSession[],
  now: Date = new Date(),
): { currentStreak: number; longestStreak: number; activeDateKeys: string[] } {
  const nowMs = now.getTime();
  const daySet = new Set<string>();

  for (const session of completedSessions) {
    if (session.status !== 'completed') continue;
    const raw = session.completedAt ?? session.startedAt;
    const ms = Date.parse(raw);
    if (!Number.isFinite(ms) || ms > nowMs + 60_000) continue;
    daySet.add(toLocalDateString(new Date(ms)));
  }

  const activeDateKeys = [...daySet].sort();
  if (activeDateKeys.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDateKeys: [] };
  }

  // Current streak (counts today or yesterday backwards)
  const todayKey = toLocalDateString(now);
  let cursor = daySet.has(todayKey) ? now : addLocalDays(now, -1);
  let currentStreak = 0;
  while (daySet.has(toLocalDateString(cursor))) {
    currentStreak += 1;
    cursor = addLocalDays(cursor, -1);
  }

  // Longest streak across all history
  let longestStreak = 0;
  let run = 0;
  let prevDate: Date | null = null;
  for (const key of activeDateKeys) {
    const [y, m, d] = key.split('-').map(Number);
    const current = new Date(y, m - 1, d);
    if (prevDate) {
      const nextExpected = addLocalDays(prevDate, 1);
      if (toLocalDateString(nextExpected) === key) {
        run += 1;
      } else {
        run = 1;
      }
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevDate = current;
  }

  return { currentStreak, longestStreak, activeDateKeys };
}

export interface EvaluatedDailyMission {
  spec: DailyMissionSpec;
  currentValue: number;
  completed: boolean;
  claimed: boolean;
  claimKey: string;
}

export interface EvaluatedAchievement {
  spec: AchievementSpec;
  currentValue: number;
  unlocked: boolean;
  claimed: boolean;
  claimKey: string;
}

export interface EvaluatedDailyLogin {
  currentDay: number;
  nextClaimDay: number;
  canClaimToday: boolean;
  todayKey: string;
  lastClaimDate: string | null;
}

export interface RewardsDashboardState {
  todayKey: string;
  todaySessionsCount: number;
  todayFocusedMinutes: number;
  dailyMissions: EvaluatedDailyMission[];
  dailyLogin: EvaluatedDailyLogin;
  currentStreak: number;
  longestStreak: number;
  streakMilestones: {
    id: string;
    days: number;
    rewardLeaf: number;
    rewardDew: number;
    unlocked: boolean;
    claimed: boolean;
    claimKey: string;
  }[];
  achievements: EvaluatedAchievement[];
}

export async function evaluateRewardsDashboard(
  now: Date = new Date(),
  db: DatabaseClient = getDatabase(),
  userId: string = DEFAULT_USER_ID,
): Promise<RewardsDashboardState> {
  const [
    profile,
    settings,
    completedSessions,
    userPlants,
    gardenItems,
    claims,
    loginState,
  ] = await Promise.all([
    getUserProfile(db, userId),
    getUserSettings(db, userId),
    getAllCompletedFocusSessions(db, userId),
    getUserPlants(db, userId),
    getGardenItems(db, userId),
    getRewardClaims(db, userId),
    getDailyLoginState(db, userId),
  ]);

  const todayKey = toLocalDateString(now);
  const nowMs = now.getTime();
  const claimedKeys = new Set(claims.map((c) => c.claimKey));

  const validCompleted = completedSessions.filter((s) => {
    const ms = Date.parse(s.completedAt ?? s.startedAt);
    return Number.isFinite(ms) && ms <= nowMs + 60_000;
  });

  // Per-day aggregates for daily goals & today's missions
  const dayMinutesMap = new Map<string, number>();
  let todaySessionsCount = 0;
  let todaySeconds = 0;
  let totalSeconds = 0;
  let longestSessionSeconds = 0;

  for (const s of validCompleted) {
    const ms = Date.parse(s.completedAt ?? s.startedAt);
    const key = toLocalDateString(new Date(ms));
    const secs = Math.max(0, s.actualDurationSeconds);
    totalSeconds += secs;
    if (secs > longestSessionSeconds) longestSessionSeconds = secs;
    dayMinutesMap.set(key, (dayMinutesMap.get(key) ?? 0) + secs / 60);
    if (key === todayKey) {
      todaySessionsCount += 1;
      todaySeconds += secs;
    }
  }

  const todayFocusedMinutes = Math.floor(todaySeconds / 60);
  const dailyGoalMinutes = Math.max(1, Math.floor(settings.dailyFocusGoalSeconds / 60));
  let dailyGoalsMet = 0;
  for (const mins of dayMinutesMap.values()) {
    if (mins >= dailyGoalMinutes) dailyGoalsMet += 1;
  }

  const { currentStreak, longestStreak } = computeStreaks(validCompleted, now);
  const discoveredSpeciesCount = new Set(
    userPlants.map((p) => p.plantCatalogId),
  ).size;

  const dailyMissions: EvaluatedDailyMission[] = DAILY_MISSION_SPECS.map(
    (spec) => {
      const currentValue =
        spec.metric === 'sessions' ? todaySessionsCount : todayFocusedMinutes;
      const claimKey = `daily_mission:${todayKey}:${spec.id}`;
      return {
        spec,
        currentValue,
        completed: currentValue >= spec.target,
        claimed: claimedKeys.has(claimKey),
        claimKey,
      };
    },
  );

  // Daily login cycle: consecutive day increments 1..7 then wraps to 1; missed day resets to Day 1 without affecting unrelated progression.
  const yesterdayKey = toLocalDateString(addLocalDays(now, -1));
  const alreadyClaimedToday = loginState.lastClaimDate === todayKey;
  let nextClaimDay = 1;
  if (alreadyClaimedToday) {
    nextClaimDay = loginState.currentDay;
  } else if (loginState.lastClaimDate === yesterdayKey) {
    nextClaimDay = loginState.currentDay >= 7 ? 1 : loginState.currentDay + 1;
  } else {
    nextClaimDay = 1;
  }

  const streakMilestones = STREAK_MILESTONES.map((m) => {
    const claimKey = `streak_milestone:${m.id}`;
    return {
      ...m,
      unlocked: longestStreak >= m.days,
      claimed: claimedKeys.has(claimKey),
      claimKey,
    };
  });

  const metricValues: Record<AchievementSpec['metric'], number> = {
    completed_sessions: validCompleted.length,
    total_minutes: Math.floor(totalSeconds / 60),
    longest_session_minutes: Math.floor(longestSessionSeconds / 60),
    daily_goals_met: dailyGoalsMet,
    longest_streak: longestStreak,
    discovered_species: discoveredSpeciesCount,
    total_plants_owned: userPlants.length,
    garden_items_placed: gardenItems.length,
    garden_size: profile.gardenWidth,
    user_level: profile.level,
  };

  const achievements: EvaluatedAchievement[] = ACHIEVEMENT_SPECS.map((spec) => {
    const currentValue = metricValues[spec.metric];
    const claimKey = `achievement:${spec.id}`;
    return {
      spec,
      currentValue,
      unlocked: currentValue >= spec.target,
      claimed: claimedKeys.has(claimKey),
      claimKey,
    };
  });

  return {
    todayKey,
    todaySessionsCount,
    todayFocusedMinutes,
    dailyMissions,
    dailyLogin: {
      currentDay: loginState.currentDay,
      nextClaimDay,
      canClaimToday: !alreadyClaimedToday,
      todayKey,
      lastClaimDate: loginState.lastClaimDate,
    },
    currentStreak,
    longestStreak,
    streakMilestones,
    achievements,
  };
}

let claimQueue: Promise<unknown> = Promise.resolve();

function serializeClaim<T>(task: () => Promise<T>): Promise<T> {
  const next = claimQueue.then(task, task);
  claimQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function grantIdempotentClaimInTransaction(
  db: DatabaseClient,
  input: {
    userId: string;
    claimType: RewardClaimType;
    claimKey: string;
    leaf: number;
    dew: number;
    reason: string;
    referenceId: string;
  },
): Promise<Wallet> {
  const existing = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM reward_claims WHERE claim_key = ?',
    input.claimKey,
  );
  if (existing) {
    throw new DuplicateRewardError(input.claimKey);
  }

  const walletRow = await db.getFirstAsync<{
    id: string;
    user_id: string;
    leaf_balance: number;
    dew_balance: number;
    updated_at: string;
  }>('SELECT * FROM wallet WHERE user_id = ?', input.userId);
  if (!walletRow) {
    throw new Error(`Wallet not found for user "${input.userId}".`);
  }

  const timestamp = nowIso();
  const nextLeaf = walletRow.leaf_balance + input.leaf;
  const nextDew = walletRow.dew_balance + input.dew;

  await db.runAsync(
    'UPDATE wallet SET leaf_balance = ?, dew_balance = ?, updated_at = ? WHERE id = ?',
    nextLeaf,
    nextDew,
    timestamp,
    walletRow.id,
  );

  if (input.leaf > 0) {
    await db.runAsync(
      `INSERT INTO wallet_transactions (
        id, wallet_id, currency, direction, amount, balance_after,
        reason, reference_type, reference_id, idempotency_key,
        metadata_json, created_at
      ) VALUES (?, ?, 'leaf', 'credit', ?, ?, ?, ?, ?, ?, NULL, ?)`,
      createId('wtx'),
      walletRow.id,
      input.leaf,
      nextLeaf,
      input.reason,
      input.claimType,
      input.referenceId,
      `${input.claimKey}:leaf`,
      timestamp,
    );
  }

  if (input.dew > 0) {
    await db.runAsync(
      `INSERT INTO wallet_transactions (
        id, wallet_id, currency, direction, amount, balance_after,
        reason, reference_type, reference_id, idempotency_key,
        metadata_json, created_at
      ) VALUES (?, ?, 'dew', 'credit', ?, ?, ?, ?, ?, ?, NULL, ?)`,
      createId('wtx'),
      walletRow.id,
      input.dew,
      nextDew,
      input.reason,
      input.claimType,
      input.referenceId,
      `${input.claimKey}:dew`,
      timestamp,
    );
  }

  await db.runAsync(
    `INSERT INTO reward_claims (
      id, user_id, claim_type, claim_key, leaf_awarded, dew_awarded, claimed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    createId('claim'),
    input.userId,
    input.claimType,
    input.claimKey,
    input.leaf,
    input.dew,
    timestamp,
  );

  return {
    id: walletRow.id,
    userId: walletRow.user_id,
    leafBalance: nextLeaf,
    dewBalance: nextDew,
    updatedAt: timestamp,
  };
}

export function claimDailyMission(
  missionId: string,
  now: Date = new Date(),
  db: DatabaseClient = getDatabase(),
  userId: string = DEFAULT_USER_ID,
): Promise<Wallet> {
  return serializeClaim(async () => {
    const dashboard = await evaluateRewardsDashboard(now, db, userId);
    const mission = dashboard.dailyMissions.find((m) => m.spec.id === missionId);
    if (!mission) {
      throw new Error(`Unknown daily mission "${missionId}".`);
    }
    if (!mission.completed) {
      throw new Error('Mission requirements are not yet complete.');
    }
    if (mission.claimed) {
      throw new DuplicateRewardError(mission.claimKey);
    }

    return runInTransaction(db, () =>
      grantIdempotentClaimInTransaction(db, {
        userId,
        claimType: 'daily_mission',
        claimKey: mission.claimKey,
        leaf: mission.spec.rewardLeaf,
        dew: mission.spec.rewardDew,
        reason: 'daily_mission_reward',
        referenceId: mission.spec.id,
      }),
    );
  });
}

export function claimDailyLoginReward(
  now: Date = new Date(),
  db: DatabaseClient = getDatabase(),
  userId: string = DEFAULT_USER_ID,
): Promise<{ wallet: Wallet; claimedDay: number }> {
  return serializeClaim(async () => {
    const dashboard = await evaluateRewardsDashboard(now, db, userId);
    if (!dashboard.dailyLogin.canClaimToday) {
      throw new DuplicateRewardError(
        `daily_login:${dashboard.dailyLogin.todayKey}`,
      );
    }

    const day = dashboard.dailyLogin.nextClaimDay;
    const reward =
      DAILY_LOGIN_REWARDS.find((r) => r.day === day) ?? DAILY_LOGIN_REWARDS[0];
    const claimKey = `daily_login:${dashboard.dailyLogin.todayKey}`;

    const wallet = await runInTransaction(db, async () => {
      const updatedWallet = await grantIdempotentClaimInTransaction(db, {
        userId,
        claimType: 'daily_login',
        claimKey,
        leaf: reward.leaf,
        dew: reward.dew,
        reason: 'daily_login_reward',
        referenceId: `day_${day}`,
      });

      await db.runAsync(
        `UPDATE daily_login_state
         SET current_day = ?, last_claim_date = ?, updated_at = ?
         WHERE id = 'current' AND user_id = ?`,
        day,
        dashboard.dailyLogin.todayKey,
        nowIso(),
        userId,
      );

      return updatedWallet;
    });

    return { wallet, claimedDay: day };
  });
}

export function claimStreakMilestone(
  milestoneId: string,
  now: Date = new Date(),
  db: DatabaseClient = getDatabase(),
  userId: string = DEFAULT_USER_ID,
): Promise<Wallet> {
  return serializeClaim(async () => {
    const dashboard = await evaluateRewardsDashboard(now, db, userId);
    const milestone = dashboard.streakMilestones.find((m) => m.id === milestoneId);
    if (!milestone) {
      throw new Error(`Unknown streak milestone "${milestoneId}".`);
    }
    if (!milestone.unlocked) {
      throw new Error('Streak milestone not yet reached.');
    }
    if (milestone.claimed) {
      throw new DuplicateRewardError(milestone.claimKey);
    }

    return runInTransaction(db, () =>
      grantIdempotentClaimInTransaction(db, {
        userId,
        claimType: 'streak_milestone',
        claimKey: milestone.claimKey,
        leaf: milestone.rewardLeaf,
        dew: milestone.rewardDew,
        reason: 'streak_milestone_reward',
        referenceId: milestone.id,
      }),
    );
  });
}

export function claimAchievementReward(
  achievementId: string,
  now: Date = new Date(),
  db: DatabaseClient = getDatabase(),
  userId: string = DEFAULT_USER_ID,
): Promise<Wallet> {
  return serializeClaim(async () => {
    const dashboard = await evaluateRewardsDashboard(now, db, userId);
    const achievement = dashboard.achievements.find(
      (a) => a.spec.id === achievementId,
    );
    if (!achievement) {
      throw new Error(`Unknown achievement "${achievementId}".`);
    }
    if (!achievement.unlocked) {
      throw new Error('Achievement is still locked.');
    }
    if (achievement.claimed) {
      throw new DuplicateRewardError(achievement.claimKey);
    }

    return runInTransaction(db, async () => {
      const wallet = await grantIdempotentClaimInTransaction(db, {
        userId,
        claimType: 'achievement',
        claimKey: achievement.claimKey,
        leaf: achievement.spec.rewardLeaf,
        dew: achievement.spec.rewardDew,
        reason: 'achievement_reward',
        referenceId: achievement.spec.id,
      });

      const timestamp = nowIso();
      await db.runAsync(
        `INSERT INTO achievements_state (id, user_id, achievement_id, unlocked_at, claimed_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id, achievement_id) DO UPDATE SET claimed_at = excluded.claimed_at`,
        createId('ach'),
        userId,
        achievement.spec.id,
        timestamp,
        timestamp,
      );

      return wallet;
    });
  });
}
