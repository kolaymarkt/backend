// The big green button for the main action on a screen, for example "Add to cart".

import { StyleSheet, Text } from 'react-native';
import { shared } from '../sharedStyles';
import { spacing } from '../theme';
import { ShrinkOnPress } from './ShrinkOnPress';

interface Props {
  label: string;
  onPress?: () => void;
  /** Makes the button pale, and taps do nothing. */
  disabled?: boolean;
}

/**
 * Use it only once per screen, so it's always clear what to do next.
 * Used in: AddToCartButton.tsx, and ScreenState.tsx for "try again".
 */
export function Button({ label, onPress, disabled }: Props) {
  return (
    <ShrinkOnPress
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={[shared.button, styles.button, disabled && shared.pale]}
    >
      <Text style={shared.buttonText}>{label}</Text>
    </ShrinkOnPress>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
});
