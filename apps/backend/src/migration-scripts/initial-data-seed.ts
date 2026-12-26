// apps/backend/src/migration-scripts/initial-data-seed.ts
//
// STEP 0: the shop itself. Runs once on a fresh database, before any product
// exists, and creates exactly what Medusa refuses to work without: a store, a
// region, a tax region, a sales channel, a publishable key, a stock location, a
// delivery zone and one shipping option.
//
// Every name and code comes from ../shop. Nothing is typed twice: the sink
// looks these objects up by the same constants this script creates them with.
//
// Kolay Markt sells in ONE country, in ONE currency, at GROSS prices. The
// Medusa starter this replaced seeded seven countries, a Copenhagen warehouse,
// USD beside EUR and NET prices — every one of which was wrong for us and
// would have shown the customer a price with VAT added on top at checkout.
import { MedusaContainer } from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  ModuleRegistrationName,
  Modules,
} from "@medusajs/framework/utils";
import {
  createApiKeysWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows";
import {
  COUNTRY,
  CURRENCY,
  DELIVERY_FEE,
  FULFILLMENT_PROVIDER_ID,
  FULFILLMENT_SET_NAME,
  LOCALES,
  PAYMENT_PROVIDER_IDS,
  PRICES_ARE_TAX_INCLUSIVE,
  PUBLISHABLE_KEY_TITLE,
  REGION_NAME,
  SALES_CHANNEL_NAME,
  SERVICE_ZONE_NAME,
  SHIPPING_OPTION_CODE,
  SHIPPING_OPTION_NAME,
  STOCK_LOCATION_NAME,
  STORE_NAME,
  TAX_PROVIDER_ID,
  resolveShippingProfileId,
} from "../shop";

export default async function initial_data_seed({
  container,
}: {
  container: MedusaContainer;
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const fulfillmentModuleService = container.resolve(
    ModuleRegistrationName.FULFILLMENT
  );

  // --- sales channel ------------------------------------------------------
  // First, because the store, the key and the stock location all link to it.
  // A product not linked to it is invisible to the Store API, with no error.
  logger.info(`Creating sales channel "${SALES_CHANNEL_NAME}"...`);
  const {
    result: [salesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: { salesChannelsData: [{ name: SALES_CHANNEL_NAME }] },
  });

  // --- publishable key ----------------------------------------------------
  // The `pk_` the mobile app and the second developer use. It is scoped by the
  // channels linked to it: without the link below it returns nothing.
  // ⚠️ Not the admin JWT — both are called `token`. See CLAUDE.md, Store API.
  const {
    result: [publishableApiKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [
        { title: PUBLISHABLE_KEY_TITLE, type: "publishable", created_by: "" },
      ],
    },
  });

  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: publishableApiKey.id, add: [salesChannel.id] },
  });
  logger.info(`Publishable key: ${publishableApiKey.token}`);

  // --- store --------------------------------------------------------------
  // EUR is the only currency. `is_tax_inclusive` is the switch that makes a
  // stored 20.69 mean "20,69 € to pay" rather than "20,69 € plus VAT".
  logger.info("Creating store...");
  await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: STORE_NAME,
          supported_currencies: [
            {
              currency_code: CURRENCY,
              is_default: true,
              is_tax_inclusive: PRICES_ARE_TAX_INCLUSIVE,
            },
          ],
          default_sales_channel_id: salesChannel.id,
          supported_locales: LOCALES.map((locale_code) => ({ locale_code })),
        },
      ],
    },
  });

  // --- region -------------------------------------------------------------
  // One region: Germany. A cart cannot exist without one.
  logger.info(`Creating region "${REGION_NAME}"...`);
  const { result: regionResult } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: REGION_NAME,
          currency_code: CURRENCY,
          countries: [COUNTRY],
          payment_providers: PAYMENT_PROVIDER_IDS,
          is_tax_inclusive: PRICES_ARE_TAX_INCLUSIVE,
        },
      ],
    },
  });
  const region = regionResult[0];

  // --- tax region ---------------------------------------------------------
  // Must exist for the country even though we never compute tax: prices are
  // gross and the invoice is Reybex's job. No rates are defined here on
  // purpose — a rate would be a second, divergent source for the 7 % / 19 %
  // that Reybex already owns (catalog contract: `taxClass`).
  logger.info("Creating tax region...");
  await createTaxRegionsWorkflow(container).run({
    input: [{ country_code: COUNTRY, provider_id: TAX_PROVIDER_ID }],
  });

  // --- stock location -----------------------------------------------------
  // The store, which is also where picking happens. Address-free on purpose:
  // the store location is not decided yet and no code may depend on it.
  logger.info(`Creating stock location "${STOCK_LOCATION_NAME}"...`);
  const { result: stockLocationResult } = await createStockLocationsWorkflow(
    container
  ).run({
    input: {
      locations: [
        {
          name: STOCK_LOCATION_NAME,
          address: { country_code: COUNTRY.toUpperCase(), address_1: "" },
        },
      ],
    },
  });
  const stockLocation = stockLocationResult[0];

  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: {
      fulfillment_provider_id: FULFILLMENT_PROVIDER_ID,
    },
  });

  // --- delivery -----------------------------------------------------------
  // We drive ourselves, so there is one provider, one zone and one option.
  // Courier tours, time slots and the 75 EUR free-delivery threshold come with
  // ORDERS; this exists so a cart can reach a completed checkout locally.
  logger.info("Creating delivery zone...");
  const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
    name: FULFILLMENT_SET_NAME,
    type: "shipping",
    service_zones: [
      {
        name: SERVICE_ZONE_NAME,
        geo_zones: [{ country_code: COUNTRY, type: "country" }],
      },
    ],
  });

  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  });

  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: SHIPPING_OPTION_NAME,
        price_type: "flat",
        provider_id: FULFILLMENT_PROVIDER_ID,
        service_zone_id: fulfillmentSet.service_zones[0].id,
        // Medusa creates this profile itself; matched by type, never by name.
        shipping_profile_id: await resolveShippingProfileId(container),
        type: {
          label: SHIPPING_OPTION_NAME,
          description: "Delivered by Kolay Markt.",
          code: SHIPPING_OPTION_CODE,
        },
        prices: [
          { currency_code: CURRENCY, amount: DELIVERY_FEE },
          { region_id: region.id, amount: DELIVERY_FEE },
        ],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      },
    ],
  });

  // Availability is computed per sales channel, so the channel must know which
  // location holds the stock. Without this link the app shows everything as
  // out of stock once `manage_inventory` is switched on (SYNC-2).
  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: stockLocation.id, add: [salesChannel.id] },
  });

  logger.info("Shop created. The catalog arrives from Reybex via the sync service.");

  // Medusa's starter also seeded demo products here (T-shirts, sweatshirts…),
  // demo categories (Shirts, Sweatshirts, Pants, Merch), global Size/Color
  // options and inventory levels for them. Removed 2026-11-13: the Kolay
  // catalog comes from Reybex via the sync service; no mock catalog exists
  // anywhere (the old products.json fixture was deleted 2026-11-14). This
  // script runs on every fresh database — including the AWS box.
  // See WARNINGS #47.
}
