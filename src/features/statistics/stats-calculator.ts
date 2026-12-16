import type { FocusSession } from '@/types';

export type StatsPeriod = 'today' | 'week' | 'month';

export interface StatsChartBucket {
  key: string;
  label: string;
  seconds: number;
  ratio: number;
}

export interface ComputedStatistics {
  period: StatsPeriod;
  totalFocusedSeconds: number;
  completedSessionCount: number;
  dailyGoalProgress: number;
  streakDays: number;
  buckets: StatsChartBucket[];
  filteredSessions: FocusSession[];
}

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + delta);
  return next;
}

function calculateStreakDays(
  completedSessions: readonly FocusSession[],
  now: Date,
): number {
  if (completedSessions.length === 0) {
    return 0;
  }

  const activeDays = new Set<string>();
  for (const session of completedSessions) {
    const timestamp = session.completedAt ?? session.startedAt;
    const parsed = new Date(timestamp);
    if (!Number.isNaN(parsed.getTime())) {
      activeDays.add(toLocalDateKey(parsed));
    }
  }

  const today = startOfDay(now);
  let cursor = activeDays.has(toLocalDateKey(today))
    ? today
    : addDays(today, -1);

  let streak = 0;
  while (activeDays.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/**
 * Pure statistics aggregator over real persisted FocusSession records.
 * Never fabricates activity, durations, or streaks.
 */
export function computeStatistics(
  sessions: readonly FocusSession[],
  period: StatsPeriod,
  dailyGoalSeconds: number,
  now: Date = new Date(),
): ComputedStatistics {
  const completedSessions = sessions.filter(
    (session) => session.status === 'completed',
  );

  const todayStart = startOfDay(now);
  const windowDays = period === 'today' ? 1 : period === 'week' ? 7 : 30;
  const windowStart = addDays(todayStart, -(windowDays - 1));

  const filteredSessions = completedSessions.filter((session) => {
    const parsed = new Date(session.completedAt ?? session.startedAt);
    return !Number.isNaN(parsed.getTime()) && parsed >= windowStart;
  });

  const totalFocusedSeconds = filteredSessions.reduce(
    (sum, session) => sum + Math.max(0, session.actualDurationSeconds),
    0,
  );

  const todayKey = toLocalDateKey(todayStart);
  const todayFocusedSeconds = completedSessions.reduce((sum, session) => {
    const parsed = new Date(session.completedAt ?? session.startedAt);
    if (Number.isNaN(parsed.getTime())) {
      return sum;
    }
    return toLocalDateKey(parsed) === todayKey
      ? sum + Math.max(0, session.actualDurationSeconds)
      : sum;
  }, 0);

  const safeGoal = Math.max(1, dailyGoalSeconds);
  const dailyGoalProgress = Math.min(1, todayFocusedSeconds / safeGoal);

  const bucketCount = period === 'today' ? 4 : period === 'week' ? 7 : 6;
  const rawBuckets: { key: string; label: string; seconds: number }[] = [];

  if (period === 'today') {
    const labels = ['00–06', '06–12', '12–18', '18–24'];
    for (let i = 0; i < bucketCount; i += 1) {
      rawBuckets.push({ key: `today-${i}`, label: labels[i], seconds: 0 });
    }
    for (const session of filteredSessions) {
      const parsed = new Date(session.completedAt ?? session.startedAt);
      const hour = parsed.getHours();
      const idx = Math.min(3, Math.floor(hour / 6));
      rawBuckets[idx].seconds += Math.max(0, session.actualDurationSeconds);
    }
  } else if (period === 'week') {
    for (let i = 0; i < 7; i += 1) {
      const day = addDays(windowStart, i);
      const key = toLocalDateKey(day);
      rawBuckets.push({
        key,
        label: String(day.getDate()),
        seconds: 0,
      });
    }
    const bucketMap = new Map(rawBuckets.map((b) => [b.key, b]));
    for (const session of filteredSessions) {
      const parsed = new Date(session.completedAt ?? session.startedAt);
      const bucket = bucketMap.get(toLocalDateKey(parsed));
      if (bucket) {
        bucket.seconds += Math.max(0, session.actualDurationSeconds);
      }
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      const start = addDays(windowStart, i * 5);
      rawBuckets.push({
        key: `m-${i}`,
        label: `${start.getMonth() + 1}/${start.getDate()}`,
        seconds: 0,
      });
    }
    for (const session of filteredSessions) {
      const parsed = new Date(session.completedAt ?? session.startedAt);
      const diffDays = Math.floor(
        (startOfDay(parsed).getTime() - windowStart.getTime()) /
          (24 * 60 * 60 * 1000),
      );
      const idx = Math.max(0, Math.min(5, Math.floor(diffDays / 5)));
      rawBuckets[idx].seconds += Math.max(0, session.actualDurationSeconds);
    }
  }

  const maxSeconds = rawBuckets.reduce(
    (max, bucket) => Math.max(max, bucket.seconds),
    0,
  );
  const buckets: StatsChartBucket[] = rawBuckets.map((bucket) => ({
    ...bucket,
    ratio: maxSeconds > 0 ? bucket.seconds / maxSeconds : 0,
  }));

  return {
    period,
    totalFocusedSeconds,
    completedSessionCount: filteredSessions.length,
    dailyGoalProgress,
    streakDays: calculateStreakDays(completedSessions, now),
    buckets,
    filteredSessions,
  };
}
