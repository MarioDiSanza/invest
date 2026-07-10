export type BankAccount = {
  id: string;
  name: string;
  mask: string | null;
  institutionName: string | null;
  currentBalance: string;
  availableBalance: string | null;
  isoCurrencyCode: string;
  status: "healthy" | "needs_reauth" | "disconnected" | "error";
  statusReason: string | null;
};

export type Category = {
  id: string;
  name: string;
  color: string;
};

export type Transaction = {
  id: string;
  merchantName: string | null;
  description: string;
  amount: string;
  direction: "inflow" | "outflow";
  isoCurrencyCode: string;
  postedDate: string;
  pending: boolean;
  plaidCategory: string | null;
  category: Category | null;
};

export type Dashboard = {
  netWorth: string;
  safeToSpend: string;
  needsAttention: boolean;
  accounts: BankAccount[];
  recentTransactions: Transaction[];
};
