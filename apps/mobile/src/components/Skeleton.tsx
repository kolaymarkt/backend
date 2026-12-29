// Grey lines that hold the place of a text while it's loading, so customers see that more is coming.

import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { shared } from '../sharedStyles';
import { spacing } from '../theme';

/**
 * Three grey lines that softly fade in and out.
 * Used in: product/[id].tsx, until the details have loaded.
 */
export function Skeleton() {
  return (
    <Animated.View style={[styles.lines, PULSE]}>
      <View style={[shared.loadingLine, styles.line]} />
      <View style={[shared.loadingLine, styles.line]} />
      <View style={[shared.loadingLine, styles.line, styles.short]} />
    </Animated.View>
  );
}

/** Fades out and in again, over and over, as long as the lines are on the screen. */
const PULSE = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0.4 } },
  animationDuration: 700,
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
} as const;

const styles = StyleSheet.create({
  lines: { gap: spacing.md, paddingVertical: spacing.xl },
  line: { height: 14 },
  short: { width: '60%' },
});
