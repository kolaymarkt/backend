// The buttons DE, TR and EN at the top, where customers change the language.

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LOCALES, type Locale } from '@grocery/shared';
import { useLocale } from '../i18n/useLocale';
import { shared } from '../sharedStyles';
import { spacing } from '../theme';

/** Screen readers read these names out. We never translate them: someone who speaks Turkish looks for "Türkçe". */
const LANGUAGE_NAMES: Record<Locale, string> = { de: 'Deutsch', tr: 'Türkçe', en: 'English' };

/**
 * The current language is yellow. A tap changes the whole app at once, and the phone remembers it for next time.
 * Used in: TabHeader.tsx.
 */
export function LanguageSwitch() {
  const { i18n } = useTranslation();
  const currentLocale = useLocale();

  return (
    <View style={styles.row}>
      {LOCALES.map((locale) => (
        <Pressable
          key={locale}
          accessibilityRole="button"
          accessibilityLabel={LANGUAGE_NAMES[locale]}
          accessibilityState={{ selected: locale === currentLocale }}
          hitSlop={{ top: spacing.sm, bottom: spacing.sm }}
          onPress={() => i18n.changeLanguage(locale)}
          style={[shared.language, styles.language, locale === currentLocale && shared.currentLanguage]}
        >
          <Text style={[shared.languageText, locale === currentLocale && shared.currentLanguageText]}>
            {locale.toUpperCase()}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  language: { minWidth: 40, alignItems: 'center', paddingVertical: spacing.xs },
});
