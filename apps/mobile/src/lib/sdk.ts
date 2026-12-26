// apps/mobile/src/lib/sdk.ts
import Medusa from '@medusajs/js-sdk';

// Must be static dot-notation access so Expo inlines them at build time.
const MEDUSA_BACKEND_URL =
  process.env.EXPO_PUBLIC_MEDUSA_BACKEND_URL ?? 'http://localhost:9000';
const MEDUSA_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_MEDUSA_PUBLISHABLE_KEY;

export const sdk = new Medusa({
  baseUrl: MEDUSA_BACKEND_URL,
  publishableKey: MEDUSA_PUBLISHABLE_KEY,
  debug: __DEV__, // React Native dev flag
});
