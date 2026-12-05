import { z } from 'zod';

/**
 * Every environment variable the API needs, validated at startup.
 * If one is missing or wrong, the API refuses to start and says which one.
 */
const secret = z.string().min(32, 'must be at least 32 characters');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.string().min(1, 'is required'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://localhost:5174')
    .transform((v) =>
      v
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
    ),
  /** Storefront URL, used in emailed links such as password reset. */
  STOREFRONT_URL: z.url().default('http://localhost:5173'),
  ADMIN_URL: z.url().default('http://localhost:5174'),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).max(60).default(15),
  CUSTOMER_SESSION_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  ADMIN_SESSION_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  /** Public address of this API, used for image links when the API runs on its own domain. */
  PUBLIC_API_URL: z
    .url()
    .optional()
    .or(z.literal('').transform(() => undefined)),
  /** Where uploaded images are stored when Cloudinary is not configured. */
  UPLOAD_DIR: z.string().default('uploads'),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  JWT_ACCESS_SECRET: secret,
  JWT_REFRESH_SECRET: secret,
  ADMIN_JWT_ACCESS_SECRET: secret,
  ADMIN_JWT_REFRESH_SECRET: secret,
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    console.error(`\nInvalid environment variables. Check apps/api/.env\n${problems}\n`);
    process.exit(1);
  }
  const env = parsed.data;
  const secrets = [
    env.JWT_ACCESS_SECRET,
    env.JWT_REFRESH_SECRET,
    env.ADMIN_JWT_ACCESS_SECRET,
    env.ADMIN_JWT_REFRESH_SECRET,
  ];
  if (new Set(secrets).size !== secrets.length) {
    console.error('\nAll four JWT secrets must be different from each other.\n');
    process.exit(1);
  }
  return env;
}

export const env = loadEnv();
export const isProd = env.NODE_ENV === 'production';
