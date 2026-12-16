import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import {
  selectActiveBreak,
  selectActiveFocusSession,
  useFocusStore,
} from '@/stores';

import {
  calculateBreakTimerSnapshot,
  calculateFocusTimerSnapshot,
} from './focus-timer-calculator';

export interface UseFocusTimerResult {
  focusSnapshot: ReturnType<typeof calculateFocusTimerSnapshot>;
  breakSnapshot: ReturnType<typeof calculateBreakTimerSnapshot> | null;
}

/**
 * Local UI display timer hook derived strictly from persisted timestamps.
 * - Does NOT write to SQLite on every tick.
 * - Does NOT update unrelated Zustand slices on every tick.
 * - Reconciles expired sessions on expiration and on AppState foreground return.
 */
export function useFocusTimer(
  fallbackPlannedSeconds: number,
): UseFocusTimerResult {
  const activeSession = useFocusStore(selectActiveFocusSession);
  const activeBreak = useFocusStore(selectActiveBreak);
  const reconcileActiveSession = useFocusStore(
    (state) => state.reconcileActiveSession,
  );
  const completeBreak = useFocusStore((state) => state.completeBreak);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const reconcilingSessionIdRef = useRef<string | null>(null);

  const isFocusRunning = activeSession?.status === 'running';
  const isBreakRunning = activeBreak !== null;
  const shouldTick = isFocusRunning || isBreakRunning;

  // 1-second local UI refresh only while a timer is actively running.
  useEffect(() => {
    if (!shouldTick) {
      return;
    }

    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [shouldTick]);

  // Reconcile immediately when returning to the foreground.
  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          setNowMs(Date.now());
          const current = useFocusStore.getState().activeSession;
          if (current?.status === 'running') {
            void reconcileActiveSession();
          }
        }
      },
    );

    return () => {
      subscription.remove();
    };
  }, [reconcileActiveSession]);

  const now = useMemo(() => new Date(nowMs), [nowMs]);

  const focusSnapshot = useMemo(
    () =>
      calculateFocusTimerSnapshot(activeSession, now, fallbackPlannedSeconds),
    [activeSession, now, fallbackPlannedSeconds],
  );

  const breakSnapshot = useMemo(
    () => (activeBreak ? calculateBreakTimerSnapshot(activeBreak, now) : null),
    [activeBreak, now],
  );

  // Trigger authoritative SQLite completion exactly once when running session expires.
  useEffect(() => {
    if (
      activeSession?.status === 'running' &&
      focusSnapshot.isExpired &&
      reconcilingSessionIdRef.current !== activeSession.sessionId
    ) {
      reconcilingSessionIdRef.current = activeSession.sessionId;
      void reconcileActiveSession().finally(() => {
        reconcilingSessionIdRef.current = null;
      });
    }
  }, [activeSession, focusSnapshot.isExpired, reconcileActiveSession]);

  // Complete transient break timer when expired.
  useEffect(() => {
    if (activeBreak && breakSnapshot?.isExpired) {
      completeBreak();
    }
  }, [activeBreak, breakSnapshot?.isExpired, completeBreak]);

  return { focusSnapshot, breakSnapshot };
}
