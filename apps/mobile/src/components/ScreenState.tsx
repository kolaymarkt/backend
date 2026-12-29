// What a screen shows when it has no content yet: still loading, something went wrong, or simply empty.

import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { shared } from '../sharedStyles';
import { colors, spacing } from '../theme';
import { Button } from './Button';

/**
 * Puts its content in the middle of the screen. The three below all use it.
 * Used in: LoadingState(), ErrorState() and EmptyState() below.
 */
function Centered({ children }: { children: ReactNode }) {
  return <View style={[shared.screen, styles.centered]}>{children}</View>;
}

/**
 * A loading circle with a text, like "Produkte werden geladen…".
 * Used in: (shop)/index.tsx, [handle].tsx, product/[id].tsx and cart.tsx.
 */
export function LoadingState({ message }: { message: string }) {
  return (
    <Centered>
      <ActivityIndicator color={colors.primary} />
      <Text style={[shared.mutedText, styles.message]}>{message}</Text>
    </Centered>
  );
}

/**
 * An error message with a button to try again. `onRetry` runs when the customer taps it.
 * Used in: (shop)/index.tsx, [handle].tsx, product/[id].tsx and cart.tsx.
 */
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <Centered>
      <Text style={[shared.errorText, styles.message]}>{message}</Text>
      <Button label={t('common.retry')} onPress={onRetry} />
    </Centered>
  );
}

/**
 * A short note that there is nothing here yet, like "Der Warenkorb ist leer."
 * Used in: (shop)/index.tsx, [handle].tsx, cart.tsx and account.tsx.
 */
export function EmptyState({ message }: { message: string }) {
  return (
    <Centered>
      <Text style={[shared.mutedText, styles.message]}>{message}</Text>
    </Centered>
  );
}

const styles = StyleSheet.create({
  centered: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  message: { textAlign: 'center' },
});
