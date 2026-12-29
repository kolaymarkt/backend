// The page of a department. One file is enough for all of them: /category/cheese opens it with the handle "cheese".

import { Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { EmptyState, ErrorState, LoadingState } from '../../../../components/ScreenState';
import { DepartmentProducts } from '../../../../features/products/DepartmentProducts';
import { catalogQuery } from '../../../../features/products/productQueries';
import { useLocale } from '../../../../i18n/useLocale';

/**
 * Shows the department's name in the header, and its products below.
 * Top-level page, no other file imports it. Expo Router opens it for links to /category/…, in DepartmentTile.tsx and ProductShelf.tsx.
 */
export default function DepartmentScreen() {
  const { t } = useTranslation();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const { data: departments, isPending, isLoadingError, refetch } = useQuery(catalogQuery(useLocale()));

  if (isPending) return <LoadingState message={t('shop.loading')} />;
  if (isLoadingError) return <ErrorState message={t('shop.error')} onRetry={refetch} />;

  const department = departments.find((category) => category.handle === handle);
  if (!department) return <EmptyState message={t('shop.empty')} />;

  return (
    <>
      <Stack.Screen options={{ title: department.name }} />
      <DepartmentProducts department={department} />
    </>
  );
}
