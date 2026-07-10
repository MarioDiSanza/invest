import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { InMemoryUserRepository } from "../src/repositories/inMemoryUserRepository.js";
import type { FinanceRepository } from "../src/repositories/financeRepository.js";
import type { PlaidClientPort, PlaidAccount, PlaidSyncResponse } from "../src/services/plaidClient.js";
import type { AccountStatus, StoredBankAccount, StoredCategory, StoredTransaction } from "../src/services/financeTypes.js";

class FakePlaid implements PlaidClientPort {
  syncCalls = 0;
  accounts: PlaidAccount[] = [
    {
      accountId: "plaid-account-1",
      name: "Plaid Checking",
      mask: "0000",
      type: "depository",
      subtype: "checking",
      currentBalance: 1250,
      availableBalance: 1200,
      isoCurrencyCode: "USD"
    }
  ];

  async createLinkToken() {
    return { linkToken: "link-sandbox-test", expiration: new Date(Date.now() + 1000).toISOString() };
  }

  async exchangePublicToken() {
    return { accessToken: "access-sandbox-secret", itemId: "item-1" };
  }

  async getAccounts() {
    return this.accounts;
  }

  async syncTransactions(): Promise<PlaidSyncResponse> {
    this.syncCalls += 1;
    return {
      accounts: this.accounts,
      added: [
        {
          transactionId: "tx-1",
          accountId: "plaid-account-1",
          merchantName: "Coffee Shop",
          name: "Coffee Shop",
          originalDescription: "COFFEE SHOP",
          amount: 5.25,
          date: "2026-07-01",
          authorizedDate: "2026-07-01",
          pending: false,
          isoCurrencyCode: "USD",
          plaidCategory: "Food and Drink > Coffee",
          plaidCategoryPrimary: "FOOD_AND_DRINK",
          plaidCategoryDetailed: "FOOD_AND_DRINK_COFFEE"
        }
      ],
      modified: [],
      removed: [],
      nextCursor: `cursor-${this.syncCalls}`,
      hasMore: false
    };
  }
}

class MemoryFinanceRepo implements FinanceRepository {
  accounts = new Map<string, StoredBankAccount>();
  categories = new Map<string, StoredCategory>();
  transactions = new Map<string, StoredTransaction>();
  prefs = new Map<string, string>();
  events = new Set<string>();

  async upsertAccounts(input: { userId: string; plaidItemId: string; encryptedAccessToken: string; accounts: PlaidAccount[]; institutionName?: string | null }) {
    return input.accounts.map((account) => {
      const existing = [...this.accounts.values()].find((candidate) => candidate.plaidAccountId === account.accountId);
      const saved: StoredBankAccount = {
        id: existing?.id ?? `acct-${this.accounts.size + 1}`,
        userId: input.userId,
        plaidItemId: input.plaidItemId,
        plaidAccountId: account.accountId,
        encryptedAccessToken: input.encryptedAccessToken,
        syncCursor: existing?.syncCursor ?? null,
        institutionName: input.institutionName ?? null,
        name: account.name,
        mask: account.mask,
        type: account.type,
        subtype: account.subtype,
        currentBalance: account.currentBalance.toFixed(2),
        availableBalance: account.availableBalance?.toFixed(2) ?? null,
        isoCurrencyCode: account.isoCurrencyCode ?? "USD",
        status: "healthy",
        statusReason: null,
        lastSyncedAt: new Date()
      };
      this.accounts.set(saved.id, saved);
      return saved;
    });
  }

  async getAccountsForUser(userId: string) {
    return [...this.accounts.values()].filter((account) => userId === "__all__" || account.userId === userId);
  }

  async getAccountsByItem(plaidItemId: string) {
    return [...this.accounts.values()].filter((account) => account.plaidItemId === plaidItemId);
  }

  async getAccountByPlaidAccountId(plaidAccountId: string) {
    return [...this.accounts.values()].find((account) => account.plaidAccountId === plaidAccountId) ?? null;
  }

  async updateItemStatus(plaidItemId: string, status: AccountStatus, reason?: string | null) {
    for (const account of this.accounts.values()) {
      if (account.plaidItemId === plaidItemId) {
        account.status = status;
        account.statusReason = reason ?? null;
      }
    }
  }

  async updateItemCursor(plaidItemId: string, cursor: string) {
    for (const account of this.accounts.values()) {
      if (account.plaidItemId === plaidItemId) account.syncCursor = cursor;
    }
  }

  async upsertTransaction(input: any) {
    const category = input.categoryId ? this.categories.get(input.categoryId) ?? null : null;
    const userCategory = input.userCategoryId ? this.categories.get(input.userCategoryId) ?? null : null;
    const existing = this.transactions.get(input.transactionId);
    this.transactions.set(input.transactionId, {
      id: existing?.id ?? `txn-${this.transactions.size + 1}`,
      userId: input.userId,
      bankAccountId: input.bankAccountId,
      plaidTransactionId: input.transactionId,
      merchantName: input.merchantName,
      originalDescription: input.originalDescription,
      plaidCategory: input.plaidCategory,
      plaidCategoryPrimary: input.plaidCategoryPrimary,
      plaidCategoryDetailed: input.plaidCategoryDetailed,
      amount: Math.abs(input.amount).toFixed(2),
      direction: input.amount < 0 ? "inflow" : "outflow",
      isoCurrencyCode: input.isoCurrencyCode ?? "USD",
      postedDate: new Date(input.date),
      pending: input.pending,
      category,
      userCategory
    });
  }

  async removeTransaction(plaidTransactionId: string) {
    this.transactions.delete(plaidTransactionId);
  }

  async findOrCreateCategory(input: { plaidPrimary?: string | null; plaidDetailed?: string | null; fallbackName?: string | null }) {
    const name = input.plaidDetailed ?? input.fallbackName;
    if (!name) return null;
    const existing = [...this.categories.values()].find((category) => category.plaidDetailed === input.plaidDetailed || category.name === name);
    if (existing) return existing;
    const category = { id: `cat-${this.categories.size + 1}`, name, plaidPrimary: input.plaidPrimary ?? null, plaidDetailed: input.plaidDetailed ?? null, color: "#C6A15B" };
    this.categories.set(category.id, category);
    return category;
  }

  async getCategories() {
    return [...this.categories.values()];
  }

  async listTransactions(userId: string, limit: number) {
    return [...this.transactions.values()].filter((transaction) => transaction.userId === userId).slice(0, limit);
  }

  async recentTransactions(userId: string, limit: number) {
    return this.listTransactions(userId, limit);
  }

  async findTransactionForUser(userId: string, transactionId: string) {
    return [...this.transactions.values()].find((transaction) => transaction.userId === userId && transaction.id === transactionId) ?? null;
  }

  async setTransactionUserCategory(userId: string, transactionId: string, categoryId: string) {
    for (const transaction of this.transactions.values()) {
      if (transaction.userId === userId && transaction.id === transactionId) {
        transaction.userCategory = this.categories.get(categoryId) ?? null;
      }
    }
  }

  async upsertMerchantPreference(userId: string, merchantKey: string, categoryId: string) {
    this.prefs.set(`${userId}:${merchantKey}`, categoryId);
  }

  async getMerchantPreference(userId: string, merchantKey: string) {
    return this.prefs.get(`${userId}:${merchantKey}`) ?? null;
  }

  async applyMerchantPreference(userId: string, merchantKey: string, categoryId: string) {
    for (const transaction of this.transactions.values()) {
      if (transaction.userId === userId && transaction.merchantName?.toLowerCase() === merchantKey) {
        transaction.userCategory = this.categories.get(categoryId) ?? null;
      }
    }
  }

  async recordWebhookEvent(eventKey: string) {
    if (this.events.has(eventKey)) return false;
    this.events.add(eventKey);
    return true;
  }
}

async function authenticatedApp() {
  const users = new InMemoryUserRepository();
  const finance = new MemoryFinanceRepo();
  const plaid = new FakePlaid();
  const app = createApp(users, finance, plaid);
  const signup = await request(app).post("/auth/signup").send({ email: "sam@example.com", password: "correct-horse" });
  return { app, finance, plaid, token: signup.body.accessToken };
}

describe("Plaid finance flow", () => {
  it("exchanges a public token, stores encrypted accounts, and syncs transactions", async () => {
    const { app, finance, token } = await authenticatedApp();

    const response = await request(app)
      .post("/plaid/exchange-token")
      .set("Authorization", `Bearer ${token}`)
      .send({ publicToken: "public-sandbox", institutionName: "First Platypus Bank" })
      .expect(201);

    expect(response.body.accounts).toHaveLength(1);
    expect([...finance.accounts.values()][0].encryptedAccessToken).not.toBe("access-sandbox-secret");
    expect([...finance.transactions.values()][0].merchantName).toBe("Coffee Shop");
  });

  it("handles duplicate transaction webhooks idempotently", async () => {
    const { app, plaid, token } = await authenticatedApp();
    await request(app).post("/plaid/exchange-token").set("Authorization", `Bearer ${token}`).send({ publicToken: "public-sandbox" });
    plaid.syncCalls = 0;

    const payload = { webhook_type: "TRANSACTIONS", webhook_code: "SYNC_UPDATES_AVAILABLE", item_id: "item-1", new_transactions: 1 };
    await request(app).post("/plaid/webhook").send(payload).expect(200);
    const duplicate = await request(app).post("/plaid/webhook").send(payload).expect(200);

    expect(duplicate.body.duplicate).toBe(true);
    expect(plaid.syncCalls).toBe(1);
  });

  it("marks accounts as needing reauth on ITEM_LOGIN_REQUIRED", async () => {
    const { app, finance, token } = await authenticatedApp();
    await request(app).post("/plaid/exchange-token").set("Authorization", `Bearer ${token}`).send({ publicToken: "public-sandbox" });

    await request(app)
      .post("/plaid/webhook")
      .send({ webhook_type: "ITEM", webhook_code: "ITEM_LOGIN_REQUIRED", item_id: "item-1", error: { error_message: "login required" } })
      .expect(200);

    expect([...finance.accounts.values()][0].status).toBe("needs_reauth");
  });

  it("applies manual recategorization to future similar merchant transactions", async () => {
    const { app, finance, token } = await authenticatedApp();
    await request(app).post("/plaid/exchange-token").set("Authorization", `Bearer ${token}`).send({ publicToken: "public-sandbox" });
    const custom = { id: "00000000-0000-4000-8000-000000000001", name: "Fun Money", plaidPrimary: null, plaidDetailed: null, color: "#00C076" };
    finance.categories.set(custom.id, custom);
    const transaction = [...finance.transactions.values()][0];

    await request(app)
      .patch(`/finance/transactions/${transaction.id}/category`)
      .set("Authorization", `Bearer ${token}`)
      .send({ categoryId: custom.id })
      .expect(204);

    expect([...finance.transactions.values()][0].userCategory?.name).toBe("Fun Money");
    expect(await finance.getMerchantPreference(transaction.userId, "coffee shop")).toBe(custom.id);
  });
});
