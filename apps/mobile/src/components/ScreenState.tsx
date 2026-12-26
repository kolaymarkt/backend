// apps/mobile/src/components/ScreenState.tsx
//
// The three states every data screen has besides "it worked": loading, failed,
// empty. Shared because they must look identical everywhere — a screen that
// invents its own spinner is how an app starts feeling homemade.
//
// Strings are passed IN, not read from i18n here: each screen names its own
// state ("no products" vs "no orders"), and a component that reached into i18n
// would have to know which screen it is on.
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, type } from '../theme';

function Centered({ children }: { children: React.ReactNode }) {
  return <View style={styles.centered}>{children}</View>;
}

export function LoadingState({ message }: { message: string }) {
  return (
    <Centered>
      <ActivityIndicator color={colors.primary} />
      <Text style={styles.message}>{message}</Text>
    </Centered>
  );
}

export function ErrorState({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <Centered>
      <Text style={[styles.message, styles.error]}>{message}</Text>
      {/* `pressed` gives touch feedback — RN has no :active pseudo-class. */}
      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [styles.retry, pressed && styles.retryPressed]}
      >
        <Text style={styles.retryLabel}>{retryLabel}</Text>
      </Pressable>
    </Centered>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <Centered>
      <Text style={styles.message}>{message}</Text>
    </Centered>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  message: { ...type.body, color: colors.textMuted, textAlign: 'center' },
  error: { color: colors.danger },
  retry: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  retryPressed: { opacity: 0.8 },
  retryLabel: { ...type.bodyStrong, color: colors.onPrimary },
});
