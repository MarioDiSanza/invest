import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const expiresIn = "7d";

export type AuthClaims = {
  sub: string;
  email: string;
};

export function signAccessToken(claims: AuthClaims) {
  return jwt.sign(claims, env.JWT_SECRET, { expiresIn });
}

export function verifyAccessToken(token: string): AuthClaims {
  return jwt.verify(token, env.JWT_SECRET) as AuthClaims;
}
