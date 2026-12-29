// The dark green header of the three tabs, with the language buttons on the right.

import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { shared } from '../sharedStyles';
import { spacing } from '../theme';
import { LanguageSwitch } from './LanguageSwitch';

/**
 * Shows the title. Without one, as on the start screen, it shows our logo.
 * Used in: (shop)/index.tsx, cart.tsx and account.tsx.
 */
export function TabHeader({ title }: { title?: string }) {
  const { top: topSpace } = useSafeAreaInsets(); // keeps the header below the clock and the camera
  return (
    <View style={[shared.header, styles.header, { paddingTop: topSpace + spacing.sm }]}>
      {title ? (
        <Text style={shared.headerTitle}>{title}</Text>
      ) : (
        <Image
          source={require('../../assets/logo.svg')}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="Kolay Markt"
        />
      )}
      <LanguageSwitch />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  logo: { width: 86, height: 31 },
});
