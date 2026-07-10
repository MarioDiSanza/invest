import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import type { UserRepository } from "./repositories/userRepository.js";
import { PrismaUserRepository } from "./repositories/userRepository.js";
import { createAuthRouter } from "./routes/auth.js";
import { createPlaidRouter } from "./routes/plaid.js";
import { createReferralRouter } from "./routes/referrals.js";
import { createFinanceRouter } from "./routes/finance.js";
import { sendError } from "./utils/http.js";
import { PrismaFinanceRepository, type FinanceRepository } from "./repositories/financeRepository.js";
import { FinanceSyncService } from "./services/financeSyncService.js";
import { PlaidClient, type PlaidClientPort } from "./services/plaidClient.js";

export function createApp(
  users: UserRepository = new PrismaUserRepository(),
  financeRepo: FinanceRepository = new PrismaFinanceRepository(),
  plaidClient: PlaidClientPort = new PlaidClient()
) {
  const app = express();
  const finance = new FinanceSyncService(financeRepo, plaidClient);

  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/auth", createAuthRouter(users));
  app.use("/plaid", createPlaidRouter(users, finance));
  app.use("/finance", createFinanceRouter(users, financeRepo, finance));
  app.use("/referrals", createReferralRouter(users));

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    sendError(res, error);
  });

  return app;
}
