import { prisma } from "../db/prisma.js";
import type { PlaidAccount, PlaidTransaction } from "../services/plaidClient.js";
import type { AccountStatus, StoredBankAccount, StoredCategory, StoredTransaction } from "../services/financeTypes.js";

export interface FinanceRepository {
  upsertAccounts(input: {
    userId: string;
    plaidItemId: string;
    encryptedAccessToken: string;
    accounts: PlaidAccount[];
    institutionName?: string | null;
  }): Promise<StoredBankAccount[]>;
  getAccountsForUser(userId: string): Promise<StoredBankAccount[]>;
  getAccountsByItem(plaidItemId: string): Promise<StoredBankAccount[]>;
  getAccountByPlaidAccountId(plaidAccountId: string): Promise<StoredBankAccount | null>;
  updateItemStatus(plaidItemId: string, status: AccountStatus, reason?: string | null): Promise<void>;
  updateItemCursor(plaidItemId: string, cursor: string): Promise<void>;
  upsertTransaction(input: PlaidTransaction & { userId: string; bankAccountId: string; categoryId: string | null; userCategoryId?: string | null }): Promise<void>;
  removeTransaction(plaidTransactionId: string): Promise<void>;
  findOrCreateCategory(input: { plaidPrimary?: string | null; plaidDetailed?: string | null; fallbackName?: string | null }): Promise<StoredCategory | null>;
  getCategories(): Promise<StoredCategory[]>;
  listTransactions(userId: string, limit: number, cursor?: string): Promise<StoredTransaction[]>;
  recentTransactions(userId: string, limit: number): Promise<StoredTransaction[]>;
  findTransactionForUser(userId: string, transactionId: string): Promise<StoredTransaction | null>;
  setTransactionUserCategory(userId: string, transactionId: string, categoryId: string): Promise<void>;
  upsertMerchantPreference(userId: string, merchantKey: string, categoryId: string): Promise<void>;
  getMerchantPreference(userId: string, merchantKey: string): Promise<string | null>;
  applyMerchantPreference(userId: string, merchantKey: string, categoryId: string): Promise<void>;
  recordWebhookEvent(eventKey: string, payload: { plaidItemId?: string | null; webhookType: string; webhookCode: string; raw: unknown }): Promise<boolean>;
}

function accountSelect(account: any): StoredBankAccount {
  return {
    id: account.id,
    userId: account.userId,
    plaidItemId: account.plaidItemId,
    plaidAccountId: account.plaidAccountId,
    encryptedAccessToken: account.encryptedAccessToken,
    syncCursor: account.syncCursor,
    institutionName: account.institutionName,
    name: account.name,
    mask: account.mask,
    type: account.type,
    subtype: account.subtype,
    currentBalance: account.currentBalance.toString(),
    availableBalance: account.availableBalance?.toString() ?? null,
    isoCurrencyCode: account.isoCurrencyCode,
    status: account.status,
    statusReason: account.statusReason,
    lastSyncedAt: account.lastSyncedAt
  };
}

function categorySelect(category: any): StoredCategory | null {
  if (!category) return null;
  return {
    id: category.id,
    name: category.name,
    plaidPrimary: category.plaidPrimary,
    plaidDetailed: category.plaidDetailed,
    color: category.color
  };
}

function transactionSelect(transaction: any): StoredTransaction {
  return {
    id: transaction.id,
    userId: transaction.userId,
    bankAccountId: transaction.bankAccountId,
    plaidTransactionId: transaction.plaidTransactionId,
    merchantName: transaction.merchantName,
    originalDescription: transaction.originalDescription,
    plaidCategory: transaction.plaidCategory,
    plaidCategoryPrimary: transaction.plaidCategoryPrimary,
    plaidCategoryDetailed: transaction.plaidCategoryDetailed,
    amount: transaction.amount.toString(),
    direction: transaction.direction,
    isoCurrencyCode: transaction.isoCurrencyCode,
    postedDate: transaction.postedDate,
    pending: transaction.pending,
    category: categorySelect(transaction.category),
    userCategory: categorySelect(transaction.userCategory)
  };
}

export class PrismaFinanceRepository implements FinanceRepository {
  async upsertAccounts(input: { userId: string; plaidItemId: string; encryptedAccessToken: string; accounts: PlaidAccount[]; institutionName?: string | null }) {
    const results = [];
    for (const account of input.accounts) {
      const saved = await prisma.bankAccount.upsert({
        where: { plaidAccountId: account.accountId },
        create: {
          userId: input.userId,
          plaidItemId: input.plaidItemId,
          plaidAccountId: account.accountId,
          encryptedAccessToken: input.encryptedAccessToken,
          institutionName: input.institutionName,
          name: account.name,
          mask: account.mask,
          type: account.type,
          subtype: account.subtype,
          currentBalance: account.currentBalance,
          availableBalance: account.availableBalance,
          isoCurrencyCode: account.isoCurrencyCode ?? "USD",
          status: "healthy",
          lastSyncedAt: new Date()
        },
        update: {
          encryptedAccessToken: input.encryptedAccessToken,
          institutionName: input.institutionName,
          name: account.name,
          mask: account.mask,
          type: account.type,
          subtype: account.subtype,
          currentBalance: account.currentBalance,
          availableBalance: account.availableBalance,
          isoCurrencyCode: account.isoCurrencyCode ?? "USD",
          status: "healthy",
          statusReason: null,
          lastSyncedAt: new Date()
        }
      });
      results.push(accountSelect(saved));
    }
    return results;
  }

  async getAccountsForUser(userId: string) {
    return (await prisma.bankAccount.findMany({ where: userId === "__all__" ? {} : { userId }, orderBy: { createdAt: "desc" } })).map(accountSelect);
  }

  async getAccountsByItem(plaidItemId: string) {
    return (await prisma.bankAccount.findMany({ where: { plaidItemId } })).map(accountSelect);
  }

  async getAccountByPlaidAccountId(plaidAccountId: string) {
    const account = await prisma.bankAccount.findUnique({ where: { plaidAccountId } });
    return account ? accountSelect(account) : null;
  }

  async updateItemStatus(plaidItemId: string, status: AccountStatus, reason?: string | null) {
    await prisma.bankAccount.updateMany({ where: { plaidItemId }, data: { status, statusReason: reason ?? null } });
  }

  async updateItemCursor(plaidItemId: string, cursor: string) {
    await prisma.bankAccount.updateMany({ where: { plaidItemId }, data: { syncCursor: cursor, status: "healthy", statusReason: null, lastSyncedAt: new Date() } });
  }

  async upsertTransaction(input: PlaidTransaction & { userId: string; bankAccountId: string; categoryId: string | null; userCategoryId?: string | null }) {
    await prisma.transaction.upsert({
      where: { plaidTransactionId: input.transactionId },
      create: {
        userId: input.userId,
        bankAccountId: input.bankAccountId,
        categoryId: input.categoryId,
        userCategoryId: input.userCategoryId ?? null,
        plaidTransactionId: input.transactionId,
        merchantName: input.merchantName,
        originalDescription: input.originalDescription ?? input.name,
        plaidCategory: input.plaidCategory,
        plaidCategoryPrimary: input.plaidCategoryPrimary,
        plaidCategoryDetailed: input.plaidCategoryDetailed,
        amount: Math.abs(input.amount),
        direction: input.amount < 0 ? "inflow" : "outflow",
        isoCurrencyCode: input.isoCurrencyCode ?? "USD",
        authorizedDate: input.authorizedDate ? new Date(input.authorizedDate) : null,
        postedDate: new Date(input.date),
        pending: input.pending
      },
      update: {
        categoryId: input.categoryId,
        userCategoryId: input.userCategoryId ?? undefined,
        merchantName: input.merchantName,
        originalDescription: input.originalDescription ?? input.name,
        plaidCategory: input.plaidCategory,
        plaidCategoryPrimary: input.plaidCategoryPrimary,
        plaidCategoryDetailed: input.plaidCategoryDetailed,
        amount: Math.abs(input.amount),
        direction: input.amount < 0 ? "inflow" : "outflow",
        isoCurrencyCode: input.isoCurrencyCode ?? "USD",
        authorizedDate: input.authorizedDate ? new Date(input.authorizedDate) : null,
        postedDate: new Date(input.date),
        pending: input.pending
      }
    });
  }

  async removeTransaction(plaidTransactionId: string) {
    await prisma.transaction.deleteMany({ where: { plaidTransactionId } });
  }

  async findOrCreateCategory(input: { plaidPrimary?: string | null; plaidDetailed?: string | null; fallbackName?: string | null }) {
    const name = input.plaidDetailed ?? input.plaidPrimary ?? input.fallbackName;
    if (!name) return null;
    const existing = input.plaidDetailed
      ? await prisma.category.findUnique({ where: { plaidDetailed: input.plaidDetailed } })
      : await prisma.category.findUnique({ where: { name } });
    if (existing) return categorySelect(existing);
    const category = await prisma.category.create({
      data: {
        name: name.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase()),
        plaidPrimary: input.plaidPrimary,
        plaidDetailed: input.plaidDetailed,
        isSystem: true
      }
    });
    return categorySelect(category);
  }

  async getCategories() {
    return (await prisma.category.findMany({ orderBy: { name: "asc" } })).map((category) => categorySelect(category)!);
  }

  async listTransactions(userId: string, limit: number, cursor?: string) {
    const rows = await prisma.transaction.findMany({
      where: { userId, ...(cursor ? { postedDate: { lt: new Date(cursor) } } : {}) },
      include: { category: true, userCategory: true },
      orderBy: [{ postedDate: "desc" }, { createdAt: "desc" }],
      take: limit
    });
    return rows.map(transactionSelect);
  }

  async recentTransactions(userId: string, limit: number) {
    return this.listTransactions(userId, limit);
  }

  async findTransactionForUser(userId: string, transactionId: string) {
    const row = await prisma.transaction.findFirst({
      where: { userId, id: transactionId },
      include: { category: true, userCategory: true }
    });
    return row ? transactionSelect(row) : null;
  }

  async setTransactionUserCategory(userId: string, transactionId: string, categoryId: string) {
    await prisma.transaction.updateMany({ where: { userId, id: transactionId }, data: { userCategoryId: categoryId } });
  }

  async upsertMerchantPreference(userId: string, merchantKey: string, categoryId: string) {
    await prisma.merchantCategoryPreference.upsert({
      where: { userId_merchantKey: { userId, merchantKey } },
      create: { userId, merchantKey, categoryId },
      update: { categoryId }
    });
  }

  async getMerchantPreference(userId: string, merchantKey: string) {
    const pref = await prisma.merchantCategoryPreference.findUnique({ where: { userId_merchantKey: { userId, merchantKey } } });
    return pref?.categoryId ?? null;
  }

  async applyMerchantPreference(userId: string, merchantKey: string, categoryId: string) {
    await prisma.transaction.updateMany({
      where: { userId, merchantName: { equals: merchantKey, mode: "insensitive" } },
      data: { userCategoryId: categoryId }
    });
  }

  async recordWebhookEvent(eventKey: string, payload: { plaidItemId?: string | null; webhookType: string; webhookCode: string; raw: unknown }) {
    try {
      await prisma.plaidWebhookEvent.create({
        data: {
          eventKey,
          plaidItemId: payload.plaidItemId,
          webhookType: payload.webhookType,
          webhookCode: payload.webhookCode,
          payload: payload.raw as any
        }
      });
      return true;
    } catch (error: any) {
      if (error?.code === "P2002") return false;
      throw error;
    }
  }
}
