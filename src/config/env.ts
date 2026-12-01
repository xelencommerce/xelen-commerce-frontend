import { z } from 'zod';
const envSchema = z.object({
  VITE_API_BASE_URL: z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() || undefined : value),
    z
      .string()
      .refine(
        (value) =>
          value === '/api/v1' ||
          (/^https?:\/\//i.test(value) && URL.canParse(value)),
        'Use /api/v1 or an absolute HTTP(S) URL.',
      )
      .optional(),
  ),
});
export function parseEnv(input: { VITE_API_BASE_URL?: string | undefined }) {
  const result = envSchema.safeParse(input);
  if (!result.success)
    throw new Error(
      'Invalid VITE_API_BASE_URL: use /api/v1 or an absolute HTTP(S) URL.',
    );
  return { apiBaseUrl: result.data.VITE_API_BASE_URL };
}
export const env = parseEnv({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
});
