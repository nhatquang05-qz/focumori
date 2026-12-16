import {
  applyWalletMutation,
  DuplicateRewardError,
  getDatabase,
  getWallet,
  getWalletTransactions,
  InsufficientBalanceError,
  InvalidAmountError,
  type DatabaseClient,
  type WalletMutationOptions,
  type WalletMutationResult,
} from '../../database';
import type { CurrencyType, Wallet, WalletTransaction } from '../../types';

export { DuplicateRewardError, InsufficientBalanceError, InvalidAmountError };

export interface RewardGrantInput {
  currency: CurrencyType;
  amount: number;
  reason: string;
  idempotencyKey: string;
  referenceType?: string | null;
  referenceId?: string | null;
  metadata?: Record<string, unknown> | null;
}

export async function readWallet(db: DatabaseClient = getDatabase()): Promise<Wallet> {
  return getWallet(db);
}

export async function readWalletTransactions(
  limit: number = 50,
  db: DatabaseClient = getDatabase(),
): Promise<WalletTransaction[]> {
  return getWalletTransactions(db, limit);
}

export async function addLeaf(
  amount: number,
  reason: string,
  options: WalletMutationOptions = {},
  db: DatabaseClient = getDatabase(),
): Promise<WalletMutationResult> {
  return applyWalletMutation(db, 'leaf', 'credit', amount, reason, options);
}

export async function addDew(
  amount: number,
  reason: string,
  options: WalletMutationOptions = {},
  db: DatabaseClient = getDatabase(),
): Promise<WalletMutationResult> {
  return applyWalletMutation(db, 'dew', 'credit', amount, reason, options);
}

export async function spendLeaf(
  amount: number,
  reason: string,
  options: WalletMutationOptions = {},
  db: DatabaseClient = getDatabase(),
): Promise<WalletMutationResult> {
  return applyWalletMutation(db, 'leaf', 'debit', amount, reason, options);
}

export async function spendDew(
  amount: number,
  reason: string,
  options: WalletMutationOptions = {},
  db: DatabaseClient = getDatabase(),
): Promise<WalletMutationResult> {
  return applyWalletMutation(db, 'dew', 'debit', amount, reason, options);
}

/**
 * Grants a currency reward atomically with mandatory idempotency key enforcement
 * to prevent duplicate reward claims.
 */
export async function grantReward(
  input: RewardGrantInput,
  db: DatabaseClient = getDatabase(),
): Promise<WalletMutationResult> {
  const trimmedKey = input.idempotencyKey.trim();
  if (!trimmedKey) {
    throw new Error('Reward transactions require a non-empty idempotencyKey.');
  }

  return applyWalletMutation(db, input.currency, 'credit', input.amount, input.reason, {
    referenceType: input.referenceType ?? 'reward',
    referenceId: input.referenceId ?? null,
    idempotencyKey: trimmedKey,
    metadata: input.metadata ?? null,
  });
}
