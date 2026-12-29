// All products of a department in one long list, sorted by subcategory, with the bar on top for jumping around.

import { memo, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { shared } from '../../sharedStyles';
import { spacing, textStyles } from '../../theme';
import { getCardHeight, ProductCard } from './ProductCard';
import type { CatalogProduct, Category } from './productInterfaces';
import { SubcategoryBar } from './SubcategoryBar';

/** One row of the list: two products side by side, or the name of the subcategory that begins here. */
interface Row {
  /** Undefined for products that aren't in any subcategory. */
  subcategory?: Category;
  /** Undefined means that this row is the name. */
  products?: CatalogProduct[];
}

/**
 * Puts products into rows of two. With 5 products, the last row has only one.
 * Used in: toRows() below.
 */
function toProductRows(products: CatalogProduct[], subcategory?: Category): Row[] {
  const rows: Row[] = [];
  for (let i = 0; i < products.length; i += 2) rows.push({ subcategory, products: products.slice(i, i + 2) });
  return rows;
}

/**
 * Turns a department into the rows of the list. Products without a subcategory come first, so none gets lost.
 * Used in: DepartmentProducts() below.
 */
function toRows(department: Category): Row[] {
  const inSubcategory = new Set(department.children.flatMap((subcategory) => subcategory.products));
  return [
    ...toProductRows(department.products.filter((product) => !inSubcategory.has(product))),
    ...department.children.flatMap((subcategory) => [
      { subcategory },
      ...toProductRows(subcategory.products, subcategory),
    ]),
  ];
}

/**
 * Bar and list work together: a tap on "Oliven" scrolls to the olives,
 * and scrolling to the honey turns the honey button green.
 * Used in: [handle].tsx, the page of a department.
 */
export function DepartmentProducts({ department }: { department: Category }) {
  const { width: screenWidth, fontScale } = useWindowDimensions();
  const { bottom: bottomSpace } = useSafeAreaInsets(); // keeps the last products above the tab bar
  const rows = useMemo(() => toRows(department), [department]);
  const list = useRef<FlatList<Row>>(null);
  /** True while the list scrolls by itself after a tap. */
  const isJumping = useRef(false);
  const [currentHandle, setCurrentHandle] = useState(rows[0]?.subcategory?.handle);

  // We tell the list how high its rows are, before it has drawn them.
  // Only then can it jump to a subcategory far down without missing it.
  const nameHeight = 2 * textStyles.heading.lineHeight * Math.max(fontScale, 1) + 2 * spacing.sm;
  const productsHeight = getCardHeight(screenWidth / 2 - spacing.lg - spacing.sm, fontScale) + 2 * spacing.sm;
  let nextStart = 0;
  const layouts = rows.map((row, index) => {
    const layout = { index, offset: nextStart, length: row.products ? productsHeight : nameHeight };
    nextStart += layout.length;
    return layout;
  });

  /**
   * Scrolls to the name of the subcategory. The button turns green at once, not only when the list arrives.
   * Used in: the SubcategoryBar below, when a customer taps one of its buttons.
   */
  const jumpTo = (subcategory: Category) => {
    isJumping.current = true;
    setCurrentHandle(subcategory.handle);
    list.current?.scrollToIndex({ index: rows.findIndex((row) => row.subcategory === subcategory) });
  };

  /**
   * Turns the button of the subcategory at the top of the screen green.
   * Not during a jump: the buttons would light up one after the other on the way.
   * Used in: the list below, every time it moves.
   */
  const followScrolling = (scrolledBy: number) => {
    if (isJumping.current) return;
    const topRow = rows.findLast((_, index) => layouts[index].offset <= scrolledBy + nameHeight);
    if (topRow) setCurrentHandle(topRow.subcategory?.handle);
  };

  /**
   * From now on, the customer scrolls with their finger again.
   * Used in: the list below, when a finger moves it or when it comes to a stop.
   */
  const endJump = () => {
    isJumping.current = false;
  };

  return (
    <View style={shared.screen}>
      {department.children.length > 1 ? (
        <SubcategoryBar subcategories={department.children} currentHandle={currentHandle} onPick={jumpTo} />
      ) : null}
      <FlatList
        ref={list}
        data={rows}
        keyExtractor={(row) => row.products?.[0].id ?? row.subcategory!.handle}
        getItemLayout={(_, index) => layouts[index]}
        renderItem={({ item: row }) =>
          row.products ? (
            <ProductPair products={row.products} height={productsHeight} />
          ) : (
            <View style={[styles.nameRow, { height: nameHeight }]}>
              <Text accessibilityRole="header" style={shared.heading} numberOfLines={2}>
                {row.subcategory?.name}
              </Text>
            </View>
          )
        }
        onScroll={({ nativeEvent }) => followScrolling(nativeEvent.contentOffset.y)}
        onScrollBeginDrag={endJump}
        onMomentumScrollEnd={endJump}
        contentContainerStyle={{ paddingBottom: bottomSpace + spacing.xl }}
      />
    </View>
  );
}

/**
 * Two products side by side. `memo` leaves them alone when only a button in the bar changes its colour.
 * Used in: the list in DepartmentProducts() above, once for every row of products.
 */
const ProductPair = memo(function ProductPair({ products, height }: { products: CatalogProduct[]; height: number }) {
  return (
    <View style={[styles.pair, { height }]}>
      {products.map((product) => (
        <View key={product.id} style={styles.cell}>
          <ProductCard product={product} />
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  nameRow: { justifyContent: 'flex-end', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  pair: { flexDirection: 'row', paddingHorizontal: spacing.lg - spacing.sm },
  // Half the width each, so two cards fit side by side. The padding is the gap between them.
  cell: { width: '50%', padding: spacing.sm },
});
