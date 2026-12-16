import { create } from 'zustand';

import {
  getDatabase,
  getUserProfile,
  updateUserProfile,
  type UpdateUserProfileInput,
} from '../database';
import type { UserProfile } from '../types';

export interface UserStoreState {
  profile: UserProfile | null;
  hydrateProfile: (profile: UserProfile) => void;
  reloadProfile: () => Promise<UserProfile>;
  updateProfile: (patch: UpdateUserProfileInput) => Promise<UserProfile>;
  reset: () => void;
}

export const useUserStore = create<UserStoreState>((set) => ({
  profile: null,
  hydrateProfile: (profile) => set({ profile }),
  reloadProfile: async () => {
    const profile = await getUserProfile(getDatabase());
    set({ profile });
    return profile;
  },
  updateProfile: async (patch) => {
    const updated = await updateUserProfile(getDatabase(), patch);
    set({ profile: updated });
    return updated;
  },
  reset: () => set({ profile: null }),
}));

export const selectUserProfile = (state: UserStoreState) => state.profile;
export const selectUserLevel = (state: UserStoreState) =>
  state.profile?.level ?? 1;
export const selectUserExperience = (state: UserStoreState) =>
  state.profile?.experience ?? 0;
