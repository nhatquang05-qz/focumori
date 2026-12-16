import { create } from 'zustand';

import {
  getDatabase,
  getUserSettings,
  updateUserSettings,
  type UpdateUserSettingsInput,
} from '../database';
import type { UserSettings } from '../types';

export interface SettingsStoreState {
  settings: UserSettings | null;
  hydrateSettings: (settings: UserSettings) => void;
  reloadSettings: () => Promise<UserSettings>;
  updateSettings: (patch: UpdateUserSettingsInput) => Promise<UserSettings>;
  reset: () => void;
}

export const useSettingsStore = create<SettingsStoreState>((set) => ({
  settings: null,
  hydrateSettings: (settings) => set({ settings }),
  reloadSettings: async () => {
    const settings = await getUserSettings(getDatabase());
    set({ settings });
    return settings;
  },
  updateSettings: async (patch) => {
    const updated = await updateUserSettings(getDatabase(), patch);
    set({ settings: updated });
    return updated;
  },
  reset: () => set({ settings: null }),
}));

export const selectSettings = (state: SettingsStoreState) => state.settings;
export const selectThemePreference = (state: SettingsStoreState) =>
  state.settings?.theme ?? 'system';
export const selectLanguagePreference = (state: SettingsStoreState) =>
  state.settings?.language ?? 'en';
