// The bar at the top of a department, with a button for each subcategory. A tap jumps to its products.

import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text } from 'react-native';
import { shared } from '../../sharedStyles';
import { spacing } from '../../theme';
import type { Category } from './productInterfaces';

interface Props {
  subcategories: Category[];
  /** The subcategory the customer is looking at right now. Its button is green. */
  currentHandle?: string;
  onPick: (subcategory: Category) => void;
}

/**
 * "Ayran (Joghurtgetränk) & Kefir" becomes "Ayran & Kefir". The full name is in the list, there is more room.
 * Used in: SubcategoryBar() below, on its buttons.
 */
const shortName = (name: string) => name.replace(/ \(.*?\)/g, '');

/**
 * The number behind the name says how many products there are, like "Oliven (16)".
 * Not all buttons fit on the screen, so the bar moves by itself and keeps the green one in view.
 * Used in: DepartmentProducts.tsx, above the list.
 */
export function SubcategoryBar({ subcategories, currentHandle, onPick }: Props) {
  const bar = useRef<ScrollViewInstance>(null);
  /** How far from the left each button starts. We only know this once the phone has drawn them. */
  const buttonStarts = useRef<Record<string, number>>({});

  useEffect(() => {
    if (currentHandle) bar.current?.scrollTo({ x: (buttonStarts.current[currentHandle] ?? 0) - spacing.lg });
  }, [currentHandle]);

  return (
    <ScrollView
      ref={bar}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[shared.lineBelow, styles.bar]}
      contentContainerStyle={styles.buttons}
    >
      {subcategories.map((subcategory) => {
        const isCurrent = subcategory.handle === currentHandle;
        return (
          <Pressable
            key={subcategory.handle}
            accessibilityRole="button"
            accessibilityState={{ selected: isCurrent }}
            onPress={() => onPick(subcategory)}
            onLayout={({ nativeEvent }) => (buttonStarts.current[subcategory.handle] = nativeEvent.layout.x)}
            style={[shared.subcategoryButton, styles.button, isCurrent && shared.currentSubcategoryButton]}
          >
            <Text style={[shared.bodyStrong, isCurrent && shared.currentSubcategoryName]}>
              {shortName(subcategory.name)} <Text style={shared.subcategoryCount}>({subcategory.products.length})</Text>
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Without `flexGrow: 0`, the bar would take half of the screen's height.
  bar: { flexGrow: 0 },
  buttons: { gap: spacing.sm, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  button: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md },
});
