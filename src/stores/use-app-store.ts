import { create } from 'zustand';

export type AppLifecycleStatus = 'idle' | 'initializing' | 'ready' | 'error';

export interface AppStoreState {
  status: AppLifecycleStatus;
  dbInitialized: boolean;
  schemaVersion: number;
  errorMessage: string | null;
  setInitializing: () => void;
  setReady: (schemaVersion: number) => void;
  setError: (errorMessage: string) => void;
  reset: () => void;
}

const initialState = {
  status: 'idle' as AppLifecycleStatus,
  dbInitialized: false,
  schemaVersion: 0,
  errorMessage: null as string | null,
};

export const useAppStore = create<AppStoreState>((set) => ({
  ...initialState,
  setInitializing: () =>
    set({
      status: 'initializing',
      errorMessage: null,
    }),
  setReady: (schemaVersion: number) =>
    set({
      status: 'ready',
      dbInitialized: true,
      schemaVersion,
      errorMessage: null,
    }),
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
export const selectAppError = (state: AppStoreState) => state.errorMessage;
