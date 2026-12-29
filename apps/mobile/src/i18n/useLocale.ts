// Tells a component which language the app is in right now: de, tr or en.

import { useTranslation } from 'react-i18next';
import type { Locale } from '@grocery/shared';

/**
 * A component that uses it is drawn again when the language changes.
 * Used in: (shop)/index.tsx, [handle].tsx, product/[id].tsx, cart.tsx, ProductInfo.tsx, FoodSection.tsx and LanguageSwitch.tsx.
 */
export function useLocale(): Locale {
  return useTranslation().i18n.language as Locale;
}
