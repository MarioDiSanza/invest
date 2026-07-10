import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/http.js";
import type { UserRepository, UserRecord } from "../repositories/userRepository.js";
import { verifyAccessToken } from "../services/tokenService.js";

export type AuthenticatedRequest = Request & {
  user?: UserRecord;
};

export function requireAuth(users: UserRepository) {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization;
      const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;

      if (!token) {
        throw new HttpError(401, "MissingAuthorizationToken");
      }

      const claims = verifyAccessToken(token);
      const user = await users.findById(claims.sub);
      if (!user) {
        throw new HttpError(401, "InvalidAuthorizationToken");
      }

      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}
