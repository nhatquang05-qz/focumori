import type { ImageSourcePropType } from 'react-native';
import { create } from 'zustand';

export type PopupTone = 'success' | 'error' | 'warning' | 'info';

export interface FloatingPopupItem {
  id: string;
  tone: PopupTone;
  message: string;
  durationMs: number;
}

export interface ConfirmDialogConfig {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

export interface CelebrationModalConfig {
  kind: 'reward' | 'level_up' | 'plant_unlock';
  title: string;
  subtitle: string;
  badgeText?: string;
  imageSource?: ImageSourcePropType;
  actionLabel?: string;
}

export interface PopupStoreState {
  activePopup: FloatingPopupItem | null;
  queue: FloatingPopupItem[];
  confirmDialog: ConfirmDialogConfig | null;
  celebrationModal: CelebrationModalConfig | null;
  showPopup: (tone: PopupTone, message: string, durationMs?: number) => void;
  dismissPopup: () => void;
  showConfirm: (config: ConfirmDialogConfig) => void;
  closeConfirm: () => void;
  showCelebration: (config: CelebrationModalConfig) => void;
  closeCelebration: () => void;
  reset: () => void;
}

let popupCounter = 0;

export const usePopupStore = create<PopupStoreState>((set, get) => ({
  activePopup: null,
  queue: [],
  confirmDialog: null,
  celebrationModal: null,

  showPopup: (tone, message, durationMs = 2800) => {
    const trimmed = message.trim();
    if (!trimmed) return;

    const { activePopup, queue } = get();
    // Deduplicate against currently visible popup or last queued item to avoid spam
    if (
      activePopup &&
      activePopup.tone === tone &&
      activePopup.message === trimmed
    ) {
      return;
    }
    const lastQueued = queue[queue.length - 1];
    if (
      lastQueued &&
      lastQueued.tone === tone &&
      lastQueued.message === trimmed
    ) {
      return;
    }

    popupCounter += 1;
    const item: FloatingPopupItem = {
      id: `popup_${popupCounter}`,
      tone,
      message: trimmed,
      durationMs,
    };

    if (!activePopup) {
      set({ activePopup: item });
    } else {
      // Cap queue size to 4 so bursts never lag behind
      set({ queue: [...queue.slice(-3), item] });
    }
  },

  dismissPopup: () => {
    const { queue } = get();
    if (queue.length === 0) {
      set({ activePopup: null });
      return;
    }
    const [next, ...rest] = queue;
    set({ activePopup: next, queue: rest });
  },

  showConfirm: (config) => set({ confirmDialog: config }),
  closeConfirm: () => set({ confirmDialog: null }),

  showCelebration: (config) => set({ celebrationModal: config }),
  closeCelebration: () => set({ celebrationModal: null }),

  reset: () =>
    set({
      activePopup: null,
      queue: [],
      confirmDialog: null,
      celebrationModal: null,
    }),
}));

export const popupApi = {
  success: (message: string, durationMs?: number) =>
    usePopupStore.getState().showPopup('success', message, durationMs),
  error: (message: string, durationMs?: number) =>
    usePopupStore.getState().showPopup('error', message, durationMs),
  warning: (message: string, durationMs?: number) =>
    usePopupStore.getState().showPopup('warning', message, durationMs),
  info: (message: string, durationMs?: number) =>
    usePopupStore.getState().showPopup('info', message, durationMs),
  confirm: (config: ConfirmDialogConfig) =>
    usePopupStore.getState().showConfirm(config),
  celebrate: (config: CelebrationModalConfig) =>
    usePopupStore.getState().showCelebration(config),
};
