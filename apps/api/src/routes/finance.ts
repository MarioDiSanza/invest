import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import type { UserRepository } from "../repositories/userRepository.js";
import type { FinanceRepository } from "../repositories/financeRepository.js";
import type { FinanceSyncService } from "../services/financeSyncService.js";
import { serializeAccount, serializeTransaction } from "../services/financeSyncService.js";
import { sendError } from "../utils/http.js";

export function createFinanceRouter(users: UserRepository, repo: FinanceRepository, finance: FinanceSyncService) {
  const router = Router();

  router.get("/accounts", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    const accounts = await repo.getAccountsForUser(req.user!.id);
    res.json({ accounts: accounts.map(serializeAccount) });
  });

  router.get("/categories", requireAuth(users), async (_req, res) => {
    const categories = await repo.getCategories();
    res.json({ categories });
  });

  router.get("/transactions", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    const input = z
      .object({
        limit: z.coerce.number().int().min(1).max(100).default(30),
        cursor: z.string().optional()
      })
      .parse(req.query);
    const transactions = await finance.listTransactions(req.user!.id, input.limit, input.cursor);
    res.json({
      transactions: transactions.map(serializeTransaction),
      nextCursor: transactions.at(-1)?.postedDate.toISOString() ?? null
    });
  });

  router.patch("/transactions/:id/category", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    try {
      const input = z.object({ categoryId: z.string().uuid() }).parse(req.body);
      await finance.recategorize(req.user!.id, String(req.params.id), input.categoryId);
      res.status(204).send();
    } catch (error) {
      sendError(res, error);
    }
  });

  router.get("/dashboard", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    const result = await finance.dashboard(req.user!.id);
    res.json({
      netWorth: result.netWorth,
      safeToSpend: result.safeToSpend,
      needsAttention: result.needsAttention,
      accounts: result.accounts.map(serializeAccount),
      recentTransactions: result.recentTransactions.map(serializeTransaction)
    });
  });

  return router;
}
