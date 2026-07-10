import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import type { UserRepository } from "../repositories/userRepository.js";
import { sendError } from "../utils/http.js";
import type { FinanceSyncService } from "../services/financeSyncService.js";
import { serializeAccount } from "../services/financeSyncService.js";

export function createPlaidRouter(users: UserRepository, finance: FinanceSyncService) {
  const router = Router();

  router.post("/link-token", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    try {
      const input = z.object({ bankAccountId: z.string().optional() }).parse(req.body ?? {});
      const token = await finance.createLinkToken({ id: req.user!.id, email: req.user!.email }, input.bankAccountId);
      res.json(token);
    } catch (error) {
      sendError(res, error);
    }
  });

  router.post("/exchange-token", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    try {
      const input = z
        .object({
          publicToken: z.string().min(1),
          institutionName: z.string().optional().nullable()
        })
        .parse(req.body);
      const result = await finance.exchangeAndSync(req.user!.id, input.publicToken, input.institutionName);
      res.status(201).json({
        itemId: result.itemId,
        accounts: result.accounts.map(serializeAccount),
        sync: result.sync
      });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.post("/sync", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    try {
      const result = await finance.syncAllForUser(req.user!.id);
      res.json({ result });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.post("/webhook", async (req, res) => {
    try {
      const result = await finance.processWebhook(req.body);
      res.json(result);
    } catch (error) {
      sendError(res, error);
    }
  });

  return router;
}
