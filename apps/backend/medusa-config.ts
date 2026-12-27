// apps/backend/medusa-config.ts
import { loadEnv, defineConfig } from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

// Opt-in to Redis-backed infra modules locally. When false, Medusa uses its
// in-memory defaults for the event bus, cache, and workflow engine.
const useRedisModules = process.env.USE_REDIS_MODULES === "true"
const REDIS_URL = process.env.REDIS_URL

const redisModules = useRedisModules
  ? [
      // Redis Event Bus Module — replaces the default in-memory event bus.
      {
        resolve: "@medusajs/medusa/event-bus-redis",
        options: {
          redisUrl: REDIS_URL,
        },
      },
      // Redis Cache Module — replaces the default in-memory cache.
      {
        resolve: "@medusajs/medusa/cache-redis",
        options: {
          redisUrl: REDIS_URL,
        },
      },
      // Redis Workflow Engine Module — persists workflow state across restarts.
      {
        resolve: "@medusajs/medusa/workflow-engine-redis",
        options: {
          redis: {
            redisUrl: REDIS_URL,
          },
        },
      },
    ]
  : []

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,

    // Keeps the logins of the admin dashboard. Without an address Medusa only keeps them in memory.
    redisUrl: REDIS_URL,

    // shared (default) = server + worker in one process — ideal for local dev.
    workerMode:
      (process.env.MEDUSA_WORKER_MODE as "shared" | "server" | "worker") ||
      "shared",

    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      // No default values here: without a secret, Medusa must refuse to start in production.
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },

  modules: [
    // --- Redis infra modules (only when USE_REDIS_MODULES=true) ---
    ...redisModules,

    // --- Custom modules (INTEGRATION ONLY — empty placeholders, no logic) ---
    // Registered as local resolve paths so the app boots with them wired.
    // Domain logic is designed in ARCHITECTURE.md and implemented in Phase 1.
    {
      resolve: "./src/modules/dispatch",
    },
  ],
})
