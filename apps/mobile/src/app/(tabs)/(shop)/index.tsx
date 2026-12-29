// The start screen: all departments, and a few products from each one.

import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, ErrorState, LoadingState } from '../../../components/ScreenState';
import { TabHeader } from '../../../components/TabHeader';
import { DepartmentTile } from '../../../features/products/DepartmentTile';
import type { Category } from '../../../features/products/productInterfaces';
import { catalogQuery } from '../../../features/products/productQueries';
import { ProductShelf } from '../../../features/products/ProductShelf';
import { useLocale } from '../../../i18n/useLocale';
import { shared } from '../../../sharedStyles';
import { spacing } from '../../../theme';

/**
 * The header on top, the departments below.
 * Top-level page, no other file imports it. Expo Router opens it when the app starts.
 */
export default function StartScreen() {
  return (
    <View style={shared.screen}>
      <TabHeader />
      <Departments />
    </View>
  );
}

/**
 * All departments as tiles, then a row of products for each one.
 * While they load, customers see a loading circle.
 * If something goes wrong, they see a message with a button to try again.
 * Used in: StartScreen() above.
 */
function Departments() {
  const { t } = useTranslation();
  const { bottom: bottomSpace } = useSafeAreaInsets(); // keeps the last products above the tab bar
  const { data: departments, isPending, isLoadingError, refetch } = useQuery(catalogQuery(useLocale()));

  if (isPending) return <LoadingState message={t('shop.loading')} />;
  if (isLoadingError) return <ErrorState message={t('shop.error')} onRetry={refetch} />;

  return (
    <FlatList
      data={departments}
      keyExtractor={(department) => department.handle}
      ListHeaderComponent={<DepartmentTiles departments={departments} />}
      ListEmptyComponent={<EmptyState message={t('shop.empty')} />}
      renderItem={({ item: department }) => <ProductShelf department={department} />}
      contentContainerStyle={{ paddingBottom: bottomSpace + spacing.xl }}
    />
  );
}

/**
 * The department tiles, three side by side.
 * Used in: Departments() above, as the beginning of the list.
 */
function DepartmentTiles({ departments }: { departments: Category[] }) {
  const { t } = useTranslation();
  return (
    <View style={styles.tiles}>
      <Text style={[shared.title, styles.title]}>{t('shop.departments')}</Text>
      <View style={styles.grid}>
        {departments.map((department) => (
          <View key={department.handle} style={styles.cell}>
            <DepartmentTile department={department} />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { paddingTop: spacing.lg, paddingHorizontal: spacing.lg - spacing.xs },
  title: { marginLeft: spacing.xs, marginBottom: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  // A third of the width each, so three tiles fit side by side. The padding is the gap between them.
  cell: { width: '33.33%', paddingHorizontal: spacing.xs, paddingVertical: spacing.sm },
});
