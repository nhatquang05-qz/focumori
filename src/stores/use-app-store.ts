import { create } from 'zustand';

export type AppLifecycleStatus = 'idle' | 'initializing' | 'ready' | 'error';

export interface AppStoreState {
  status: AppLifecycleStatus;
  dbInitialized: boolean;
  schemaVersion: number;
  onboardingCompleted: boolean;
  errorMessage: string | null;
  setInitializing: () => void;
  setReady: (schemaVersion: number, onboardingCompleted?: boolean) => void;
  setOnboardingCompleted: (completed: boolean) => void;
  setError: (errorMessage: string) => void;
  reset: () => void;
}

const initialState = {
  status: 'idle' as AppLifecycleStatus,
  dbInitialized: false,
  schemaVersion: 0,
  onboardingCompleted: false,
  errorMessage: null as string | null,
};

export const useAppStore = create<AppStoreState>((set) => ({
  ...initialState,
  setInitializing: () =>
    set({
      status: 'initializing',
      errorMessage: null,
    }),
  setReady: (schemaVersion: number, onboardingCompleted?: boolean) =>
    set((state) => ({
      status: 'ready',
      dbInitialized: true,
      schemaVersion,
      onboardingCompleted: onboardingCompleted ?? state.onboardingCompleted,
      errorMessage: null,
    })),
  setOnboardingCompleted: (completed: boolean) =>
    set({ onboardingCompleted: completed }),
  setError: (errorMessage: string) =>
    set({
      status: 'error',
      dbInitialized: false,
      errorMessage,
    }),
  reset: () => set(initialState),
}));

export const selectAppStatus = (state: AppStoreState) => state.status;
export const selectIsAppReady = (state: AppStoreState) =>
  state.status === 'ready';
export const selectDbInitialized = (state: AppStoreState) =>
  state.dbInitialized;
export const selectSchemaVersion = (state: AppStoreState) =>
  state.schemaVersion;
export const selectOnboardingCompleted = (state: AppStoreState) =>
  state.onboardingCompleted;
export const selectAppError = (state: AppStoreState) => state.errorMessage;
