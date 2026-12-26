// apps/dispatch/lib/medusa-admin.ts
// Server-only helper for talking to the Medusa Admin API.
// `server-only` makes the BUILD FAIL if this module is ever pulled into a
// client component — the guardrail that keeps admin credentials off the browser.
import "server-only"

const BASE = process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000"

/**
 * Authenticate a staff user against the Medusa Admin API and return a JWT.
 * Route pattern: /auth/{actor_type}/{provider} -> "user" + "emailpass" for admins.
 */
async function getAdminToken(): Promise<string> {
  const email = process.env.MEDUSA_ADMIN_EMAIL
  const password = process.env.MEDUSA_ADMIN_PASSWORD
  if (!email || !password) {
    throw new Error(
      "MEDUSA_ADMIN_EMAIL / MEDUSA_ADMIN_PASSWORD not set in apps/dispatch/.env.local",
    )
  }

  const res = await fetch(`${BASE}/auth/user/emailpass`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store", // never cache an auth request
  })

  if (!res.ok) {
    throw new Error(`Auth failed: ${res.status} ${await res.text()}`)
  }

  const { token } = (await res.json()) as { token?: string }
  if (!token) throw new Error("Auth response missing 'token'")
  return token
}

/** Call a protected admin route with the bearer token. Admin routes need no publishable key. */
export async function listProducts(limit = 5) {
  const token = await getAdminToken()

  const res = await fetch(`${BASE}/admin/products?limit=${limit}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  })

  if (!res.ok) {
    throw new Error(`GET /admin/products failed: ${res.status} ${await res.text()}`)
  }

  return (await res.json()) as {
    products: Array<{ id: string; title: string }>
    count: number
  }
}
