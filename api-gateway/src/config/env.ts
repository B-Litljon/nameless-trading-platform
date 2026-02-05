import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('3000'),
  HOST: z.string().default('0.0.0.0'),
  
  MONGO_URI: z.string().default('mongodb://localhost:27017/nexus'),
  
  JWT_SECRET: z.string().min(32).default('nexus-dev-secret-key-change-in-production-min-32-chars'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  
  ANALYSIS_ENGINE_URL: z.string().default('http://localhost:8000'),
  
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  
  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('60000'),
  RATE_LIMIT_MAX_REQUESTS: z.string().transform(Number).default('100'),
});

const parseResult = envSchema.safeParse(process.env);

if (!parseResult.success) {
  console.error('Invalid environment variables:');
  console.error(parseResult.error.format());
  process.exit(1);
}

export const env = parseResult.data;

export type Env = z.infer<typeof envSchema>;
