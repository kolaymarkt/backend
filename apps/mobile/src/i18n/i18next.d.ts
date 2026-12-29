// Lets the editor suggest our text keys in t('…') and mark typos.
import 'i18next';
import type de from './de.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof de };
  }
}
