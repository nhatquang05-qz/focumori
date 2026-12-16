import { create } from 'zustand';

import {
  readActiveFocusSession,
  readFocusCategories,
  readFocusSessionCount,
  readFocusSessions,
} from '../features/focus/focus-service';
import type {
  ActiveFocusSession,
  FocusCategory,
  FocusSession,
} from '../types';

export interface FocusStoreState {
  categories: FocusCategory[];
  sessions: FocusSession[];
  activeSession: ActiveFocusSession | null;
  sessionCount: number;
  hydrateFocus: (payload: {
    categories: FocusCategory[];
    sessions: FocusSession[];
    activeSession: ActiveFocusSession | null;
    sessionCount: number;
  }) => void;
  reloadFocus: () => Promise<void>;
  reset: () => void;
}

export const useFocusStore = create<FocusStoreState>((set) => ({
  categories: [],
  sessions: [],
  activeSession: null,
  sessionCount: 0,
  hydrateFocus: ({ categories, sessions, activeSession, sessionCount }) =>
    set({ categories, sessions, activeSession, sessionCount }),
  reloadFocus: async () => {
    const [categories, sessions, activeSession, sessionCount] =
      await Promise.all([
        readFocusCategories(),
        readFocusSessions(50),
        readActiveFocusSession(),
        readFocusSessionCount(),
      ]);
    set({ categories, sessions, activeSession, sessionCount });
  },
  reset: () =>
    set({
      categories: [],
      sessions: [],
      activeSession: null,
      sessionCount: 0,
    }),
}));

export const selectFocusCategories = (state: FocusStoreState) =>
  state.categories;
export const selectActiveFocusSession = (state: FocusStoreState) =>
  state.activeSession;
export const selectFocusSessionCount = (state: FocusStoreState) =>
  state.sessionCount;
