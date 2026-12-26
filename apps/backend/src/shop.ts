// apps/backend/src/shop.ts
//
// WHO THIS SHOP IS — the identity every other part of the backend has to agree
// on. One home, imported by both sides of the handshake:
//
//   - initial-data-seed.ts CREATES these objects in a fresh Medusa database
//   - catalog/upsert.ts LOOKS THEM UP when it writes products
//
// Before this file existed the seed wrote a name and the sink searched for the
// same string in another file, with nothing connecting the two. Rename one and
// the sink quietly fell through to "whatever row came back first" — publishing
// a whole catalog into the wrong sales channel without an error.
//
// SALES_CHANNEL_NAME, SIZE_OPTION and CURRENCY are read again by the sink: change
// one only together with the data already in the database. The other names are
// written once by the seed and are what you see in Admin.
//
// What is NOT here:
//   - Medusa ids. They differ per database, so they are resolved at runtime.
//   - Basket rules (30 EUR minimum order, 75 EUR free delivery). They are
//     checkout logic and land with SHOP/ORDERS, where something enforces them.
//   - Anything about an article. That is the catalog contract, catalog/types.ts.
//
// Names are in ENGLISH, like the rest of the technical layer. The one
// exception is SIZE_OPTION, which the customer reads — see its note.

import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

/** The legal seller. Kolay Markt GmbH; the store address is a separate, open question. */
export const STORE_NAME = "Kolay Markt";

/**
 * The customer-facing sales channel. Products not linked to it are invisible to
 * the Store API — no link, no shop.
 *
 * Named for what it is rather than Medusa's "Default Sales Channel", because a
 * second channel is already foreseen: the Android staff app (W22) reads the
 * same Medusa and must not share the customer's channel.
 */
export const SALES_CHANNEL_NAME = "Kolay Markt App";

/** The `pk_` publishable key the mobile app and the second developer get. Never the admin JWT. */
export const PUBLISHABLE_KEY_TITLE = "Kolay Markt Storefront";

// ----------------------------------------------------------------- languages

/**
 * The languages the shop speaks (B29, B32). German is the base: it sits in the
 * normal columns (title, name). Turkish and English are translation rows.
 * Medusa refuses a translation in a language that is not listed here.
 */
export const LOCALE = { de: "de-DE", tr: "tr-TR", en: "en-US" } as const;
export const LOCALES = Object.values(LOCALE);

// ----------------------------------------------------------------- money and place

/** The only country we sell to. Customers are in Germany; this is not a list. */
export const COUNTRY = "de";

/** The only region. One country, one currency — no multi-region logic anywhere. */
export const REGION_NAME = "Germany";

/** The only currency. Lower case: Medusa stores currency codes lower case. */
export const CURRENCY = "eur";

/**
 * Prices are stored WITH VAT, as the customer pays them.
 *
 * German retail quotes gross prices (PAngV), Reybex owns the price (B11) and
 * sends it gross, and the invoice is Reybex's job — so Medusa never has to
 * compute tax to charge anyone. Medusa's default is the opposite (net), which
 * is why this is an explicit flag on both the store currency and the region.
 */
export const PRICES_ARE_TAX_INCLUSIVE = true;

/** Medusa's built-in tax provider. A tax region must exist even though we do not compute tax. */
export const TAX_PROVIDER_ID = "tp_system";

/**
 * Where stock physically is: the store, which is also the picking location.
 * Deliberately address-free — the store location is not decided yet, and no
 * code should depend on it.
 */
export const STOCK_LOCATION_NAME = "Kolay Markt Store";

// ----------------------------------------------------------------- delivery

/** We drive ourselves. No carrier integration, now or at release 1. */
export const FULFILLMENT_PROVIDER_ID = "manual_manual";

/** The delivery set and its one zone: Germany, served from the store. */
export const FULFILLMENT_SET_NAME = "Kolay Markt Delivery";
export const SERVICE_ZONE_NAME = "Germany";

/**
 * One shipping option, so a cart can actually complete a checkout locally.
 * Price and the free-delivery threshold are settled at SHOP/ORDERS; courier
 * tours and time slots come after release 1.
 */
export const SHIPPING_OPTION_NAME = "Delivery";
export const SHIPPING_OPTION_CODE = "delivery";

/**
 * Delivery fee in EUR, gross. 0 = placeholder until the fee is decided.
 * Starting value only: once the seed has run, the fee in the database counts
 * and is changed in Admin.
 */
export const DELIVERY_FEE = 0;

/** Medusa's test provider. Real payment (SEPA from day one) lands at ORDERS. */
export const PAYMENT_PROVIDER_IDS = ["pp_system_default"];

// ----------------------------------------------------------------- catalog shape

/**
 * The single product option every product carries; its values are the buyable
 * amounts ("500 g", "1 kg"). The CUSTOMER reads this word in the app, so it is
 * German like the product title, not English like the names above.
 *
 * Medusa requires at least one option per product and one option value per
 * variant. A single-size product therefore gets a one-value option rather than
 * a synthetic "Default" — so single- and multi-size products have the same
 * shape, and adding a size later is data, not a migration.
 *
 * It lives here rather than in the catalog because the dispatch app will need
 * the same string to read a variant's size.
 */
export const SIZE_OPTION = "Menge";

// ----------------------------------------------------------------- finding it again
//
// The seed creates the objects above; these find them. Both THROW when what
// they look for is absent, and neither falls back to "the first row" — a wrong
// sales channel publishes a whole catalog where no customer can see it, and
// does so without an error. Failing is the cheaper outcome.

/** The sales channel every product must be linked to. No link, no shop. */
export async function resolveSalesChannelId(
  container: MedusaContainer
): Promise<string> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
  });
  const channel = data.find((c: any) => c.name === SALES_CHANNEL_NAME);
  if (!channel) {
    throw new Error(
      `No sales channel named "${SALES_CHANNEL_NAME}" — run the initial Medusa seed first. ` +
        `Found: ${data.map((c: any) => `"${c.name}"`).join(", ") || "none"}.`
    );
  }
  return channel.id;
}

/**
 * The shipping profile products are linked to. Product creation hard-fails
 * without one.
 *
 * Matched on `type`, not on a name: Medusa's own core migration creates
 * "Default Shipping Profile" with type "default", so the name is Medusa's to
 * change and ours to leave alone. A second profile (say "Frisch") would make
 * this a per-product decision and therefore a change to the catalog contract,
 * not to this function.
 */
export async function resolveShippingProfileId(
  container: MedusaContainer
): Promise<string> {
  const fulfillment = container.resolve(Modules.FULFILLMENT);
  const profiles = await fulfillment.listShippingProfiles({});
  const profile = profiles.find((p: any) => p.type === "default");
  if (!profile) {
    throw new Error(
      `No shipping profile of type "default" — Medusa's own migration creates one, ` +
        `so an empty result means the database was never migrated. ` +
        `Found: ${profiles.map((p: any) => `"${p.name}" (${p.type})`).join(", ") || "none"}.`
    );
  }
  return profile.id;
}
