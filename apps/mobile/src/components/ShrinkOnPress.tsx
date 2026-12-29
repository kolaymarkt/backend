// Makes cards, tiles and buttons shrink a little while you press them, so you can feel that the tap worked.

import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

/** React Native's normal tap area (Pressable), prepared so that React Native Reanimated can animate it. */
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Shrinking takes 0.12 seconds, so it looks smooth and not like a jump. */
const SMOOTH = { transitionProperty: 'transform', transitionDuration: 120 } as const;

/**
 * Takes the same props as a normal Pressable, for example `onPress`.
 * Only `style` has to be a plain style, not a function.
 */
interface Props extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
}

/**
 * Use it like a Pressable. While a finger is on it, it's 3 % smaller.
 * Used in: Button.tsx, ProductCard.tsx and DepartmentTile.tsx.
 */
export function ShrinkOnPress({ style, ...pressableProps }: Props) {
  const [isPressed, setIsPressed] = useState(false);
  return (
    <AnimatedPressable
      {...pressableProps}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      style={[style, SMOOTH, { transform: [{ scale: isPressed ? 0.97 : 1 }] }]}
    />
  );
}
