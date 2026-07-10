import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16).default("dev-only-change-this-secret"),
  PLAID_CLIENT_ID: z.string().optional(),
  PLAID_SECRET: z.string().optional(),
  PLAID_ENV: z.enum(["sandbox", "development", "production"]).default("sandbox"),
  PLAID_WEBHOOK_URL: z.string().url().optional(),
  ENCRYPTION_KEY: z.string().optional(),
  MFA_PROVIDER: z.string().default("stub"),
  EMAIL_PROVIDER: z.string().default("stub"),
  SMS_PROVIDER: z.string().default("stub"),
  PUSH_PROVIDER: z.string().default("stub")
});

export const env = envSchema.parse(process.env);
