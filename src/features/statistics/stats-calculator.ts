import type { FocusSession } from '@/types';

import { computeStreaks, toLocalDateString } from '../rewards/rewards-service';

export type StatsPeriod = 'today' | 'week' | 'month' | 'all';

export interface StatsChartBucket {
  key: string;
  label: string;
  seconds: number;
  ratio: number;
}

export interface CategoryDistributionItem {
  categoryId: string;
  totalSeconds: number;
  sessionCount: number;
  ratio: number;
}

export interface HeatmapDayCell {
  dateKey: string;
  seconds: number;
  intensity: 0 | 1 | 2 | 3;
}

export interface ComputedStatistics {
  period: StatsPeriod;
  totalFocusedSeconds: number;
  completedSessionCount: number;
  averageSessionSeconds: number;
  longestSessionSeconds: number;
  dailyGoalProgress: number;
  streakDays: number;
  longestStreakDays: number;
  buckets: StatsChartBucket[];
  categoryDistribution: CategoryDistributionItem[];
  heatmap28Days: HeatmapDayCell[];
  filteredSessions: FocusSession[];
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

/**
 * Pure statistics aggregator over real persisted completed FocusSession records.
 * Policy:
 * - Each completed session is assigned to the local calendar day of its completion timestamp.
 * - Excludes cancelled sessions, breaks, invalid timestamps, and future-dated records (> now + 60s).
 */
export function computeStatistics(
  sessions: readonly FocusSession[],
  period: StatsPeriod,
  dailyGoalSeconds: number,
  now: Date = new Date(),
): ComputedStatistics {
  const nowMs = now.getTime();
  const completedSessions = sessions.filter((session) => {
    if (session.status !== 'completed') return false;
    const ms = Date.parse(session.completedAt ?? session.startedAt);
    return Number.isFinite(ms) && ms <= nowMs + 60_000;
  });

  const todayStart = startOfDay(now);
  const windowDays =
    period === 'today' ? 1 : period === 'week' ? 7 : period === 'month' ? 30 : null;
  const windowStart =
    windowDays !== null ? addDays(todayStart, -(windowDays - 1)) : null;

  const filteredSessions = completedSessions.filter((session) => {
    if (!windowStart) return true;
    const parsed = new Date(session.completedAt ?? session.startedAt);
    return parsed >= windowStart;
  });

  const totalFocusedSeconds = filteredSessions.reduce(
    (sum, session) => sum + Math.max(0, session.actualDurationSeconds),
    0,
  );
  const completedSessionCount = filteredSessions.length;
  const averageSessionSeconds =
    completedSessionCount > 0
      ? Math.round(totalFocusedSeconds / completedSessionCount)
      : 0;
  const longestSessionSeconds = filteredSessions.reduce(
    (max, session) => Math.max(max, Math.max(0, session.actualDurationSeconds)),
    0,
  );

  const todayKey = toLocalDateString(todayStart);
  const daySecondsMap = new Map<string, number>();
  for (const session of completedSessions) {
    const parsed = new Date(session.completedAt ?? session.startedAt);
    const key = toLocalDateString(parsed);
    daySecondsMap.set(
      key,
      (daySecondsMap.get(key) ?? 0) + Math.max(0, session.actualDurationSeconds),
    );
  }

  const todayFocusedSeconds = daySecondsMap.get(todayKey) ?? 0;
  const safeGoal = Math.max(1, dailyGoalSeconds);
  const dailyGoalProgress = Math.min(1, todayFocusedSeconds / safeGoal);

  const { currentStreak, longestStreak } = computeStreaks(completedSessions, now);

  // Build chart buckets
  const rawBuckets: { key: string; label: string; seconds: number }[] = [];
  if (period === 'today') {
    const labels = ['00–06', '06–12', '12–18', '18–24'];
    for (let i = 0; i < 4; i += 1) {
      rawBuckets.push({ key: `today-${i}`, label: labels[i], seconds: 0 });
    }
    for (const session of filteredSessions) {
      const parsed = new Date(session.completedAt ?? session.startedAt);
      const idx = Math.min(3, Math.floor(parsed.getHours() / 6));
      rawBuckets[idx].seconds += Math.max(0, session.actualDurationSeconds);
    }
  } else if (period === 'week' && windowStart) {
    for (let i = 0; i < 7; i += 1) {
      const day = addDays(windowStart, i);
      const key = toLocalDateString(day);
      rawBuckets.push({
        key,
        label: String(day.getDate()),
        seconds: daySecondsMap.get(key) ?? 0,
      });
    }
  } else {
    const startRef = windowStart ?? addDays(todayStart, -29);
    for (let i = 0; i < 6; i += 1) {
      const bucketStart = addDays(startRef, i * 5);
      rawBuckets.push({
        key: `m-${i}`,
        label: `${bucketStart.getMonth() + 1}/${bucketStart.getDate()}`,
        seconds: 0,
      });
    }
    for (const session of filteredSessions) {
      const parsed = new Date(session.completedAt ?? session.startedAt);
      const diffDays = Math.floor(
        (startOfDay(parsed).getTime() - startRef.getTime()) /
          (24 * 60 * 60 * 1000),
      );
      if (diffDays >= 0) {
        const idx = Math.max(0, Math.min(5, Math.floor(diffDays / 5)));
        rawBuckets[idx].seconds += Math.max(0, session.actualDurationSeconds);
      }
    }
  }

  const maxBucketSeconds = rawBuckets.reduce(
    (max, b) => Math.max(max, b.seconds),
    0,
  );
  const buckets: StatsChartBucket[] = rawBuckets.map((b) => ({
    ...b,
    ratio: maxBucketSeconds > 0 ? b.seconds / maxBucketSeconds : 0,
  }));

  // Category distribution
  const catMap = new Map<string, { seconds: number; count: number }>();
  for (const session of filteredSessions) {
    const key = session.categoryId ?? 'cat-other';
    const prev = catMap.get(key) ?? { seconds: 0, count: 0 };
    catMap.set(key, {
      seconds: prev.seconds + Math.max(0, session.actualDurationSeconds),
      count: prev.count + 1,
    });
  }
  const categoryDistribution: CategoryDistributionItem[] = [...catMap.entries()]
    .map(([categoryId, data]) => ({
      categoryId,
      totalSeconds: data.seconds,
      sessionCount: data.count,
      ratio: totalFocusedSeconds > 0 ? data.seconds / totalFocusedSeconds : 0,
    }))
    .sort((a, b) => b.totalSeconds - a.totalSeconds);

  // 28-day activity heatmap
  const heatmap28Days: HeatmapDayCell[] = [];
  for (let i = 27; i >= 0; i -= 1) {
    const day = addDays(todayStart, -i);
    const key = toLocalDateString(day);
    const secs = daySecondsMap.get(key) ?? 0;
    const ratio = secs / safeGoal;
    const intensity: 0 | 1 | 2 | 3 =
      secs === 0 ? 0 : ratio < 0.5 ? 1 : ratio < 1 ? 2 : 3;
    heatmap28Days.push({ dateKey: key, seconds: secs, intensity });
  }

  return {
    period,
    totalFocusedSeconds,
    completedSessionCount,
    averageSessionSeconds,
    longestSessionSeconds,
    dailyGoalProgress,
    streakDays: currentStreak,
    longestStreakDays: longestStreak,
    buckets,
    categoryDistribution,
    heatmap28Days,
    filteredSessions,
  };
}
