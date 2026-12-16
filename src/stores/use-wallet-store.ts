import { create } from 'zustand';

import {
  addDew as addDewService,
  addLeaf as addLeafService,
  grantReward as grantRewardService,
  readWallet,
  readWalletTransactions,
  spendDew as spendDewService,
  spendLeaf as spendLeafService,
  type RewardGrantInput,
} from '../features/economy/wallet-service';
import type { WalletMutationOptions } from '../database';
import type { Wallet, WalletTransaction } from '../types';

export interface WalletStoreState {
  wallet: Wallet | null;
  recentTransactions: WalletTransaction[];
  hydrateWallet: (wallet: Wallet, recentTransactions?: WalletTransaction[]) => void;
  reloadWallet: () => Promise<Wallet>;
  addLeaf: (
    amount: number,
    reason: string,
    options?: WalletMutationOptions,
  ) => Promise<Wallet>;
  addDew: (
    amount: number,
    reason: string,
    options?: WalletMutationOptions,
  ) => Promise<Wallet>;
  spendLeaf: (
    amount: number,
    reason: string,
    options?: WalletMutationOptions,
  ) => Promise<Wallet>;
  spendDew: (
    amount: number,
    reason: string,
    options?: WalletMutationOptions,
  ) => Promise<Wallet>;
  grantReward: (input: RewardGrantInput) => Promise<Wallet>;
  reset: () => void;
}

export const useWalletStore = create<WalletStoreState>((set) => ({
  wallet: null,
  recentTransactions: [],
  hydrateWallet: (wallet, recentTransactions = []) =>
    set({ wallet, recentTransactions }),
  reloadWallet: async () => {
    const [wallet, recentTransactions] = await Promise.all([
      readWallet(),
      readWalletTransactions(20),
    ]);
    set({ wallet, recentTransactions });
    return wallet;
  },
  addLeaf: async (amount, reason, options) => {
    const { wallet, transaction } = await addLeafService(
      amount,
      reason,
      options,
    );
    set((state) => ({
      wallet,
      recentTransactions: [transaction, ...state.recentTransactions].slice(
        0,
        20,
      ),
    }));
    return wallet;
  },
  addDew: async (amount, reason, options) => {
    const { wallet, transaction } = await addDewService(
      amount,
      reason,
      options,
    );
    set((state) => ({
      wallet,
      recentTransactions: [transaction, ...state.recentTransactions].slice(
        0,
        20,
      ),
    }));
    return wallet;
  },
  spendLeaf: async (amount, reason, options) => {
    const { wallet, transaction } = await spendLeafService(
      amount,
      reason,
      options,
    );
    set((state) => ({
      wallet,
      recentTransactions: [transaction, ...state.recentTransactions].slice(
        0,
        20,
      ),
    }));
    return wallet;
  },
  spendDew: async (amount, reason, options) => {
    const { wallet, transaction } = await spendDewService(
      amount,
      reason,
      options,
    );
    set((state) => ({
      wallet,
      recentTransactions: [transaction, ...state.recentTransactions].slice(
        0,
        20,
      ),
    }));
    return wallet;
  },
  grantReward: async (input) => {
    const { wallet, transaction } = await grantRewardService(input);
    set((state) => ({
      wallet,
      recentTransactions: [transaction, ...state.recentTransactions].slice(
        0,
        20,
      ),
    }));
    return wallet;
  },
  reset: () => set({ wallet: null, recentTransactions: [] }),
}));

export const selectLeafBalance = (state: WalletStoreState) =>
  state.wallet?.leafBalance ?? 0;
export const selectDewBalance = (state: WalletStoreState) =>
  state.wallet?.dewBalance ?? 0;
export const selectWallet = (state: WalletStoreState) => state.wallet;
