// apps/mobile/src/lib/sdk.ts
import Medusa from '@medusajs/js-sdk';

// Must be static dot-notation access so Expo inlines them at build time.
const MEDUSA_BACKEND_URL = process.env.EXPO_PUBLIC_MEDUSA_BACKEND_URL;
const MEDUSA_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_MEDUSA_PUBLISHABLE_KEY;

// No default values: an app in the store must never look for the shop on "localhost".
if (!MEDUSA_BACKEND_URL || !MEDUSA_PUBLISHABLE_KEY) {
  throw new Error('EXPO_PUBLIC_MEDUSA_BACKEND_URL or EXPO_PUBLIC_MEDUSA_PUBLISHABLE_KEY is missing in apps/mobile/.env');
}

export const sdk = new Medusa({
  baseUrl: MEDUSA_BACKEND_URL,
  publishableKey: MEDUSA_PUBLISHABLE_KEY,
  debug: __DEV__, // React Native dev flag
});
