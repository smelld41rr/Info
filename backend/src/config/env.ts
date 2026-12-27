import { existsSync } from 'node:fs';
import { z } from 'zod';

const list = z
  .string()
  .default('')
  .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive(),
  ALLOWED_ORIGINS: list,
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  SESSION_TTL_MINUTES: z.coerce.number().positive().default(60),
  AUTH_MODE: z.enum(['open', 'login']).default('open'),
  AUDIT_HMAC_KEY: z.string().min(32, 'must be at least 32 characters (run `npm run setup`)'),
  PROVIDER: z.string().default('mock'),
  DIMPIIIX_API_KEY: z.string().trim().optional(),
  PROVIDER_TIMEOUT_MS: z.coerce.number().int().positive().default(4000),
  DEMO_PASSWORD: z.string().optional().transform((v) => v || undefined),
  USERS_JSON: z.string().optional().transform((v) => v || undefined),
  APPROVED_EXTRA_FIELDS: list,
  LOOKUPS_PER_MINUTE: z.coerce.number().int().positive().default(20),
  DISTINCT_NUMBERS_PER_DAY: z.coerce.number().int().positive().default(100),
});

export type Config = z.infer<typeof schema>;

export function parseConfig(env: Record<string, string | undefined>): Config {
  const result = schema.safeParse(env);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return result.data;
}

export function loadConfig(): Config {
  if (existsSync('.env')) process.loadEnvFile('.env');
  return parseConfig(process.env);
}
