import type { FinanceRepository } from "../repositories/financeRepository.js";
import type { FinanceSyncService } from "../services/financeSyncService.js";

export function startTransactionSyncJob(financeRepo: FinanceRepository, finance: FinanceSyncService) {
  const intervalMs = 30 * 60 * 1000;

  const run = async () => {
    const accounts = await financeRepo.getAccountsForUser("__all__");
    const itemIds = [...new Set(accounts.map((account) => account.plaidItemId))];
    await Promise.allSettled(itemIds.map((itemId) => finance.syncItem(itemId)));
  };

  const timer = setInterval(() => {
    run().catch((error) => console.error("Scheduled Plaid transaction sync failed", error));
  }, intervalMs);

  return () => clearInterval(timer);
}
