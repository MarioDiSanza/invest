import { Router } from "express";
import bcrypt from "bcryptjs";
import {
  loginSchema,
  mfaRequestSchema,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
  signupSchema
} from "@invest/shared";
import type { UserRepository } from "../repositories/userRepository.js";
import { StubMfaService } from "../services/mfaService.js";
import { generateUniqueReferralCode } from "../services/referralCode.js";
import { signAccessToken } from "../services/tokenService.js";
import { HttpError, sendError } from "../utils/http.js";
import { toPublicUser } from "../utils/publicUser.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";

export function createAuthRouter(users: UserRepository) {
  const router = Router();
  const mfa = new StubMfaService();

  router.post("/signup", async (req, res) => {
    try {
      const input = signupSchema.parse(req.body);
      const email = input.email.toLowerCase();
      const existing = await users.findByEmail(email);
      if (existing) throw new HttpError(409, "EmailAlreadyRegistered");

      const passwordHash = await bcrypt.hash(input.password, 12);
      const referralCode = await generateUniqueReferralCode(users);
      const user = await users.create({
        email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        referralCode
      });
      const accessToken = signAccessToken({ sub: user.id, email: user.email });

      res.status(201).json({ user: toPublicUser(user), accessToken });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.post("/login", async (req, res) => {
    try {
      const input = loginSchema.parse(req.body);
      const user = await users.findByEmail(input.email);
      if (!user) throw new HttpError(401, "InvalidCredentials");

      const validPassword = await bcrypt.compare(input.password, user.passwordHash);
      if (!validPassword) throw new HttpError(401, "InvalidCredentials");

      if (user.mfaEnabled) {
        const validOtp = await mfa.verifyOtp(user.id, input.mfaCode);
        if (!validOtp) throw new HttpError(401, "InvalidMfaCode");
      }

      const accessToken = signAccessToken({ sub: user.id, email: user.email });
      res.json({ user: toPublicUser(user), accessToken });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.get("/me", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    res.json({ user: toPublicUser(req.user!) });
  });

  router.post("/password-reset/request", async (req, res) => {
    try {
      passwordResetRequestSchema.parse(req.body);
      res.status(202).json({
        status: "accepted",
        provider: "stub"
      });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.post("/password-reset/confirm", async (req, res) => {
    try {
      passwordResetConfirmSchema.parse(req.body);
      res.status(501).json({
        error: "PasswordResetPersistenceNotImplemented",
        provider: "stub"
      });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.post("/mfa/request", requireAuth(users), async (req: AuthenticatedRequest, res) => {
    try {
      const input = mfaRequestSchema.parse(req.body);
      const result = await mfa.sendOtp(req.user!.id, input.channel);
      res.status(202).json(result);
    } catch (error) {
      sendError(res, error);
    }
  });

  return router;
}
