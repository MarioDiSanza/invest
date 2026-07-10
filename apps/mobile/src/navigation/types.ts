export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Transactions: undefined;
  Budgets: undefined;
  Savings: undefined;
  Referrals: undefined;
  Profile: undefined;
};

export type MainStackParamList = {
  MainTabs: undefined;
  ConnectBank: { bankAccountId?: string } | undefined;
  TransactionDetail: { transactionId: string };
};
