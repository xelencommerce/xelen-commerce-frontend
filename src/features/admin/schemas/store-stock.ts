import { z } from 'zod';
const quantity = z
  .string()
  .trim()
  .regex(/^\d+$/, 'Enter a nonnegative whole number.')
  .refine(
    (value) => Number.isSafeInteger(Number(value)) && Number(value) <= 10000000,
    'Stock must be between 0 and 10,000,000.',
  );
export const stockAdjustmentSchema = z
  .object({
    current: quantity,
    reserved: quantity,
    reason: z
      .string()
      .trim()
      .min(1, 'Enter a reason for adjustment.')
      .max(2000, 'Use at most 2,000 characters.'),
  })
  .superRefine((value, ctx) => {
    if (Number(value.reserved) > Number(value.current))
      ctx.addIssue({
        code: 'custom',
        path: ['reserved'],
        message: 'Reserved stock cannot exceed current stock.',
      });
  });
export type StockAdjustmentFields = z.infer<typeof stockAdjustmentSchema>;
