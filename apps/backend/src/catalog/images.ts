// apps/backend/src/catalog/images.ts
//
// Product photos are OURS, not the ERP's. Reybex will never send an image.
//
// So the image URL is not source data — it is a PURE FUNCTION OF THE SKU.
// That is what makes the full sync safe: every Reybex run recomputes a
// byte-identical URL, so overwriting the field is a no-op and no special-casing
// is needed anywhere.
//
// The alternative — storing image URLs as a source field — means every full
// sync from an ERP that doesn't know about images silently wipes them. Deriving
// makes that bug unrepresentable.
//
// ---------------------------------------------------------------------------
// NAMING CONVENTION (settled 2026-12-16)
//
//   thumbs/{sku}-1.webp      thumbnail (always image 1)
//   products/{sku}-1.webp    main image / carousel position 1
//   products/{sku}-2.webp    carousel position 2
//   products/{sku}-3.webp    carousel position 3 …
//
// The number IS the carousel order — there is no separate sort field, and
// image 1 is never named differently from the rest.
//
// ❓ OPEN: how the image COUNT is known. A URL can be derived from a SKU; the
// number of files cannot. Today every product passes 1 (mock data has a single
// photo). Before the real shoot this must be decided — the leading option is a
// manifest written by the upload pipeline (SKU → count), read by the sync, so
// images stay entirely ours and the ERP never learns about them. Until then the
// `imageCount` argument below is the single place that has to change.
// ---------------------------------------------------------------------------

/**
 * Bucket root. Becomes the CloudFront domain at deploy (runbook Part E);
 * only this constant changes.
 */
const IMAGE_BASE_URL =
  process.env.PRODUCT_IMAGE_BASE_URL ??
  "https://kolay-markt-product-images.s3.eu-central-1.amazonaws.com";

/**
 * TEMPORARY (2026-12-22): one placeholder for every product.
 *
 * The bucket holds a single pair of files until the real shoot, both at its
 * root, so the SKU is ignored. How real photos get here (SKU-derived names or
 * uploads through Medusa) is parked; see
 * docs/handbook/reference/products/Product-data-pipeline-csv-to-medusa.md.
 */
const PLACEHOLDER_ONLY = true;
const PLACEHOLDER_THUMB = "kolay_thumb.webp";
const PLACEHOLDER_DETAIL = "kolay.webp";

/** Grid/list thumbnail, 600×600. */
export function thumbnailUrl(sku: string): string {
  if (PLACEHOLDER_ONLY) return `${IMAGE_BASE_URL}/${PLACEHOLDER_THUMB}`;
  return `${IMAGE_BASE_URL}/thumbs/${sku}-1.webp`;
}

/**
 * Product detail image `n` (1-based — `n = 1` is the main image).
 * 1200×1200.
 */
export function detailUrl(sku: string, n = 1): string {
  if (PLACEHOLDER_ONLY) return `${IMAGE_BASE_URL}/${PLACEHOLDER_DETAIL}`;
  return `${IMAGE_BASE_URL}/products/${sku}-${n}.webp`;
}

/**
 * Both image fields in the shape Medusa's product workflows expect.
 *
 * `imageCount` is the number of photos that exist for this SKU; the returned
 * `images` array is in carousel order, position 1 first. Defaults to 1, which
 * is what all callers pass today — see the OPEN note above.
 */
export function imagesForSku(
  sku: string,
  imageCount = 1,
): {
  thumbnail: string;
  images: { url: string }[];
} {
  const count = Math.max(1, Math.floor(imageCount));

  return {
    thumbnail: thumbnailUrl(sku),
    images: Array.from({ length: count }, (_, i) => ({
      url: detailUrl(sku, i + 1),
    })),
  };
}
