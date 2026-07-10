import { z } from "zod";

export const moneyStringSchema = z.string().regex(/^-?\d+(\.\d{1,2})?$/);

export const budgetSchema = z.object({
  categoryId: z.string().uuid(),
  month: z.string().regex(/^\d{4}-\d{2}$/),
  amount: moneyStringSchema
});

export const savingsGoalSchema = z.object({
  name: z.string().min(1).max(120),
  targetAmount: moneyStringSchema,
  targetDate: z.string().date().optional(),
  roundUpsEnabled: z.boolean().default(false)
});

export const referralStatusSchema = z.enum(["invited", "joined", "completed"]);

export type BudgetInput = z.infer<typeof budgetSchema>;
export type SavingsGoalInput = z.infer<typeof savingsGoalSchema>;
