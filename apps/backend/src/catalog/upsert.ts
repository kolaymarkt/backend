// apps/backend/src/catalog/upsert.ts
//
// THE SINK. Takes CatalogRecord[] from any source and reconciles Medusa to it.
// This file must not know or care where the records came from (today: the
// Reybex sync service). That ignorance is the whole point of the seam.
//
// Guarantees:
//   - IDEMPOTENT. Join by SKU. Run it twice, get the same catalog.
//   - DEACTIVATES, never deletes. Order history stays intact.
//   - Uses Medusa WORKFLOWS, never raw SQL (PHASE-1-BUILD-PLAN.md).

import {
  ContainerRegistrationKeys,
  ProductStatus,
} from "@medusajs/framework/utils";
import type { MedusaContainer } from "@medusajs/framework/types";
import {
  batchProductsWorkflow,
  batchTranslationsWorkflow,
  createCollectionsWorkflow,
  createProductCategoriesWorkflow,
  createProductVariantsWorkflow,
  updateProductCategoriesWorkflow,
  updateProductOptionsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows";
import type { Localized, CatalogRecord, CatalogVariant } from "./types";
import { imagesForSku } from "./images";
import {
  CURRENCY,
  LOCALE,
  SIZE_OPTION,
  resolveSalesChannelId,
  resolveShippingProfileId,
} from "../shop";

// Note: there is deliberately NO price conversion in this file. `record.price`
// is a decimal string and Medusa's `amount` is a BigNumberInput, which parses
// strings exactly — so the price goes source → database untouched, never
// passing through a float. Any transform here would be lossy for no gain.

/**
 * Non-ASCII → ASCII, for slugs. German umlauts expand the German way
 * ("ö" → "oe"); Turkish letters fold to their base ("ö" → "o") — both are
 * listed because product names mix the two ("Sucuk" is a German word now).
 *
 * An explicit map rather than NFD normalization: "ı" (dotless i) is its own
 * letter and does not decompose, and "İ".toLowerCase() yields "i" plus a
 * combining dot in JS. Both survive a naive strip and produce a broken slug.
 */
const SLUG_ASCII: Record<string, string> = {
  ä: "ae", Ä: "ae", ö: "oe", Ö: "oe", ü: "ue", Ü: "ue", ß: "ss",
  ı: "i", İ: "i", ğ: "g", Ğ: "g", ş: "s", Ş: "s", ç: "c", Ç: "c",
};

function slug(text: string): string {
  return text
    .replace(/[äÄöÖüÜßıİğĞşŞçÇ]/g, (c) => SLUG_ASCII[c] ?? c)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Product handle, derived from the GERMAN name — because `title` is German.
 *
 * DE is the base field and TR lives in translations (PHASE-1-BUILD-PLAN Step 9),
 * so the handle must echo the base field: every tool that reads a slug assumes
 * it matches the title it sits next to. A TR-derived handle on a DE-titled
 * product (`tavuk-but-100` / "Hähnchenschenkel") is incoherent to Admin and to
 * anyone reading the API. If TR ever becomes the base, this follows it.
 *
 * Suffixed with the SKU so it can never collide: two products may share a name,
 * SKUs are unique by definition.
 */
function handleFor(record: CatalogRecord): string {
  return `${slug(record.name.de)}-${record.sku}`;
}

/**
 * Fields Medusa has no column for.
 *
 * `tax_class` is data for the app and the invoice; Medusa calculates no VAT (B36).
 * `content` is the pack size as a number, for the price per kg / l (PAngV).
 *
 * ⚠️ Medusa MERGES metadata on update (mergeMetadata() in @medusajs/utils), key
 * by key at the top level. Dropping a key here leaves it on every row already in
 * the DB; only an EMPTY STRING deletes it — docs/handbook/Warnings.md #39.
 */
function variantMetadata(
  record: CatalogRecord,
  variant: CatalogVariant
): Record<string, unknown> {
  return {
    tax_class: record.taxClass,
    unit: variant.unit,
    ...(variant.content ? { content: variant.content } : {}),
  };
}

/**
 * `food` is everything the law wants shown next to a product (LMIV, B31), in one
 * object on purpose: metadata merges only at the top level, so one key is always
 * replaced as a whole and an allergen removed in Reybex cannot linger here.
 *
 * `name_tr` is a copy for the mobile app, which still reads it (lib/catalog.ts).
 * It goes when the app asks for `?locale=` instead.
 */
function productMetadata(record: CatalogRecord): Record<string, unknown> {
  return {
    name_tr: record.name.tr,
    ...(record.description?.tr ? { description_tr: record.description.tr } : {}),
    food: {
      ingredients: record.ingredients,
      nutrition: record.nutrition,
      allergens: record.allergens,
      mayContain: record.mayContain,
      allergensChecked: record.allergensChecked,
      allergenNote: record.allergenNote,
      storage: record.storage,
      notes: record.notes,
      manufacturer: record.manufacturer,
    },
  };
}

/** Never show German to someone who asked for English (B32): no English name, no sale. */
function statusOf(record: CatalogRecord): ProductStatus {
  return record.active && record.name.tr && record.name.en
    ? ProductStatus.PUBLISHED
    : ProductStatus.DRAFT;
}

/**
 * Turkish and English texts go into Medusa's translation table; German is the
 * column itself. An empty text is skipped, never written: it would delete the
 * one already stored (Warnings.md #69).
 */
async function saveTranslations(
  container: MedusaContainer,
  reference: "product" | "product_category",
  rows: { id: string; fields: Record<string, Localized | undefined> }[],
  { onlyMissing = false }: { onlyMissing?: boolean } = {}
): Promise<void> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: existing } = await query.graph({
    entity: "translation",
    fields: ["id", "reference_id", "locale_code", "translations"],
    filters: { reference_id: rows.map((r) => r.id) },
  });
  const stored = new Map<string, any>(
    existing.map((t: any) => [`${t.reference_id} ${t.locale_code}`, t])
  );

  const create: any[] = [];
  const update: any[] = [];
  for (const { id, fields } of rows) {
    for (const language of ["tr", "en"] as const) {
      const texts: Record<string, string> = {};
      for (const [field, text] of Object.entries(fields)) {
        if (text?.[language]) texts[field] = text[language];
      }
      if (!Object.keys(texts).length) continue;

      const locale_code = LOCALE[language];
      const old = stored.get(`${id} ${locale_code}`);
      if (!old) {
        create.push({ reference, reference_id: id, locale_code, translations: texts });
      } else if (
        !onlyMissing &&
        Object.entries(texts).some(([field, text]) => old.translations?.[field] !== text)
      ) {
        update.push({ id: old.id, translations: { ...old.translations, ...texts } });
      }
    }
  }
  if (create.length || update.length) {
    await batchTranslationsWorkflow(container).run({
      input: { create, update, delete: [] },
    });
  }
}

/** Brand name -> Medusa collection. A brand that does not exist yet is created. */
async function ensureBrands(
  container: MedusaContainer,
  records: CatalogRecord[]
): Promise<Map<string, string>> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product_collection",
    fields: ["id", "title"],
  });
  const byName = new Map<string, string>(data.map((c: any) => [c.title, c.id]));

  const missing = [...new Set(records.map((r) => r.brand))].filter(
    (b): b is string => !!b && !byName.has(b)
  );
  if (missing.length) {
    const { result } = await createCollectionsWorkflow(container).run({
      input: { collections: missing.map((title) => ({ title, handle: slug(title) })) },
    });
    for (const c of result) byName.set(c.title, c.id);
  }
  return byName;
}

/**
 * Creates any category the records reference but Medusa doesn't have yet —
 * departments first, then the leaves, because a child needs its parent's id at
 * creation time and `types.ts` caps the tree at those two levels.
 *
 * Names and TR metadata on an existing category are still left alone — Admin
 * owns those. The one exception is a MISSING parent, which pass 3 fills in:
 * see the comment there for why that is a repair rather than a mutation.
 */
async function ensureCategories(
  container: MedusaContainer,
  records: CatalogRecord[]
): Promise<Map<string, string>> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);

  const { data: existing } = await query.graph({
    entity: "product_category",
    fields: ["id", "handle", "parent_category_id", "rank", "metadata"],
  });

  const byHandle = new Map<string, string>(
    existing.map((c: any) => [c.handle, c.id])
  );
  // Where each category actually sits today, so pass 3 can compare it against
  // where the records say it belongs.
  const parentByHandle = new Map<string, string | null>(
    existing.map((c: any) => [c.handle, c.parent_category_id ?? null])
  );

  // Every category these records mention, once.
  const used = new Map<string, { name: Localized; sort?: number }>();
  for (const r of records) {
    used.set(r.categoryHandle, { name: r.categoryName, sort: r.categorySort });
    if (r.categoryParentHandle && r.categoryParentName) {
      used.set(r.categoryParentHandle, {
        name: r.categoryParentName,
        sort: r.categoryParentSort,
      });
    }
  }

  // Position and Reybex sort number of every category, so a new one can be put
  // in the right place among its siblings (B35). The number is kept in metadata:
  // Medusa's own `rank` is only a position and says nothing about gaps. It
  // follows Reybex; the position itself is Admin's once the category exists.
  for (const c of existing as any[]) {
    const sort = used.get(c.handle)?.sort;
    if (sort === undefined || sort === c.metadata?.sort) continue;
    await updateProductCategoriesWorkflow(container).run({
      input: {
        selector: { id: c.id },
        update: { metadata: { ...c.metadata, sort } },
      },
    });
    c.metadata = { ...c.metadata, sort };
  }
  const placed: { parentId: string | null; rank: number; sort?: number }[] =
    existing.map((c: any) => ({
      parentId: c.parent_category_id ?? null,
      rank: c.rank,
      sort: c.metadata?.sort,
    }));
  const rankFor = (parentId: string | null, sort?: number): number => {
    const siblings = placed
      .filter((c) => c.parentId === parentId)
      .sort((a, b) => a.rank - b.rank);
    const next = siblings.find(
      (c) => sort !== undefined && c.sort !== undefined && c.sort > sort
    );
    return next?.rank ?? siblings.length;
  };

  const createLevel = async (
    label: string,
    rows: { handle: string; name: Localized; sort?: number; parentId: string | null }[]
  ) => {
    if (!rows.length) return;
    // One at a time: each position depends on the categories before it.
    for (const r of rows) {
      const rank = rankFor(r.parentId, r.sort);
      const { result } = await createProductCategoriesWorkflow(container).run({
        input: {
          product_categories: [
            {
              name: r.name.de,
              handle: r.handle,
              is_active: true,
              parent_category_id: r.parentId,
              rank,
              metadata: { name_tr: r.name.tr, sort: r.sort },
            },
          ],
        },
      });
      byHandle.set(r.handle, result[0].id);
      parentByHandle.set(r.handle, r.parentId);
      for (const c of placed) {
        if (c.parentId === r.parentId && c.rank >= rank) c.rank++;
      }
      placed.push({ parentId: r.parentId, rank, sort: r.sort });
    }
    logger.info(
      `Created ${rows.length} ${label}: ${rows.map((r) => r.handle).join(", ")}`
    );
  };

  // Pass 1 — departments, so every parent id exists before a child asks for it.
  const wantedParents = new Map<string, { name: Localized; sort?: number }>();
  for (const r of records) {
    const handle = r.categoryParentHandle;
    if (handle && r.categoryParentName && !byHandle.has(handle)) {
      wantedParents.set(handle, { name: r.categoryParentName, sort: r.categoryParentSort });
    }
  }
  await createLevel(
    "departments",
    [...wantedParents].map(([handle, c]) => ({ handle, ...c, parentId: null }))
  );

  // Pass 2 — the categories the products actually sit in.
  const wanted = new Map<string, CatalogRecord>();
  for (const r of records) {
    if (!byHandle.has(r.categoryHandle)) wanted.set(r.categoryHandle, r);
  }
  await createLevel(
    "categories",
    [...wanted.values()].map((r) => ({
      handle: r.categoryHandle,
      name: r.categoryName,
      sort: r.categorySort,
      parentId: r.categoryParentHandle
        ? byHandle.get(r.categoryParentHandle) ?? null
        : null,
    }))
  );

  // Pass 3 — fill in parents that were never set.
  //
  // Creation used to be the only place `parent_category_id` was ever written, so
  // a category created while the tree was still flat kept its root position even
  // after the records grew a parent for it. That is why this function's promise
  // of idempotence held for products but not for structure: the same input gave
  // a different tree depending on what the database already contained, and the
  // only repair was destroying the database.
  //
  // Only null -> parent is repaired. A category already sitting under some other
  // parent was put there by a human in Admin, and Admin owns moves; that case is
  // reported and left alone.
  const desiredParent = new Map<string, string>();
  for (const r of records) {
    if (r.categoryParentHandle) {
      desiredParent.set(r.categoryHandle, r.categoryParentHandle);
    }
  }

  const moves = new Map<string, { ids: string[]; handles: string[] }>();
  for (const [handle, parentHandle] of desiredParent) {
    const id = byHandle.get(handle);
    const parentId = byHandle.get(parentHandle);
    if (!id || !parentId) continue;

    const actual = parentByHandle.get(handle) ?? null;
    if (actual === parentId) continue;
    if (actual !== null) {
      logger.warn(
        `Category "${handle}" sits under a different parent than the source asks ` +
          `for ("${parentHandle}") — left alone, Admin owns moves.`
      );
      continue;
    }

    const group = moves.get(parentId) ?? { ids: [], handles: [] };
    group.ids.push(id);
    group.handles.push(handle);
    moves.set(parentId, group);
  }

  // One run per destination: the workflow applies a single `update` to every row
  // its selector matches, so the moves are grouped by the parent they move to.
  // Going through the workflow rather than SQL is what keeps `mpath` — Medusa's
  // materialized ancestor path, and what the tree queries actually read — in step
  // with the foreign key.
  for (const [parentId, { ids, handles }] of moves) {
    await updateProductCategoriesWorkflow(container).run({
      input: {
        selector: { id: ids },
        update: { parent_category_id: parentId },
      },
    });
    for (const handle of handles) parentByHandle.set(handle, parentId);
    logger.info(`Re-parented ${ids.length} categories: ${handles.join(", ")}`);
  }

  // Pass 4 — translations, only where there is none: names are Admin's after creation.
  await saveTranslations(
    container,
    "product_category",
    [...used].map(([handle, { name }]) => ({ id: byHandle.get(handle)!, fields: { name } })),
    { onlyMissing: true }
  );

  return byHandle;
}

export interface UpsertSummary {
  created: number;
  updated: number;
  deactivated: number;
}

/**
 * Reconcile Medusa's catalog to `records`.
 *
 * @param deactivateMissing - Full-sync semantics: SKUs in Medusa but absent
 *   from the source get status=draft. Off for partial/delta sources.
 */
export async function upsertCatalog(
  container: MedusaContainer,
  records: CatalogRecord[],
  { deactivateMissing = true }: { deactivateMissing?: boolean } = {}
): Promise<UpsertSummary> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);

  const [salesChannelId, shippingProfileId] = await Promise.all([
    resolveSalesChannelId(container),
    resolveShippingProfileId(container),
  ]);
  const categoryIds = await ensureCategories(container, records);
  const brandIds = await ensureBrands(container, records);
  const brandId = (r: CatalogRecord) => (r.brand ? brandIds.get(r.brand)! : null);
  // Medusa's Admin knows countries in lower case ("de").
  const origin = (r: CatalogRecord) => r.originCountry?.toLowerCase() ?? null;

  // Two joins, two levels:
  //   products by external_id (Reybex's parent article number)
  //   variants by sku        (the priced/counted unit)
  const { data: existingProducts } = await query.graph({
    entity: "product",
    fields: ["id", "external_id"],
  });
  const byExternalId = new Map<string, string>(
    existingProducts
      .filter((p: any) => p.external_id)
      .map((p: any) => [p.external_id, p.id])
  );

  const { data: existingVariants } = await query.graph({
    entity: "product_variant",
    fields: ["id", "sku", "product_id"],
  });
  const variantBySku = new Map<string, { variantId: string; productId: string }>(
    existingVariants
      .filter((v: any) => v.sku)
      .map((v: any) => [v.sku, { variantId: v.id, productId: v.product_id }])
  );

  const toCreate = records.filter((r) => !byExternalId.has(r.sku));
  const toUpdate = records.filter((r) => byExternalId.has(r.sku));

  // --- CREATE -------------------------------------------------------------
  const createInput = toCreate.map((r) => ({
    title: r.name.de,
    handle: handleFor(r),
    // The product's identity across syncs. Medusa's own field for "this row's
    // id in the upstream system" — using it keeps the join off handle/title,
    // both of which are allowed to change.
    external_id: r.sku,
    description: r.description?.de,
    status: statusOf(r),
    category_ids: [categoryIds.get(r.categoryHandle)!],
    sales_channels: [{ id: salesChannelId }],
    shipping_profile_id: shippingProfileId,
    collection_id: brandId(r),
    origin_country: origin(r),
    metadata: productMetadata(r),
    ...imagesForSku(r.sku), // derived from the PRODUCT key — sizes share a photo
    options: [{ title: SIZE_OPTION, values: r.variants.map((v) => v.unit) }],
    variants: r.variants.map((v) => ({
      title: `${r.name.de} ${v.unit}`,
      sku: v.sku,
      ean: v.ean,
      manage_inventory: false,
      options: { [SIZE_OPTION]: v.unit },
      metadata: variantMetadata(r, v),
      prices: [{ amount: v.price, currency_code: CURRENCY }],
    })),
  }));

  // --- UPDATE -------------------------------------------------------------
  // Product-level only. Prices are handled separately below — see the note.
  const updateInput = toUpdate.map((r) => ({
    id: byExternalId.get(r.sku)!,
    title: r.name.de,
    // Kept in sync deliberately: without this, a renamed product keeps its old
    // slug forever and the handle silently stops matching the name. Safe here
    // because nothing links by handle — the app routes by id.
    handle: handleFor(r),
    description: r.description?.de,
    status: statusOf(r),
    category_ids: [categoryIds.get(r.categoryHandle)!],
    collection_id: brandId(r),
    origin_country: origin(r),
    metadata: productMetadata(r),
    ...imagesForSku(r.sku),
  }));

  if (createInput.length || updateInput.length) {
    const { result } = await batchProductsWorkflow(container).run({
      input: { create: createInput, update: updateInput },
    });
    for (const p of result.created) byExternalId.set(p.external_id!, p.id);
  }

  await saveTranslations(
    container,
    "product",
    records.map((r) => ({
      id: byExternalId.get(r.sku)!,
      fields: { title: r.name, description: r.description },
    }))
  );

  // --- VARIANTS OF EXISTING PRODUCTS --------------------------------------
  //
  // ⚠️ batchProductsWorkflow's update path CANNOT set prices. Its variants are
  // typed UpsertProductVariantDTO, which has no `prices` field — only
  // updateProductVariantsWorkflow's input adds it. Since pushing price changes
  // is precisely what the Reybex sync exists to do, folding this into the batch
  // above would produce a sync that silently never updates a price.
  const variantUpdates = toUpdate.flatMap((r) =>
    r.variants
      .filter((v) => variantBySku.has(v.sku))
      .map((v) => ({
        id: variantBySku.get(v.sku)!.variantId,
        title: `${r.name.de} ${v.unit}`,
        ean: v.ean ?? null,
        metadata: variantMetadata(r, v),
        prices: [{ amount: v.price, currency_code: CURRENCY }],
      }))
  );
  if (variantUpdates.length) {
    await updateProductVariantsWorkflow(container).run({
      input: { product_variants: variantUpdates },
    });
  }

  // A size added to a product that already exists — e.g. a 2 kg pack appearing
  // in a later sync. Needs the option VALUE to exist before the variant can map
  // to it, so the option is widened first.
  const newVariants = toUpdate.flatMap((r) =>
    r.variants
      .filter((v) => !variantBySku.has(v.sku))
      .map((v) => ({ record: r, variant: v }))
  );
  for (const { record, variant } of newVariants) {
    const productId = byExternalId.get(record.sku)!;
    const { data: opts } = await query.graph({
      entity: "product_option",
      fields: ["id", "title", "values.value", "product_id"],
    });
    const option = opts.find(
      (o: any) => o.product_id === productId && o.title === SIZE_OPTION
    );
    if (option && !option.values?.some((val: any) => val.value === variant.unit)) {
      await updateProductOptionsWorkflow(container).run({
        input: {
          selector: { id: option.id },
          update: {
            values: [
              ...(option.values ?? []).map((val: any) => val.value),
              variant.unit,
            ],
          },
        },
      });
    }
    await createProductVariantsWorkflow(container).run({
      input: {
        product_variants: [
          {
            product_id: productId,
            title: `${record.name.de} ${variant.unit}`,
            sku: variant.sku,
            ean: variant.ean,
            manage_inventory: false,
            options: { [SIZE_OPTION]: variant.unit },
            metadata: variantMetadata(record, variant),
            prices: [{ amount: variant.price, currency_code: CURRENCY }],
          },
        ],
      },
    });
    logger.info(`Added variant ${variant.sku} (${variant.unit}) to ${record.sku}`);
  }

  // --- DEACTIVATE ---------------------------------------------------------
  // Never delete: an order from 2027 must still resolve its line items.
  let deactivated = 0;
  if (deactivateMissing) {
    const sourceSkus = new Set(records.map((r) => r.sku));
    const orphanProductIds = [...byExternalId.entries()]
      .filter(([externalId]) => !sourceSkus.has(externalId))
      .map(([, productId]) => productId);

    if (orphanProductIds.length) {
      await batchProductsWorkflow(container).run({
        input: {
          update: orphanProductIds.map((id) => ({
            id,
            status: ProductStatus.DRAFT,
          })),
        },
      });
      deactivated = orphanProductIds.length;
      logger.warn(`Deactivated ${deactivated} SKUs absent from the source`);
    }
  }

  return { created: createInput.length, updated: updateInput.length, deactivated };
}
