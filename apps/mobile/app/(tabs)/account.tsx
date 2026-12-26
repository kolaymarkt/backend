// apps/mobile/app/(tabs)/account.tsx — Account tab (stub; auth/orders land at Stage D).
// The TR/DE language toggle is carried over from the old connectivity App.tsx —
// handy for exercising the i18n wiring until the real i18n audit in Step 24.
import { Button, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { I18N_KEYS, LOCALES } from '@grocery/shared';

export default function AccountScreen() {
  const { t, i18n } = useTranslation();

  const toggleLanguage = () => {
    const next = LOCALES.find((l) => l !== i18n.language) ?? LOCALES[0];
    i18n.changeLanguage(next);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t(I18N_KEYS.account.title)}</Text>
      <Text style={styles.subtitle}>{t(I18N_KEYS.account.placeholder)}</Text>
      <Button
        title={`${t(I18N_KEYS.account.language)} (${i18n.language})`}
        onPress={toggleLanguage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { color: '#666' },
});
