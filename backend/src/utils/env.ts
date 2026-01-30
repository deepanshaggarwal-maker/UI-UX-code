import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const EnvSchema = z.object({
  PORT: z.string().default('8000'),
  STATIC_PORT: z.string().default('3002'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CORS_ALLOWED_ORIGINS: z.string().optional(),
  
  // LLM Configuration
  OPENAI_API_KEY: z.string().optional(),
  GOOGLE_API_KEY: z.string().optional(),
  FOUNDRY_API_KEY: z.string().optional(),
  FOUNDRY_BASE_URL: z.string().optional(),
  LLM_PROVIDER: z.enum(['openai', 'gemini', 'foundry']).default('foundry'),
  LLM_MODEL: z.string().default('gpt-4o'),
  
  // Component Generation
  ENABLE_COMPONENT_CACHE: z.string().default('true').transform(val => val !== 'false'),
  
  // Database
  DATABASE_PATH: z.string().default('./database/genui.db'),
  
  // Data Provider Configuration
  DATA_SOURCE: z.enum(['mock', 'data-fabric']).default('mock'),
  DATA_FABRIC_URL: z.string().optional(),
  DATA_FABRIC_API_KEY: z.string().optional(),
  DATA_FABRIC_TENANT_ID: z.string().optional(),
})

export type Env = z.infer<typeof EnvSchema>

function validateEnv(): Env {
  const parsed = EnvSchema.safeParse(process.env)
  
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', parsed.error.format())
    process.exit(1)
  }
  
  return parsed.data
}

export const env = validateEnv()
