// apps/mobile/app/(tabs)/cart.tsx — Cart tab (empty stub; fills in at Stage C).
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { I18N_KEYS } from '@grocery/shared';

export default function CartScreen() {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <Text style={styles.empty}>{t(I18N_KEYS.cart.empty)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  empty: { fontSize: 16, color: '#666' },
});
