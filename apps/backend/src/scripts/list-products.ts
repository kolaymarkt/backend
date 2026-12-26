// apps/backend/src/scripts/list-products.ts
//
//   npx medusa exec ./src/scripts/list-products.ts
//
// A readable catalog overview — the fields you actually check, as a table.
// (`query.graph` with `fields: ["*"]` returns ~40 columns per product plus
// nested variants and prices; dumping that as JSON is unreadable.)
//
//   compact  one line per product — fits 50 SKUs on a screen. The full view
//            spends three-plus lines each (images, then a row per variant), so
//            the column headers scroll away long before the last product.
//   json     the full raw dump (71 columns) when you genuinely need every field
//   check    HEAD every image URL and report status (slow — hits the network)
//
// ⚠️ Args are BARE WORDS, not --flags. Medusa's CLI is yargs-based and parses
// anything starting with "--" itself (it has its own --json, for the JSON
// logger), so a --flag never reaches this script — it silently prints CLI help
// or, worse, is swallowed. Verified: `exec file.ts check` -> args ["check"];
// `exec file.ts -- --check` -> args [].
//
// Image URLs are shown as PATHS under a base printed once. They are not stored
// data — catalog/images.ts derives them from the SKU — so a wrong one means a
// missing file or a bad prefix, never a bad database row.

import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { ExecArgs } from "@medusajs/framework/types";

/** Pads to a fixed display width, truncating with an ellipsis when too long. */
function col(value: unknown, width: number): string {
  const s = String(value ?? "—");
  return (s.length > width ? s.slice(0, width - 1) + "…" : s).padEnd(width);
}

/**
 * Splits URLs into the shared origin and the per-product path, so the table can
 * print the origin once instead of ~70 identical characters on every row.
 * Returns null if the URLs don't share one origin — which would itself be a bug
 * worth seeing, since they're all built from the same constant.
 */
function commonBase(urls: string[]): string | null {
  const origins = new Set(
    urls.map((u) => {
      try {
        return new URL(u).origin;
      } catch {
        return u;
      }
    })
  );
  return origins.size === 1 ? [...origins][0] : null;
}

/** HEAD a URL; returns a short verdict for the --check column. */
async function probe(url: string): Promise<string> {
  try {
    const r = await fetch(url, { method: "HEAD" });
    const ct = r.headers.get("content-type") ?? "?";
    if (!r.ok) return `✗ ${r.status}`;
    if (ct !== "image/webp") return `⚠️  ${ct}`;
    return r.headers.get("cache-control") ? "✓" : "✓ (no-cache-hdr)";
  } catch (e: any) {
    return `✗ ${e.message}`;
  }
}

export default async function listProducts({ container, args }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const { data } = await query.graph({
    entity: "product",
    fields: [
      "title",
      "handle",
      "status",
      "external_id",
      "metadata",
      "thumbnail",
      "images.url",
      "categories.handle",
      "variants.sku",
      "variants.metadata",
      "variants.prices.amount",
      "variants.prices.currency_code",
    ],
  });

  if (args?.includes("json")) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  // Numeric-aware sort so 100 < 200 < 1000 rather than "100" < "1000" < "200".
  const rows = [...data].sort((a: any, b: any) => {
    const [x, y] = [a.external_id ?? "", b.external_id ?? ""];
    const [nx, ny] = [Number(x), Number(y)];
    return Number.isFinite(nx) && Number.isFinite(ny) ? nx - ny : x.localeCompare(y);
  });

  // Compact: drops the image line but keeps a row per variant, since SKU, unit
  // and price all live on the variant and collapsing them loses the thing you
  // came to check. Categories print as department › leaf — a bare leaf handle
  // hides the half of the tree that silently drifts.
  if (args?.includes("compact")) {
    const { data: cats } = await query.graph({
      entity: "product_category",
      fields: ["id", "handle", "parent_category_id"],
    });
    const catById = new Map((cats as any[]).map((c) => [c.id, c]));
    // Keyed by handle, not id: the product query selects `categories.handle`
    // only, so the category objects hanging off a product carry no parent to
    // follow — the full row has to be looked back up here.
    const catByHandle = new Map((cats as any[]).map((c) => [c.handle, c]));
    const path = (c: any) => {
      if (!c?.handle) return "—";
      const full: any = catByHandle.get(c.handle);
      const parent = full?.parent_category_id ? catById.get(full.parent_category_id) : null;
      return parent ? `${(parent as any).handle} › ${c.handle}` : c.handle;
    };

    console.log(
      `\n${col("KEY", 7)}${col("NAME (de)", 24)}${col("NAME (tr)", 24)}` +
        `${col("DEPARTMENT › CATEGORY", 36)}`
    );
    console.log("─".repeat(91));
    for (const p of rows as any[]) {
      console.log(
        col(p.external_id, 7) +
          col(p.title, 24) +
          col(p.metadata?.name_tr, 24) +
          col(path(p.categories?.[0]), 36)
      );
      for (const v of (p.variants ?? []) as any[]) {
        const price = v.prices?.[0];
        console.log(
          `    └─ ${col(v.sku, 14)}${col(v.metadata?.unit, 8)}` +
            (price ? `€${price.amount}` : "⚠️  NO PRICE")
        );
      }
    }
    const variantCount = rows.reduce(
      (n: number, p: any) => n + (p.variants?.length ?? 0),
      0
    );
    console.log(`\n${rows.length} products, ${variantCount} variants`);
    return;
  }

  const check = !!args?.includes("check");

  // Print the origin once rather than ~70 identical chars per row.
  const base = commonBase(
    rows.flatMap((p: any) =>
      [p.thumbnail, ...(p.images ?? []).map((i: any) => i.url)].filter(Boolean)
    )
  );
  if (base) console.log(`\nimage base: ${base}`);

  // One row per PRODUCT, then one indented row per VARIANT — because price and
  // SKU live on the variant, and a product-level row would have to pick one
  // arbitrarily.
  console.log(
    `\n${col("KEY", 7)}${col("NAME (de)", 21)}${col("NAME (tr)", 25)}` +
      `${col("CATEGORY", 17)}${col("STATUS", 10)}`
  );
  console.log("─".repeat(80));

  // Probe every URL up front and in parallel — one round trip's wall-clock
  // instead of 32 sequential ones inside the render loop.
  const checks = new Map<string, string>();
  if (check) {
    const all = rows.flatMap((p: any) =>
      [p.thumbnail, ...(p.images ?? []).map((i: any) => i.url)].filter(Boolean)
    );
    console.log(`\nprobing ${all.length} image URLs...`);
    await Promise.all(all.map(async (u: string) => checks.set(u, await probe(u))));
  }

  for (const p of rows as any[]) {
    console.log(
      col(p.external_id, 7) +
        col(p.title, 21) +
        col(p.metadata?.name_tr, 25) +
        col(p.categories?.[0]?.handle, 17) +
        col(p.status, 10)
    );

    // Images are PRODUCT-level: every size shares one photo, which is why the
    // image key is the product key and not a variant SKU.
    const thumb = p.thumbnail;
    const detail = p.images?.[0]?.url;
    const short = (u?: string) =>
      !u ? "⚠️  MISSING" : base ? u.slice(base.length + 1) : u;
    console.log(
      `    🖼  ${col(short(thumb), 22)}${check ? col(checks.get(thumb) ?? "", 18) : ""}` +
        `${col(short(detail), 24)}${check ? checks.get(detail) ?? "" : ""}`
    );

    for (const v of (p.variants ?? []) as any[]) {
      const price = v.prices?.[0];
      console.log(
        `    └─ ${col(v.sku, 14)}${col(v.metadata?.unit, 8)}` +
          col(price ? `€${price.amount}` : "⚠️  NO PRICE", 10)
      );
    }
  }

  // Anything that would break the storefront is worth surfacing, not hunting for.
  const noCategory = rows.filter((p: any) => !p.categories?.length);
  const noPrice = rows.filter((p: any) => p.variants?.some((v: any) => !v.prices?.length));
  const noSku = rows.filter((p: any) => p.variants?.some((v: any) => !v.sku));
  const noVariants = rows.filter((p: any) => !p.variants?.length);
  const noImage = rows.filter((p: any) => !p.thumbnail || !p.images?.length);
  const draft = rows.filter((p: any) => p.status !== "published");

  const variantCount = rows.reduce((n: number, p: any) => n + (p.variants?.length ?? 0), 0);
  console.log(`\n${rows.length} products, ${variantCount} variants`);
  for (const [label, list] of [
    ["missing category", noCategory],
    ["missing price", noPrice],
    ["missing SKU", noSku],
    ["no variants", noVariants],
    ["missing image URL", noImage],
    ["not published", draft],
  ] as [string, any[]][]) {
    if (list.length) {
      console.log(
        `  ⚠️  ${label}: ${list.length} — ${list
          .map((p: any) => p.external_id ?? p.handle)
          .join(", ")}`
      );
    }
  }
  console.log("\n  (`check` to probe image URLs · `json` for the full raw dump)");
}
