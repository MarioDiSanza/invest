export type AccountStatus = "healthy" | "needs_reauth" | "disconnected" | "error";

export type StoredBankAccount = {
  id: string;
  userId: string;
  plaidItemId: string;
  plaidAccountId: string;
  encryptedAccessToken: string;
  syncCursor: string | null;
  institutionName: string | null;
  name: string;
  mask: string | null;
  type: string;
  subtype: string | null;
  currentBalance: string;
  availableBalance: string | null;
  isoCurrencyCode: string;
  status: AccountStatus;
  statusReason: string | null;
  lastSyncedAt: Date | null;
};

export type StoredCategory = {
  id: string;
  name: string;
  plaidPrimary: string | null;
  plaidDetailed: string | null;
  color: string;
};

export type StoredTransaction = {
  id: string;
  userId: string;
  bankAccountId: string;
  plaidTransactionId: string;
  merchantName: string | null;
  originalDescription: string;
  plaidCategory: string | null;
  plaidCategoryPrimary: string | null;
  plaidCategoryDetailed: string | null;
  amount: string;
  direction: "inflow" | "outflow";
  isoCurrencyCode: string;
  postedDate: Date;
  pending: boolean;
  category: StoredCategory | null;
  userCategory: StoredCategory | null;
};
