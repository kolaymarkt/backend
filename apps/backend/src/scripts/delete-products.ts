import { deleteProductsWorkflow } from "@medusajs/medusa/core-flows"
import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"

export default async function ({ container }: ExecArgs) {
  const productModule = container.resolve(Modules.PRODUCT)
  const products = await productModule.listProducts({}, { select: ["id", "title"] })
  const ids = products.map((p) => p.id)
  if (!ids.length) return console.log("no products")
await deleteProductsWorkflow(container).run({ input: { ids } })
  console.log(`deleted ${ids.length} products`)
}