import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { PrismaFinanceRepository } from "./repositories/financeRepository.js";
import { FinanceSyncService } from "./services/financeSyncService.js";
import { PlaidClient } from "./services/plaidClient.js";
import { startTransactionSyncJob } from "./jobs/transactionSyncJob.js";

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});

if (env.NODE_ENV !== "test") {
  const financeRepo = new PrismaFinanceRepository();
  startTransactionSyncJob(financeRepo, new FinanceSyncService(financeRepo, new PlaidClient()));
}
