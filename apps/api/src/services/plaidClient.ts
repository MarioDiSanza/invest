import {
  Configuration,
  PlaidApi,
  PlaidEnvironments,
  Products,
  CountryCode,
  type AccountBase,
  type Transaction
} from "plaid";
import { env } from "../config/env.js";

export type PlaidAccount = {
  accountId: string;
  name: string;
  mask: string | null;
  type: string;
  subtype: string | null;
  currentBalance: number;
  availableBalance: number | null;
  isoCurrencyCode: string | null;
};

export type PlaidTransaction = {
  transactionId: string;
  accountId: string;
  merchantName: string | null;
  name: string;
  originalDescription: string | null;
  amount: number;
  date: string;
  authorizedDate: string | null;
  pending: boolean;
  isoCurrencyCode: string | null;
  plaidCategory: string | null;
  plaidCategoryPrimary: string | null;
  plaidCategoryDetailed: string | null;
};

export type PlaidSyncResponse = {
  accounts: PlaidAccount[];
  added: PlaidTransaction[];
  modified: PlaidTransaction[];
  removed: string[];
  nextCursor: string;
  hasMore: boolean;
};

export type PlaidClientPort = {
  createLinkToken(input: { userId: string; email: string; accessToken?: string }): Promise<{ linkToken: string; expiration: string }>;
  exchangePublicToken(publicToken: string): Promise<{ accessToken: string; itemId: string }>;
  getAccounts(accessToken: string): Promise<PlaidAccount[]>;
  syncTransactions(accessToken: string, cursor?: string | null): Promise<PlaidSyncResponse>;
};

function plaidApi() {
  return new PlaidApi(
    new Configuration({
      basePath: PlaidEnvironments[env.PLAID_ENV],
      baseOptions: {
        headers: {
          "PLAID-CLIENT-ID": env.PLAID_CLIENT_ID ?? "",
          "PLAID-SECRET": env.PLAID_SECRET ?? ""
        }
      }
    })
  );
}

function assertPlaidConfigured() {
  if (!env.PLAID_CLIENT_ID || !env.PLAID_SECRET) {
    throw new Error("Plaid sandbox credentials are not configured");
  }
}

function mapAccount(account: AccountBase): PlaidAccount {
  return {
    accountId: account.account_id,
    name: account.name,
    mask: account.mask,
    type: String(account.type),
    subtype: account.subtype ? String(account.subtype) : null,
    currentBalance: Number(account.balances.current ?? 0),
    availableBalance: account.balances.available == null ? null : Number(account.balances.available),
    isoCurrencyCode: account.balances.iso_currency_code ?? "USD"
  };
}

function mapTransaction(transaction: Transaction): PlaidTransaction {
  const pfc = transaction.personal_finance_category;
  return {
    transactionId: transaction.transaction_id,
    accountId: transaction.account_id,
    merchantName: transaction.merchant_name ?? null,
    name: transaction.name,
    originalDescription: transaction.original_description ?? transaction.name,
    amount: Number(transaction.amount),
    date: transaction.date,
    authorizedDate: transaction.authorized_date ?? null,
    pending: transaction.pending,
    isoCurrencyCode: transaction.iso_currency_code ?? "USD",
    plaidCategory: transaction.category?.join(" > ") ?? null,
    plaidCategoryPrimary: pfc?.primary ?? null,
    plaidCategoryDetailed: pfc?.detailed ?? null
  };
}

export class PlaidClient implements PlaidClientPort {
  async createLinkToken(input: { userId: string; email: string; accessToken?: string }) {
    assertPlaidConfigured();
    const response = await plaidApi().linkTokenCreate({
      client_name: "Invest",
      language: "en",
      country_codes: [CountryCode.Us],
      products: input.accessToken ? undefined : [Products.Transactions],
      access_token: input.accessToken,
      webhook: env.PLAID_WEBHOOK_URL,
      user: {
        client_user_id: input.userId,
        email_address: input.email
      }
    });

    return {
      linkToken: response.data.link_token,
      expiration: response.data.expiration
    };
  }

  async exchangePublicToken(publicToken: string) {
    assertPlaidConfigured();
    const response = await plaidApi().itemPublicTokenExchange({ public_token: publicToken });
    return {
      accessToken: response.data.access_token,
      itemId: response.data.item_id
    };
  }

  async getAccounts(accessToken: string) {
    assertPlaidConfigured();
    const response = await plaidApi().accountsBalanceGet({ access_token: accessToken });
    return response.data.accounts.map(mapAccount);
  }

  async syncTransactions(accessToken: string, cursor?: string | null) {
    assertPlaidConfigured();
    const response = await plaidApi().transactionsSync({
      access_token: accessToken,
      cursor: cursor ?? undefined,
      count: 500,
      options: {
        include_original_description: true,
        include_personal_finance_category: true
      }
    });

    return {
      accounts: response.data.accounts.map(mapAccount),
      added: response.data.added.map(mapTransaction),
      modified: response.data.modified.map(mapTransaction),
      removed: response.data.removed.map((transaction) => transaction.transaction_id),
      nextCursor: response.data.next_cursor,
      hasMore: response.data.has_more
    };
  }
}

export function normalizePlaidError(error: unknown) {
  const data = typeof error === "object" && error && "response" in error ? (error as any).response?.data : undefined;
  const code = data?.error_code ?? (error as any)?.error_code;
  const type = data?.error_type ?? (error as any)?.error_type;

  if (code === "ITEM_LOGIN_REQUIRED") {
    return { status: "needs_reauth" as const, code, type, message: "Bank login needs to be refreshed." };
  }
  if (code === "PRODUCT_NOT_READY" || type === "RATE_LIMIT_EXCEEDED") {
    return { status: "error" as const, code, type, message: "Plaid data is temporarily unavailable. Try again later." };
  }
  if (type === "INSTITUTION_ERROR" || code === "INSTITUTION_DOWN") {
    return { status: "error" as const, code, type, message: "The institution is currently unavailable." };
  }
  return { status: "error" as const, code, type, message: "Plaid sync failed." };
}
