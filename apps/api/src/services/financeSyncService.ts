import type { FinanceRepository } from "../repositories/financeRepository.js";
import { decryptSecret, encryptSecret } from "./encryptionService.js";
import type { PlaidClientPort, PlaidTransaction } from "./plaidClient.js";
import { normalizePlaidError } from "./plaidClient.js";
import type { StoredBankAccount, StoredTransaction } from "./financeTypes.js";

export type PlaidWebhookPayload = {
  webhook_type?: string;
  webhook_code?: string;
  item_id?: string;
  environment?: string;
  error?: { error_code?: string; error_message?: string };
  new_transactions?: number;
};

export function merchantKeyFor(transaction: Pick<PlaidTransaction, "merchantName" | "name">) {
  return (transaction.merchantName ?? transaction.name).trim().toLowerCase();
}

export class FinanceSyncService {
  constructor(
    private repo: FinanceRepository,
    private plaid: PlaidClientPort
  ) {}

  async createLinkToken(user: { id: string; email: string }, bankAccountId?: string) {
    if (bankAccountId) {
      const accounts = await this.repo.getAccountsForUser(user.id);
      const account = accounts.find((candidate) => candidate.id === bankAccountId);
      if (!account) throw new Error("BankAccountNotFound");
      return this.plaid.createLinkToken({ userId: user.id, email: user.email, accessToken: decryptSecret(account.encryptedAccessToken) });
    }

    return this.plaid.createLinkToken({ userId: user.id, email: user.email });
  }

  async exchangeAndSync(userId: string, publicToken: string, institutionName?: string | null) {
    const exchanged = await this.plaid.exchangePublicToken(publicToken);
    const encryptedAccessToken = encryptSecret(exchanged.accessToken);
    const accounts = await this.plaid.getAccounts(exchanged.accessToken);
    const storedAccounts = await this.repo.upsertAccounts({
      userId,
      plaidItemId: exchanged.itemId,
      encryptedAccessToken,
      institutionName,
      accounts
    });
    const syncResult = await this.syncItem(exchanged.itemId);
    return { itemId: exchanged.itemId, accounts: storedAccounts, sync: syncResult };
  }

  async syncAllForUser(userId: string) {
    const accounts = await this.repo.getAccountsForUser(userId);
    const itemIds = [...new Set(accounts.map((account) => account.plaidItemId))];
    const results = [];
    for (const itemId of itemIds) {
      results.push(await this.syncItem(itemId));
    }
    return results;
  }

  async syncItem(plaidItemId: string) {
    const accounts = await this.repo.getAccountsByItem(plaidItemId);
    if (accounts.length === 0) return { plaidItemId, added: 0, modified: 0, removed: 0, skipped: true };

    const first = accounts[0];
    const accessToken = decryptSecret(first.encryptedAccessToken);
    let cursor = first.syncCursor;
    let added = 0;
    let modified = 0;
    let removed = 0;

    try {
      while (true) {
        const page = await this.plaid.syncTransactions(accessToken, cursor);
        await this.repo.upsertAccounts({
          userId: first.userId,
          plaidItemId,
          encryptedAccessToken: first.encryptedAccessToken,
          institutionName: first.institutionName,
          accounts: page.accounts
        });

        for (const transaction of [...page.added, ...page.modified]) {
          await this.ingestTransaction(first.userId, transaction);
        }
        for (const transactionId of page.removed) {
          await this.repo.removeTransaction(transactionId);
        }

        added += page.added.length;
        modified += page.modified.length;
        removed += page.removed.length;
        cursor = page.nextCursor;

        if (!page.hasMore) break;
      }

      if (cursor) await this.repo.updateItemCursor(plaidItemId, cursor);
      return { plaidItemId, added, modified, removed, skipped: false };
    } catch (error) {
      const normalized = normalizePlaidError(error);
      await this.repo.updateItemStatus(plaidItemId, normalized.status, normalized.message);
      return { plaidItemId, added, modified, removed, skipped: false, error: normalized };
    }
  }

  async processWebhook(payload: PlaidWebhookPayload) {
    const webhookType = payload.webhook_type ?? "UNKNOWN";
    const webhookCode = payload.webhook_code ?? "UNKNOWN";
    const itemId = payload.item_id ?? null;
    const eventKey = [itemId ?? "no-item", webhookType, webhookCode, payload.new_transactions ?? "", payload.error?.error_code ?? ""].join(":");
    const firstSeen = await this.repo.recordWebhookEvent(eventKey, {
      plaidItemId: itemId,
      webhookType,
      webhookCode,
      raw: payload
    });

    if (!firstSeen) return { duplicate: true, processed: false };
    if (!itemId) return { duplicate: false, processed: false };

    if (webhookCode === "ITEM_LOGIN_REQUIRED") {
      await this.repo.updateItemStatus(itemId, "needs_reauth", payload.error?.error_message ?? "Bank login needs to be refreshed.");
      return { duplicate: false, processed: true, action: "needs_reauth" };
    }

    if (webhookType === "TRANSACTIONS") {
      const result = await this.syncItem(itemId);
      return { duplicate: false, processed: true, action: "sync", result };
    }

    return { duplicate: false, processed: false };
  }

  async recategorize(userId: string, transactionId: string, categoryId: string) {
    const transaction = await this.repo.findTransactionForUser(userId, transactionId);
    if (!transaction) throw new Error("TransactionNotFound");

    await this.repo.setTransactionUserCategory(userId, transactionId, categoryId);

    const merchantKey = transaction.merchantName?.trim().toLowerCase();
    if (merchantKey) {
      await this.repo.upsertMerchantPreference(userId, merchantKey, categoryId);
      await this.repo.applyMerchantPreference(userId, merchantKey, categoryId);
    }
  }

  async dashboard(userId: string) {
    const [accounts, recentTransactions] = await Promise.all([
      this.repo.getAccountsForUser(userId),
      this.repo.recentTransactions(userId, 5)
    ]);
    const netWorth = accounts.reduce((sum, account) => sum + Number(account.currentBalance), 0);
    const needsAttention = accounts.some((account) => account.status === "needs_reauth" || account.status === "error");
    return { netWorth: netWorth.toFixed(2), safeToSpend: netWorth.toFixed(2), needsAttention, accounts, recentTransactions };
  }

  async listTransactions(userId: string, limit: number, cursor?: string) {
    return this.repo.listTransactions(userId, limit, cursor);
  }

  private async ingestTransaction(userId: string, transaction: PlaidTransaction) {
    const account = await this.repo.getAccountByPlaidAccountId(transaction.accountId);
    if (!account) return;

    const mappedCategory = await this.repo.findOrCreateCategory({
      plaidPrimary: transaction.plaidCategoryPrimary,
      plaidDetailed: transaction.plaidCategoryDetailed,
      fallbackName: transaction.plaidCategory
    });
    const merchantKey = merchantKeyFor(transaction);
    const preferredCategoryId = merchantKey ? await this.repo.getMerchantPreference(userId, merchantKey) : null;

    await this.repo.upsertTransaction({
      ...transaction,
      userId,
      bankAccountId: account.id,
      categoryId: mappedCategory?.id ?? null,
      userCategoryId: preferredCategoryId
    });
  }
}

export function serializeAccount(account: StoredBankAccount) {
  return {
    id: account.id,
    name: account.name,
    mask: account.mask,
    institutionName: account.institutionName,
    type: account.type,
    subtype: account.subtype,
    currentBalance: account.currentBalance,
    availableBalance: account.availableBalance,
    isoCurrencyCode: account.isoCurrencyCode,
    status: account.status,
    statusReason: account.statusReason,
    lastSyncedAt: account.lastSyncedAt?.toISOString() ?? null
  };
}

export function serializeTransaction(transaction: StoredTransaction) {
  return {
    id: transaction.id,
    merchantName: transaction.merchantName,
    description: transaction.originalDescription,
    amount: transaction.amount,
    direction: transaction.direction,
    isoCurrencyCode: transaction.isoCurrencyCode,
    postedDate: transaction.postedDate.toISOString(),
    pending: transaction.pending,
    plaidCategory: transaction.plaidCategory,
    category: transaction.userCategory ?? transaction.category
  };
}
