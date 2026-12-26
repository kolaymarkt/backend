import { listProducts } from "@/lib/medusa-admin"

// Live auth + admin call on every request — never statically prerendered.
export const dynamic = "force-dynamic"

export default async function DispatchHome() {
  let output: string

  try {
    const { products, count } = await listProducts(5)
    const lines = products.map((p) => `- ${p.title} (${p.id})`).join("\n")
    output =
      `Connected to Medusa Admin API.\n` +
      `Total products: ${count}\n\n` +
      (lines || "(no products yet — create one in the Medusa Admin at /app)")
  } catch (err) {
    output = `Medusa Admin connectivity FAILED:\n${(err as Error).message}`
  }

  return (
    <main style={{ fontFamily: "monospace", padding: 24, whiteSpace: "pre-wrap" }}>
      <h1>Next.js app to be developed for Warehouse</h1>
      <pre>{output}</pre>
    </main>
  )
}
