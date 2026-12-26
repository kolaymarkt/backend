// apps/backend/src/catalog/check.ts
//
// Checks records before upsert.ts writes them. The records arrive over HTTP, so
// nothing about their shape can be taken for granted.
//
// A bad record is left out and reported; the others go on (B36).

import type { CatalogRecord, TaxClass } from "./types";

const TAX_CLASSES: TaxClass[] = ["food_7", "standard_19"];

export interface Rejected {
  sku: string;
  reasons: string[];
}

export function checkRecords(input: unknown[]): {
  good: CatalogRecord[];
  rejected: Rejected[];
} {
  const good: CatalogRecord[] = [];
  const rejected: Rejected[] = [];

  const seen = new Set<string>();
  const eans = new Set<string>();
  /** category -> its department (null = top level), from the good records so far */
  const parentOf = new Map<string, string | null>();

  for (const r of input as any[]) {
    const reasons: string[] = [];
    const need = (ok: unknown, reason: string) => {
      if (!ok) reasons.push(reason);
    };

    need(r?.sku && typeof r.sku === "string", "no sku");
    need(!seen.has(r?.sku), "sku is in this request twice");
    need(r?.name?.de, "no German name");
    need(r?.name?.tr, "no Turkish name");
    need(TAX_CLASSES.includes(r?.taxClass), `no valid VAT rate (${r?.taxClass})`);

    // --- category: at most two levels, and one department per category
    const category = r?.categoryHandle;
    const parent = r?.categoryParentHandle ?? null;
    need(category, "no category");
    need(r?.categoryName?.de && r?.categoryName?.tr, "category name needs German and Turkish");
    if (parent) {
      need(
        r.categoryParentName?.de && r.categoryParentName?.tr,
        "department name needs German and Turkish"
      );
      need(
        parent !== category && !parentOf.get(parent) && ![...parentOf.values()].includes(category),
        `category "${category}" would be more than two levels deep`
      );
    }
    need(
      !parentOf.has(category) || parentOf.get(category) === parent,
      `category "${category}" already belongs to "${parentOf.get(category)}", not "${parent}"`
    );

    // --- variants
    const variants: any[] = Array.isArray(r?.variants) ? r.variants : [];
    need(variants.length, "no variant");
    for (const v of variants) {
      need(v?.sku && typeof v.sku === "string", "variant without sku");
      need(v?.unit, "no pack size");
      // A decimal string: a JSON number would already have gone through a float.
      need(
        typeof v?.price === "string" && /^\d+(\.\d+)?$/.test(v.price),
        `price must be a string like "4.99" (${JSON.stringify(v?.price)})`
      );
      // Medusa keeps every EAN unique; one repeat would fail the whole request.
      if (v?.ean !== undefined) {
        need(/^(\d{8}|\d{12,14})$/.test(v.ean), `EAN "${v.ean}" is not 8 or 12-14 digits`);
        need(!eans.has(v.ean), `EAN ${v.ean} is in this request twice`);
      }
    }
    // The pack size is the option value, and Medusa refuses the same value twice.
    need(new Set(variants.map((v) => v?.unit)).size === variants.length, "same pack size twice");

    if (reasons.length) {
      rejected.push({ sku: String(r?.sku ?? "?"), reasons });
      continue;
    }
    seen.add(r.sku);
    for (const v of variants) if (v.ean) eans.add(v.ean);
    parentOf.set(category, parent);
    good.push(r as CatalogRecord);
  }

  return { good, rejected };
}
