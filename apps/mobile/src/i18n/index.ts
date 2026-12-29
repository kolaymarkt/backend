// Gets the German, Turkish and English texts ready before the first screen appears.

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { Storage } from 'expo-sqlite/kv-store';
import { DEFAULT_LOCALE } from '@grocery/shared';

import tr from './tr.json';
import de from './de.json';
import en from './en.json';

/**
 * From here on, every component can get its texts in the current language:
 *
 *   const { t } = useTranslation();
 *   t('cart.total')  →  "Summe", "Toplam" or "Total"
 *
 * If a Turkish or English text is missing, customers see the German one.
 * ("i18n" is short for "internationalization": an i, 18 letters, an n.)
 */
i18n.use(initReactI18next).init({
  resources: {
    tr: { translation: tr },
    de: { translation: de },
    en: { translation: en },
  },
  // Always German at first, whatever language the phone uses (decision B38).
  // After that, the one the customer chose.
  lng: Storage.getItemSync('language') ?? DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  // i18next was made for websites and would turn "&" into "&amp;".
  // Our app has no HTML, so customers would see exactly that.
  interpolation: { escapeValue: false },
});

// Remembers the chosen language on the phone for next time.
i18n.on('languageChanged', (language) => Storage.setItemSync('language', language));

export default i18n;
