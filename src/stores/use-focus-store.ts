import { create } from 'zustand';

import {
  getAllCompletedFocusSessions,
  getCompletedFocusSummary,
  getDatabase,
  getFocusCategories,
  getFocusSessionCount,
  getFocusSessionsSince,
  type CompletedFocusSummary,
} from '../database';
import {
  cancelFocusSession,
  finishStopwatchSession,
  pauseFocusSession,
  reconcileActiveFocusSession,
  resumeFocusSession,
  startFocusSession,
} from '../features/focus/focus-session-controller';
import {
  systemClock,
  type BreakKind,
  type BreakTimerState,
  type Clock,
  type ReconcileResult,
  type SessionActionResult,
  type StartFocusSessionInput,
} from '../features/focus/focus-timer-types';
import type {
  ActiveFocusSession,
  FocusCategory,
  FocusSession,
  RewardReceipt,
} from '../types';
import { useGardenStore } from './use-garden-store';
import { useUserStore } from './use-user-store';
import { useWalletStore } from './use-wallet-store';

function getHistoryWindowStartIso(now: Date = new Date()): string {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - 35);
  return start.toISOString();
}

function getTodayStartIso(now: Date = new Date()): string {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
}

async function syncRewardedDomainStores(): Promise<void> {
  await Promise.all([
    useWalletStore.getState().reloadWallet(),
    useUserStore.getState().reloadProfile(),
    useGardenStore.getState().reloadGarden(),
  ]);
}

export interface FocusStoreState {
  categories: FocusCategory[];
  sessions: FocusSession[];
  allCompletedSessions: FocusSession[];
  activeSession: ActiveFocusSession | null;
  sessionCount: number;
  completedSummary: CompletedFocusSummary;
  lastCompletedSession: FocusSession | null;
  lastRewardReceipt: RewardReceipt | null;
  lastCancelledSession: FocusSession | null;
  activeBreak: BreakTimerState | null;
  isOperating: boolean;
  operationError: string | null;
  hydrateFocus: (payload: {
    categories: FocusCategory[];
    sessions: FocusSession[];
    allCompletedSessions?: FocusSession[];
    activeSession: ActiveFocusSession | null;
    sessionCount: number;
    completedSummary?: CompletedFocusSummary;
    lastCompletedSession?: FocusSession | null;
    lastRewardReceipt?: RewardReceipt | null;
  }) => void;
  reloadFocus: (clock?: Clock) => Promise<void>;
  startSession: (
    input: StartFocusSessionInput,
    clock?: Clock,
  ) => Promise<SessionActionResult>;
  pauseSession: (clock?: Clock) => Promise<SessionActionResult | null>;
  resumeSession: (clock?: Clock) => Promise<SessionActionResult | null>;
  finishStopwatch: (clock?: Clock) => Promise<SessionActionResult | null>;
  cancelSession: (clock?: Clock) => Promise<SessionActionResult | null>;
  reconcileActiveSession: (clock?: Clock) => Promise<ReconcileResult>;
  startBreak: (kind: BreakKind, durationSeconds: number, clock?: Clock) => void;
  skipOrCancelBreak: () => void;
  completeBreak: () => void;
  dismissCompletedSummary: () => void;
  dismissCancelledNotice: () => void;
  clearError: () => void;
  reset: () => void;
}

const emptySummary: CompletedFocusSummary = {
  totalCompletedCount: 0,
  totalCompletedSeconds: 0,
  todayCompletedSeconds: 0,
};

export const useFocusStore = create<FocusStoreState>((set, get) => ({
  categories: [],
  sessions: [],
  allCompletedSessions: [],
  activeSession: null,
  sessionCount: 0,
  completedSummary: emptySummary,
  lastCompletedSession: null,
  lastRewardReceipt: null,
  lastCancelledSession: null,
  activeBreak: null,
  isOperating: false,
  operationError: null,

  hydrateFocus: ({
    categories,
    sessions,
    allCompletedSessions = [],
    activeSession,
    sessionCount,
    completedSummary = emptySummary,
    lastCompletedSession = null,
    lastRewardReceipt = null,
  }) =>
    set({
      categories,
      sessions,
      allCompletedSessions,
      activeSession,
      sessionCount,
      completedSummary,
      lastCompletedSession,
      lastRewardReceipt,
      operationError: null,
    }),

  reloadFocus: async (clock = systemClock) => {
    const db = getDatabase();
    const now = clock();
    const [
      categories,
      sessions,
      allCompletedSessions,
      sessionCount,
      completedSummary,
      reconciled,
    ] = await Promise.all([
      getFocusCategories(db),
      getFocusSessionsSince(db, getHistoryWindowStartIso(now)),
      getAllCompletedFocusSessions(db),
      getFocusSessionCount(db),
      getCompletedFocusSummary(db, getTodayStartIso(now), undefined, now.toISOString()),
      reconcileActiveFocusSession(clock, db),
    ]);

    if (reconciled.action === 'completed') {
      await syncRewardedDomainStores();
    }

    set((state) => ({
      categories,
      sessions,
      allCompletedSessions,
      activeSession: reconciled.activeSession,
      sessionCount,
      completedSummary,
      lastCompletedSession:
        reconciled.completedSession ?? state.lastCompletedSession,
      lastRewardReceipt:
        reconciled.rewardReceipt ?? state.lastRewardReceipt,
    }));
  },

  startSession: async (input, clock = systemClock) => {
    set({ isOperating: true, operationError: null });
    try {
      const result = await startFocusSession(input, clock);
      set({
        activeSession: result.activeSession,
        activeBreak: null,
        lastCompletedSession: null,
        lastRewardReceipt: null,
        lastCancelledSession: null,
        isOperating: false,
      });
      await get().reloadFocus(clock);
      return result;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to start focus session.';
      set({ isOperating: false, operationError: message });
      throw error;
    }
  },

  pauseSession: async (clock = systemClock) => {
    const current = get().activeSession;
    if (!current) {
      return null;
    }
    set({ isOperating: true, operationError: null });
    try {
      const result = await pauseFocusSession(current.sessionId, clock);
      set({
        activeSession: result.activeSession,
        lastCompletedSession:
          result.outcome === 'completed' ? result.session : null,
        lastRewardReceipt:
          result.outcome === 'completed' ? (result.rewardReceipt ?? null) : null,
        isOperating: false,
      });
      if (result.outcome === 'completed') {
        await Promise.all([get().reloadFocus(clock), syncRewardedDomainStores()]);
      }
      return result;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to pause focus session.';
      set({ isOperating: false, operationError: message });
      throw error;
    }
  },

  resumeSession: async (clock = systemClock) => {
    const current = get().activeSession;
    if (!current) {
      return null;
    }
    set({ isOperating: true, operationError: null });
    try {
      const result = await resumeFocusSession(current.sessionId, clock);
      set({
        activeSession: result.activeSession,
        isOperating: false,
      });
      return result;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to resume focus session.';
      set({ isOperating: false, operationError: message });
      throw error;
    }
  },

  finishStopwatch: async (clock = systemClock) => {
    const current = get().activeSession;
    if (!current || current.focusMode !== 'stopwatch') {
      return null;
    }
    set({ isOperating: true, operationError: null });
    try {
      const result = await finishStopwatchSession(current.sessionId, clock);
      set({
        activeSession: null,
        lastCompletedSession: result.session,
        lastRewardReceipt: result.rewardReceipt ?? null,
        isOperating: false,
      });
      await Promise.all([get().reloadFocus(clock), syncRewardedDomainStores()]);
      return result;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to finish stopwatch session.';
      set({ isOperating: false, operationError: message });
      throw error;
    }
  },

  cancelSession: async (clock = systemClock) => {
    const current = get().activeSession;
    if (!current) {
      return null;
    }
    set({ isOperating: true, operationError: null });
    try {
      const result = await cancelFocusSession(current.sessionId, clock);
      set({
        activeSession: result.activeSession,
        lastCompletedSession:
          result.outcome === 'completed' ? result.session : null,
        lastRewardReceipt:
          result.outcome === 'completed' ? (result.rewardReceipt ?? null) : null,
        lastCancelledSession:
          result.outcome === 'cancelled' ? result.session : null,
        isOperating: false,
      });
      await get().reloadFocus(clock);
      if (result.outcome === 'completed') {
        await syncRewardedDomainStores();
      }
      return result;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to cancel focus session.';
      set({ isOperating: false, operationError: message });
      throw error;
    }
  },

  reconcileActiveSession: async (clock = systemClock) => {
    try {
      const result = await reconcileActiveFocusSession(clock);
      if (result.action === 'completed' && result.completedSession) {
        set({
          activeSession: null,
          lastCompletedSession: result.completedSession,
          lastRewardReceipt: result.rewardReceipt ?? null,
          operationError: null,
        });
        await Promise.all([get().reloadFocus(clock), syncRewardedDomainStores()]);
      } else {
        set({
          activeSession: result.activeSession,
        });
      }
      return result;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to reconcile active focus session.';
      set({ operationError: message });
      throw error;
    }
  },

  startBreak: (kind, durationSeconds, clock = systemClock) => {
    if (get().activeSession) {
      return;
    }
    const safeSeconds = Math.max(60, Math.floor(durationSeconds));
    const now = clock();
    set({
      lastCompletedSession: null,
      lastRewardReceipt: null,
      lastCancelledSession: null,
      activeBreak: {
        kind,
        plannedDurationSeconds: safeSeconds,
        startedAt: now.toISOString(),
        expectedEndAt: new Date(
          now.getTime() + safeSeconds * 1000,
        ).toISOString(),
      },
    });
  },

  skipOrCancelBreak: () => set({ activeBreak: null }),
  completeBreak: () => set({ activeBreak: null }),
  dismissCompletedSummary: () =>
    set({ lastCompletedSession: null, lastRewardReceipt: null }),
  dismissCancelledNotice: () => set({ lastCancelledSession: null }),
  clearError: () => set({ operationError: null }),

  reset: () =>
    set({
      categories: [],
      sessions: [],
      allCompletedSessions: [],
      activeSession: null,
      sessionCount: 0,
      completedSummary: emptySummary,
      lastCompletedSession: null,
      lastRewardReceipt: null,
      lastCancelledSession: null,
      activeBreak: null,
      isOperating: false,
      operationError: null,
    }),
}));

export const selectFocusCategories = (state: FocusStoreState) =>
  state.categories;
export const selectActiveFocusSession = (state: FocusStoreState) =>
  state.activeSession;
export const selectFocusSessionCount = (state: FocusStoreState) =>
  state.sessionCount;
export const selectCompletedSummary = (state: FocusStoreState) =>
  state.completedSummary;
export const selectAllCompletedSessions = (state: FocusStoreState) =>
  state.allCompletedSessions;
export const selectLastCompletedSession = (state: FocusStoreState) =>
  state.lastCompletedSession;
export const selectLastRewardReceipt = (state: FocusStoreState) =>
  state.lastRewardReceipt;
export const selectLastCancelledSession = (state: FocusStoreState) =>
  state.lastCancelledSession;
export const selectActiveBreak = (state: FocusStoreState) => state.activeBreak;
export const selectFocusIsOperating = (state: FocusStoreState) =>
  state.isOperating;
export const selectFocusOperationError = (state: FocusStoreState) =>
  state.operationError;
