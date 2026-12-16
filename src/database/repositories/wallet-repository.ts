import type {
  CurrencyType,
  TransactionDirection,
  Wallet,
  WalletTransaction,
} from '../../types';
import { createId, nowIso } from '../../utils/id';
import { runInTransaction } from '../client';
import { DEFAULT_USER_ID, DEFAULT_WALLET_ID } from '../seed';
import type { DatabaseClient } from '../types';

export class InvalidAmountError extends Error {
  constructor(amount: number) {
    super(`Wallet amount must be a positive integer. Received: ${amount}`);
    this.name = 'InvalidAmountError';
  }
}

export class InsufficientBalanceError extends Error {
  readonly currency: CurrencyType;
  readonly available: number;
  readonly required: number;

  constructor(currency: CurrencyType, available: number, required: number) {
    super(
      `Insufficient ${currency} balance: available ${available}, required ${required}.`,
    );
    this.name = 'InsufficientBalanceError';
    this.currency = currency;
    this.available = available;
    this.required = required;
  }
}

export class DuplicateRewardError extends Error {
  readonly idempotencyKey: string;

  constructor(idempotencyKey: string) {
    super(`Reward transaction already processed for key "${idempotencyKey}".`);
    this.name = 'DuplicateRewardError';
    this.idempotencyKey = idempotencyKey;
  }
}

interface WalletRow {
  id: string;
  user_id: string;
  leaf_balance: number;
  dew_balance: number;
  updated_at: string;
}

interface WalletTransactionRow {
  id: string;
  wallet_id: string;
  currency: CurrencyType;
  direction: TransactionDirection;
  amount: number;
  balance_after: number;
  reason: string;
  reference_type: string | null;
  reference_id: string | null;
  idempotency_key: string | null;
  metadata_json: string | null;
  created_at: string;
}

function mapWallet(row: WalletRow): Wallet {
  return {
    id: row.id,
    userId: row.user_id,
    leafBalance: row.leaf_balance,
    dewBalance: row.dew_balance,
    updatedAt: row.updated_at,
  };
}

function mapTransaction(row: WalletTransactionRow): WalletTransaction {
  return {
    id: row.id,
    walletId: row.wallet_id,
    currency: row.currency,
    direction: row.direction,
    amount: row.amount,
    balanceAfter: row.balance_after,
    reason: row.reason,
    referenceType: row.reference_type,
    referenceId: row.reference_id,
    idempotencyKey: row.idempotency_key,
    metadataJson: row.metadata_json,
    createdAt: row.created_at,
  };
}

export async function getWallet(
  db: DatabaseClient,
  userId: string = DEFAULT_USER_ID,
): Promise<Wallet> {
  const row = await db.getFirstAsync<WalletRow>(
    'SELECT * FROM wallet WHERE user_id = ?',
    userId,
  );
  if (!row) {
    throw new Error(`Wallet not found for userId "${userId}".`);
  }
  return mapWallet(row);
}

export async function getWalletTransactions(
  db: DatabaseClient,
  limit: number = 50,
  walletId: string = DEFAULT_WALLET_ID,
): Promise<WalletTransaction[]> {
  const rows = await db.getAllAsync<WalletTransactionRow>(
    `SELECT * FROM wallet_transactions
     WHERE wallet_id = ?
     ORDER BY created_at DESC, rowid DESC
     LIMIT ?`,
    walletId,
    limit,
  );
  return rows.map(mapTransaction);
}

export interface WalletMutationOptions {
  referenceType?: string | null;
  referenceId?: string | null;
  idempotencyKey?: string | null;
  metadata?: Record<string, unknown> | null;
  userId?: string;
}

export interface WalletMutationResult {
  wallet: Wallet;
  transaction: WalletTransaction;
}

function assertPositiveInteger(amount: number): void {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new InvalidAmountError(amount);
  }
}

export async function applyWalletMutation(
  db: DatabaseClient,
  currency: CurrencyType,
  direction: TransactionDirection,
  amount: number,
  reason: string,
  options: WalletMutationOptions = {},
): Promise<WalletMutationResult> {
  assertPositiveInteger(amount);

  const userId = options.userId ?? DEFAULT_USER_ID;
  const idempotencyKey = options.idempotencyKey ?? null;
  const metadataJson = options.metadata
    ? JSON.stringify(options.metadata)
    : null;

  return runInTransaction(db, async () => {
    const walletRow = await db.getFirstAsync<WalletRow>(
      'SELECT * FROM wallet WHERE user_id = ?',
      userId,
    );
    if (!walletRow) {
      throw new Error(`Wallet not found for userId "${userId}".`);
    }

    if (idempotencyKey) {
      const existing = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM wallet_transactions WHERE idempotency_key = ?',
        idempotencyKey,
      );
      if (existing) {
        throw new DuplicateRewardError(idempotencyKey);
      }
    }

    const currentBalance =
      currency === 'leaf' ? walletRow.leaf_balance : walletRow.dew_balance;
    const balanceAfter =
      direction === 'credit'
        ? currentBalance + amount
        : currentBalance - amount;

    if (direction === 'debit' && balanceAfter < 0) {
      throw new InsufficientBalanceError(currency, currentBalance, amount);
    }

    const timestamp = nowIso();
    const column = currency === 'leaf' ? 'leaf_balance' : 'dew_balance';

    if (direction === 'credit') {
      await db.runAsync(
        `UPDATE wallet SET ${column} = ${column} + ?, updated_at = ? WHERE id = ?`,
        amount,
        timestamp,
        walletRow.id,
      );
    } else {
      const updateResult = await db.runAsync(
        `UPDATE wallet SET ${column} = ${column} - ?, updated_at = ? WHERE id = ? AND ${column} >= ?`,
        amount,
        timestamp,
        walletRow.id,
        amount,
      );
      if (updateResult.changes === 0) {
        throw new InsufficientBalanceError(currency, currentBalance, amount);
      }
    }

    const transactionId = createId('wtx');
    await db.runAsync(
      `INSERT INTO wallet_transactions (
        id, wallet_id, currency, direction, amount, balance_after,
        reason, reference_type, reference_id, idempotency_key,
        metadata_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      transactionId,
      walletRow.id,
      currency,
      direction,
      amount,
      balanceAfter,
      reason,
      options.referenceType ?? null,
      options.referenceId ?? null,
      idempotencyKey,
      metadataJson,
      timestamp,
    );

    const updatedWallet: Wallet = {
      id: walletRow.id,
      userId: walletRow.user_id,
      leafBalance: currency === 'leaf' ? balanceAfter : walletRow.leaf_balance,
      dewBalance: currency === 'dew' ? balanceAfter : walletRow.dew_balance,
      updatedAt: timestamp,
    };

    const transaction: WalletTransaction = {
      id: transactionId,
      walletId: walletRow.id,
      currency,
      direction,
      amount,
      balanceAfter,
      reason,
      referenceType: options.referenceType ?? null,
      referenceId: options.referenceId ?? null,
      idempotencyKey,
      metadataJson,
      createdAt: timestamp,
    };

    return { wallet: updatedWallet, transaction };
  });
}
