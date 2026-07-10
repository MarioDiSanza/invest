import { Router } from "express";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import type { UserRepository } from "../repositories/userRepository.js";

export function createReferralRouter(users: UserRepository) {
  const router = Router();

  router.get("/me", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    res.json({
      referralCode: user.referralCode,
      referralLink: `https://app.example.com/r/${user.referralCode}`,
      statusCounts: {
        invited: 0,
        joined: 0,
        completed: 0
      },
      rewardCredits: "0.00"
    });
  });

  return router;
}
