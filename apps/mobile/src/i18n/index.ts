// apps/mobile/src/i18n/index.ts
// Initializes i18next once, on app start. Import this file for its side effect
// (see App.tsx: `import './src/i18n';`) before anything calls useTranslation().
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@grocery/shared';

import tr from './tr.json';
import de from './de.json';

/**
 * Pick the device language if we support it, otherwise fall back to the
 * shared default. getLocales() is synchronous and always returns >= 1 entry;
 * languageCode is the bare language ("tr"/"de"/"en"), region stripped.
 */
function resolveLocale(): Locale {
  const device = getLocales()[0]?.languageCode ?? '';
  return (LOCALES as readonly string[]).includes(device)
    ? (device as Locale)
    : DEFAULT_LOCALE;
}

i18n.use(initReactI18next).init({
  resources: {
    tr: { translation: tr },
    de: { translation: de },
  },
  lng: resolveLocale(),
  fallbackLng: DEFAULT_LOCALE,
  // RN renders native views, not HTML — no markup to escape (and escaping
  // would mangle characters like ö/ı). react-i18next recommends off for RN.
  interpolation: { escapeValue: false },
});

export default i18n;
